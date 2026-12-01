import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { ADMIN_WHATSAPP_NUMBER, SITE_NAME } from '../config';
import type { Language } from '../i18n';

export type View = 'home' | 'works' | 'categories' | 'jobs' | 'lounge' | 'about';
export const VIEWS: View[] = ['home', 'works', 'categories', 'jobs', 'lounge', 'about'];
/** what the bottom menu shows (About lives in the footer) */
const NAV_VIEWS: View[] = ['home', 'works', 'categories', 'jobs', 'lounge'];

const NAV: Record<Language, Record<View, string>> = {
  en: { home: 'Home', works: 'Businesses', categories: 'Categories', jobs: 'Jobs', lounge: 'Lounge', about: 'About' },
  am: { home: 'መነሻ', works: 'ንግዶች', categories: 'ምድቦች', jobs: 'ስራዎች', lounge: 'ላውንጅ', about: 'ስለ እኛ' },
};

/* ------------------------------------------------------------------ */
/* Clock                                                               */
/* ------------------------------------------------------------------ */
export function useDubaiClock() {
  const fmt = () =>
    new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Dubai' }).format(new Date());
  const [t, setT] = useState(fmt);
  useEffect(() => {
    const id = setInterval(() => setT(fmt()), 10000);
    return () => clearInterval(id);
  }, []);
  return t;
}

/* ------------------------------------------------------------------ */
/* Image preloading → progress 0..1                                    */
/* ------------------------------------------------------------------ */
export function usePreload(urls: string[]) {
  const [n, setN] = useState(0);
  useEffect(() => {
    let c = 0;
    const bump = () => {
      c++;
      setN(c);
    };
    urls.forEach((u) => {
      const img = new Image();
      img.onload = img.onerror = bump;
      img.src = u;
    });
    const safety = setTimeout(() => setN(urls.length), 7000);
    return () => clearTimeout(safety);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return urls.length ? Math.min(1, n / urls.length) : 1;
}

/* ------------------------------------------------------------------ */
/* Loader: thin line grows, giant % counter at the bottom right        */
/* ------------------------------------------------------------------ */
export function Loader({ progress, onDone }: { progress: number; onDone: () => void }) {
  const [shown, setShown] = useState(0);
  const [gone, setGone] = useState(false);
  const real = useRef(progress);
  real.current = progress;
  const doneRef = useRef(false);

  useEffect(() => {
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let raf = 0;
    let v = 0;
    const tick = () => {
      const goal = real.current * 100;
      // ease toward the real progress but never faster than ~70%/s, so the counter is readable
      v = Math.min(goal, v + (reduce ? 100 : Math.max(0.35, (goal - v) * 0.06)));
      setShown(v);
      if (v >= 100 && !doneRef.current) {
        doneRef.current = true;
        setTimeout(() => {
          setGone(true);
          onDone();
        }, 350);
      }
      if (!doneRef.current) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const pct = Math.floor(shown);
  return (
    <div
      className="fx fixed inset-0 z-[300] bg-[var(--bg)] text-[var(--ink)] overflow-hidden"
      style={{ opacity: gone ? 0 : 1, transition: 'opacity .7s ease', pointerEvents: gone ? 'none' : 'auto' }}
      role="status"
      aria-label={`Loading ${pct}%`}
    >
      <div className="absolute top-4 left-5 sm:left-8 text-[14px] font-medium">{SITE_NAME}</div>
      <div className="absolute left-0 top-[52%] h-[2px] bg-[var(--accent)] shadow-[0_0_14px_rgba(232,71,43,.8)]" style={{ width: `${shown}%` }} />
      <div className="absolute left-5 sm:left-8 top-[calc(52%+14px)] fx-hud">{pct < 100 ? 'Loading the directory' : 'Selam'}</div>
      <div
        aria-hidden="true"
        className="fx-display absolute right-[2vw] bottom-0 translate-y-[6%] flex items-end tabular-nums leading-[0.8] text-[clamp(180px,34vw,520px)]"
      >
        <span>{pct}</span>
        <span className="text-[0.42em] leading-none mb-[0.12em] ml-[0.04em] tracking-normal">%</span>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Header: tiny text, clock on the left, links on the right            */
/* ------------------------------------------------------------------ */
interface TopBarProps {
  lang: Language;
  onChangeLang: (l: Language) => void;
  go: (v: View) => void;
  onList: () => void;
  visible: boolean;
}

export function TopBar({ lang, onChangeLang, go, onList, visible }: TopBarProps) {
  const clock = useDubaiClock();
  return (
    <>
      <div
        aria-hidden="true"
        className="fixed top-0 inset-x-0 h-14 z-[140] pointer-events-none bg-[var(--bg)]/80 backdrop-blur-xl border-b border-[var(--line)]"
      />
      <header
        className="fx fixed top-0 inset-x-0 z-[150] h-14 px-5 sm:px-8 flex md:grid md:grid-cols-[1fr_auto_1fr] items-center justify-between gap-3 text-[14px] font-medium text-[var(--ink)] transition-opacity duration-700"
        style={{ opacity: visible ? 1 : 0 }}
      >
        <div className="flex items-center gap-3 sm:gap-5 min-w-0">
          <span className="hidden md:flex tabular-nums text-[13px] gap-1.5 shrink-0 text-[var(--mute)]">
            <span>{clock}</span>
            <span className="hidden sm:inline">{lang === 'am' ? 'ዱባይ' : 'Dubai'}</span>
          </span>
          <button type="button" onClick={() => go('home')} className="fx-link cursor-pointer truncate flex items-center gap-2">
            <span className="fx-dot" />
            {SITE_NAME}
          </button>
          <span className="hidden md:inline text-[var(--mute)]">{lang === 'am' ? 'የሀበሻ ማህበረሰብ ማውጫ' : 'Habesha directory'}</span>
        </div>

        <button type="button" onClick={() => go('home')} aria-label={SITE_NAME} className="hidden md:block cursor-pointer">
          <svg viewBox="0 0 24 24" className="fx-spin w-[22px] h-[22px]" fill="none" stroke="var(--accent)" strokeWidth="2" strokeLinecap="round">
            {Array.from({ length: 12 }).map((_, i) => (
              <line key={i} x1="12" y1={i % 2 ? 6.5 : 4} x2="12" y2="1.6" transform={`rotate(${i * 30} 12 12)`} />
            ))}
          </svg>
        </button>

        <div className="flex items-center justify-end gap-4 sm:gap-6">
          <div className="flex items-center gap-2" role="group" aria-label="Language">
            <button
              type="button"
              onClick={() => onChangeLang('en')}
              aria-current={lang === 'en' ? 'true' : undefined}
              className={`fx-link cursor-pointer py-2 ${lang === 'en' ? '' : 'text-[var(--mute)]'}`}
            >
              EN
            </button>
            <button
              type="button"
              onClick={() => onChangeLang('am')}
              aria-current={lang === 'am' ? 'true' : undefined}
              className={`fx-link cursor-pointer py-2 ${lang === 'am' ? '' : 'text-[var(--mute)]'}`}
            >
              አማ
            </button>
          </div>
          <button type="button" onClick={onList} className="cursor-pointer whitespace-nowrap rounded-full bg-[var(--accent)] text-[var(--ink)] px-3 py-1.5 text-[13px] hover:brightness-110 transition">
            <span className="sm:hidden">{lang === 'am' ? 'ይመዝገቡ' : 'List'}</span>
            <span className="hidden sm:inline">{lang === 'am' ? 'ንግድዎን ያስመዝግቡ' : 'List your business'}</span>
          </button>
          <a
            href={`https://wa.me/${ADMIN_WHATSAPP_NUMBER}`}
            target="_blank"
            rel="noopener noreferrer"
            className="fx-link hidden sm:inline"
          >
            WhatsApp
          </a>
        </div>
      </header>
    </>
  );
}

/* ------------------------------------------------------------------ */
/* Pill nav with a sliding highlight                                   */
/* ------------------------------------------------------------------ */
export function PillNav({ lang, view, go, visible }: { lang: Language; view: View; go: (v: View) => void; visible: boolean }) {
  const refs = useRef<Partial<Record<View, HTMLButtonElement | null>>>({});
  const [box, setBox] = useState({ x: 0, w: 0 });

  const measure = () => {
    const el = refs.current[view];
    if (el) setBox({ x: el.offsetLeft, w: el.offsetWidth });
  };
  useLayoutEffect(measure, [view, lang]);
  useEffect(() => {
    window.addEventListener('resize', measure);
    document.fonts?.ready.then(measure);
    return () => window.removeEventListener('resize', measure);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [view, lang]);

  return (
    <nav
      aria-label="Primary"
      className="fx fixed bottom-[max(12px,env(safe-area-inset-bottom))] sm:bottom-6 left-1/2 -translate-x-1/2 z-[150] transition-opacity duration-700 max-w-[calc(100vw-16px)]"
      style={{ opacity: visible ? 1 : 0, pointerEvents: visible ? 'auto' : 'none' }}
    >
      <div className="relative flex items-center rounded-full bg-[#2a2522]/75 border border-white/10 backdrop-blur-xl p-[3px] text-[13px] font-medium shadow-[0_10px_40px_-10px_rgba(0,0,0,.7)]">
        <span
          aria-hidden="true"
          className="absolute top-[3px] bottom-[3px] rounded-full bg-[var(--ink)] transition-[transform,width] duration-500 ease-[cubic-bezier(.2,.8,.2,1)]"
          style={{ transform: `translateX(${box.x}px)`, width: box.w }}
        />
        {NAV_VIEWS.map((v) => (
          <button
            key={v}
            ref={(el) => {
              refs.current[v] = el;
            }}
            type="button"
            onClick={() => go(v)}
            aria-current={view === v ? 'page' : undefined}
            className={`relative z-[1] rounded-full px-[11px] sm:px-4 py-[9px] sm:py-[7px] whitespace-nowrap cursor-pointer transition-colors duration-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white ${
              view === v ? 'text-[var(--bg)]' : 'text-white/70 hover:text-white'
            }`}
          >
            {NAV[lang][v]}
          </button>
        ))}
      </div>
    </nav>
  );
}

/* ------------------------------------------------------------------ */
/* View + page transition (fade to the page colour, swap, fade back)   */
/* ------------------------------------------------------------------ */
function viewFromHash(): View {
  const h = window.location.hash.replace('#', '').replace('/', '');
  return (VIEWS as string[]).includes(h) ? (h as View) : 'home';
}

export function useView() {
  const [view, setView] = useState<View>(viewFromHash);
  const [covering, setCovering] = useState(false);
  const busy = useRef(false);

  const swap = (v: View) => {
    setView(v);
    window.scrollTo(0, 0);
  };

  const go = (v: View) => {
    if (v === view || busy.current) return;
    busy.current = true;
    setCovering(true);
    setTimeout(() => {
      swap(v);
      window.history.pushState(null, '', v === 'home' ? window.location.pathname + window.location.search : `#${v}`);
      requestAnimationFrame(() => {
        setCovering(false);
        setTimeout(() => (busy.current = false), 450);
      });
    }, 260);
  };

  useEffect(() => {
    const onPop = () => setView(viewFromHash());
    window.addEventListener('popstate', onPop);
    window.addEventListener('hashchange', onPop);
    return () => {
      window.removeEventListener('popstate', onPop);
      window.removeEventListener('hashchange', onPop);
    };
  }, []);

  return { view, go, covering };
}

export function TransitionVeil({ covering }: { covering: boolean }) {
  return (
    <div
      aria-hidden="true"
      className="fixed inset-0 z-[200] bg-[var(--bg)] pointer-events-none"
      style={{ opacity: covering ? 1 : 0, transition: covering ? 'opacity .26s ease' : 'opacity .5s ease .05s' }}
    >
      <div
        className="absolute top-[55px] left-1/2 h-[3px] w-[40vw] -translate-x-1/2 bg-[var(--accent)] shadow-[0_0_18px_rgba(232,71,43,.9)]"
        style={{ transform: `translateX(-50%) scaleX(${covering ? 1 : 0})`, transition: 'transform .45s cubic-bezier(.2,.7,.2,1)' }}
      />
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Footer used on inner pages                                          */
/* ------------------------------------------------------------------ */
export function Footer({ lang, onList }: { lang: Language; onList: () => void }) {
  return (
    <footer className="fx px-5 sm:px-8 pt-24 pb-28 flex flex-wrap items-center justify-between gap-x-8 gap-y-2 text-[13px] text-[var(--mute)]">
      <div className="flex gap-6">
        <span>© 2026 {SITE_NAME}</span>
        <a href={`https://wa.me/${ADMIN_WHATSAPP_NUMBER}`} target="_blank" rel="noopener noreferrer" className="fx-link">
          WhatsApp
        </a>
        <a href="#about" className="fx-link">
          {lang === 'am' ? 'ስለ እኛ' : 'About'}
        </a>
      </div>
      <div className="flex gap-6">
        <button type="button" onClick={onList} className="fx-link cursor-pointer">
          {lang === 'am' ? 'ንግድዎን ያስመዝግቡ' : 'List your business'}
        </button>
        <span>{lang === 'am' ? 'ሻርጃ · ዱባይ · አቡ ዳቢ' : 'Sharjah · Dubai · Abu Dhabi'}</span>
      </div>
    </footer>
  );
}
