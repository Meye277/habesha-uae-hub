import { useEffect, useRef, useState, type FormEvent } from 'react';
import type { Language } from '../i18n';
import { clamp, Corners, prefersReducedMotion, useVisible } from './fx';

const PHOTO = '/src/assets/images/menu_jebena_coffee_1795987154140.jpg';

const T = {
  en: {
    outline: 'Habesha',
    solid: 'UAE',
    file: 'Directory 001',
    where: 'Sharjah, Dubai, Abu Dhabi',
    intro: 'Habesha restaurants, salons, barbers, car lifts and cargo across the UAE. Real menus, real prices, one message to the owner.',
    search: 'Search injera, barber, cargo…',
    go: 'Search',
    listings: 'Listings',
    cats: 'Categories',
    status: 'Status',
    open: 'Taking new businesses',
    scroll: 'Scroll to explore',
  },
  am: {
    outline: 'ሀበሻ',
    solid: 'በዩኤኢ',
    file: 'ማውጫ 001',
    where: 'ሻርጃ፣ ዱባይ፣ አቡ ዳቢ',
    intro: 'በዩኤኢ ያሉ የሀበሻ ምግብ ቤቶች፣ ሳሎኖች፣ ፀጉር ቤቶች፣ ካር ሊፍት እና ካርጎ። እውነተኛ ሜኑ፣ እውነተኛ ዋጋ፣ ለባለቤቱ አንድ መልዕክት።',
    search: 'እንጀራ፣ ፀጉር ቤት፣ ካርጎ ይፈልጉ…',
    go: 'ፈልግ',
    listings: 'ንግዶች',
    cats: 'ምድቦች',
    status: 'ሁኔታ',
    open: 'አዲስ ንግዶችን እንቀበላለን',
    scroll: 'ለማየት ወደ ታች ይሸብልሉ',
  },
};

/* ------------------------------------------------------------------ */
/* Topographic contour lines that bend around the pointer               */
/* ------------------------------------------------------------------ */
function Contours({ ptr }: { ptr: React.MutableRefObject<{ x: number; y: number; a: number }> }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const vis = useVisible(ref);

  useEffect(() => {
    const cv = ref.current!;
    const ctx = cv.getContext('2d')!;
    const reduce = prefersReducedMotion();
    let raf = 0;
    let w = 0,
      h = 0,
      dpr = 1;
    const resize = () => {
      dpr = Math.min(1.5, window.devicePixelRatio || 1);
      w = cv.clientWidth;
      h = cv.clientHeight;
      cv.width = w * dpr;
      cv.height = h * dpr;
    };
    resize();
    window.addEventListener('resize', resize);

    const LEVELS = 11;
    let last = 0;
    const draw = (now: number) => {
      raf = requestAnimationFrame(draw);
      if (!vis.current || now - last < 33) return; // ~30fps is plenty for slow lines
      last = now;
      const t = reduce ? 0 : now / 9000;
      const cell = w < 640 ? 16 : 14;
      const cols = Math.ceil(w / cell) + 1;
      const rows = Math.ceil(h / cell) + 1;
      const px = ptr.current.x * w,
        py = ptr.current.y * h,
        pa = ptr.current.a;
      const sig = Math.max(w, h) * 0.11;
      const f = new Float32Array(cols * rows);
      for (let j = 0; j < rows; j++)
        for (let i = 0; i < cols; i++) {
          const x = i * cell,
            y = j * cell;
          const nx = x / 260,
            ny = y / 260;
          let v =
            Math.sin(nx * 1.3 + t) * 0.55 +
            Math.cos(ny * 1.1 - t * 0.8) * 0.5 +
            Math.sin((nx + ny) * 0.9 + t * 0.6) * 0.45 +
            Math.cos(nx * 2.3 - ny * 1.7 + t * 1.3) * 0.18;
          const dx = x - px,
            dy = y - py;
          v += pa * 1.6 * Math.exp(-(dx * dx + dy * dy) / (2 * sig * sig));
          f[j * cols + i] = v;
        }

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);
      const segs: number[][] = Array.from({ length: LEVELS }, () => []);
      for (let L = 0; L < LEVELS; L++) {
        const iso = -1.4 + (L * 2.8) / (LEVELS - 1);
        const out = segs[L];
        for (let j = 0; j < rows - 1; j++)
          for (let i = 0; i < cols - 1; i++) {
            const a = f[j * cols + i],
              b = f[j * cols + i + 1],
              c = f[(j + 1) * cols + i + 1],
              d = f[(j + 1) * cols + i];
            const idx = (a > iso ? 8 : 0) | (b > iso ? 4 : 0) | (c > iso ? 2 : 0) | (d > iso ? 1 : 0);
            if (idx === 0 || idx === 15) continue;
            const x0 = i * cell,
              y0 = j * cell;
            const top = [x0 + (cell * (iso - a)) / (b - a), y0];
            const right = [x0 + cell, y0 + (cell * (iso - b)) / (c - b)];
            const bot = [x0 + (cell * (iso - d)) / (c - d), y0 + cell];
            const left = [x0, y0 + (cell * (iso - a)) / (d - a)];
            const pairs: number[][][] =
              idx === 1 || idx === 14 ? [[left, bot]]
              : idx === 2 || idx === 13 ? [[bot, right]]
              : idx === 3 || idx === 12 ? [[left, right]]
              : idx === 4 || idx === 11 ? [[top, right]]
              : idx === 6 || idx === 9 ? [[top, bot]]
              : idx === 7 || idx === 8 ? [[left, top]]
              : idx === 5 ? [[left, top], [bot, right]]
              : [[top, right], [left, bot]];
            for (const [p, q] of pairs) out.push(p[0], p[1], q[0], q[1]);
          }
      }
      const stroke = (color: string, width: number) => {
        ctx.strokeStyle = color;
        ctx.lineWidth = width;
        for (const out of segs) {
          ctx.beginPath();
          for (let k = 0; k < out.length; k += 4) {
            ctx.moveTo(out[k], out[k + 1]);
            ctx.lineTo(out[k + 2], out[k + 3]);
          }
          ctx.stroke();
        }
      };
      stroke('rgba(242,236,227,0.07)', 1);
      if (pa > 0.02) {
        ctx.save();
        const g = ctx.createRadialGradient(px, py, 0, px, py, sig * 2.4);
        g.addColorStop(0, `rgba(232,71,43,${0.85 * pa})`);
        g.addColorStop(1, 'rgba(232,71,43,0)');
        ctx.beginPath();
        ctx.arc(px, py, sig * 2.4, 0, Math.PI * 2);
        ctx.clip();
        stroke(g as unknown as string, 1.1);
        ctx.restore();
      }
    };
    raf = requestAnimationFrame(draw);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', resize);
    };
  }, [ptr, vis]);

  return <canvas ref={ref} aria-hidden="true" className="absolute inset-0 w-full h-full pointer-events-none" />;
}

/* ------------------------------------------------------------------ */
/* Hero                                                                 */
/* ------------------------------------------------------------------ */
interface HeroProps {
  lang: Language;
  ready: boolean;
  count: number;
  catCount: number;
  onSearch: (q: string) => void;
}

export function Hero({ lang, ready, count, catCount, onSearch }: HeroProps) {
  const t = T[lang];
  const root = useRef<HTMLElement>(null);
  const photo = useRef<HTMLDivElement>(null);
  const lens = useRef<HTMLDivElement>(null);
  const scan = useRef<HTMLDivElement>(null);
  const slices = useRef<(HTMLDivElement | null)[]>([]);
  const ptr = useRef({ x: 0.5, y: 0.4, a: 0 });
  const [q, setQ] = useState('');

  useEffect(() => {
    const el = root.current!;
    const reduce = prefersReducedMotion();
    let lastInput = -1e9;
    let tx = 0.5,
      ty = 0.4;
    const onMove = (e: PointerEvent) => {
      const r = el.getBoundingClientRect();
      tx = (e.clientX - r.left) / r.width;
      ty = (e.clientY - r.top) / r.height;
      lastInput = performance.now();
    };
    el.addEventListener('pointermove', onMove);
    el.addEventListener('pointerdown', onMove);

    let raf = 0;
    let scanY = -0.2;
    let lx = 0.5,
      ly = 0.4,
      amt = 0;
    const tick = (now: number) => {
      raf = requestAnimationFrame(tick);
      const idle = now - lastInput > 2200;
      // when nobody is pointing (phones, or a still mouse) the lens wanders on its own
      if (idle && !reduce) {
        const s = now / 1000;
        tx = 0.5 + Math.sin(s * 0.45) * 0.22;
        ty = 0.42 + Math.sin(s * 0.7 + 1) * 0.18;
      }
      lx += (tx - lx) * 0.12;
      ly += (ty - ly) * 0.12;
      amt += ((reduce ? 0 : 1) - amt) * 0.05;
      ptr.current = { x: lx, y: ly, a: amt };

      const r = el.getBoundingClientRect();
      const pr = photo.current?.getBoundingClientRect();
      if (pr && lens.current) {
        // lens position inside the photo
        const x = lx * r.width + r.left - pr.left;
        const y = ly * r.height + r.top - pr.top;
        const R = Math.max(70, Math.min(pr.width, pr.height) * 0.26);
        // scan band sweeps down the photo every few seconds
        scanY += reduce ? 0 : 0.004;
        if (scanY > 1.35) scanY = -0.35;
        const sy = scanY * pr.height;
        const band = 26;
        lens.current.style.setProperty(
          '-webkit-mask-image',
          `radial-gradient(circle ${R}px at ${x}px ${y}px, #000 97%, transparent 100%), linear-gradient(transparent ${sy - band}px, #000 ${sy - band}px, #000 ${sy + band}px, transparent ${sy + band}px)`
        );
        lens.current.style.setProperty(
          'mask-image',
          `radial-gradient(circle ${R}px at ${x}px ${y}px, #000 97%, transparent 100%), linear-gradient(transparent ${sy - band}px, #000 ${sy - band}px, #000 ${sy + band}px, transparent ${sy + band}px)`
        );
        photo.current!.style.setProperty('--lx', `${x}px`);
        photo.current!.style.setProperty('--ly', `${y}px`);
        photo.current!.style.setProperty('--lr', `${R}px`);
        if (scan.current) {
          scan.current.style.transform = `translateY(${pr.top - r.top + sy}px)`;
          scan.current.style.opacity = scanY > -0.05 && scanY < 1.05 ? '1' : '0';
        }
        // a few horizontal slices jump sideways while the band passes
        slices.current.forEach((s, k) => {
          if (!s) return;
          const on = !reduce && scanY > 0 && scanY < 1 && Math.random() < 0.35;
          const top = sy - band * 2 + k * band * 1.4 + (Math.random() - 0.5) * 20;
          s.style.clipPath = `inset(${clamp(top, 0, pr.height)}px 0 ${clamp(pr.height - top - 6 - Math.random() * 14, 0, pr.height)}px 0)`;
          s.style.transform = `translateX(${on ? (Math.random() - 0.5) * 34 : 0}px)`;
          s.style.opacity = on ? '1' : '0';
        });
      }
    };
    raf = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(raf);
      el.removeEventListener('pointermove', onMove);
      el.removeEventListener('pointerdown', onMove);
    };
  }, []);

  const submit = (e: FormEvent) => {
    e.preventDefault();
    onSearch(q.trim());
  };

  const show = ready ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-6';

  return (
    <section
      ref={root}
      lang={lang === 'am' ? 'am' : 'en'}
      className="relative min-h-[100svh] overflow-hidden bg-[var(--bg)] text-[var(--ink)] select-none"
      style={{ touchAction: 'pan-y' }}
    >
      <Contours ptr={ptr} />

      {/* HUD row */}
      <div className={`absolute top-[68px] inset-x-5 sm:inset-x-8 z-[6] flex justify-between fx-hud transition-all duration-700 ${show}`}>
        <span className="flex items-center gap-2">
          <span className="fx-dot" /> {t.file}
        </span>
        <span className="hidden sm:inline">{t.where}</span>
      </div>

      {/* outline word, behind the photo */}
      <h1 className="sr-only">{`${t.outline} ${t.solid}`}</h1>
      <div
        aria-hidden="true"
        className={`fx-display fx-outline fx-outline-over absolute z-[3] pointer-events-none left-[3vw] top-[96px] lg:top-[12vh] whitespace-nowrap transition-all duration-[1200ms] ease-[cubic-bezier(.2,.7,.2,1)] ${
          ready ? 'opacity-100 translate-x-0' : 'opacity-0 -translate-x-10'
        } ${lang === 'am' ? 'text-[22vw] lg:text-[17vw]' : 'text-[27vw] lg:text-[21vw]'}`}
      >
        {t.outline}
      </div>

      {/* the photo with colour lens + scan band */}
      <div
        ref={photo}
        className={`absolute z-[2] left-5 right-5 top-[calc(96px+21vw)] h-[52svh] sm:left-[14vw] sm:right-[14vw] lg:left-[36vw] lg:right-[30vw] lg:top-[13vh] lg:h-[74vh] transition-all duration-[1400ms] ease-[cubic-bezier(.2,.7,.2,1)] ${
          ready ? 'opacity-100 [clip-path:inset(0)]' : 'opacity-0 [clip-path:inset(50%_0_50%_0)]'
        }`}
      >
        <img src={PHOTO} alt="" className="absolute inset-0 w-full h-full object-cover grayscale contrast-[1.1] brightness-[.72]" />
        <div ref={lens} className="absolute inset-0" style={{ WebkitMaskRepeat: 'no-repeat', maskRepeat: 'no-repeat' }}>
          <img src={PHOTO} alt="" className="absolute inset-0 w-full h-full object-cover saturate-[1.25]" />
        </div>
        {[0, 1, 2].map((k) => (
          <div
            key={k}
            ref={(e) => {
              slices.current[k] = e;
            }}
            className="absolute inset-0 opacity-0 pointer-events-none"
            aria-hidden="true"
          >
            <img src={PHOTO} alt="" className="absolute inset-0 w-full h-full object-cover saturate-[1.6] hue-rotate-[-12deg]" style={{ filter: 'url(#fx-rgb-a)' }} />
          </div>
        ))}
        {/* glowing ring that follows the lens */}
        <div
          aria-hidden="true"
          className="absolute rounded-full pointer-events-none"
          style={{
            left: 'calc(var(--lx, 50%) - var(--lr, 80px))',
            top: 'calc(var(--ly, 40%) - var(--lr, 80px))',
            width: 'calc(var(--lr, 80px) * 2)',
            height: 'calc(var(--lr, 80px) * 2)',
            border: '2px solid var(--accent)',
            boxShadow: '0 0 24px 2px rgba(232,71,43,.55), inset 0 0 22px rgba(232,71,43,.35)',
          }}
        />
        <Corners inset={-10} />
      </div>

      {/* scan line across the whole hero */}
      <div ref={scan} aria-hidden="true" className="absolute left-0 right-0 top-0 z-[3] h-px pointer-events-none" style={{ background: 'linear-gradient(90deg, transparent, var(--accent) 20%, var(--accent) 80%, transparent)', boxShadow: '0 0 12px 1px rgba(232,71,43,.8)' }} />

      {/* solid accent word, in front of the photo */}
      <div
        aria-hidden="true"
        className={`fx-display absolute z-[4] right-[3vw] text-[var(--accent)] whitespace-nowrap transition-all duration-[1200ms] delay-150 ease-[cubic-bezier(.2,.7,.2,1)] ${
          ready ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-12'
        } ${lang === 'am' ? 'text-[24vw] lg:text-[16vw] top-[calc(96px+21vw+52svh-27vw)] lg:top-auto lg:bottom-[12vh]' : 'text-[38vw] lg:text-[26vw] top-[calc(96px+21vw+52svh-30vw)] lg:top-auto lg:bottom-[10vh]'}`}
      >
        {t.solid}
      </div>

      {/* bottom: intro + search (left), stats (right) */}
      <div className="relative z-[5] pt-[calc(96px+21vw+52svh+20px)] lg:pt-0 lg:absolute lg:inset-x-8 lg:bottom-8 px-5 sm:px-8 lg:px-0 pb-28 lg:pb-0 flex flex-col lg:flex-row lg:items-end lg:justify-between gap-8">
        <div className={`max-w-[400px] transition-all duration-700 delay-300 ${show}`}>
          <p className="text-[15px] leading-snug text-[var(--ink)]/80">{t.intro}</p>
          <form onSubmit={submit} className="mt-5 flex items-center gap-3 border-b border-[var(--line)] focus-within:border-[var(--accent)] transition-colors">
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder={t.search}
              aria-label={t.search}
              className="flex-1 min-w-0 bg-transparent py-2.5 text-[16px] outline-none placeholder:text-[var(--faint)]"
            />
            <button type="submit" className="text-[13px] font-medium text-[var(--accent)] cursor-pointer py-2">
              {t.go}
            </button>
          </form>
        </div>
        <dl className={`grid grid-cols-[auto_auto] gap-x-8 gap-y-1.5 fx-hud lg:min-w-[260px] transition-all duration-700 delay-500 ${show}`}>
          <dt>{t.listings}</dt>
          <dd className="text-right text-[var(--accent)]">{String(count).padStart(2, '0')}</dd>
          <dt>{t.cats}</dt>
          <dd className="text-right text-[var(--accent)]">{String(catCount).padStart(2, '0')}</dd>
          <dt className="border-t border-[var(--line)] pt-1.5">{t.status}</dt>
          <dd className="border-t border-[var(--line)] pt-1.5 text-right text-[var(--honey)] flex items-center justify-end gap-1.5">
            <span className="fx-dot fx-blink" style={{ background: 'var(--honey)' }} />
            {t.open}
          </dd>
        </dl>
      </div>

      <div className={`hidden lg:block absolute z-[5] left-1/2 -translate-x-1/2 bottom-8 fx-hud transition-opacity duration-700 delay-700 ${ready ? 'opacity-100' : 'opacity-0'}`}>
        {t.scroll}
      </div>
    </section>
  );
}
