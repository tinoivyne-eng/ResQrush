import { FALLBACK_BLOCKS } from '../lib/safety'

// Built-in safety copy (works even if the database is unreachable).
const TIPS = [
  FALLBACK_BLOCKS.electrical.steps[0],
  FALLBACK_BLOCKS.electrical.steps[1],
  FALLBACK_BLOCKS.general.steps[1],
]

const STEPS = [
  { n: '01', title: 'Report', text: 'Describe the problem and pin the spot on the map.' },
  { n: '02', title: 'Stay safe', text: 'Get reviewed safety steps straight away. Electrical warnings come first.' },
  { n: '03', title: 'Call a plumber', text: 'Contact a verified plumber near you by phone or WhatsApp.' },
]

const panel = 'rounded-2xl border border-gray-300/60 bg-white/60 p-6 backdrop-blur-md'

function Mark() {
  return (
    <svg width="28" height="28" viewBox="0 0 24 24" aria-hidden="true">
      <path d="M12 2.5c3.2 4.3 6 7.4 6 11a6 6 0 1 1-12 0c0-3.6 2.8-6.7 6-11z" fill="#5AB8FF" />
      <path
        d="M9.3 14.2a2.8 2.8 0 0 0 2.2 2.6"
        stroke="#07151A"
        strokeWidth="1.7"
        strokeLinecap="round"
        fill="none"
      />
    </svg>
  )
}

function Radar({ onReport }) {
  return (
    <div className="relative mx-auto aspect-square w-full max-w-[22rem]">
      {[100, 72, 44].map((size) => (
        <div
          key={size}
          aria-hidden="true"
          className="absolute rounded-full border border-signal/25"
          style={{ inset: `${(100 - size) / 2}%` }}
        />
      ))}
      <div aria-hidden="true" className="absolute left-1/2 top-0 h-full w-px bg-signal/15" />
      <div aria-hidden="true" className="absolute left-0 top-1/2 h-px w-full bg-signal/15" />

      <div
        aria-hidden="true"
        className="absolute inset-0 rounded-full motion-safe:animate-sweep"
        style={{
          background:
            'conic-gradient(from 0deg, rgba(90,184,255,0) 0deg, rgba(90,184,255,0) 280deg, rgba(90,184,255,0.3) 350deg, rgba(90,184,255,0) 360deg)',
        }}
      />

      {[0, 1.2, 2.4].map((delay) => (
        <span
          key={delay}
          aria-hidden="true"
          className="absolute inset-[27%] rounded-full border-2 border-alarm/60 motion-safe:animate-sonar"
          style={{ animationDelay: `${delay}s` }}
        />
      ))}

      <button
        onClick={onReport}
        className="absolute inset-[29%] rounded-full bg-alarm px-2 text-center font-display text-base font-bold leading-tight text-abyss transition active:scale-95 sm:text-lg"
        style={{ boxShadow: '0 0 60px -6px rgba(255,90,60,0.75)' }}
      >
        Report an emergency
      </button>
    </div>
  )
}

export default function Home({
  onReport = () => {},
  onLogin = () => {},
  onSignup = () => {},
  signedIn = false,
}) {
  return (
    <main className="mx-auto max-w-6xl px-5 pb-16 sm:px-8">
      <header className="flex items-center justify-between py-5">
        <div className="flex items-center gap-2.5">
          <Mark />
          <span className="font-display text-xl font-bold tracking-tight">ResQrush</span>
        </div>

        {signedIn ? (
          <button
            onClick={onReport}
            className="rounded-full bg-signal px-5 py-2 text-sm font-semibold text-abyss transition hover:brightness-110"
          >
            Open app
          </button>
        ) : (
          <div className="flex items-center gap-2">
            <button
              onClick={onLogin}
              className="rounded-full border border-gray-300 px-5 py-2 text-sm font-semibold transition hover:bg-gray-100"
            >
              Log in
            </button>
            <button
              onClick={onSignup}
              className="rounded-full bg-signal px-5 py-2 text-sm font-semibold text-abyss transition hover:brightness-110"
            >
              Sign up
            </button>
          </div>
        )}
      </header>

      <section className="grid items-center gap-10 py-10 md:grid-cols-[1.15fr_0.85fr] md:py-20">
        <div>
          <p className="font-display text-xs font-semibold uppercase tracking-[0.22em] text-signal">
            Emergency plumbing · Zimbabwe
          </p>
          <h1 className="mt-4 font-display text-4xl font-bold leading-[1.05] sm:text-5xl lg:text-6xl">
            Water where it shouldn't be? Get a verified plumber moving.
          </h1>
          <p className="mt-5 max-w-lg text-lg leading-relaxed text-gray-600">
            Tell us what happened and where. You'll see what to do right now and which plumbers can
            help. We cover burst pipes, leaking pipes, and blocked drains.
          </p>

          <div className="mt-7 flex flex-wrap items-center gap-4">
            <button
              onClick={onReport}
              className="rounded-full bg-alarm px-7 py-3.5 font-display text-lg font-bold text-abyss transition active:scale-95 md:hidden"
              style={{ boxShadow: '0 0 40px -8px rgba(255,90,60,0.7)' }}
            >
              Report an emergency
            </button>
            <a href="#how" className="text-sm font-semibold text-signal underline underline-offset-4">
              How it works
            </a>
          </div>
        </div>

        <Radar onReport={onReport} />
      </section>

      <section id="how" className="grid gap-4 md:grid-cols-3">
        {STEPS.map((s) => (
          <div key={s.n} className={panel}>
            <p className="font-display text-sm font-semibold text-signal">{s.n}</p>
            <h2 className="mt-2 text-xl font-bold">{s.title}</h2>
            <p className="mt-2 text-[15px] leading-relaxed text-gray-600">{s.text}</p>
          </div>
        ))}
      </section>

      <section className="mt-4 grid gap-4 md:grid-cols-2">
        <div className={panel}>
          <h2 className="text-lg font-bold">Before anything else</h2>
          <ul className="mt-3 space-y-3 text-[15px] leading-relaxed">
            {TIPS.map((t) => (
              <li key={t} className="border-l-2 border-alarm pl-3">{t}</li>
            ))}
          </ul>
          <p className="mt-4 text-xs text-gray-500">
            Full safety steps for your situation appear as soon as you report the problem.
          </p>
        </div>

        <div className={panel}>
          <h2 className="text-lg font-bold">Verified plumbers near you</h2>
          <p className="mt-3 text-[15px] leading-relaxed text-gray-600">
            Every plumber is checked by an administrator before being listed, and we only show the
            checks that were actually completed. Set your location to see who covers your area.
          </p>
          <button
            onClick={onReport}
            className="mt-4 rounded-full bg-signal px-5 py-2.5 text-sm font-semibold text-abyss transition hover:brightness-110"
          >
            Set my location
          </button>
        </div>
      </section>

      <footer className="mt-14 border-t border-gray-200 pt-6 text-xs leading-relaxed text-gray-500">
        ResQrush gives general safety information. It does not diagnose problems or replace a
        qualified plumber, and it cannot guarantee a response time.
      </footer>
    </main>
  )
}