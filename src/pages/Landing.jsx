import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Activity, Ambulance, Hospital, Map as MapIcon, Users, HeartPulse,
  ShieldCheck, Radio, ArrowRight, CircleCheck, TriangleAlert, CircleX, Phone,
} from 'lucide-react';

const STATS = [
  { to: 60, suffix: ' min', label: 'The golden hour after serious trauma' },
  { to: 5, suffix: '', label: 'Connected views: dispatch, ambulance, hospital, map, family' },
  { to: 3, suffix: '', label: 'Checks before a match: clinical fit, fresh data, ETA' },
  { to: 1, suffix: '', label: 'Shared live picture for everyone involved' },
];

const STEPS = [
  { icon: Radio, title: 'Register the emergency', text: 'Dispatch logs the location, the type of emergency and what the patient needs.' },
  { icon: ShieldCheck, title: 'Match the right hospital', text: 'Hospitals are checked for ICU beds, specialists and equipment, then ranked by fresh data and ETA.' },
  { icon: Hospital, title: 'Pre-alert and accept', text: 'The chosen hospital gets the request, accepts or declines, and its team starts preparing.' },
  { icon: MapIcon, title: 'Track it together', text: 'Crew, hospital and family follow the same live route until arrival.' },
];

const FEATURES = [
  { icon: Activity, title: 'Dispatch', text: 'Log emergencies and watch every active case in one place.', to: '/app' },
  { icon: Ambulance, title: 'Ambulance', text: 'Ranked, explained hospital picks for the crew on the move.', to: '/app/ambulance' },
  { icon: Hospital, title: 'Hospital', text: 'Update beds and specialists, and accept incoming requests.', to: '/app/hospital' },
  { icon: MapIcon, title: 'Live Map', text: 'Ambulances, hospitals and routes on one shared map.', to: '/app/map' },
  { icon: Users, title: 'Family', text: 'Simple updates so loved ones know where the patient is going.', to: '/app/family' },
];

const MATCHES = [
  { name: 'Vashi Cardiac & Critical Care', meta: 'ICU beds free · Cardiologist on duty', status: 'ok', label: 'Best match', icon: CircleCheck },
  { name: 'Belapur Lifeline Hospital', meta: 'No live availability data', status: 'verify', label: 'Call to verify', icon: TriangleAlert },
  { name: 'Kharghar Valley Hospital', meta: 'ICU free · No cardiologist', status: 'no', label: 'Not eligible', icon: CircleX },
];

const ROUTE = 'M50 245 C 120 240, 120 160, 200 150 S 300 80, 345 60';

/* Adds the "in" class to every .reveal element when it scrolls into view */
function useReveal() {
  useEffect(() => {
    const io = new IntersectionObserver((entries) => {
      entries.forEach((e) => {
        if (e.isIntersecting) {
          e.target.classList.add('in');
          io.unobserve(e.target);
        }
      });
    }, { threshold: 0.15 });
    document.querySelectorAll('.reveal').forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, []);
}

function Counter({ to }) {
  const ref = useRef(null);
  const [val, setVal] = useState(0);

  useEffect(() => {
    let raf;
    const io = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      io.disconnect();
      const start = performance.now();
      const tick = (now) => {
        const p = Math.min((now - start) / 1400, 1);
        setVal(Math.round(to * (1 - Math.pow(1 - p, 3))));
        if (p < 1) raf = requestAnimationFrame(tick);
      };
      raf = requestAnimationFrame(tick);
    });
    io.observe(ref.current);
    return () => { io.disconnect(); cancelAnimationFrame(raf); };
  }, [to]);

  return <span ref={ref}>{val}</span>;
}

function Nav() {
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 20);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  return (
    <header className={`lp-nav ${scrolled ? 'scrolled' : ''}`}>
      <a href="#top" className="lp-brand">
        <span className="lp-brand-mark"><HeartPulse size={18} /></span>
        LIFEGRID
      </a>
      <nav className="lp-links">
        <a href="#how">How it works</a>
        <a href="#match">Matching</a>
        <a href="#features">Features</a>
      </nav>
      <Link to="/app" className="lp-btn lp-btn-small">Launch app</Link>
    </header>
  );
}

function HeroMap() {
  return (
    <div className="lp-map" aria-hidden="true">
      <div className="lp-map-head">
        <span>Live grid · demo</span>
        <span className="lp-eta">En route</span>
      </div>
      <svg viewBox="0 0 400 290">
        <defs>
          <pattern id="lp-grid" width="25" height="25" patternUnits="userSpaceOnUse">
            <path d="M25 0 H0 V25" className="lp-grid-line" />
          </pattern>
        </defs>
        <rect width="400" height="290" fill="url(#lp-grid)" />

        <path d={ROUTE} className="lp-route-bg" />
        <path d={ROUTE} className="lp-route" />

        <g transform="translate(345 60)">
          <circle r="16" className="lp-pin-ring ok" />
          <circle r="7" className="lp-pin ok" />
          <text x="-40" y="-22" className="lp-map-label">Cardiac care</text>
        </g>
        <g transform="translate(90 70)">
          <circle r="16" className="lp-pin-ring verify" />
          <circle r="7" className="lp-pin verify" />
          <text x="-20" y="-22" className="lp-map-label">No data</text>
        </g>
        <g transform="translate(310 220)">
          <circle r="7" className="lp-pin no" />
          <text x="-60" y="26" className="lp-map-label">No specialist</text>
        </g>

        <g>
          <animateMotion dur="7s" repeatCount="indefinite" path={ROUTE} />
          <circle r="14" className="lp-amb-ring" />
          <circle r="8" className="lp-amb" />
        </g>
      </svg>
      <div className="lp-map-legend">
        <span><i className="ok" />Ready</span>
        <span><i className="verify" />Verify</span>
        <span><i className="no" />Not eligible</span>
      </div>
    </div>
  );
}

function FeatureCard({ icon: Icon, title, text, to, i }) {
  const onMove = (e) => {
    const r = e.currentTarget.getBoundingClientRect();
    e.currentTarget.style.setProperty('--x', `${e.clientX - r.left}px`);
    e.currentTarget.style.setProperty('--y', `${e.clientY - r.top}px`);
  };

  return (
    <Link to={to} className="lp-card reveal" style={{ '--d': `${i * 0.1}s` }} onMouseMove={onMove}>
      <div className="lp-card-icon"><Icon size={22} /></div>
      <h3>{title}</h3>
      <p>{text}</p>
      <span className="lp-card-link">Open <ArrowRight size={16} /></span>
    </Link>
  );
}

export default function Landing() {
  useReveal();

  return (
    <div className="lp">
      <Nav />

      {/* HERO */}
      <section className="lp-hero" id="top">
        <div className="lp-blob lp-blob-1" />
        <div className="lp-blob lp-blob-2" />

        <div className="lp-hero-text">
          <span className="lp-badge"><span className="lp-live-dot" /> Emergency coordination, live</span>
          <h1>Every minute finds the <span className="lp-gradient">right hospital.</span></h1>
          <p>
            LifeGrid connects dispatch, ambulances, hospitals and families on one live grid,
            so every patient goes to a hospital that is actually ready for them.
          </p>
          <div className="lp-actions">
            <Link to="/app" className="lp-btn lp-btn-primary">Open the dashboard <ArrowRight size={18} /></Link>
            <a href="#how" className="lp-btn lp-btn-ghost">See how it works</a>
          </div>
          <svg className="lp-ecg" viewBox="0 0 600 60" preserveAspectRatio="none" aria-hidden="true">
            <path d="M0 30 H180 L195 30 L205 8 L218 52 L230 20 L240 30 H380 L395 30 L405 8 L418 52 L430 20 L440 30 H600" />
          </svg>
        </div>

        <HeroMap />
      </section>

      {/* STATS */}
      <section className="lp-stats">
        {STATS.map((s, i) => (
          <div className="lp-stat reveal" key={s.label} style={{ '--d': `${i * 0.1}s` }}>
            <div className="lp-stat-num"><Counter to={s.to} /><em>{s.suffix}</em></div>
            <p>{s.label}</p>
          </div>
        ))}
      </section>

      {/* HOW IT WORKS */}
      <section className="lp-section" id="how">
        <h2 className="lp-title reveal">How it works</h2>
        <p className="lp-sub reveal">From the first call to the hospital door, everyone sees the same picture.</p>
        <div className="lp-steps reveal">
          {STEPS.map(({ icon: Icon, title, text }, i) => (
            <div className="lp-step" key={title} style={{ '--i': i }}>
              <div className="lp-step-icon"><Icon size={22} /><span>{i + 1}</span></div>
              <h3>{title}</h3>
              <p>{text}</p>
            </div>
          ))}
        </div>
      </section>

      {/* MATCHING */}
      <section className="lp-section lp-match-wrap" id="match">
        <div className="reveal">
          <h2 className="lp-title">Not just the nearest. <span className="lp-gradient">The ready one.</span></h2>
          <p className="lp-sub">
            The closest hospital isn't always the right one. LifeGrid checks what the patient needs,
            skips hospitals that can't provide it, and flags any hospital whose data can't be trusted,
            with a reason anyone can read.
          </p>
        </div>

        <div className="lp-match reveal">
          <div className="lp-scan" />
          <div className="lp-match-head"><HeartPulse size={18} /> Suspected cardiac emergency</div>
          {MATCHES.map((m, i) => (
            <div key={m.name} className={`lp-match-row ${m.status}`} style={{ '--i': i }}>
              <m.icon size={20} />
              <div>
                <strong>{m.name}</strong>
                <small>{m.meta}</small>
              </div>
              <span className="lp-tag">{m.label}</span>
            </div>
          ))}
          <p className="lp-demo-note">Fictional demo data</p>
        </div>
      </section>

      {/* FEATURES */}
      <section className="lp-section" id="features">
        <h2 className="lp-title reveal">One grid, five views</h2>
        <p className="lp-sub reveal">Each person in the chain gets the screen they need.</p>
        <div className="lp-features">
          {FEATURES.map((f, i) => <FeatureCard key={f.title} {...f} i={i} />)}
        </div>
      </section>

      {/* CTA */}
      <section className="lp-cta reveal">
        <h2>See LifeGrid in action</h2>
        <p>Run the demo scenario and follow an emergency from dispatch to arrival.</p>
        <Link to="/app" className="lp-btn lp-btn-primary">Launch the demo <ArrowRight size={18} /></Link>
      </section>

      <footer className="lp-footer">
        <span>© {new Date().getFullYear()} LifeGrid · Prototype</span>
        <span className="lp-footer-note">
          <Phone size={16} /> Demo only, with fictional hospital data. In a real emergency in India, call 112 or 108.
        </span>
      </footer>
    </div>
  );
}