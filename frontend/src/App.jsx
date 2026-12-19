import { useState } from 'react'
import heroVisor from './assets/hero-visor.png'

const API = import.meta.env.VITE_API_URL || 'http://localhost:4000'
const NAV_LINKS = ['Services', 'Hours', 'FAQ', 'Admin', 'Contact']

function TopBar() {
  return (
    <header className="relative z-30 flex items-center justify-between px-6 py-5 md:px-10">
      <a href="#" className="font-mono text-xs tracking-[0.35em] text-white/90">
        OG PRIME
      </a>
      <nav className="hidden items-center gap-8 md:flex">
        {NAV_LINKS.map((link) => (
          <a
            key={link}
            href={`#${link.toLowerCase()}`}
            className="font-mono text-[11px] uppercase tracking-[0.25em] text-white/50 transition-colors hover:text-neon"
          >
            {link}
          </a>
        ))}
      </nav>
      <a
        href="#book"
        className="border border-white/20 px-4 py-2 font-mono text-[11px] uppercase tracking-[0.25em] text-white/80 transition-colors hover:border-neon hover:text-neon"
      >
        Book
      </a>
    </header>
  )
}

function Wordmark() {
  return (
    <h1
      aria-label="OG PRIME"
      className="pointer-events-none absolute inset-x-0 top-1/2 -translate-y-1/2 select-none whitespace-nowrap text-center font-display text-[17vw] font-light leading-none tracking-[0.02em] text-white/90 animate-flicker"
    >
      OG PRIME
    </h1>
  )
}

function HeroCopy() {
  return (
    <div className="relative z-20 max-w-md px-6 md:px-10">
      <p className="mb-4 font-mono text-[11px] uppercase tracking-[0.3em] text-ion/80">
        // office appointment terminal
      </p>
      <h2 className="font-display text-4xl font-medium leading-tight text-white md:text-5xl">
        Book Your Office
        <br />
        Appointment.
      </h2>
      <p className="mt-5 max-w-xs font-mono text-xs leading-relaxed text-fog">
        Date &amp; time fixed by admin (ogprimegod@gmail.com) only.
      </p>
      <div className="mt-8 flex items-center gap-6">
        <a
          href="#book"
          className="bg-neon px-7 py-3 font-mono text-[11px] uppercase tracking-[0.25em] text-void transition-shadow hover:shadow-[0_0_32px_rgba(255,46,136,0.55)]"
        >
          Book Now
        </a>
        <a
          href="tel:91-45454545-03"
          className="font-mono text-[11px] uppercase tracking-[0.25em] text-white/60 underline decoration-white/30 underline-offset-4 transition-colors hover:text-white"
        >
          Call Now
        </a>
      </div>
    </div>
  )
}

function HudCard() {
  return (
    <aside className="absolute bottom-24 right-6 z-20 hidden w-56 border border-white/10 bg-ink/80 backdrop-blur-sm md:block">
      <div className="relative aspect-[4/3] overflow-hidden">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_45%,#35c8ff_0%,#0a2740_38%,#050508_75%)]" />
        <div className="absolute left-1/2 top-1/2 h-10 w-10 -translate-x-1/2 -translate-y-1/2 rounded-full bg-ion/80 blur-[2px] shadow-[0_0_40px_#35c8ff]" />
      </div>
      <div className="flex items-center justify-between px-3 py-2 font-mono text-[10px] uppercase tracking-[0.2em] text-white/50">
        <span>orb.scan</span>
        <span className="text-ion">live</span>
      </div>
    </aside>
  )
}

function StatusBar() {
  return (
    <footer className="relative z-30 flex items-center justify-between border-t border-white/10 px-6 py-3 font-mono text-[10px] uppercase tracking-[0.25em] text-white/40 md:px-10">
      <span>sys.start</span>
      <span className="hidden sm:inline">1:4</span>
      <span className="flex items-center gap-2">
        <span className="h-1.5 w-1.5 rounded-full bg-neon animate-blink" />
        40 %
      </span>
      <span className="hidden md:inline">render // 60fps</span>
      <span>no signal</span>
    </footer>
  )
}

const PURPOSES = ['Business Meeting', 'Personal Meeting', 'Project Discussion', 'Technical Support', 'Consultation', 'Other']

function BookingForm() {
  const today = new Date().toLocaleDateString('en-CA')
  const [f, setF] = useState({ fullName: '', email: '', phone: '', date: '', time: '', purpose: '', message: '' })
  const [otp, setOtp] = useState('')
  const [otpSent, setOtpSent] = useState(false)
  const [otpVerified, setOtpVerified] = useState(false)
  const [devOtp, setDevOtp] = useState('')
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState(false)
  const [submitted, setSubmitted] = useState(null)

  const set = (k) => (e) => {
    if (k === 'phone') { setOtpSent(false); setOtpVerified(false); setDevOtp(''); }
    setF({ ...f, [k]: e.target.value })
  }

  const sendOtp = async () => {
    setErr('')
    if (!/^\+?[0-9\s\-()]{7,18}$/.test(f.phone)) return setErr('Enter a valid mobile number first.')
    try {
      const r = await fetch(`${API}/api/otp/send`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ phone: f.phone }) })
      const d = await r.json()
      if (!r.ok) return setErr(d.error || 'Failed to send OTP.')
      setOtpSent(true)
      if (d.devOtp) setDevOtp(d.devOtp)
    } catch {
      setErr('Backend not reachable on ' + API)
    }
  }

  const verifyOtp = async () => {
    setErr('')
    try {
      const r = await fetch(`${API}/api/otp/verify`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ phone: f.phone, code: otp }) })
      const d = await r.json()
      if (!r.ok) return setErr(d.error || 'Invalid OTP.')
      setOtpVerified(true)
    } catch {
      setErr('Backend not reachable.')
    }
  }

  const onSubmit = async (e) => {
    e.preventDefault()
    setErr('')
    if (f.fullName.trim().length < 2) return setErr('Enter your full name.')
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(f.email)) return setErr('Enter a valid email address.')
    if (!otpVerified) return setErr('Please verify your mobile number with OTP first.')
    if (!f.date || f.date < today) return setErr('Choose today or a future date.')
    if (!f.time) return setErr('Choose a preferred time.')
    if (!f.purpose) return setErr('Select a purpose.')

    setBusy(true)
    try {
      const r = await fetch(`${API}/api/appointments`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(f) })
      const d = await r.json()
      if (!r.ok) return setErr(d.error || 'Booking failed.')
      setSubmitted(d.appointment)
    } catch {
      setErr('Could not reach backend server.')
    } finally {
      setBusy(false)
    }
  }

  if (submitted) {
    return (
      <div className="mt-8 border border-ion/30 bg-ink/80 p-6 font-mono text-xs max-w-2xl">
        <p className="text-ion uppercase tracking-[0.25em]">[OK] Request Sent to ogprimegod@gmail.com</p>
        <h3 className="mt-2 font-display text-2xl text-white">Appointment ID: {submitted.appointment_id}</h3>
        <p className="mt-2 text-white/60">
          Status: <span className="text-neon uppercase">{submitted.booking_status}</span> — Date &amp; time will be fixed by admin (ogprimegod@gmail.com) only.
        </p>
        <dl className="mt-5 grid gap-2 border-t border-white/10 pt-4">
          <div className="flex justify-between"><dt className="text-white/40">Name</dt><dd>{submitted.full_name}</dd></div>
          <div className="flex justify-between"><dt className="text-white/40">Email</dt><dd>{submitted.email}</dd></div>
          <div className="flex justify-between"><dt className="text-white/40">Phone</dt><dd>{submitted.phone}</dd></div>
          <div className="flex justify-between"><dt className="text-white/40">Requested Slot</dt><dd>{submitted.appointment_date} @ {submitted.appointment_time}</dd></div>
          <div className="flex justify-between"><dt className="text-white/40">Purpose</dt><dd>{submitted.purpose}</dd></div>
        </dl>
        <button
          type="button"
          onClick={() => { setSubmitted(null); setOtp(''); setOtpSent(false); setOtpVerified(false); setDevOtp(''); setF({ fullName: '', email: '', phone: '', date: '', time: '', purpose: '', message: '' }) }}
          className="mt-6 border border-white/20 px-5 py-2.5 uppercase tracking-[0.2em] text-white/80 hover:border-neon hover:text-neon"
        >
          Book Another
        </button>
      </div>
    )
  }

  const inputCls = 'mt-1.5 w-full border border-white/15 bg-ink/80 px-3.5 py-2.5 font-mono text-xs text-white placeholder:text-white/30 focus:border-ion focus:outline-none'
  const labelCls = 'block font-mono text-[11px] uppercase tracking-[0.2em] text-white/60'

  return (
    <form onSubmit={onSubmit} noValidate className="mt-8 grid gap-4 sm:grid-cols-2 max-w-2xl">
      <div className="sm:col-span-2">
        <label className={labelCls}>Full Name *<input className={inputCls} placeholder="John Doe" value={f.fullName} onChange={set('fullName')} /></label>
      </div>
      <label className={labelCls}>Email *<input type="email" className={inputCls} placeholder="you@domain.com" value={f.email} onChange={set('email')} /></label>
      <div>
        <label className={labelCls}>Mobile Number *</label>
        <div className="mt-1.5 flex gap-2">
          <input type="tel" className="w-full border border-white/15 bg-ink/80 px-3.5 py-2.5 font-mono text-xs text-white placeholder:text-white/30 focus:border-ion focus:outline-none" placeholder="+91 98765 43210" value={f.phone} onChange={set('phone')} />
          <button type="button" onClick={sendOtp} className="shrink-0 border border-ion/50 px-3 font-mono text-[10px] uppercase tracking-wider text-ion hover:bg-ion/10">
            {otpVerified ? 'Verified' : otpSent ? 'Resend' : 'Send OTP'}
          </button>
        </div>
        {otpSent && !otpVerified && (
          <div className="mt-2 flex items-center gap-2">
            <input className="w-32 border border-white/15 bg-ink/80 px-3 py-1.5 font-mono text-xs text-white" placeholder="6-digit OTP" value={otp} onChange={(e) => setOtp(e.target.value)} />
            <button type="button" onClick={verifyOtp} className="bg-ion px-3 py-1.5 font-mono text-[10px] uppercase tracking-wider text-void">Verify</button>
          </div>
        )}
      </div>
      <label className={labelCls}>Preferred Date *<input type="date" min={today} className={inputCls} value={f.date} onChange={set('date')} /></label>
      <label className={labelCls}>Preferred Time *<input type="time" className={inputCls} value={f.time} onChange={set('time')} /></label>
      <div className="sm:col-span-2">
        <label className={labelCls}>
          Purpose *
          <select className={inputCls} value={f.purpose} onChange={set('purpose')}>
            <option value="">Select a purpose</option>
            {PURPOSES.map((p) => <option key={p} value={p}>{p}</option>)}
          </select>
        </label>
      </div>
      <div className="sm:col-span-2">
        <label className={labelCls}>Message<textarea rows={3} className={inputCls} placeholder="Brief agenda..." value={f.message} onChange={set('message')} /></label>
      </div>
      {err && <p className="sm:col-span-2 font-mono text-xs text-neon">{err}</p>}
      <button type="submit" disabled={busy} className="sm:col-span-2 bg-neon px-7 py-3 font-mono text-[11px] uppercase tracking-[0.25em] text-void transition-shadow hover:shadow-[0_0_32px_rgba(255,46,136,0.55)] disabled:opacity-50">
        {busy ? 'Sending...' : 'Request Appointment'}
      </button>
    </form>
  )
}

function AdminPanel() {
  const [pass, setPass] = useState('')
  const [authed, setAuthed] = useState(false)
  const [rows, setRows] = useState([])
  const [err, setErr] = useState('')
  const [edits, setEdits] = useState({})

  const load = async (p = pass) => {
    setErr('')
    try {
      const r = await fetch(`${API}/api/admin/appointments`, { headers: { 'x-admin-password': p } })
      const d = await r.json()
      if (!r.ok) return setErr(d.error || 'Unauthorized')
      setRows(d.appointments)
      setAuthed(true)
    } catch {
      setErr('Backend not reachable.')
    }
  }

  const update = async (id, status) => {
    const ed = edits[id] || {}
    const r = await fetch(`${API}/api/admin/appointments/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', 'x-admin-password': pass },
      body: JSON.stringify({ ...ed, booking_status: status }),
    })
    if (r.ok) load()
  }

  if (!authed) {
    return (
      <div className="mt-6 flex max-w-sm gap-2">
        <input type="password" className="w-full border border-white/15 bg-ink/80 px-3.5 py-2 font-mono text-xs text-white" placeholder="Admin password (admin123)" value={pass} onChange={(e) => setPass(e.target.value)} />
        <button type="button" onClick={() => load()} className="border border-ion/50 px-4 font-mono text-[11px] uppercase tracking-wider text-ion hover:bg-ion/10">Login</button>
        {err && <span className="font-mono text-xs text-neon self-center">{err}</span>}
      </div>
    )
  }

  return (
    <div className="mt-6 grid gap-4">
      {rows.length === 0 ? <p className="font-mono text-xs text-white/50">No bookings yet.</p> : rows.map((r) => (
        <div key={r.appointment_id} className="border border-white/10 bg-ink/60 p-4 font-mono text-xs flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-white font-semibold">{r.full_name} <span className="text-ion">({r.appointment_id})</span> — <span className="uppercase text-neon">{r.booking_status}</span></p>
            <p className="text-white/50 mt-1">{r.email} · {r.phone} · {r.purpose}</p>
            <div className="mt-2 flex flex-wrap items-center gap-2">
              <input type="date" defaultValue={r.appointment_date} onChange={(e) => setEdits({ ...edits, [r.appointment_id]: { ...edits[r.appointment_id], appointment_date: e.target.value } })} className="border border-white/15 bg-void px-2 py-1 text-white" />
              <input type="time" defaultValue={r.appointment_time} onChange={(e) => setEdits({ ...edits, [r.appointment_id]: { ...edits[r.appointment_id], appointment_time: e.target.value } })} className="border border-white/15 bg-void px-2 py-1 text-white" />
            </div>
          </div>
          <div className="flex gap-2">
            <button type="button" onClick={() => update(r.appointment_id, 'approved')} className="bg-ion px-3 py-1.5 text-[10px] uppercase tracking-wider text-void">Approve &amp; Notify</button>
            <button type="button" onClick={() => update(r.appointment_id, 'rejected')} className="border border-neon/50 px-3 py-1.5 text-[10px] uppercase tracking-wider text-neon">Reject</button>
          </div>
        </div>
      ))}
    </div>
  )
}

export default function App() {
  return (
    <div className="bg-void text-white overflow-x-hidden">
      <div className="relative flex min-h-screen flex-col overflow-hidden">
        {/* portrait */}
        <div className="pointer-events-none absolute inset-y-0 right-0 z-10 w-full md:w-[62%]">
          <img
            src={heroVisor}
            alt="Person in profile wearing a glowing pink visor, wrapped in cyan smoke"
            className="h-full w-full object-cover object-top opacity-95 animate-drift"
          />
          <div className="absolute inset-0 bg-[linear-gradient(to_right,#050508_0%,transparent_45%,transparent_70%,#050508_100%)]" />
          <div className="absolute inset-0 bg-[linear-gradient(to_top,#050508_0%,transparent_35%)]" />
        </div>

        {/* scanline sweep */}
        <div className="pointer-events-none absolute inset-x-0 top-0 z-20 h-24 bg-[linear-gradient(to_bottom,transparent,rgba(53,200,255,0.06),transparent)] animate-scan" />

        <TopBar />

        <main className="relative flex flex-1 items-center">
          <Wordmark />
          <HeroCopy />
        </main>

        <StatusBar />
      </div>

      {/* Services */}
      <section id="services" className="mx-auto max-w-6xl px-6 py-20 md:px-10">
        <p className="font-mono text-[11px] uppercase tracking-[0.3em] text-ion">01 // Services</p>
        <h2 className="mt-2 font-display text-3xl font-medium">Available Appointment Types</h2>
        <div className="mt-10 grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
          {[
            ['Business Meetings', 'Partnerships & executive planning.'],
            ['Consultation', '1-on-1 advisory sessions.'],
            ['Technical Support', 'Dedicated specialist session.'],
            ['Project Discussions', 'Scope & milestone reviews.'],
          ].map(([title, desc]) => (
            <div key={title} className="border-t border-white/10 pt-5">
              <h3 className="font-mono text-sm font-semibold text-white">{title}</h3>
              <p className="mt-2 font-mono text-xs text-white/50">{desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Hours */}
      <section id="hours" className="mx-auto max-w-6xl px-6 py-16 md:px-10">
        <p className="font-mono text-[11px] uppercase tracking-[0.3em] text-ion">02 // Office Hours</p>
        <h2 className="mt-2 font-display text-3xl font-medium">Schedule &amp; Availability</h2>
        <div className="mt-8 grid gap-4 font-mono text-xs max-w-lg">
          <div className="flex justify-between border-b border-white/10 pb-3">
            <span className="text-white/50">Monday – Friday</span><span>09:00 – 18:00</span>
          </div>
          <div className="flex justify-between border-b border-white/10 pb-3">
            <span className="text-white/50">Saturday</span><span>10:00 – 14:00</span>
          </div>
          <div className="flex justify-between">
            <span className="text-white/50">Sunday</span><span className="text-neon">CLOSED</span>
          </div>
        </div>
      </section>

      {/* FAQ */}
      <section id="faq" className="mx-auto max-w-6xl px-6 py-16 md:px-10">
        <p className="font-mono text-[11px] uppercase tracking-[0.3em] text-ion">03 // FAQ</p>
        <h2 className="mt-2 font-display text-3xl font-medium">Before You Book</h2>
        <div className="mt-8 grid gap-8 md:grid-cols-2">
          {[
            ['Arrival time?', 'Arrive 5–10 mins early with your Appointment ID.'],
            ['Who fixes the date & time?', 'Admin (ogprimegod@gmail.com) only.'],
            ['Double-booking?', 'Blocked automatically. One booking per slot.'],
            ['Privacy?', 'Used only by OG PRIME office.'],
          ].map(([q, a]) => (
            <div key={q} className="border-t border-white/10 pt-4">
              <h3 className="font-mono text-sm text-white">{q}</h3>
              <p className="mt-1.5 font-mono text-xs text-white/50">{a}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Book & Contact */}
      <section id="book" className="mx-auto max-w-6xl px-6 py-16 md:px-10">
        <p className="font-mono text-[11px] uppercase tracking-[0.3em] text-neon">04 // Book Appointment</p>
        <h2 className="mt-2 font-display text-3xl font-medium">Request a Slot</h2>
        <p className="mt-2 font-mono text-xs text-white/50">Date &amp; time fixed by admin (ogprimegod@gmail.com) only.</p>
        <BookingForm />
        <div id="admin" className="mt-16 border-t border-white/10 pt-10">
          <p className="font-mono text-[11px] uppercase tracking-[0.3em] text-ion">05 // Admin Console</p>
          <h3 className="mt-2 font-display text-2xl font-medium">Fix Date/Time &amp; Approve</h3>
          <AdminPanel />
        </div>
        <div id="contact" className="mt-16 grid gap-6 border-t border-white/10 pt-10 font-mono text-xs md:grid-cols-3">
          <div>
            <p className="text-white/40 uppercase tracking-widest">Admin Email</p>
            <p className="mt-1 text-ion">ogprimegod@gmail.com</p>
          </div>
          <div>
            <p className="text-white/40 uppercase tracking-widest">Phone</p>
            <p className="mt-1 text-white">91- 45454545-03</p>
          </div>
          <div>
            <p className="text-white/40 uppercase tracking-widest">Address</p>
            <p className="mt-1 text-white">5 FET ,3 WID for your dead dig In Graveyard 600001</p>
          </div>
        </div>
      </section>
    </div>
  )
}