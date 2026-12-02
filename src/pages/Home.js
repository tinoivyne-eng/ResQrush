// Placeholder wording only. The final text will come from the reviewed
// safety_guidance table (Step 7) and must be checked before launch.
const FALLBACK_TIPS = [
  'If water is near sockets, switches, or electrical equipment, keep away and do not touch them.',
  'If you can reach it safely, turn off the main water supply.',
  'Move valuables and electronics away from the water.',
]

function Mark() {
  return (
    <svg width="26" height="26" viewBox="0 0 24 24" aria-hidden="true">
      <path d="M12 2.5c3.2 4.3 6 7.4 6 11a6 6 0 1 1-12 0c0-3.6 2.8-6.7 6-11z" fill="#1B5CFF" />
      <path d="M9.3 14.2a2.8 2.8 0 0 0 2.2 2.6" stroke="#fff" strokeWidth="1.6" strokeLinecap="round" fill="none" />
    </svg>
  )
}

const glass =
  'rounded-[22px] border border-white/70 bg-white/60 p-6 backdrop-blur-md ' +
  'shadow-[0_18px_50px_-22px_rgba(27,92,255,0.4)]'

export default function Home({
  onReport = () => {},
  onLogin = () => {},
  onSignup = () => {},
  signedIn = false,
}) {
  return (
    <main className="mx-auto max-w-5xl px-5 pb-20 pt-6 sm:px-8">
      <header className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Mark />
          <span className="font-display text-xl font-semibold tracking-tight">ResQrush</span>
        </div>

        {signedIn ? (
          <button
            onClick={onReport}
            className="rounded-full bg-volt px-5 py-2 text-sm font-semibold text-white transition hover:brightness-110"
          >
            Open app
          </button>
        ) : (
          <div className="flex items-center gap-2">
            <button
              onClick={onLogin}
              className="rounded-full border border-line bg-white/70 px-5 py-2 text-sm font-semibold backdrop-blur transition hover:bg-white"
            >
              Log in
            </button>
            <button
              onClick={onSignup}
              className="rounded-full bg-volt px-5 py-2 text-sm font-semibold text-white transition hover:brightness-110"
            >
              Sign up
            </button>
          </div>
        )}
      </header>

      <section className="grid items-center gap-12 py-14 md:grid-cols-[1.1fr_0.9fr] md:py-24">
        <div>
          <h1 className="font-display text-4xl font-semibold leading-[1.08] tracking-tight sm:text-5xl">
            Water where it shouldn't be? Get a verified plumber moving.
          </h1>
          <p className="mt-5 max-w-md text-lg leading-relaxed text-mist">
            Tell us what happened and where. You'll see what to do right now
            and which plumbers can help. We cover burst pipes, leaking pipes,
            and blocked drains.
          </p>
        </div>

        <div className="relative mx-auto grid h-72 w-72 place-items-center">
          {[0, 1.2, 2.4].map((d) => (
            <span
              key={d}
              aria-hidden="true"
              className="absolute h-44 w-44 rounded-full border-2 border-alarm/50 motion-safe:animate-sonar"
              style={{ animationDelay: `${d}s` }}
            />
          ))}
          <button
            onClick={onReport}
            className="relative h-44 w-44 rounded-full bg-alarm px-6 font-display text-xl font-semibold leading-tight text-white shadow-[0_20px_40px_-12px_rgba(216,58,30,0.65)] transition active:scale-95"
          >
            Report an emergency
          </button>
        </div>
      </section>

      <section className="grid gap-6 md:grid-cols-2">
        <div className={glass}>
          <h2 className="text-lg font-semibold">While you wait</h2>
          <ul className="mt-3 space-y-3 text-[15px] leading-relaxed">
            {FALLBACK_TIPS.map((t) => (
              <li key={t} className="border-l-2 border-volt pl-3">{t}</li>
            ))}
          </ul>
        </div>

        <div className={glass}>
          <h2 className="text-lg font-semibold">Verified plumbers near you</h2>
          <p className="mt-3 text-[15px] leading-relaxed text-mist">
            No verified plumbers are listed for your area yet. Set your
            location and we'll show the nearest ones as they join.
          </p>
          <button
            onClick={onReport}
            className="mt-4 rounded-full bg-volt px-5 py-2.5 text-sm font-semibold text-white transition hover:brightness-110"
          >
            Set my location
          </button>
        </div>
      </section>
    </main>
  )
}