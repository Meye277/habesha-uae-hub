import { lazy, Suspense, useEffect, useRef } from 'react';
import { ADMIN_WHATSAPP_NUMBER, SITE_NAME } from '../config';
import type { Language } from '../i18n';
import { prefersReducedMotion } from './fx';

const SiteQr = lazy(() => import('./QrCard').then((m) => ({ default: m.SiteQr })));
const wa = (text: string) => `https://wa.me/${ADMIN_WHATSAPP_NUMBER}?text=${encodeURIComponent(text)}`;

/** slow silk ribbons drawn on a small canvas, blurred by CSS (Safari-safe) */
function SilkCanvas() {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const cv = ref.current;
    if (!cv) return;
    const ctx = cv.getContext('2d');
    if (!ctx) return;
    const reduce = prefersReducedMotion();
    let vis = true;
    let raf = 0;
    const size = () => {
      const r = cv.getBoundingClientRect();
      cv.width = Math.max(120, Math.round(r.width / 6));
      cv.height = Math.max(120, Math.round(r.height / 6));
    };
    size();
    const io = new IntersectionObserver(([e]) => (vis = e.isIntersecting), { threshold: 0 });
    io.observe(cv);
    window.addEventListener('resize', size);
    const N = 24;
    let lastDraw = 0;
    const draw = (now: number) => {
      raf = requestAnimationFrame(draw);
      if (!vis || now - lastDraw < 33) return; // 30 fps is plenty for slow silk
      lastDraw = now;
      const t = reduce ? 4 : now / 1000;
      const w = cv.width;
      const h = cv.height;
      ctx.globalCompositeOperation = 'source-over';
      ctx.fillStyle = '#1D120B';
      ctx.fillRect(0, 0, w, h);
      ctx.globalCompositeOperation = 'lighter';
      ctx.lineCap = 'round';
      for (let k = 0; k < N; k++) {
        const u = k / (N - 1);
        const warm = u > 0.5;
        ctx.strokeStyle = warm ? `rgba(222,190,140,${0.09 + 0.06 * Math.sin(u * 9 + t * 0.3)})` : `rgba(246,235,214,${0.06 + 0.05 * u})`;
        ctx.lineWidth = h * (0.04 + 0.06 * Math.sin(u * 3.14));
        ctx.beginPath();
        for (let x = 0; x <= w; x += 10) {
          const nx = x / w;
          const y =
            h * (0.18 + 0.64 * u) +
            Math.sin(nx * 3.2 + t * 0.22 + u * 2.4) * h * 0.2 +
            Math.sin(nx * 6.1 - t * 0.17 + u * 5.2) * h * 0.07 * (0.4 + u);
          if (x === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.stroke();
      }
    };
    raf = requestAnimationFrame(draw);
    return () => {
      cancelAnimationFrame(raf);
      io.disconnect();
      window.removeEventListener('resize', size);
    };
  }, []);
  return <canvas ref={ref} aria-hidden="true" className="pointer-events-none absolute inset-0 h-full w-full" style={{ transform: 'scale(1.04)' }} />;
}

export function Silk({ lang, onList }: { lang: Language; onList: () => void }) {
  const am = lang === 'am';
  return (
    <footer className="relative min-h-[100svh] overflow-hidden bg-[#1D120B] text-[#F6EBD6]">
      <SilkCanvas />
      <div className="pointer-events-none absolute inset-0" style={{ background: 'radial-gradient(70% 60% at 50% 48%, rgba(29,18,11,.55), transparent 70%), linear-gradient(180deg,#1D120B 0%,transparent 22%)' }} />
      <div className="relative z-10 flex min-h-[100svh] flex-col items-center justify-center px-6 pb-32 pt-24 text-center">
        <span className="inline-flex items-center gap-2 rounded-full border border-[#F6EBD6]/20 bg-[#F6EBD6]/5 px-3.5 py-1.5 text-[12px] backdrop-blur-sm">
          <span className="fx-dot fx-blink" style={{ background: 'var(--honey)' }} />
          {am ? 'ዛሬ እንመልሳለን' : 'We reply the same day'}
        </span>
        <h2 className="mt-7 max-w-[20ch] text-[clamp(30px,5.4vw,68px)] font-medium leading-[1.05] tracking-[-0.03em]">
          {am ? 'የሀበሻ ንግድ አለዎት? በካርታው ላይ እናስቀምጠው።' : 'Run a Habesha business? Let’s put it on the map.'}
        </h2>
        <p className="mt-5 max-w-[44ch] text-[15px] leading-relaxed text-[#F6EBD6]/70">
          {am ? 'አንድ መልዕክት ይላኩ፣ ገጽዎን፣ ሜኑዎን እና QR ፖስተርዎን እናዘጋጃለን።' : 'Send one message. We set up your page, your menu and a QR poster for your door.'}
        </p>
        <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
          <button type="button" onClick={onList} className="cursor-pointer rounded-full bg-[#F6EBD6] px-6 py-3 text-[15px] font-semibold text-[#2A1B12] transition-transform duration-300 hover:scale-[1.04] active:scale-95">
            {am ? 'ንግድዎን ያስመዝግቡ' : 'List your business'}
          </button>
          <a
            href={wa(am ? 'ሰላም! ንግዴን በሀበሻ UAE ሃብ ላይ ማስመዝገብ እፈልጋለሁ።' : 'Hi! I want to put my business on Habesha UAE Hub.')}
            target="_blank"
            rel="noopener noreferrer"
            className="rounded-full border border-[#F6EBD6]/35 px-6 py-3 text-[15px] font-medium transition-colors duration-300 hover:bg-[#F6EBD6]/10"
          >
            WhatsApp +{ADMIN_WHATSAPP_NUMBER.replace(/^971(\d{2})(\d{3})(\d+)/, '971 $1 $2 $3')}
          </a>
        </div>
      </div>
      <div className="absolute inset-x-0 bottom-0 z-10 flex flex-wrap items-center justify-between gap-x-6 gap-y-1 px-5 pb-24 text-[12px] text-[#F6EBD6]/55 sm:px-8 sm:pb-8 max-sm:justify-center max-sm:text-center">
        <div className="max-md:hidden"><Suspense fallback={null}><SiteQr lang={lang} /></Suspense></div>
        <span>{am ? 'ሻርጃ፣ ዱባይ፣ አቡ ዳቢ' : 'Sharjah, Dubai, Abu Dhabi'}</span>
        <a href="#about" className="fx-link">{am ? 'ስለ እኛ' : 'About'}</a>
        <span>© 2026 {SITE_NAME}</span>
      </div>
    </footer>
  );
}
