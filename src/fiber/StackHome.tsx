import { useEffect, useMemo, useRef, useState } from 'react';
import { BUSINESSES } from '../data/businesses';
import { CATEGORY_LABELS, type Language } from '../i18n';
import { clamp, easeOut, prefersReducedMotion, Scramble } from './fx';

/*
  The photo corridor. Scrolling the page pulls you down it (works the same with
  a finger on a phone, a trackpad, or a mouse wheel). It also drifts slowly on its
  own. Hover dims every other photo; tap or click opens that business.
  Pure CSS 3D transforms, so photos stay sharp.
*/

export interface Card {
  url: string;
  title: string;
  business: string;
  businessAm?: string;
  businessId: string;
  category: keyof (typeof CATEGORY_LABELS)['en'];
}

const ROT = 55;
const REPEAT = 2;

export function useStackCards(): Card[] {
  return useMemo(() => {
    const per = BUSINESSES.map((b) => {
      const list: Card[] = [];
      const seen = new Set<string>();
      const add = (url: string, title: string) => {
        if (url && !seen.has(url)) {
          seen.add(url);
          list.push({ url, title, business: b.name, businessAm: b.nameAm, businessId: b.id, category: b.category });
        }
      };
      add(b.coverImage, b.name);
      b.menuItems.forEach((m) => add(m.image, m.name));
      return list;
    });
    const base: Card[] = [];
    for (let r = 0; r < 6; r++) per.forEach((l) => l[r] && base.push(l[r]));
    const all: Card[] = [];
    for (let k = 0; k < REPEAT; k++) {
      const shift = (k * 5) % base.length;
      all.push(...base.slice(shift), ...base.slice(0, shift));
    }
    return all;
  }, []);
}

const COPY = {
  en: { label: 'Inside the directory', open: 'Open profile', hint: 'Keep scrolling, tap any photo' },
  am: { label: 'በማውጫው ውስጥ', open: 'ገጹን ክፈት', hint: 'ይሸብልሉ፣ ማንኛውንም ፎቶ ይንኩ' },
};

interface Props {
  lang: Language;
  cards: Card[];
  onOpenBusinessId: (id: string) => void;
}

export function Corridor({ lang, cards, onOpenBusinessId }: Props) {
  const sectionRef = useRef<HTMLElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const cardRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const [hover, setHover] = useState<number | null>(null);
  const [front, setFront] = useState(0);
  const hoverRef = useRef<number | null>(null);
  hoverRef.current = hover;
  const N = cards.length;
  const unique = useMemo(() => new Set(cards.map((c) => c.url)).size, [cards]);

  useEffect(() => {
    const stage = stageRef.current!;
    const section = sectionRef.current!;
    const reduce = prefersReducedMotion();
    let raf = 0;
    let last = performance.now();
    let drift = 0;
    let cur = 0;
    let enterT0: number | null = null;
    let frontIdx = -1;

    const tick = (now: number) => {
      raf = requestAnimationFrame(tick);
      const dt = Math.min(64, now - last);
      last = now;
      const sr = section.getBoundingClientRect();
      const vh = window.innerHeight;
      if (sr.bottom < -50 || sr.top > vh + 50) return; // offscreen: do nothing

      if (enterT0 === null && sr.top < vh * 0.6) enterT0 = now;
      const ent = reduce ? 1 : enterT0 === null ? 0 : clamp((now - enterT0) / 1800, 0, 1);
      const enterOffset = reduce ? 0 : 12 * (1 - easeOut(ent));

      const p = clamp(-sr.top / Math.max(1, sr.height - vh), 0, 1);
      if (!reduce && hoverRef.current === null) drift += dt * 0.00012;
      const target = p * 14 + drift;
      cur += (target - cur) * (reduce ? 1 : 1 - Math.pow(0.002, dt / 1000));
      const c = cur - enterOffset;

      const w = stage.clientWidth;
      const h = stage.clientHeight;
      const small = w < 720;
      const ky = small ? (h / 867) * 0.95 : h / 867;
      const kx = small ? (w / 1500) * 1.75 : ky;
      const D = 1000 * ky;
      const ox = w - 136 * kx + (small ? w * 0.1 : 0);
      const oy = -116 * ky;
      const ch = 630 * ky;
      const cw = ch * (small ? 0.62 : 0.8);
      stage.style.perspective = `${D}px`;
      stage.style.perspectiveOrigin = `${ox}px ${oy}px`;

      let best = 1e9,
        bestI = 0;
      for (let i = 0; i < N; i++) {
        const el = cardRefs.current[i];
        if (!el) continue;
        let t = (((i - c) % N) + N) % N;
        if (t > N - 3) t -= N;
        const X = ox + (259 - 1364 + 72.2 * t) * kx;
        const Y = oy + (249 + 116) * ky + (small ? h * 0.12 : 0);
        const Z = (102 - 45.7 * t) * ky;
        const leaving = t < -0.4 ? clamp((-t - 0.4) / 1.4, 0, 1) : 0;
        const arriving = t > 17 ? clamp(1 - (t - 17) / 4, 0, 1) : 1;
        const op = (1 - leaving) * arriving * clamp(ent * 1.6 - t * 0.02, 0, 1);
        el.style.width = `${cw}px`;
        el.style.height = `${ch}px`;
        el.style.transform = `translate3d(${X}px, ${Y}px, ${Z}px) rotateY(${ROT}deg)`;
        el.style.opacity = String(op);
        el.style.pointerEvents = leaving > 0.3 || op < 0.2 ? 'none' : 'auto';
        el.style.setProperty('--haze', String(clamp((t - 6) / 24, 0, 0.3)));
        const d = Math.abs(t - 0.6);
        if (d < best) {
          best = d;
          bestI = i;
        }
      }
      if (bestI !== frontIdx) {
        frontIdx = bestI;
        setFront(bestI);
      }
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [N]);

  const shown = cards[hover ?? front];
  const name = shown ? (lang === 'am' && shown.businessAm ? shown.businessAm : shown.business) : '';

  return (
    <section ref={sectionRef} className="relative h-[300vh] lg:h-[340vh] bg-[var(--bg)]" aria-label={COPY[lang].label}>
      <div className="sticky top-0 h-[100svh] overflow-hidden">
        <div className="absolute top-[68px] inset-x-5 sm:inset-x-8 z-[20] flex justify-between fx-hud pointer-events-none">
          <span className="flex items-center gap-2">
            <span className="fx-dot" /> {COPY[lang].label}
          </span>
          <span className="tabular-nums">
            {String(((hover ?? front) % unique) + 1).padStart(2, '0')} / {String(unique).padStart(2, '0')}
          </span>
        </div>

        <div ref={stageRef} data-hover={hover !== null ? '' : undefined} className="fx-stack absolute inset-0">
          <div className="absolute inset-0 pointer-events-none" style={{ transformStyle: 'preserve-3d' }}>
            {cards.map((p, i) => (
              <button
                key={`${p.url}-${i}`}
                ref={(el) => {
                  cardRefs.current[i] = el;
                }}
                type="button"
                data-h={hover === i ? '' : undefined}
                onClick={() => onOpenBusinessId(p.businessId)}
                onMouseEnter={() => setHover(i)}
                onMouseLeave={() => setHover(null)}
                onFocus={() => setHover(i)}
                onBlur={() => setHover(null)}
                aria-label={`${p.business}: ${p.title}`}
                className="fx-card absolute left-0 top-0 overflow-hidden bg-[var(--bg2)] cursor-pointer focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[var(--accent)]"
                style={{ transformOrigin: '0 0', backfaceVisibility: 'hidden', willChange: 'transform, opacity' }}
              >
                <img src={p.url} alt="" draggable={false} loading="lazy" className="w-full h-full object-cover select-none" />
                <span className="absolute inset-0 bg-[var(--bg)]" style={{ opacity: 'var(--haze, 0)' }} aria-hidden="true" />
                <span className="fx-dim absolute inset-0 bg-black" aria-hidden="true" />
              </button>
            ))}
          </div>
        </div>

        {/* caption: follows the front photo, or the hovered one */}
        {shown && (
          <div className="absolute left-5 sm:left-8 bottom-24 z-[20] max-w-[min(86vw,720px)]">
            <div className="absolute -inset-x-8 -inset-y-10 -z-10 bg-[radial-gradient(closest-side,rgba(17,15,13,.85),transparent)] pointer-events-none" />
            <div className="fx-hud">{CATEGORY_LABELS[lang][shown.category]}</div>
            <Scramble key={name} text={name} run className="fx-display block text-[clamp(34px,4.6vw,64px)] mt-1 line-clamp-2" />
            <button
              type="button"
              onClick={() => onOpenBusinessId(shown.businessId)}
              className="mt-3 inline-flex items-center gap-2 text-[14px] font-medium text-[var(--ink)] border border-[var(--line)] hover:border-[var(--accent)] hover:text-[var(--accent)] rounded-full px-4 py-2 transition-colors cursor-pointer bg-[var(--bg)]/60 backdrop-blur"
            >
              {COPY[lang].open}
            </button>
          </div>
        )}
        <div className="hidden sm:block absolute right-8 bottom-24 z-[20] fx-hud">{COPY[lang].hint}</div>
      </div>
    </section>
  );
}
