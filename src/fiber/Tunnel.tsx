import { useEffect, useMemo, useRef, useState } from 'react';
import { BUSINESSES } from '../data/businesses';
import { CATEGORY_LABELS, type Language } from '../i18n';
import { clamp, prefersReducedMotion } from './fx';

/*
  The tunnel. A dark corridor of orange outlines runs back to a vanishing point.
  Each listing is a framed photo. Scroll (or drag, or use the arrow keys) and the
  photo in front rushes at you and breaks up into a glitch, while the next one flies
  out of the depths of the corridor and locks into place on the opposite side.
  Only plain 2D transforms are used, so it behaves the same in Safari, iPhone,
  Samsung and desktop Chrome.
*/

const COPY = {
  en: { label: 'Inside the directory', listings: 'listings', open: 'Open profile', scroll: 'Scroll', sample: 'Sample listing', openNow: 'Open now', closed: 'Closed now' },
  am: { label: 'በማውጫው ውስጥ', listings: 'ዝርዝሮች', open: 'ገጹን ክፈት', scroll: 'ይሸብልሉ', sample: 'ናሙና', openNow: 'አሁን ክፍት', closed: 'አሁን ዝግ' },
};

const PER = 0.9; // viewport heights of scrolling per listing
const GLYPHS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789#%&*/<>_';
const GLYPHS_AM = 'ሀለሐመሠረሰሸቀበተቸነአከወዘየደገጠጰፈፐ';
const smooth = (x: number) => {
  const t = clamp(x, 0, 1);
  return t * t * (3 - 2 * t);
};
const easeOutC = (x: number) => 1 - Math.pow(1 - clamp(x, 0, 1), 3);
const easeInC = (x: number) => Math.pow(clamp(x, 0, 1), 2.2);

function garble(text: string, am: boolean) {
  const set = am ? GLYPHS_AM : GLYPHS;
  let s = '';
  for (let i = 0; i < text.length; i++) s += text[i] === ' ' ? ' ' : set[Math.floor(Math.random() * set.length)];
  return s;
}

/** text that breaks into random glyphs while `glitch` is on, then decodes left to right */
function useGlitchText(text: string, glitch: boolean, am: boolean) {
  const [out, setOut] = useState(text);
  useEffect(() => {
    if (prefersReducedMotion()) {
      setOut(text);
      return;
    }
    if (glitch) {
      setOut(garble(text, am));
      const id = window.setInterval(() => setOut(garble(text, am)), 55);
      return () => window.clearInterval(id);
    }
    const t0 = performance.now();
    let raf = 0;
    const tick = (now: number) => {
      const p = clamp((now - t0) / 520, 0, 1);
      const fixed = Math.floor(p * text.length);
      const set = am ? GLYPHS_AM : GLYPHS;
      let s = text.slice(0, fixed);
      for (let i = fixed; i < text.length; i++) s += text[i] === ' ' ? ' ' : set[Math.floor(Math.random() * set.length)];
      setOut(p >= 1 ? text : s);
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [text, glitch, am]);
  return out;
}

interface Props {
  lang: Language;
  onOpenBusinessId: (id: string) => void;
}

const RINGS = 12;
const RING_K = 0.74;

export function Tunnel({ lang, onOpenBusinessId }: Props) {
  const t = COPY[lang];
  const am = lang === 'am';
  const slides = useMemo(() => BUSINESSES.filter((b) => b.coverImage), []);
  const S = slides.length;

  const secRef = useRef<HTMLElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const ringRefs = useRef<(SVGRectElement | null)[]>([]);
  const diagRef = useRef<SVGGElement>(null);
  const imgRefs = useRef<(HTMLDivElement | null)[]>([]);
  const scanRef = useRef<HTMLDivElement>(null);
  const tickRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const dragged = useRef(0);

  const [dims, setDims] = useState({ vw: 1440, vh: 900 });
  const [active, setActive] = useState(0);
  const [glitch, setGlitch] = useState(false);
  const phone = dims.vw < 900 || dims.vh > dims.vw * 1.2;

  useEffect(() => {
    const on = () => setDims({ vw: window.innerWidth, vh: window.innerHeight });
    on();
    window.addEventListener('resize', on);
    return () => window.removeEventListener('resize', on);
  }, []);

  // frame geometry (px). side 0 = photo on the right, 1 = photo on the left.
  const geo = useMemo(() => {
    const { vw, vh } = dims;
    if (phone) {
      const fw = vw * 0.9;
      const fh = Math.min(fw * 0.72, vh * 0.37);
      return { fw, fh, top: vh * 0.15, xs: [vw * 0.05, vw * 0.05], vpx: vw * 0.5, vpy: vh * 0.3 };
    }
    const fw = Math.min(vw * 0.6, (vh * 0.62) * 1.62);
    const fh = fw / 1.62;
    const top = vh * 0.15;
    return { fw, fh, top, xs: [vw - fw - vw * 0.035, vw * 0.035], vpx: vw * 0.36, vpy: top + fh * 0.5 };
  }, [dims, phone]);

  const L = useRef({ geo, phone, dims, S });
  L.current = { geo, phone, dims, S };

  // ---- scroll mapping + animation loop ----
  useEffect(() => {
    const sec = secRef.current;
    if (!sec) return;
    let raf = 0;
    let cur = 0;
    let lastActive = -1;
    let lastGlitch = false;
    let mx = 0.5;
    let my = 0.5;
    let sx = 0.5;
    let sy = 0.5;
    const reduce = prefersReducedMotion();

    const onMove = (e: PointerEvent) => {
      if (e.pointerType === 'touch') return;
      mx = e.clientX / window.innerWidth;
      my = e.clientY / window.innerHeight;
    };
    window.addEventListener('pointermove', onMove, { passive: true });

    const tick = (now: number) => {
      const { geo: g, phone: ph, dims: d, S: n } = L.current;
      const rect = sec.getBoundingClientRect();
      const scrollable = rect.height - d.vh;
      const p = scrollable > 0 ? clamp(-rect.top / scrollable, 0, 1) : 0;
      const pos = p * (n - 1);
      const i0 = Math.min(n - 2, Math.floor(pos));
      const f = pos - i0;
      const target = n < 2 ? 0 : i0 + smooth((f - 0.28) / 0.44);
      cur += (target - cur) * (reduce ? 1 : 0.2);
      if (Math.abs(target - cur) < 0.0005) cur = target;

      const frac = cur - Math.floor(cur);
      const glide = Math.sin(Math.PI * clamp(frac, 0, 1)); // 0..1..0 over each transition
      const act = Math.round(cur);
      const isGlitch = frac > 0.12 && frac < 0.88;
      if (act !== lastActive) {
        lastActive = act;
        setActive(act);
      }
      if (isGlitch !== lastGlitch) {
        lastGlitch = isGlitch;
        setGlitch(isGlitch);
      }

      // soft pointer parallax for the vanishing point
      sx += (mx - sx) * 0.06;
      sy += (my - sy) * 0.06;
      const vx = g.vpx + (sx - 0.5) * (ph ? 0 : 46);
      const vy = g.vpy + (sy - 0.5) * (ph ? 0 : 30);

      // corridor rings rush towards the viewer
      const phase = cur * 0.55 + now * 0.00004;
      const bigW = d.vw * 1.25;
      const bigH = d.vh * 1.25;
      for (let k = 0; k < RINGS; k++) {
        const el = ringRefs.current[k];
        if (!el) continue;
        const u = (((k - phase) % RINGS) + RINGS) % RINGS; // 0 = front, RINGS = far
        const s = Math.pow(RING_K, u);
        const w = bigW * s;
        const h = bigH * s;
        el.setAttribute('x', String(vx - w / 2));
        el.setAttribute('y', String(vy - h / 2));
        el.setAttribute('width', String(w));
        el.setAttribute('height', String(h));
        const fade = Math.min(1, u / 1.2) * Math.min(1, (RINGS - u) / 3);
        el.style.opacity = String((0.1 + 0.5 * fade * (k % 3 === 0 ? 1 : 0.55)).toFixed(3));
      }
      const dg = diagRef.current;
      if (dg) {
        const c = dg.children;
        const pts = [
          [0, 0],
          [d.vw, 0],
          [0, d.vh],
          [d.vw, d.vh],
        ];
        for (let k = 0; k < 4 && k < c.length; k++) {
          c[k].setAttribute('x1', String(vx));
          c[k].setAttribute('y1', String(vy));
          c[k].setAttribute('x2', String(pts[k][0]));
          c[k].setAttribute('y2', String(pts[k][1]));
        }
      }

      // photos
      const jitter = reduce ? 0 : glide * 6;
      for (let i = 0; i < n; i++) {
        const el = imgRefs.current[i];
        if (!el) continue;
        const dd = i - cur;
        if (dd < -1.02 || dd > 1.02) {
          el.style.visibility = 'hidden';
          continue;
        }
        el.style.visibility = 'visible';
        const side = ph ? 0 : i % 2;
        const x0 = g.xs[side];
        const cx = x0 + g.fw / 2;
        const cy = g.top + g.fh / 2;
        let scale = 1;
        let tx = 0;
        let ty = 0;
        let op = 1;
        let z = 10;
        let fringe = 0;
        if (dd <= 0) {
          // leaving: the photo rushes at the viewer
          const u = clamp(-dd, 0, 1);
          scale = 1 + 2.1 * easeInC(u);
          op = 1 - smooth((u - 0.25) / 0.45);
          z = 30;
          fringe = Math.sin(Math.PI * Math.min(1, u * 1.15)) * 7;
          const dx = (d.vw / 2 - cx) * 0.25 * u;
          tx = -dx;
        } else {
          // arriving from the depths: small, dim and off to the side of the corridor
          const u = clamp(1 - dd, 0, 1);
          const nSide = ph ? 0 : i % 2;
          const peekX = ph ? d.vw * 0.5 : nSide === 1 ? d.vw * 0.3 : d.vw * 0.66;
          const peekY = ph ? g.top + g.fh * 0.32 : g.top + g.fh * 0.43;
          const e = easeOutC(u);
          scale = 0.36 + (1 - 0.36) * e;
          tx = (peekX - cx) * (1 - e);
          ty = (peekY - cy) * (1 - e);
          op = 0.38 + 0.62 * smooth(u * 1.25);
          z = 10;
          fringe = Math.sin(Math.PI * clamp(u * 1.2, 0, 1)) * 5;
        }
        const jx = jitter ? (Math.random() - 0.5) * jitter : 0;
        el.style.opacity = op.toFixed(3);
        el.style.zIndex = String(z);
        el.style.transform = `translate3d(${(tx + jx).toFixed(1)}px,${ty.toFixed(1)}px,0) scale(${scale.toFixed(4)})`;
        const inner = el.firstElementChild as HTMLElement | null;
        if (inner) {
          const a = fringe.toFixed(1);
          inner.style.filter =
            fringe > 0.4 ? `drop-shadow(${a}px 0 0 rgba(140,74,43,.5)) drop-shadow(-${a}px 0 0 rgba(184,131,42,.45))` : 'none';
          const img = inner.firstElementChild as HTMLElement | null;
          if (img) img.style.transform = `scale(${(1.12 + 0.06 * (dd > 0 ? 1 - dd : -dd)).toFixed(3)}) translate3d(${(-dd * 3).toFixed(2)}%,0,0)`;
        }
      }
      if (scanRef.current) scanRef.current.style.opacity = (0.35 + glide * 0.65).toFixed(3);

      // indicator ticks
      for (let i = 0; i < n; i++) {
        const el = tickRefs.current[i];
        if (!el) continue;
        const near = Math.max(0, 1 - Math.abs(i - cur));
        el.style.width = `${10 + 18 * near}px`;
        el.style.opacity = String((0.25 + 0.75 * near).toFixed(2));
        el.style.background = near > 0.5 ? 'var(--accent)' : 'rgba(42,27,18,.55)';
      }

      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('pointermove', onMove);
    };
  }, []);

  // ---- navigation helpers ----
  const goTo = (i: number) => {
    const sec = secRef.current;
    if (!sec) return;
    const idx = clamp(i, 0, S - 1);
    const top = sec.getBoundingClientRect().top + window.scrollY;
    const y = top + idx * PER * dims.vh + (idx === 0 ? 0 : 2);
    window.scrollTo({ top: y, behavior: 'smooth' });
  };

  // keyboard
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const sec = secRef.current;
      if (!sec) return;
      const r = sec.getBoundingClientRect();
      if (r.top > 4 || r.bottom < window.innerHeight - 4) return;
      const t = e.target as HTMLElement;
      if (t && /INPUT|TEXTAREA|SELECT/.test(t.tagName)) return;
      if (e.key === 'ArrowDown' || e.key === 'ArrowRight') {
        e.preventDefault();
        goTo(active + 1);
      } else if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') {
        e.preventDefault();
        goTo(active - 1);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  // mouse drag (desktop): dragging moves through the listings
  useEffect(() => {
    const el = stageRef.current;
    if (!el) return;
    let down = false;
    let lastY = 0;
    let startY = 0;
    const onDown = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse' || e.button !== 0) return;
      down = true;
      lastY = startY = e.clientY;
      dragged.current = 0;
    };
    const onMove = (e: PointerEvent) => {
      if (!down) return;
      const dy = e.clientY - lastY;
      lastY = e.clientY;
      dragged.current = Math.abs(e.clientY - startY);
      window.scrollBy({ top: -dy * 2.2, behavior: 'instant' as ScrollBehavior });
    };
    const onUp = () => {
      down = false;
    };
    el.addEventListener('pointerdown', onDown);
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    return () => {
      el.removeEventListener('pointerdown', onDown);
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
    };
  }, []);

  const b = slides[active] ?? slides[0];
  const side = phone ? 0 : active % 2;
  const title = useGlitchText(am && b.nameAm ? b.nameAm : b.name, glitch, am);
  const num = String(active + 1).padStart(2, '0');
  const catLabel = CATEGORY_LABELS[lang][b.category];
  const areaLabel = am && b.areaAm ? b.areaAm : b.area;
  const desc = am && b.descriptionAm ? b.descriptionAm : b.description;
  const titleSize = phone
    ? title.length > 24 ? 'text-[44px]' : 'text-[56px]'
    : title.length > 26 ? 'text-[clamp(40px,5.4vw,96px)]' : 'text-[clamp(52px,7.4vw,132px)]';

  const textLeft = side === 0;
  
  return (
    <section
      ref={secRef}
      id="work"
      aria-label={t.label}
      className="relative"
      style={{ height: `${100 + (S - 1) * PER * 100}svh`, background: '#EFE0C3' }}
    >
      <div ref={stageRef} className="sticky top-0 h-[100svh] w-full overflow-hidden fx-tn" style={{ touchAction: 'pan-y' }}>
        {/* corridor */}
        <svg className="absolute inset-0 h-full w-full" width={dims.vw} height={dims.vh} aria-hidden="true">
          <g ref={diagRef} stroke="rgba(42,27,18,0.08)" strokeWidth="1">
            {[0, 1, 2, 3].map((k) => (
              <line key={k} />
            ))}
          </g>
          <g fill="none" strokeWidth="1.2" vectorEffect="non-scaling-stroke">
            {Array.from({ length: RINGS }).map((_, k) => (
              <rect
                key={k}
                ref={(el) => {
                  ringRefs.current[k] = el;
                }}
                stroke={k % 3 === 0 ? 'rgba(140,74,43,.85)' : 'rgba(42,27,18,.28)'}
              />
            ))}
          </g>
        </svg>
        <div className="fx-tn-vig pointer-events-none absolute inset-0" aria-hidden="true" />

        {/* header line */}
        <div className="pointer-events-none absolute left-[5vw] top-[11svh] z-[60] flex items-center gap-3 font-mono text-[11px] uppercase tracking-[0.22em] text-[#2A1B12]/60 sm:left-[4vw]">
          <span className="text-[var(--accent)]">//</span>
          <span>{t.label}</span>
          <span className="text-[#2A1B12]/40">
            {String(S).padStart(2, '0')} {t.listings}
          </span>
        </div>

        {/* photos */}
        <div className="absolute inset-0" aria-live="off">
          {slides.map((s, i) => {
            const sd = phone ? 0 : i % 2;
            return (
              <div
                key={s.id}
                ref={(el) => {
                  imgRefs.current[i] = el;
                }}
                className="fx-tn-photo absolute"
                style={{
                  left: geo.xs[sd],
                  top: geo.top,
                  width: geo.fw,
                  height: geo.fh,
                  visibility: i === 0 ? 'visible' : 'hidden',
                }}
              >
                <div className="relative h-full w-full overflow-hidden fx-tn-frame">
                  <div
                    className="absolute inset-0 bg-cover bg-center"
                    style={{ backgroundImage: `url(${s.coverImage})`, transform: 'scale(1.12)' }}
                    role="img"
                    aria-label={s.imageAlt || s.name}
                  />
                  {i === active && <div ref={scanRef} className="fx-tn-scan absolute inset-0" />}
                  <button
                    type="button"
                    tabIndex={i === active ? 0 : -1}
                    aria-label={`${t.open}: ${s.name}`}
                    className="absolute inset-0 cursor-pointer"
                    onClick={() => {
                      if (dragged.current > 6) return;
                      if (i === active) onOpenBusinessId(s.id);
                      else goTo(i);
                    }}
                  />
                  {s.isDemo && i === active && (
                    <span className="pointer-events-none absolute left-3 top-3 rounded-full bg-black/70 px-3 py-1 text-[11px] font-medium text-white backdrop-blur sm:left-4 sm:top-4 sm:text-xs">
                      {t.sample}
                    </span>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        {/* text block */}
        <div
          className="pointer-events-none absolute z-[50] flex flex-col"
          style={
            phone
              ? { left: '5vw', right: '5vw', bottom: 'calc(5svh + 62px)', top: `calc(${geo.top + geo.fh}px + 3svh)`, justifyContent: 'flex-end' }
              : {
                  [textLeft ? 'left' : 'right']: '4vw',
                  width: Math.max(360, dims.vw - geo.fw - dims.vw * 0.095),
                  bottom: '7svh',
                  alignItems: textLeft ? 'flex-start' : 'flex-end',
                  textAlign: textLeft ? 'left' : 'right',
                }
          }
        >
          <div className={`fx-tn-num ${phone ? 'text-[84px]' : 'text-[clamp(88px,11vw,190px)]'}`} aria-hidden="true">
            {num}
          </div>
          <h2 className={`fx-tn-title ${titleSize}`} style={{ width: phone ? '100%' : 'max-content', maxWidth: phone ? '100%' : `${dims.vw * 0.6}px` }}>
            {title}
          </h2>
          <div
            className={`mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 font-mono text-[10.5px] uppercase tracking-[0.18em] text-[#2A1B12]/60 sm:text-[11px] ${textLeft ? '' : 'justify-end'}`}
          >
            <span>{catLabel}</span>
            <span className="text-[var(--accent)]">/</span>
            <span>{areaLabel}</span>
            <span className="text-[var(--accent)]">/</span>
            <span className={b.isOpen ? 'text-[var(--honey)]' : 'text-[#2A1B12]/50'}>{b.isOpen ? t.openNow : t.closed}</span>
          </div>
          {!phone && (
            <p className="fx-blurin mt-4 max-w-[34ch] text-[15px] leading-relaxed text-[#2A1B12]/75" key={`d-${active}`}>
              {desc}
            </p>
          )}
          <button
            type="button"
            onClick={() => onOpenBusinessId(b.id)}
            className="pointer-events-auto mt-5 inline-flex h-11 w-fit items-center gap-2 rounded-full bg-[var(--ink)] px-6 text-[15px] font-semibold text-[var(--bg)] transition-transform duration-300 hover:scale-[1.04] active:scale-95"
          >
            {t.open}
            <span aria-hidden="true" className="text-[var(--accent)]">
              ↗
            </span>
          </button>
        </div>

        {/* indicator */}
        <div
          className="absolute z-[60] flex flex-col items-end gap-[9px]"
          style={{ right: phone ? '3vw' : '1.6vw', top: '50%', transform: 'translateY(-50%)' }}
          role="tablist"
          aria-label={t.label}
        >
          {slides.map((s, i) => (
            <button
              key={s.id}
              ref={(el) => {
                tickRefs.current[i] = el;
              }}
              role="tab"
              aria-selected={i === active}
              aria-label={s.name}
              onClick={() => goTo(i)}
              className="h-[2px] cursor-pointer rounded-full bg-[#2A1B12]/60 p-0 before:absolute before:-inset-y-[5px] before:right-0 before:w-10 before:content-['']"
              style={{ width: 10, position: 'relative' }}
            />
          ))}
        </div>

        <div className="pointer-events-none absolute bottom-[2.6svh] left-1/2 z-[60] -translate-x-1/2 font-mono text-[10px] uppercase tracking-[0.3em] text-[#2A1B12]/45">
          {t.scroll} ↓
        </div>
      </div>
    </section>
  );
}
