import { useEffect, useRef, useState } from 'react';
import type { Language } from '../i18n';
import { prefersReducedMotion } from './fx';
import bowl from '../assets/images/kitfo_bowl.webp';

type Key = 'cheese' | 'greens' | 'meat' | 'injera';

const COPY = {
  en: {
    title: 'Kitfo',
    hint: 'Drag to spin. Tap a part.',
    back: 'Put it back',
    parts: {
      meat: { name: 'Kitfo', line: 'Minced beef, warmed in spiced butter with mitmita and a little cardamom.' },
      injera: { name: 'Injera', line: 'Soft, sour flatbread, rolled to scoop everything up by hand.' },
      greens: { name: 'Gomen', line: 'Collard greens, cooked down gently with garlic and ginger.' },
      cheese: { name: 'Ayib', line: 'Fresh, mild cottage cheese that cools the mitmita.' },
    },
  },
  am: {
    title: 'ክትፎ',
    hint: 'ለማሽከርከር ይጎትቱ። ክፍል ይንኩ።',
    back: 'መልሰው',
    parts: {
      meat: { name: 'ክትፎ', line: 'የተፈጨ ሥጋ፣ በቅመም ቅቤ ከሚጥሚጣ እና ከትንሽ ኮረሪማ ጋር።' },
      injera: { name: 'እንጀራ', line: 'ለስላሳ እና ጎምዛዛ፣ በእጅ ለመብላት የተጠቀለለ።' },
      greens: { name: 'ጎመን', line: 'በነጭ ሽንኩርት እና ዝንጅብል ቀስ ብሎ የበሰለ።' },
      cheese: { name: 'አይብ', line: 'ሚጥሚጣውን የሚያቀዘቅዝ ትኩስ ለስላሳ አይብ።' },
    },
  },
};



/* part centres as a fraction of the photo (795 x 816) */
const SPOTS: { k: Key; x: number; y: number }[] = [
  { k: 'injera', x: 0.24, y: 0.3 },
  { k: 'meat', x: 0.46, y: 0.52 },
  { k: 'greens', x: 0.73, y: 0.58 },
  { k: 'cheese', x: 0.59, y: 0.75 },
];
const SQ = 0.84; // the bowl sits on a table, so the turn is squashed a little

export function KitfoStage({ lang, phone }: { lang: Language; phone: boolean }) {
  const t = COPY[lang];
  const S = phone ? 158 : 420;
  const [sel, setSel] = useState<Key | null>(null);
  const selRef = useRef<Key | null>(null);
  selRef.current = sel;
  const imgRef = useRef<HTMLDivElement>(null);
  const dotRefs = useRef<Record<string, HTMLButtonElement | null>>({});
  const st = useRef({ a: 0, v: 0, drag: false, lastX: 0 });

  useEffect(() => {
    const reduce = prefersReducedMotion();
    let raf = 0;
    let last = performance.now();
    const R = S * 0.5;
    const D = phone ? 22 : 34;
    const H = S * (816 / 795);
    const frame = (now: number) => {
      raf = requestAnimationFrame(frame);
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const s = st.current;
      if (!s.drag) {
        const target = reduce || selRef.current ? 0 : 9; // deg per second on its own
        s.v += (target - s.v) * Math.min(1, dt * 2.4);
        s.a += s.v * dt;
      }
      const rad = (s.a * Math.PI) / 180;
      const c = Math.cos(rad);
      const sn = Math.sin(rad);
      if (imgRef.current) imgRef.current.style.transform = `scaleY(${SQ}) rotate(${s.a.toFixed(2)}deg)`;
      for (const sp of SPOTS) {
        const el = dotRefs.current[sp.k];
        if (!el) continue;
        const lx = (sp.x - 0.5) * S;
        const ly = (sp.y - 0.5) * H;
        const x = R + lx * c - ly * sn;
        const y = H / 2 + (lx * sn + ly * c) * SQ;
        el.style.transform = `translate3d(${(x - D / 2).toFixed(1)}px, ${(y - D / 2).toFixed(1)}px, 0)`;
      }
    };
    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
  }, [S, phone]);

  const down = (e: React.PointerEvent) => {
    st.current.drag = true;
    st.current.lastX = e.clientX;
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
  };
  const move = (e: React.PointerEvent) => {
    const s = st.current;
    if (!s.drag) return;
    const d = (e.clientX - s.lastX) * 0.6;
    s.lastX = e.clientX;
    s.a += d;
    s.v = d * 40;
  };
  const up = () => {
    st.current.drag = false;
  };

  const part = sel ? t.parts[sel] : t.parts.meat;
  return (
    <div className="select-none" style={{ width: S }}>
      <div
        className="relative cursor-grab touch-pan-y active:cursor-grabbing"
        style={{ width: S, height: S * (816 / 795) * SQ + 8 }}
        onPointerDown={down}
        onPointerMove={move}
        onPointerUp={up}
        onPointerCancel={up}
        role="group"
        aria-label={t.title}
      >
        <div aria-hidden="true" className="absolute left-[8%] right-[8%] bottom-0 h-[16%] rounded-[50%] bg-[#2A1B12]/25 blur-[12px]" />
        <div className="absolute left-0 top-0" style={{ width: S, height: S * (816 / 795), transformOrigin: '50% 50%', marginTop: -(S * (816 / 795) * (1 - SQ)) / 2 }}>
          <div ref={imgRef} className="h-full w-full will-change-transform" style={{ transformOrigin: '50% 50%' }}>
            <img src={bowl} alt="" draggable={false} className="h-full w-full object-contain drop-shadow-[0_14px_20px_rgba(42,27,18,.35)]" />
          </div>
          {SPOTS.map((sp) => (
            <button
              key={sp.k}
              ref={(el) => {
                dotRefs.current[sp.k] = el;
              }}
              type="button"
              aria-label={t.parts[sp.k].name}
              aria-pressed={sel === sp.k}
              onPointerDown={(e) => e.stopPropagation()}
              onClick={() => setSel((c) => (c === sp.k ? null : sp.k))}
              className="absolute left-0 top-0 grid cursor-pointer place-items-center rounded-full"
              style={{ width: phone ? 22 : 34, height: phone ? 22 : 34 }}
            >
              <span className={`absolute inset-0 rounded-full border ${sel === sp.k ? 'border-[#FFE2A3] bg-[#2A1B12]/55' : 'border-white/70 bg-[#2A1B12]/30'} backdrop-blur-[2px] transition-colors`} />
              <span className={`relative h-2.5 w-2.5 rounded-full ${sel === sp.k ? 'bg-[#FFE2A3]' : 'bg-white'}`} />
              <span aria-hidden="true" className="fx-ping absolute inset-0 rounded-full border border-white/70" />
            </button>
          ))}
        </div>
      </div>
      <div className="mt-3">
        <div key={sel ?? 'none'} className="fx-blurin">
          <div className="text-[17px] sm:text-[19px] font-semibold tracking-tight text-[#24160d]">{part.name}</div>
          <p className="mt-1 max-w-[30ch] text-[12.5px] sm:text-[13.5px] leading-snug text-[#24160d]/75">{sel ? part.line : t.hint}</p>
        </div>
      </div>
    </div>
  );
}
