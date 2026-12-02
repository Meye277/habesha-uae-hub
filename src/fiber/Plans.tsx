import { useEffect, useRef, useState } from 'react';
import { ADMIN_WHATSAPP_NUMBER } from '../config';
import type { Language } from '../i18n';
import { prefersReducedMotion, Scramble, useInView } from './fx';

const wa = (text: string) => `https://wa.me/${ADMIN_WHATSAPP_NUMBER}?text=${encodeURIComponent(text)}`;

const PILLARS = {
  en: [
    { name: 'Listing', line: 'Your name, category and area, plus a WhatsApp button for customers.' },
    { name: 'Mini-site', hot: true, line: 'Your own page with a link to share, a full menu with photos, and orders straight to your WhatsApp.' },
    { name: 'QR poster', line: 'A printed poster for your counter. Customers scan it and land on your page.' },
    { name: 'Featured', line: 'A spot on the home page, a verified badge, and pinned first in your own city.' },
  ],
  am: [
    { name: 'መመዝገብ', line: 'ስም፣ ምድብ እና አካባቢ፣ ከዋትስአፕ ቁልፍ ጋር።' },
    { name: 'ሚኒ-ዌብሳይት', hot: true, line: 'የራስዎ ገጽ፣ ሙሉ ሜኑ ከፎቶ ጋር፣ ትዕዛዝ በቀጥታ ወደ ዋትስአፕዎ።' },
    { name: 'QR ፖስተር', line: 'ለቆጣሪዎ የታተመ ፖስተር። ደንበኞች ስካን አድርገው ወደ ገጽዎ ይገባሉ።' },
    { name: 'ተመራጭ', line: 'በመነሻ ገጹ ላይ ቦታ፣ የተረጋገጠ ምልክት፣ በከተማዎ ቀድሞ ይታያል።' },
  ],
};

/** a slowly turning dotted globe with pings from the three emirates; it plays by itself */
function Globe({ active }: { active: number }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const act = useRef(active);
  act.current = active;
  useEffect(() => {
    const cv = ref.current;
    if (!cv) return;
    const ctx = cv.getContext('2d');
    if (!ctx) return;
    const reduce = prefersReducedMotion();
    let vis = true;
    let raf = 0;
    let W = 0;
    const size = () => {
      const r = cv.getBoundingClientRect();
      const d = Math.min(2, window.devicePixelRatio || 1);
      W = r.width;
      cv.width = Math.round(r.width * d);
      cv.height = Math.round(r.height * d);
      ctx.setTransform(d, 0, 0, d, 0, 0);
    };
    size();
    const io = new IntersectionObserver(([e]) => (vis = e.isIntersecting));
    io.observe(cv);
    const ro = new ResizeObserver(size);
    ro.observe(cv);
    const N = window.innerWidth < 800 ? 700 : 1300;
    let lastDraw = 0;
    const pts: [number, number, number][] = [];
    const ga = Math.PI * (3 - Math.sqrt(5));
    for (let i = 0; i < N; i++) {
      const y = 1 - (i / (N - 1)) * 2;
      const r = Math.sqrt(1 - y * y);
      const th = ga * i;
      pts.push([Math.cos(th) * r, y, Math.sin(th) * r]);
    }
    // pins on the sphere: [longitude offset, latitude]
    const pins: [number, number][] = [[0.0, 0.25], [0.9, -0.05], [-0.8, 0.0], [2.2, 0.4]];
    const tilt = 0.32;
    const ct = Math.cos(tilt);
    const st = Math.sin(tilt);
    const draw = (now: number) => {
      raf = requestAnimationFrame(draw);
      if (!vis || now - lastDraw < 30) return;
      lastDraw = now;
      const t = reduce ? 2 : now / 1000;
      const R = W * 0.34;
      const cx = W / 2;
      const cy = W / 2;
      ctx.clearRect(0, 0, W, W);
      const g = ctx.createRadialGradient(cx, cy, R * 0.2, cx, cy, R * 1.5);
      g.addColorStop(0, 'rgba(184,131,42,.16)');
      g.addColorStop(1, 'rgba(184,131,42,0)');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, W, W);
      const a = t * 0.16;
      const ca = Math.cos(a);
      const sa = Math.sin(a);
      const B = 6;
      const buckets: number[][] = Array.from({ length: B }, () => []);
      for (let i = 0; i < N; i++) {
        const [x0, y0, z0] = pts[i];
        const x1 = x0 * ca + z0 * sa;
        const z1 = -x0 * sa + z0 * ca;
        const y2 = y0 * ct - z1 * st;
        const z2 = y0 * st + z1 * ct;
        const bi = z2 > 0 ? 1 + Math.min(B - 2, Math.floor(z2 * (B - 1))) : 0;
        buckets[bi].push(cx + x1 * R, cy + y2 * R);
      }
      for (let bi = 0; bi < B; bi++) {
        const arr = buckets[bi];
        if (!arr.length) continue;
        const al = bi === 0 ? 0.07 : 0.28 + 0.62 * (bi / (B - 1));
        const s = bi === 0 ? 0.8 : 1.1 + (bi / (B - 1)) * 0.9;
        ctx.fillStyle = `rgba(246,235,214,${al.toFixed(2)})`;
        ctx.beginPath();
        for (let k = 0; k < arr.length; k += 2) ctx.rect(arr[k] - s / 2, arr[k + 1] - s / 2, s, s);
        ctx.fill();
      }
      // rings
      ctx.strokeStyle = 'rgba(246,235,214,.16)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(cx, cy, R * 1.0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(-0.38);
      ctx.strokeStyle = 'rgba(184,131,42,.35)';
      ctx.beginPath();
      ctx.ellipse(0, 0, R * 1.32, R * 0.36, 0, 0, Math.PI * 2);
      ctx.stroke();
      const sx = Math.cos(t * 0.5) * R * 1.32;
      const sy = Math.sin(t * 0.5) * R * 0.36;
      ctx.fillStyle = '#E3B864';
      ctx.beginPath();
      ctx.arc(sx, sy, 3.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      // pings
      pins.forEach(([lon, lat], i) => {
        const cl = Math.cos(lat);
        const x0 = Math.sin(lon) * cl;
        const z0 = Math.cos(lon) * cl;
        const y0 = Math.sin(lat);
        const x1 = x0 * ca + z0 * sa;
        const z1 = -x0 * sa + z0 * ca;
        const y2 = y0 * ct - z1 * st;
        const z2 = y0 * st + z1 * ct;
        if (z2 < 0.05) return;
        const px = cx + x1 * R;
        const py = cy + y2 * R;
        const on = act.current % 4 === i;
        const ph = (t * 0.7 + i * 0.37) % 1;
        ctx.strokeStyle = `rgba(227,184,100,${(1 - ph) * (on ? 0.95 : 0.5)})`;
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.arc(px, py, 3 + ph * (on ? 30 : 20), 0, Math.PI * 2);
        ctx.stroke();
        ctx.fillStyle = on ? '#FFE2A3' : '#E3B864';
        ctx.beginPath();
        ctx.arc(px, py, on ? 4.2 : 3, 0, Math.PI * 2);
        ctx.fill();
      });
    };
    raf = requestAnimationFrame(draw);
    return () => {
      cancelAnimationFrame(raf);
      io.disconnect();
      ro.disconnect();
    };
  }, []);
  return (
    <div className="relative aspect-square w-full">
      <canvas ref={ref} aria-hidden="true" className="absolute inset-0 h-full w-full" />
    </div>
  );
}

export function Plans({ lang, onList, onSample }: { lang: Language; onList: () => void; onSample: () => void }) {
  const am = lang === 'am';
  const ref = useRef<HTMLDivElement>(null);
  const seen = useInView(ref);
  const [active, setActive] = useState(1);
  const items = PILLARS[lang];
  useEffect(() => {
    if (!seen || prefersReducedMotion()) return;
    const id = window.setInterval(() => setActive((a) => (a + 1) % 4), 3200);
    return () => window.clearInterval(id);
  }, [seen]);

  const Card = ({ i, right }: { i: number; right?: boolean }) => {
    const p = items[i];
    const on = active === i;
    return (
      <div className={`transition-opacity duration-700 ${on ? 'opacity-100' : 'opacity-55'} ${right ? 'lg:text-right' : ''}`}>
        <div className={`flex items-baseline gap-3 ${right ? 'lg:flex-row-reverse' : ''}`}>
          <h3 className="fx-display text-[clamp(30px,3.4vw,46px)]">{p.name}</h3>
          {'hot' in p && p.hot && <span className="text-[12px] font-medium text-[#E3B864]">{am ? 'በብዛት የሚመረጥ' : 'Most chosen'}</span>}
        </div>
        <span className={`mt-2 block h-px bg-[#E3B864] transition-[width] duration-700 ${right ? 'lg:ml-auto' : ''}`} style={{ width: on ? '64px' : '20px' }} />
        <p className={`mt-3 max-w-[32ch] text-[14px] leading-snug text-[#F6EBD6]/75 ${right ? 'lg:ml-auto' : ''}`}>{p.line}</p>
      </div>
    );
  };

  return (
    <section className="relative overflow-hidden bg-[#1D120B] py-24 text-[#F6EBD6] sm:py-32">
      <div ref={ref} className="px-5 sm:px-8">
        <div className="mx-auto flex max-w-[1200px] items-center justify-between fx-hud !text-[#F6EBD6]/60">
          <span className="flex items-center gap-2"><span className="fx-dot" />{am ? 'ፓኬጆች' : 'Plans'}</span>
          <span>{am ? 'ለንግድ ባለቤቶች' : 'For business owners'}</span>
        </div>
        <h2 className="mx-auto mt-10 max-w-[18ch] text-center text-[clamp(34px,5.6vw,76px)] font-medium leading-[1.02] tracking-[-0.03em]">
          <Scramble text={am ? 'ንግድዎን በመስመር ላይ ያሳዩ' : 'Get your shop online'} run={seen} />
        </h2>
        <p className="mx-auto mt-5 max-w-[48ch] text-center text-[15px] leading-relaxed text-[#F6EBD6]/70">
          {am
            ? 'ደንበኞችዎ ስልካቸው ላይ ናቸው። ሜኑዎን፣ ዋጋዎን እና አድራሻዎን በአንድ ሊንክ ያሳዩ፤ ትዕዛዝ በቀጥታ ወደ ዋትስአፕዎ ይመጣል።'
            : 'Your customers are on their phones. Give them one link with your menu, prices and location, and let orders land straight in your WhatsApp.'}
        </p>

        <div className="mx-auto mt-6 grid max-w-[1200px] items-center gap-x-6 gap-y-8 lg:mt-2 lg:grid-cols-[1fr_minmax(380px,560px)_1fr]">
          <div className="hidden lg:flex lg:flex-col lg:gap-24">
            <Card i={0} />
            <Card i={1} />
          </div>
          <div className="mx-auto w-full max-w-[560px] lg:order-none">
            <Globe active={active} />
          </div>
          <div className="hidden lg:flex lg:flex-col lg:gap-24">
            <Card i={2} right />
            <Card i={3} right />
          </div>
          <div className="grid grid-cols-1 gap-8 sm:grid-cols-2 lg:hidden">
            {[0, 1, 2, 3].map((i) => <Card key={i} i={i} />)}
          </div>
        </div>

        <div className="mt-12 flex flex-wrap justify-center gap-3">
          <a
            href={wa(am ? 'ሰላም! ስለ ሚኒ-ዌብሳይት እና ተመራጭ ፓኬጆች መረጃ እፈልጋለሁ።' : 'Hi! I would like to know more about getting a Mini-site for my business.')}
            target="_blank"
            rel="noopener noreferrer"
            className="rounded-full bg-[#F6EBD6] px-6 py-3 text-[15px] font-semibold text-[#2A1B12] transition-transform duration-300 hover:scale-[1.04]"
          >
            {am ? 'በዋትስአፕ ይጠይቁን' : 'Ask us on WhatsApp'}
          </a>
          <button type="button" onClick={onList} className="cursor-pointer rounded-full border border-[#F6EBD6]/35 px-6 py-3 text-[15px] font-medium transition-colors hover:bg-[#F6EBD6]/10">
            {am ? 'ንግድዎን ያስመዝግቡ' : 'List your business'}
          </button>
          <button type="button" onClick={onSample} className="fx-link cursor-pointer px-4 py-3 text-[15px] font-medium text-[#F6EBD6]/65 hover:text-[#F6EBD6]">
            {am ? 'የናሙና ሚኒ-ዌብሳይት ይመልከቱ' : 'See a sample mini-site'}
          </button>
        </div>
      </div>
    </section>
  );
}
