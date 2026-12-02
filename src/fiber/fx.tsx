import { useEffect, useRef, useState, type RefObject } from 'react';

export const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));
export const easeOut = (x: number) => 1 - Math.pow(1 - x, 3);

// The motion is the point of this site, and many phones have the OS "Reduce Motion" switch on
// without the owner knowing, which silently froze whole sections. So it is not honoured here.
export const prefersReducedMotion = () => false;

/** true once the element has entered the viewport (stays true). */
export function useInView<T extends Element>(ref: RefObject<T | null>, rootMargin = '0px 0px -15% 0px') {
  const [seen, setSeen] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el || seen) return;
    const io = new IntersectionObserver(
      ([e]) => {
        if (e.isIntersecting) {
          setSeen(true);
          io.disconnect();
        }
      },
      { rootMargin }
    );
    io.observe(el);
    return () => io.disconnect();
  }, [ref, rootMargin, seen]);
  return seen;
}

/** live visibility (toggles), used to pause canvases offscreen */
export function useVisible<T extends Element>(ref: RefObject<T | null>) {
  const vis = useRef(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => (vis.current = e.isIntersecting));
    io.observe(el);
    return () => io.disconnect();
  }, [ref]);
  return vis;
}

const LATIN = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789#%&*/<>_';
const ETHIOPIC = 'ሀለሐመሠረሰሸቀበቨተቸኀነኘአከኸወዐዘዠየደጀገጠጨጰጸፀፈፐ';

/** text decode effect: random glyphs settle into the real string, left to right */
export function useScramble(text: string, run: boolean, duration = 750) {
  const [out, setOut] = useState(text);
  useEffect(() => {
    if (!run || prefersReducedMotion()) {
      setOut(text);
      return;
    }
    const set = /[ሀ-፿]/.test(text) ? ETHIOPIC : LATIN;
    const t0 = performance.now();
    let raf = 0;
    const tick = (now: number) => {
      const p = clamp((now - t0) / duration, 0, 1);
      const fixed = Math.floor(p * text.length);
      let s = '';
      for (let i = 0; i < text.length; i++) {
        const ch = text[i];
        s += i < fixed || ch === ' ' ? ch : set[(Math.random() * set.length) | 0];
      }
      setOut(s);
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [text, run, duration]);
  return out;
}

export function Scramble({ text, run, className }: { text: string; run: boolean; className?: string }) {
  const s = useScramble(text, run);
  return (
    <span className={className} aria-label={text}>
      <span aria-hidden="true">{s}</span>
    </span>
  );
}

/** SVG filters for the RGB-split glitch (referenced from CSS) */
export function GlitchDefs() {
  return (
    <svg aria-hidden="true" width="0" height="0" style={{ position: 'absolute' }}>
      <defs>
        {[
          ['fx-rgb-a', 9, -7],
          ['fx-rgb-b', -8, 6],
        ].map(([id, r, b]) => (
          <filter key={id as string} id={id as string} x="-5%" y="0" width="110%" height="100%" colorInterpolationFilters="sRGB">
            <feColorMatrix in="SourceGraphic" type="matrix" values="1 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 1 0" result="r" />
            <feOffset in="r" dx={r as number} result="r2" />
            <feColorMatrix in="SourceGraphic" type="matrix" values="0 0 0 0 0  0 1 0 0 0  0 0 0 0 0  0 0 0 1 0" result="g" />
            <feColorMatrix in="SourceGraphic" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 1 0 0  0 0 0 1 0" result="b" />
            <feOffset in="b" dx={b as number} result="b2" />
            <feBlend in="r2" in2="g" mode="screen" result="rg" />
            <feBlend in="rg" in2="b2" mode="screen" />
          </filter>
        ))}
      </defs>
    </svg>
  );
}

/** HUD corner brackets around a box */
export function Corners({ inset = 12 }: { inset?: number }) {
  const s = { top: inset, left: inset, right: inset, bottom: inset };
  return (
    <>
      <span className="fx-corner border-t border-l" style={{ top: s.top, left: s.left }} />
      <span className="fx-corner border-t border-r" style={{ top: s.top, right: s.right }} />
      <span className="fx-corner border-b border-l" style={{ bottom: s.bottom, left: s.left }} />
      <span className="fx-corner border-b border-r" style={{ bottom: s.bottom, right: s.right }} />
    </>
  );
}
