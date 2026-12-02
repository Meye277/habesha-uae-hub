import { useEffect, useMemo, useRef, useState } from 'react';
import { BUSINESSES } from '../data/businesses';
import { CATEGORY_LABELS, type Language } from '../i18n';
import { clamp, prefersReducedMotion } from './fx';

/*
  The showcase. One big card per business, centred, with the next card peeking below.
  Scroll the page (or drag, or press the up and down arrow keys) and the cards glide
  one by one. The title swaps with a blur, and each card spills a glow taken from its
  own photo. Only plain 2D transforms are used, so it looks the same in Safari,
  iPhone, Samsung and desktop Chrome.
*/

export interface Card {
  url: string;
  title: string;
  business: string;
  businessAm?: string;
  businessId: string;
  category: keyof (typeof CATEGORY_LABELS)['en'];
}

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
  en: { label: 'Inside the directory', open: 'Open profile', hint: 'Scroll, drag or use', area: 'Sample listing' },
  am: { label: 'በማውጫው ውስጥ', open: 'ገጹን ክፈት', hint: 'ይሸብልሉ፣ ይጎትቱ ወይም ይጠቀሙ', area: 'ናሙና' },
};

interface Props {
  lang: Language;
  cards: Card[];
  onOpenBusinessId: (id: string) => void;
}

const PER = 0.85; // how many screen heights of scrolling each business gets

/* average colour of the bottom of a photo, pushed to a vivid glow */
function useGlow(urls: string[]): string[] {
  const [glow, setGlow] = useState<string[]>(() => urls.map(() => '232, 71, 43'));
  useEffect(() => {
    let dead = false;
    urls.forEach((u, i) => {
      const img = new Image();
      img.decoding = 'async';
      img.onload = () => {
        try {
          const c = document.createElement('canvas');
          c.width = 24;
          c.height = 24;
          const x = c.getContext('2d');
          if (!x) return;
          x.drawImage(img, 0, img.naturalHeight * 0.55, img.naturalWidth, img.naturalHeight * 0.45, 0, 0, 24, 24);
          const d = x.getImageData(0, 0, 24, 24).data;
          let r = 0,
            g = 0,
            b = 0,
            n = 0;
          for (let k = 0; k < d.length; k += 4) {
            const mx = Math.max(d[k], d[k + 1], d[k + 2]);
            const mn = Math.min(d[k], d[k + 1], d[k + 2]);
            const w = 0.2 + (mx - mn) / 255; // colourful pixels count more
            r += d[k] * w;
            g += d[k + 1] * w;
            b += d[k + 2] * w;
            n += w;
          }
          r /= n;
          g /= n;
          b /= n;
          // keep the photo's hue, but make it vivid and bright so it reads as light
          const mx = Math.max(r, g, b),
            mn = Math.min(r, g, b);
          let hue = 0;
          if (mx !== mn) {
            const dd = mx - mn;
            hue = mx === r ? ((g - b) / dd) % 6 : mx === g ? (b - r) / dd + 2 : (r - g) / dd + 4;
            hue *= 60;
            if (hue < 0) hue += 360;
          } else hue = 18;
          const sat = 0.95,
            lig = 0.56;
          const cc = (1 - Math.abs(2 * lig - 1)) * sat;
          const xx = cc * (1 - Math.abs(((hue / 60) % 2) - 1));
          const mm = lig - cc / 2;
          const [r1, g1, b1] = hue < 60 ? [cc, xx, 0] : hue < 120 ? [xx, cc, 0] : hue < 180 ? [0, cc, xx] : hue < 240 ? [0, xx, cc] : hue < 300 ? [xx, 0, cc] : [cc, 0, xx];
          const rgb = [r1, g1, b1].map((v) => Math.round((v + mm) * 255));
          if (!dead)
            setGlow((old) => {
              const nx = old.slice();
              nx[i] = rgb.join(', ');
              return nx;
            });
        } catch {
          /* image not readable: keep the default glow */
        }
      };
      img.src = u;
    });
    return () => {
      dead = true;
    };
  }, [urls.join('|')]); // eslint-disable-line react-hooks/exhaustive-deps
  return glow;
}

export function Corridor({ lang, onOpenBusinessId }: Props) {
  const sectionRef = useRef<HTMLElement>(null);
  const cardRefs = useRef<(HTMLDivElement | null)[]>([]);
  const imgRefs = useRef<(HTMLDivElement | null)[]>([]);
  const [active, setActive] = useState(0);
  const [dims, setDims] = useState({ vw: 1280, vh: 800 });
  const slides = useMemo(() => BUSINESSES.filter((b) => b.coverImage), []);
  const S = slides.length;
  const glow = useGlow(useMemo(() => slides.map((b) => b.coverImage), [slides]));
  const activeRef = useRef(0);
  const L = useRef({ top: 0, ch: 0, pitch: 0, phone: false });

  useEffect(() => {
    const on = () => setDims({ vw: window.innerWidth, vh: window.innerHeight });
    on();
    window.addEventListener('resize', on);
    return () => window.removeEventListener('resize', on);
  }, []);

  const phone = dims.vw < 900;
  const geo = useMemo(() => {
    const { vw, vh } = dims;
    const cw = phone ? vw * 0.86 : vw * 0.375;
    const ch = phone ? Math.min(vh * 0.46, cw * 1.08) : Math.min(vh * 0.6, cw * 1.1);
    const left = phone ? vw * 0.07 : vw * 0.312;
    const top = phone ? vh * 0.3 : vh * 0.275;
    return { cw, ch, left, top, pitch: ch + (phone ? 24 : 48) };
  }, [dims, phone]);
  L.current = { top: geo.top, ch: geo.ch, pitch: geo.pitch, phone };

  const goTo = (i: number) => {
    const sec = sectionRef.current;
    if (!sec) return;
    const base = sec.getBoundingClientRect().top + window.scrollY;
    window.scrollTo({ top: base + clamp(i, 0, S - 1) * PER * window.innerHeight, behavior: 'smooth' });
  };

  useEffect(() => {
    const section = sectionRef.current!;
    const reduce = prefersReducedMotion();
    let raf = 0;
    let last = performance.now();
    let cur = 0;
    let dragging = false;
    let dragY = 0;
    let moved = 0;

    const onDown = (e: PointerEvent) => {
      if (e.pointerType === 'touch') return; // touch scrolls the page, which drives the cards
      dragging = true;
      moved = 0;
      dragY = e.clientY;
    };
    const onMove = (e: PointerEvent) => {
      if (!dragging) return;
      const dy = e.clientY - dragY;
      dragY = e.clientY;
      moved += Math.abs(dy);
      // dragging one card height moves one business
      window.scrollBy({ top: (-dy * (PER * window.innerHeight)) / L.current.pitch, behavior: 'instant' as ScrollBehavior });
    };
    const onUp = () => {
      dragging = false;
    };
    const onClickCapture = (e: MouseEvent) => {
      if (moved > 6) {
        e.stopPropagation();
        e.preventDefault();
        moved = 0;
      }
    };
    const onKey = (e: KeyboardEvent) => {
      const r = section.getBoundingClientRect();
      if (r.top > window.innerHeight * 0.4 || r.bottom < window.innerHeight * 0.6) return;
      if ((e.target as HTMLElement)?.closest?.('input,textarea,select,[contenteditable]')) return;
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        e.preventDefault();
        goTo(activeRef.current + (e.key === 'ArrowDown' ? 1 : -1));
      }
    };
    section.addEventListener('pointerdown', onDown);
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onUp);
    section.addEventListener('click', onClickCapture, true);
    window.addEventListener('keydown', onKey);

    const tick = (now: number) => {
      raf = requestAnimationFrame(tick);
      const dt = Math.min(64, now - last);
      last = now;
      const sr = section.getBoundingClientRect();
      const vh = window.innerHeight;
      if (sr.bottom < -50 || sr.top > vh + 50) return;

      const p = clamp(-sr.top / Math.max(1, sr.height - vh), 0, 1);
      const pos = p * (S - 1);
      // each card dwells on its own, then glides to the next during the middle of the scroll
      const fl = Math.min(S - 1, Math.floor(pos));
      const fr = pos - fl;
      const st = clamp((fr - 0.28) / 0.44, 0, 1);
      const eased = fl + st * st * (3 - 2 * st);
      cur += (eased - cur) * (reduce ? 1 : 1 - Math.pow(0.0004, dt / 1000));

      const { top, ch, pitch, phone: ph } = L.current;
      for (let i = 0; i < S; i++) {
        const el = cardRefs.current[i];
        if (!el) continue;
        const d = i - cur;
        const ad = Math.min(1.4, Math.abs(d));
        if (d < -1.6 || d > 2.4) {
          if (el.style.visibility !== 'hidden') el.style.visibility = 'hidden';
          continue;
        }
        el.style.visibility = 'visible';
        const y = top + d * pitch;
        const sc = 1 - 0.05 * Math.min(1, ad);
        el.style.transform = `translate3d(0, ${y.toFixed(1)}px, 0) scale(${sc.toFixed(4)})`;
        el.style.opacity = String(clamp(1 - 0.5 * Math.min(1, ad) - (d < -1 ? (-1 - d) * 1.4 : 0) - (ph && d < 0 ? 0.3 * Math.min(1, -d) : 0), 0, 1).toFixed(3));
        el.style.zIndex = String(10 + i);
        el.style.height = `${ch}px`;
        const im = imgRefs.current[i];
        if (im) im.style.transform = `translateY(${(-d * 7).toFixed(2)}%) scale(1.14)`;
      }
      const a = clamp(Math.round(cur), 0, S - 1);
      if (a !== activeRef.current) {
        activeRef.current = a;
        setActive(a);
      }
    };
    raf = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(raf);
      section.removeEventListener('pointerdown', onDown);
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onUp);
      section.removeEventListener('click', onClickCapture, true);
      window.removeEventListener('keydown', onKey);
    };
  }, [S]); // eslint-disable-line react-hooks/exhaustive-deps

  const b = slides[active];
  if (!b) return null;
  const name = lang === 'am' && b.nameAm ? b.nameAm : b.name;
  const desc = lang === 'am' && b.descriptionAm ? b.descriptionAm : b.description;
  const place = lang === 'am' && b.areaAm ? b.areaAm : b.area;
  const nameSize = phone ? (name.length > 26 ? 'text-[30px]' : 'text-[40px]') : name.length > 30 ? 'text-[clamp(22px,2.3vw,40px)]' : name.length > 18 ? 'text-[clamp(26px,3vw,50px)]' : 'text-[clamp(32px,4.2vw,72px)]';

  return (
    <section ref={sectionRef} className="relative bg-[var(--bg)]" style={{ height: `${100 + (S - 1) * PER * 100}svh` }} aria-label={COPY[lang].label}>
      <div className="sticky top-0 h-[100svh] overflow-hidden select-none fx-show">
        {/* the cards */}
        <div className="absolute inset-0" style={{ left: geo.left, width: geo.cw, right: 'auto' }}>
          {slides.map((s, i) => (
            <div
              key={s.id}
              ref={(el) => {
                cardRefs.current[i] = el;
              }}
              className="fx-slide absolute left-0 top-0 w-full"
              style={{ visibility: 'hidden', ['--glow' as string]: glow[i] }}
            >
              <div className="fx-slide-glow" aria-hidden="true" />
              <button
                type="button"
                onClick={() => (i === active ? onOpenBusinessId(s.id) : goTo(i))}
                aria-label={i === active ? `${s.name}: ${COPY[lang].open}` : s.name}
                className="fx-slide-card absolute inset-0 overflow-hidden cursor-pointer focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[var(--accent)]"
              >
                <div
                  ref={(el) => {
                    imgRefs.current[i] = el;
                  }}
                  className="absolute inset-0 bg-cover bg-center will-change-transform"
                  style={{ backgroundImage: `url(${s.coverImage})` }}
                />
                <span className="fx-slide-lip absolute inset-x-0 bottom-0 h-[42%] pointer-events-none" aria-hidden="true" />
                {phone && i === active && (
                  <span className="absolute inset-x-0 bottom-0 p-4 pt-16 text-left bg-gradient-to-t from-black/85 to-transparent">
                    <span className="block text-[14px] leading-snug text-white/90 line-clamp-2">{desc}</span>
                    <span className="mt-2 inline-flex items-center gap-1.5 text-[12px] tracking-wide text-white">
                      {COPY[lang].open} <span className="text-[var(--accent)]">↗</span>
                    </span>
                  </span>
                )}
              </button>
            </div>
          ))}
        </div>

        {/* top edge: cards slide away under the nav */}
        <div className={`pointer-events-none absolute inset-x-0 top-0 z-[30] ${phone ? 'h-[27%]' : 'h-[15%]'} bg-gradient-to-b from-[var(--bg)] via-[var(--bg)]/70 to-transparent`} />

        {/* left: title, counter, place */}
        <div className="absolute z-[40] pointer-events-none" style={{ left: phone ? '7%' : '5%', top: phone ? '13%' : geo.top, width: phone ? '86%' : '28%' }}>
          <h2 key={`${b.id}-${lang}`} className={`fx-heavy fx-blurin ${nameSize} line-clamp-3`}>
            {name}
          </h2>
          <div key={`c-${b.id}`} className="fx-blurin mt-4 fx-hud tabular-nums">
            {String(active + 1).padStart(2, '0')} / {String(S).padStart(2, '0')}
          </div>
        </div>
        {!phone && (
          <div className="absolute z-[40] left-[5%] bottom-[16%] fx-hud uppercase tracking-[.08em] pointer-events-none">
            <span key={`p-${b.id}`} className="fx-blurin block">
              {CATEGORY_LABELS[lang][b.category]} · {place}
            </span>
          </div>
        )}

        {/* right: hint, ticks, description */}
        {!phone && (
          <div className="absolute z-[40]" style={{ left: '71.5%', top: geo.top, width: '22%' }}>
            <div className="fx-hud flex items-center gap-1.5">
              {COPY[lang].hint} <span className="text-[var(--ink)]">↑ ↓</span>
            </div>
            <div className="mt-6 flex flex-col gap-[14px]" role="tablist" aria-label={COPY[lang].label}>
              {slides.map((s, i) => (
                <button
                  key={s.id}
                  type="button"
                  role="tab"
                  aria-selected={i === active}
                  aria-label={s.name}
                  onClick={() => goTo(i)}
                  className="group h-3 flex items-center cursor-pointer"
                >
                  <span className={`block h-px transition-all duration-500 ${i === active ? 'w-14 bg-white' : 'w-6 bg-white/30 group-hover:bg-white/70'}`} />
                </button>
              ))}
            </div>
            <p key={`d-${b.id}-${lang}`} className="fx-blurin mt-14 text-[15px] leading-relaxed text-white/85 max-w-[28ch]">
              {desc}
            </p>
            <button
              type="button"
              onClick={() => onOpenBusinessId(b.id)}
              className="mt-5 inline-flex items-center gap-2 text-[12px] uppercase tracking-[.08em] text-white/90 hover:text-white cursor-pointer"
            >
              {COPY[lang].open} <span className="text-[var(--accent)]">↗</span>
            </button>
            {b.isDemo && <div className="mt-6 fx-hud">{COPY[lang].area}</div>}
          </div>
        )}
        {phone && (
          <div className="absolute z-[40] right-[2.5%] flex flex-col gap-[10px]" style={{ top: geo.top }}>
            {slides.map((s, i) => (
              <button key={s.id} type="button" aria-label={s.name} onClick={() => goTo(i)} className="h-3 w-4 flex items-center justify-end cursor-pointer">
                <span className={`block h-px transition-all duration-500 ${i === active ? 'w-4 bg-white' : 'w-2 bg-white/35'}`} />
              </button>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
