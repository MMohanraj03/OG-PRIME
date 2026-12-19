import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import nodemailer from 'nodemailer';
import pg from 'pg';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DATA_FILE = path.join(__dirname, '..', 'data', 'appointments.json');
fs.mkdirSync(path.dirname(DATA_FILE), { recursive: true });
if (!fs.existsSync(DATA_FILE)) fs.writeFileSync(DATA_FILE, '[]');

const readBookings = () => JSON.parse(fs.readFileSync(DATA_FILE, 'utf8'));
const writeBookings = (rows) => fs.writeFileSync(DATA_FILE, JSON.stringify(rows, null, 2));

const pool = process.env.DATABASE_URL ? new pg.Pool({ connectionString: process.env.DATABASE_URL, ssl: process.env.DATABASE_URL.includes('localhost') ? false : { rejectUnauthorized: false } }) : null;
if (pool) {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS appointments (
      appointment_id TEXT PRIMARY KEY,
      full_name TEXT NOT NULL,
      email TEXT NOT NULL,
      phone TEXT NOT NULL,
      appointment_date TEXT NOT NULL,
      appointment_time TEXT NOT NULL,
      purpose TEXT NOT NULL,
      additional_message TEXT DEFAULT '',
      booking_status TEXT DEFAULT 'pending',
      created_at TIMESTAMPTZ DEFAULT NOW()
    )
  `);
  console.log('Connected to PostgreSQL database.');
}

const app = express();
app.use(cors({ origin: process.env.CLIENT_URL || 'http://localhost:5190', credentials: true }));
app.use(express.json());

const otpStore = new Map(); // phone -> { code, expiresAt, verified }

const transporter =
  process.env.SMTP_USER && process.env.SMTP_PASS && !process.env.SMTP_PASS.includes('your-')
    ? nodemailer.createTransport({
        host: process.env.SMTP_HOST || 'smtp.gmail.com',
        port: Number(process.env.SMTP_PORT || 465),
        secure: true,
        auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS },
      })
    : null;

async function sendMail({ to, subject, text }) {
  if (!transporter) {
    console.log(`[MAIL_PREVIEW] To: ${to} | Subject: ${subject}\n${text}`);
    return { preview: true };
  }
  await transporter.sendMail({
    from: `"OG PRIME Office" <${process.env.SMTP_USER}>`,
    to,
    subject,
    text,
  });
  return { sent: true };
}

// 1. Mobile OTP endpoints
app.post('/api/otp/send', async (req, res) => {
  const phone = String(req.body.phone || '').trim();
  if (!/^\+?[0-9\s\-()]{7,18}$/.test(phone)) {
    return res.status(400).json({ error: 'Enter a valid mobile number.' });
  }
  const code = String(Math.floor(100000 + Math.random() * 900000));
  otpStore.set(phone, { code, expiresAt: Date.now() + 5 * 60 * 1000, verified: false });

  const { TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN, TWILIO_PHONE_NUMBER } = process.env;
  if (TWILIO_ACCOUNT_SID && TWILIO_AUTH_TOKEN && TWILIO_PHONE_NUMBER) {
    try {
      const to = phone.startsWith('+') ? phone : `+91${phone.replace(/\D/g, '')}`;
      const body = new URLSearchParams({
        To: to,
        From: TWILIO_PHONE_NUMBER,
        Body: `Your OG PRIME verification OTP is: ${code}`,
      });
      const auth = Buffer.from(`${TWILIO_ACCOUNT_SID}:${TWILIO_AUTH_TOKEN}`).toString('base64');
      const r = await fetch(`https://api.twilio.com/2010-04-01/Accounts/${TWILIO_ACCOUNT_SID}/Messages.json`, {
        method: 'POST',
        headers: { Authorization: `Basic ${auth}`, 'Content-Type': 'application/x-www-form-urlencoded' },
        body,
      });
      if (!r.ok) {
        const errData = await r.json().catch(() => ({}));
        return res.status(502).json({ error: errData.message || 'Failed to send SMS OTP.' });
      }
      return res.json({ ok: true, message: 'OTP sent to your mobile number.' });
    } catch (err) {
      return res.status(502).json({ error: 'SMS service error: ' + err.message });
    }
  }

  console.log(`[OTP] ${phone} -> ${code}`);
  res.json({ ok: true, message: 'OTP sent to your mobile number.' });
});

app.post('/api/otp/verify', (req, res) => {
  const phone = String(req.body.phone || '').trim();
  const code = String(req.body.code || '').trim();
  const entry = otpStore.get(phone);
  if (!entry || entry.expiresAt < Date.now()) {
    return res.status(400).json({ error: 'OTP expired or not requested.' });
  }
  if (entry.code !== code) {
    return res.status(400).json({ error: 'Invalid OTP code.' });
  }
  entry.verified = true;
  res.json({ ok: true, verified: true });
});

// 2. Create appointment & notify admin (ogprimegod@gmail.com)
app.post('/api/appointments', async (req, res) => {
  const { fullName, email, phone, date, time, purpose, message } = req.body || {};
  const today = new Date().toLocaleDateString('en-CA');
  if (!fullName || fullName.trim().length < 2) return res.status(400).json({ error: 'Full name required.' });
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email || '')) return res.status(400).json({ error: 'Valid email required.' });
  if (!/^\+?[0-9\s\-()]{7,18}$/.test(phone || '')) return res.status(400).json({ error: 'Valid phone required.' });
  if (!otpStore.get(phone.trim())?.verified) return res.status(400).json({ error: 'Please verify your mobile OTP first.' });
  if (!date || date < today) return res.status(400).json({ error: 'Choose today or a future date.' });
  if (!time) return res.status(400).json({ error: 'Preferred time required.' });
  if (!purpose) return res.status(400).json({ error: 'Purpose required.' });

  const appointment = {
    appointment_id: 'OG-' + Math.random().toString(36).slice(2, 8).toUpperCase(),
    full_name: fullName.trim(),
    email: email.trim(),
    phone: phone.trim(),
    appointment_date: date,
    appointment_time: time,
    purpose,
    additional_message: (message || '').trim(),
    booking_status: 'pending',
    created_at: new Date().toISOString(),
  };

  if (pool) {
    await pool.query(
      `INSERT INTO appointments (appointment_id, full_name, email, phone, appointment_date, appointment_time, purpose, additional_message, booking_status, created_at)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)`,
      [
        appointment.appointment_id,
        appointment.full_name,
        appointment.email,
        appointment.phone,
        appointment.appointment_date,
        appointment.appointment_time,
        appointment.purpose,
        appointment.additional_message,
        appointment.booking_status,
        appointment.created_at,
      ]
    );
  } else {
    const rows = readBookings();
    rows.unshift(appointment);
    writeBookings(rows);
  }

  const officeEmail = process.env.OFFICE_EMAIL || 'ogprimegod@gmail.com';
  try {
    await sendMail({
      to: officeEmail,
      subject: `[OG PRIME] New Appointment Request (${appointment.appointment_id})`,
      text: `New booking received:\nID: ${appointment.appointment_id}\nName: ${appointment.full_name}\nEmail: ${appointment.email}\nPhone: ${appointment.phone}\nRequested Date: ${appointment.appointment_date}\nRequested Time: ${appointment.appointment_time}\nPurpose: ${appointment.purpose}\nMessage: ${appointment.additional_message || '—'}\n\nOpen /#admin to change date/time and approve.`,
    });
  } catch (err) {
    console.error('Admin email failed:', err.message);
  }

  res.status(201).json({ appointment });
});

// 3. Admin endpoints
const requireAdmin = (req, res, next) => {
  const pass = req.headers['x-admin-password'];
  if (pass !== (process.env.ADMIN_PASSWORD || 'admin123')) {
    return res.status(401).json({ error: 'Invalid admin password.' });
  }
  next();
};

app.get('/api/admin/appointments', requireAdmin, async (req, res) => {
  if (pool) {
    const { rows } = await pool.query('SELECT * FROM appointments ORDER BY created_at DESC LIMIT 500');
    return res.json({ appointments: rows });
  }
  res.json({ appointments: readBookings() });
});

app.patch('/api/admin/appointments/:id', requireAdmin, async (req, res) => {
  const { appointment_date, appointment_time, booking_status } = req.body || {};
  let appt;

  if (pool) {
    const { rows } = await pool.query(
      `UPDATE appointments
       SET appointment_date = COALESCE($1, appointment_date),
           appointment_time = COALESCE($2, appointment_time),
           booking_status = COALESCE($3, booking_status)
       WHERE appointment_id = $4
       RETURNING *`,
      [appointment_date || null, appointment_time || null, booking_status || null, req.params.id]
    );
    if (rows.length === 0) return res.status(404).json({ error: 'Appointment not found.' });
    appt = rows[0];
  } else {
    const rows = readBookings();
    const idx = rows.findIndex((r) => r.appointment_id === req.params.id);
    if (idx === -1) return res.status(404).json({ error: 'Appointment not found.' });
    if (appointment_date) rows[idx].appointment_date = appointment_date;
    if (appointment_time) rows[idx].appointment_time = appointment_time;
    if (booking_status) rows[idx].booking_status = booking_status;
    writeBookings(rows);
    appt = rows[idx];
  }
  if (booking_status === 'approved' || booking_status === 'rejected' || booking_status === 'cancelled') {
    try {
      await sendMail({
        to: appt.email,
        subject: `[OG PRIME] Appointment ${booking_status.toUpperCase()} (${appt.appointment_id})`,
        text: `Hello ${appt.full_name},\n\nYour OG PRIME appointment (${appt.appointment_id}) has been ${booking_status.toUpperCase()} by the admin (ogprimegod@gmail.com).\n\nFixed Date: ${appt.appointment_date}\nFixed Time: ${appt.appointment_time}\nPurpose: ${appt.purpose}\n\nThank you,\nOG PRIME Office`,
      });
    } catch (err) {
      console.error('Member email failed:', err.message);
    }
  }

  res.json({ appointment: appt });
});

const PORT = Number(process.env.PORT || 4000);
app.listen(PORT, () => console.log(`OG PRIME backend running on http://localhost:${PORT}`));
