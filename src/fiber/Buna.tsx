import { useEffect, useRef, useState } from 'react';
import type { Language } from '../i18n';
import { clamp, prefersReducedMotion } from './fx';
import { KitfoStage } from './Kitfo';

/*
  Buna. A jebena (the clay coffee pot) floats above a pedestal in the clouds.
  Scroll and it tips and pours a thin stream into a cup. The three colours are the
  three rounds of an Ethiopian coffee ceremony: abol, tona and baraka. The whole
  scene is drawn in SVG, and the clouds are painted once on small canvases, so it
  runs the same in Safari, iPhone, Samsung and desktop Chrome.
*/

type RGB = [number, number, number];
const hex = (h: string): RGB => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
const mixc = (a: RGB, b: RGB, t: number): RGB => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const css = (c: RGB) => `rgb(${Math.round(c[0])},${Math.round(c[1])},${Math.round(c[2])})`;
const WHITE: RGB = [255, 255, 255];
const smooth = (x: number) => {
  const t = clamp(x, 0, 1);
  return t * t * (3 - 2 * t);
};

interface Theme {
  top: RGB;
  bot: RGB;
  obj: RGB;
  word: RGB;
  cube: RGB;
  dot: string;
}
const THEMES: Theme[] = [
  { top: hex('#F6EBD6'), bot: hex('#DEC598'), obj: hex('#2A1D16'), word: hex('#D3B97F'), cube: hex('#E0C99E'), dot: '#1E1510' },
  { top: hex('#F6EBD6'), bot: hex('#DEC598'), obj: hex('#D9BD86'), word: hex('#CDAE74'), cube: hex('#E0C99E'), dot: '#D9BD86' },
  { top: hex('#EEF8FF'), bot: hex('#8FCDF0'), obj: hex('#7FC0E8'), word: hex('#6DB5E2'), cube: hex('#AEDAF2'), dot: '#8FD0F5' },
  { top: hex('#FFD7AE'), bot: hex('#FF6A1A'), obj: hex('#FF7A2A'), word: hex('#FF9142'), cube: hex('#FF9A52'), dot: '#FF8A3D' },
];

type JebPart = 'spout' | 'handle' | 'body' | 'neck';
const JEB_KEYS: JebPart[] = ['spout', 'handle', 'body', 'neck'];
const JEB_OUT: Record<JebPart, [number, number, number, number]> = {
  spout: [96, -20, 330, 250],
  handle: [-96, -10, 110, 220],
  body: [0, 70, 200, 420],
  neck: [10, -88, 200, 160],
};

const COPY = {
  en: {
    word: 'BUNA',
    names: ['Black clay', 'Natural clay', 'Sky', 'Ember'],
    lines: [
      'The classic black clay jebena. Three rounds, Abol, Tona and Baraka, poured slowly.',
      'Natural clay, fired and left its warm colour.',
      'A sky blue jebena for a fresh morning.',
      'A bright ember jebena, warm like the coals under it.',
    ],
    cta: 'Find coffee spots',
    colour: 'Colour',
    hint: 'Scroll to pour',
    outro: 'Now, inside the directory',
    partsLabel: 'Jebena parts',
    jp: { spout: 'Spout', handle: 'Handle', body: 'Body', neck: 'Neck' },
    jpLine: { spout: 'The long spout lets the coffee pour thin and slow.', handle: 'A wide handle so a hot jebena can be held and tipped.', body: 'Black clay body, fired to keep the coffee hot.', neck: 'Woven straw rings and a narrow mouth that keep the heat in.' },
    label: 'Buna, the coffee ceremony',
    eyebrow: 'The Habesha business directory for the UAE',
    h1: 'Every Habesha business in the UAE. One tap away.',
    desc: 'Find the injera you miss, a barber who gets your fade, a safe car lift between Sharjah and Dubai, or a cargo run home. See real menus, opening hours and exact locations, then message the owner straight on WhatsApp.',
    search: 'Search injera, barber, cargo…',
    go: 'Search',
    chips: ['Menus and hours', 'Exact locations', 'WhatsApp the owner', 'Community chat and jobs'],
    listings: 'listings',
    categories: 'categories',
    places: 'Sharjah · Dubai · Abu Dhabi',
  },
  am: {
    word: 'ቡና',
    names: ['ጥቁር ጀበና', 'የሸክላ ቀለም', 'ሰማያዊ', 'ብርቱካናማ'],
    lines: [
      'ባህላዊው ጥቁር ጀበና። አቦል፣ ቶና እና በረካ ሦስቱ ዙሮች።',
      'የሸክላው የራሱ ሞቅ ያለ ቀለም።',
      'ለአዲስ ጠዋት ሰማያዊ ጀበና።',
      'እንደ ፍም የሚሞቅ ብርቱካናማ ጀበና።',
    ],
    cta: 'ቡና ቤቶችን ፈልግ',
    colour: 'ቀለም',
    hint: 'ለማፍሰስ ይሸብልሉ',
    outro: 'አሁን፣ ወደ ማውጫው ውስጥ',
    partsLabel: 'የጀበና ክፍሎች',
    jp: { spout: 'አፍ', handle: 'እጀታ', body: 'አካል', neck: 'አንገት' },
    jpLine: { spout: 'ረጅሙ አፍ ቡናው ቀጭን እና ቀስ ብሎ እንዲፈስ ያደርጋል።', handle: 'ትኩስ ጀበናን ለመያዝ እና ለማዘንበል ሰፊ እጀታ።', body: 'ቡናውን ሞቅ የሚያደርግ የጥቁር ሸክላ አካል።', neck: 'ሙቀት የሚይዝ በሳር የተጠለፈ አንገት እና ጠባብ አፍ።' },
    label: 'ቡና',
    eyebrow: 'የሀበሻ ንግዶች ማውጫ በኤምሬትስ',
    h1: 'በኤምሬትስ ያሉ የሀበሻ ንግዶች ሁሉ። በአንድ ንክኪ።',
    desc: 'የናፈቀዎትን እንጀራ፣ የሚመርጡትን ፀጉር ቤት፣ በሻርጃና በዱባይ መካከል አስተማማኝ ካር ሊፍት ወይም ወደ ሀገር ቤት ካርጎ ይፈልጉ። ትክክለኛ ምናሌ፣ የስራ ሰዓት እና ቦታ ይመልከቱ፤ ከዚያ ባለቤቱን በቀጥታ በዋትስአፕ ያግኙ።',
    search: 'እንጀራ፣ ፀጉር ቤት፣ ካርጎ ይፈልጉ…',
    go: 'ፈልግ',
    chips: ['ምናሌ እና ሰዓት', 'ትክክለኛ ቦታ', 'በዋትስአፕ ያግኙ', 'የማህበረሰብ ቻት እና ስራ'],
    listings: 'ዝርዝሮች',
    categories: 'ምድቦች',
    places: 'ሻርጃ · ዱባይ · አቡ ዳቢ',
  },
};

/* ---------- clouds: painted once on small canvases ---------- */
function rng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
function paintCloud(c: HTMLCanvasElement, seed: number) {
  const ctx = c.getContext('2d');
  if (!ctx) return;
  const W = c.width;
  const H = c.height;
  ctx.clearRect(0, 0, W, H);
  const r = rng(seed * 7919 + 13);
  const n = 42;
  for (let k = 0; k < n; k++) {
    const u = r();
    const x = W * (0.14 + 0.72 * u);
    const crown = Math.sin(Math.PI * u); // taller in the middle
    const y = H * (0.66 - 0.28 * crown * r());
    const rad = H * (0.17 + 0.2 * r()) * (0.7 + 0.5 * crown);
    const g = ctx.createRadialGradient(x, y, 0, x, y, rad);
    g.addColorStop(0, 'rgba(255,255,255,0.62)');
    g.addColorStop(0.55, 'rgba(255,255,255,0.28)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, rad, 0, Math.PI * 2);
    ctx.fill();
  }
  // soft flat base so the cloud sits like a bank
  const b = ctx.createLinearGradient(0, H * 0.62, 0, H);
  b.addColorStop(0, 'rgba(255,255,255,0)');
  b.addColorStop(1, 'rgba(255,255,255,0.22)');
  ctx.fillStyle = b;
  ctx.fillRect(W * 0.1, H * 0.62, W * 0.8, H * 0.38);
}

interface CloudCfg {
  x: number; // % of width
  y: number; // % of height
  w: number; // % of width
  sp: number; // scroll speed
  op: number;
  seed: number;
}
const BACK: CloudCfg[] = [
  { x: -10, y: 40, w: 44, sp: 0.16, op: 0.85, seed: 1 },
  { x: 32, y: 34, w: 38, sp: 0.12, op: 0.7, seed: 2 },
  { x: 66, y: 44, w: 46, sp: 0.18, op: 0.9, seed: 3 },
  { x: 4, y: 62, w: 54, sp: 0.26, op: 1, seed: 4 },
  { x: 50, y: 66, w: 56, sp: 0.3, op: 1, seed: 5 },
];
const FRONT: CloudCfg[] = [
  { x: -16, y: 68, w: 66, sp: 0.55, op: 1, seed: 6 },
  { x: 24, y: 76, w: 60, sp: 0.7, op: 1, seed: 7 },
  { x: 58, y: 70, w: 70, sp: 0.62, op: 1, seed: 8 },
  { x: 82, y: 82, w: 58, sp: 0.85, op: 1, seed: 9 },
  { x: -8, y: 94, w: 78, sp: 1.0, op: 1, seed: 10 },
  { x: 40, y: 98, w: 84, sp: 1.1, op: 1, seed: 11 },
];

function CloudLayer({ cfgs, innerRefs, phone }: { cfgs: CloudCfg[]; innerRefs: React.MutableRefObject<(HTMLDivElement | null)[]>; phone: boolean }) {
  const cvs = useRef<(HTMLCanvasElement | null)[]>([]);
  useEffect(() => {
    cvs.current.forEach((c, i) => c && paintCloud(c, cfgs[i].seed));
  }, [cfgs]);
  return (
    <>
      {cfgs.map((c, i) => (
        <div
          key={c.seed}
          ref={(el) => {
            innerRefs.current[i] = el;
          }}
          className="pointer-events-none absolute will-change-transform"
          style={{ left: `${c.x}%`, top: `${c.y}%`, width: `${c.w * (phone ? 1.7 : 1)}%`, opacity: c.op, aspectRatio: '640 / 280' }}
        >
          <canvas
            ref={(el) => {
              cvs.current[i] = el;
            }}
            width={phone ? 420 : 640}
            height={phone ? 184 : 280}
            className="h-full w-full"
          />
        </div>
      ))}
    </>
  );
}

/* ---------- the jebena (local coordinates, pivot at 200,400) ---------- */
const PIV = { x: 200, y: 400 };
const TIP = { x: 316, y: 166 }; // spout tip, local

interface Props {
  lang: Language;
  ready: boolean;
  count: number;
  catCount: number;
  onSearch: (q: string) => void;
  onFindCafes: () => void;
}

export function BunaScene({ lang, ready, count, catCount, onSearch, onFindCafes }: Props) {
  const t = COPY[lang];
  const secRef = useRef<HTMLElement>(null);
  const bgRef = useRef<HTMLDivElement>(null);
  const jebRef = useRef<SVGGElement>(null);
  const streamRef = useRef<SVGPathElement>(null);
  const streamHi = useRef<SVGPathElement>(null);
  const coffeeRef = useRef<SVGEllipseElement>(null);
  const shadowRef = useRef<SVGEllipseElement>(null);
  const pedRef = useRef<SVGGElement>(null);
  const wordRef = useRef<HTMLDivElement>(null);
  const heroRef = useRef<HTMLDivElement>(null);
  const capRef = useRef<HTMLDivElement>(null);
  const kitRef = useRef<HTMLDivElement>(null);
  const jebParts = useRef<Partial<Record<JebPart, SVGGElement | null>>>({});
  const [jp, setJp] = useState<JebPart | null>(null);
  const jpRef = useRef<JebPart | null>(null);
  jpRef.current = jp;
  const jpPose = useRef<Record<JebPart, number>>({ spout: 0, handle: 0, body: 0, neck: 0 });
  const [q, setQ] = useState('');
  const backRefs = useRef<(HTMLDivElement | null)[]>([]);
  const frontRefs = useRef<(HTMLDivElement | null)[]>([]);
  const svgRef = useRef<SVGSVGElement>(null);
  const [theme, setTheme] = useState(0);
  const themeRef = useRef(0);
  const veilRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const irisRef = useRef<HTMLDivElement>(null);
  const barTRef = useRef<HTMLDivElement>(null);
  const barBRef = useRef<HTMLDivElement>(null);
  const outRef = useRef<HTMLDivElement>(null);
  const lineRef = useRef<HTMLSpanElement>(null);
  const swRef = useRef<HTMLDivElement>(null);
  themeRef.current = theme;
  const [phone, setPhone] = useState(false);
  useEffect(() => {
    const on = () => setPhone(window.innerWidth < 800 || window.innerHeight > window.innerWidth * 1.2);
    on();
    window.addEventListener('resize', on);
    return () => window.removeEventListener('resize', on);
  }, []);

  useEffect(() => {
    const sec = secRef.current;
    const svg = svgRef.current;
    if (!sec || !svg) return;
    const reduce = prefersReducedMotion();
    const stops = Array.from(svg.querySelectorAll<SVGStopElement>('stop[data-c]')).map((el) => {
      const [role, amt] = (el.dataset.c as string).split(':');
      return { el, role, amt: parseFloat(amt || '0') };
    });
    const colr = {
      top: [...THEMES[themeRef.current].top] as RGB,
      bot: [...THEMES[themeRef.current].bot] as RGB,
      obj: [...THEMES[themeRef.current].obj] as RGB,
      word: [...THEMES[themeRef.current].word] as RGB,
      cube: [...THEMES[themeRef.current].cube] as RGB,
    };
    let raf = 0;
    let lastSig = '';
    let mx = 0.5;
    let q = 0;
    let sp = 0;
    const onMove = (e: PointerEvent) => {
      if (e.pointerType === 'touch') return;
      mx = e.clientX / window.innerWidth;
    };
    window.addEventListener('pointermove', onMove, { passive: true });

    const thB = 66;
    const tipRot = (th: number, s: number) => {
      const a = (th * Math.PI) / 180;
      const dx = TIP.x - PIV.x;
      const dy = TIP.y - PIV.y;
      return { x: (dx * Math.cos(a) - dy * Math.sin(a)) * s, y: (dx * Math.sin(a) + dy * Math.cos(a)) * s };
    };
    const pivA = { x: 500, y: 384 };

    const tick = (now: number) => {
      const r = sec.getBoundingClientRect();
      const vh = window.innerHeight;
      const vw = window.innerWidth;
      const scrollable = r.height - vh;
      const sceneLen = Math.min(scrollable, vh * 1.6);
      const p = sceneLen > 0 ? clamp(-r.top / sceneLen, 0, 1) : 0;
      const oq = scrollable > sceneLen ? clamp((-r.top - sceneLen) / (scrollable - sceneLen), 0, 1) : 0;
      const isPh = vw < 800 || vh > vw * 1.2;
      const sB = isPh ? 0.6 : 0.74;
      const tb = tipRot(thB, sB);
      // the spout tip ends up just left of the cup so the stream arcs down into it
      const pivB = { x: (isPh ? 462 : 432) - tb.x, y: 372 - tb.y };
      const tgtQ = smooth((p - 0.1) / 0.42);
      q += (tgtQ - q) * (reduce ? 1 : 0.14);
      const tgtF = smooth((p - 0.56) / 0.28);
      sp += (tgtF - sp) * (reduce ? 1 : 0.14);
      const pour = smooth((p - 0.5) / 0.1) * (1 - smooth((p - 0.84) / 0.06));

      // colours ease towards the chosen theme
      const T = THEMES[themeRef.current];
      const k = reduce ? 1 : 0.09;
      (['top', 'bot', 'obj', 'word', 'cube'] as const).forEach((key) => {
        colr[key] = mixc(colr[key], T[key], k);
      });
      const sig = `${css(colr.top)}${css(colr.bot)}${css(colr.obj)}${css(colr.word)}${css(colr.cube)}`;
      if (sig !== lastSig) {
        lastSig = sig;
        if (bgRef.current) bgRef.current.style.background = `linear-gradient(180deg, ${css(colr.top)} 0%, ${css(mixc(colr.top, colr.bot, 0.55))} 52%, ${css(colr.bot)} 100%)`;
        if (wordRef.current) wordRef.current.style.color = css(colr.word);
        for (const s of stops) {
          const base = s.role === 'cube' ? colr.cube : colr.obj;
          const f = 1 + s.amt; // darker keeps the hue instead of going muddy
          const c: RGB = s.amt >= 0 ? mixc(base, WHITE, s.amt) : [base[0] * f * 0.96, base[1] * f * 0.9, base[2] * f * 0.86];
          s.el.setAttribute('stop-color', css(c));
        }
      }

      // jebena pose
      const bob = reduce ? 0 : Math.sin(now * 0.0016) * 9 * (1 - q * 0.75);
      const sway = reduce ? 0 : Math.sin(now * 0.0011) * 1.4 * (1 - q);
      const th = thB * q + sway;
      const sA = isPh ? 0.62 : 0.86;
      const sc = sA + (sB - sA) * q;
      const pyA = isPh ? 335 : pivA.y;
      const px = pivA.x + (pivB.x - pivA.x) * q + (mx - 0.5) * 16 * (1 - q);
      const py = pyA + (pivB.y - pyA) * q + bob * (isPh ? 0.6 : 1) + (isPh ? 46 * q : 0);
      jebRef.current?.setAttribute('transform', `translate(${px.toFixed(1)} ${py.toFixed(1)}) rotate(${th.toFixed(2)}) scale(${sc.toFixed(3)})`);
      const tip = tipRot(th, sc);
      const tx = px + tip.x;
      const ty = py + tip.y;

      // stream into the cup
      const cy = 568 - 6 - sp * 14; // coffee surface
      // leaves the spout sideways, then falls: a curve from top to bottom
      const path = `M ${tx.toFixed(1)} ${ty.toFixed(1)} Q 500 ${(ty + 4).toFixed(1)} 500 ${cy.toFixed(1)}`;
      for (const el of [streamRef.current, streamHi.current]) {
        if (!el) continue;
        el.setAttribute('d', path);
        // real lengths instead of pathLength, which Safari handles unevenly
        const len = el.getTotalLength() || 1;
        el.style.strokeDasharray = `${len.toFixed(1)} ${(len + 4).toFixed(1)}`;
        el.style.strokeDashoffset = (len * (1 - pour)).toFixed(1);
        el.style.opacity = pour > 0.01 ? '1' : '0';
      }
      if (coffeeRef.current) {
        const e = coffeeRef.current;
        e.setAttribute('cy', cy.toFixed(1));
        e.setAttribute('rx', (21 + sp * 9).toFixed(1));
        e.setAttribute('ry', (4.4 + sp * 3).toFixed(1));
        e.style.opacity = String(clamp(pour * 1.4 + sp, 0, 1));
      }
      // contact shadow on the pedestal follows the pot's height
      if (shadowRef.current) {
        const h = clamp((470 - py) / 160, 0, 1);
        shadowRef.current.setAttribute('cx', String(px));
        shadowRef.current.setAttribute('rx', String(70 + 30 * q));
        shadowRef.current.style.opacity = String((0.1 + 0.26 * h).toFixed(3));
      }
      pedRef.current?.setAttribute('transform', `translate(${((mx - 0.5) * -8).toFixed(1)} 0)`);

      // clouds drift up as you scroll; the front bank closes over the scene at the end
      const close = smooth((p - 0.8) / 0.2);
      backRefs.current.forEach((el, i) => {
        if (!el) return;
        const c = BACK[i];
        const dx = reduce ? 0 : Math.sin(now * 0.00018 + i * 1.7) * 18;
        el.style.transform = `translate3d(${dx.toFixed(1)}px, ${(-p * c.sp * vh * 0.6).toFixed(1)}px, 0)`;
      });
      frontRefs.current.forEach((el, i) => {
        if (!el) return;
        const c = FRONT[i];
        const dx = reduce ? 0 : Math.sin(now * 0.00022 + i * 2.3) * 26;
        el.style.transform = `translate3d(${dx.toFixed(1)}px, ${(-p * c.sp * vh * 0.3 - close * vh * 1.05).toFixed(1)}px, 0)`;
      });
      if (wordRef.current) wordRef.current.style.transform = `translate3d(0, ${(-p * vh * 0.22).toFixed(1)}px, 0)`;
      const hOp = 1 - smooth((p - 0.16) / 0.16);
      const cOp = smooth((p - 0.3) / 0.16) * (1 - smooth((p - 0.9) / 0.06));
      if (heroRef.current) {
        heroRef.current.style.opacity = hOp.toFixed(3);
        heroRef.current.style.visibility = hOp < 0.02 ? 'hidden' : 'visible';
        heroRef.current.style.transform = `translate3d(0, ${(-(1 - hOp) * 24).toFixed(1)}px, 0)`;
      }
      if (swRef.current) {
        swRef.current.style.opacity = cOp.toFixed(3);
        swRef.current.style.pointerEvents = cOp < 0.4 ? 'none' : 'auto';
      }
      if (capRef.current) {
        capRef.current.style.opacity = cOp.toFixed(3);
        capRef.current.style.visibility = cOp < 0.02 ? 'hidden' : 'visible';
      }
      {
        const cur = jpRef.current;
        const wob = Math.sin(performance.now() * 0.0016);
        JEB_KEYS.forEach((k) => {
          const g = jebParts.current[k];
          if (!g) return;
          jpPose.current[k] += ((cur === k ? 1 : 0) - jpPose.current[k]) * 0.1;
          const e = jpPose.current[k];
          const [dx, dy, ox, oy] = JEB_OUT[k];
          g.setAttribute('transform', `translate(${(dx * e).toFixed(1)} ${(dy * e).toFixed(1)}) rotate(${(wob * 5 * e).toFixed(2)} ${ox} ${oy})`);
          g.style.opacity = cur && cur !== k ? '0.18' : '1';
        });
      }
      if (kitRef.current) {
        kitRef.current.style.opacity = cOp.toFixed(3);
        kitRef.current.style.visibility = cOp < 0.02 ? 'hidden' : 'visible';
      }
      // the cinematic exit: push in, close the iris, letterbox, cut to black, then a title card
      const cin = smooth((p - 0.82) / 0.18);
      if (stageRef.current) stageRef.current.style.transform = `scale(${(1 + 0.16 * cin).toFixed(4)})`;
      if (irisRef.current) irisRef.current.style.background = `radial-gradient(ellipse 80% 72% at 50% 58%, rgba(10,6,4,0) ${(72 - 72 * cin).toFixed(1)}%, rgba(10,6,4,.96) ${(108 - 66 * cin).toFixed(1)}%)`;
      if (barTRef.current) barTRef.current.style.height = `${(cin * 11).toFixed(2)}svh`;
      if (barBRef.current) barBRef.current.style.height = `${(cin * 11).toFixed(2)}svh`;
      if (veilRef.current) veilRef.current.style.opacity = smooth((p - 0.95) / 0.05).toFixed(3);
      const oo = smooth((oq - 0.12) / 0.28) * (1 - smooth((oq - 0.8) / 0.2));
      if (outRef.current) {
        outRef.current.style.opacity = oo.toFixed(3);
        outRef.current.style.transform = `translate3d(0, ${((1 - smooth((oq - 0.12) / 0.28)) * 18).toFixed(1)}px, 0)`;
        outRef.current.style.letterSpacing = `${(0.5 - 0.3 * smooth((oq - 0.1) / 0.5)).toFixed(3)}em`;
      }
      if (lineRef.current) lineRef.current.style.transform = `scaleX(${smooth((oq - 0.05) / 0.4).toFixed(3)})`;
      void vw;
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('pointermove', onMove);
    };
  }, []);

  const g = (role: string, amt: number) => ({ 'data-c': `${role}:${amt}` });

  return (
    <section
      ref={secRef}
      aria-label={t.label}
      id="top"
      className="relative"
      style={{ height: '330svh', background: '#DEC598' }}
    >
      <div className="sticky top-0 h-[100svh] w-full overflow-hidden bg-[#0A0604]">
        <div ref={stageRef} className="absolute inset-0 overflow-hidden" style={{ transformOrigin: '50% 58%', willChange: 'transform' }}>
        <div ref={bgRef} className="absolute inset-0" />

        {/* the giant word behind everything */}
        <div
          ref={wordRef}
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-[7svh] flex justify-center will-change-transform"
          style={{
            fontFamily: 'var(--font-display)',
            fontWeight: 900,
            lineHeight: 0.82,
            letterSpacing: '-0.01em',
            fontSize: lang === 'am' ? 'min(46vw, 62svh)' : 'min(52vw, 74svh)',
            opacity: 0.6,
          }}
        >
          {t.word}
        </div>

        <CloudLayer cfgs={BACK} innerRefs={backRefs} phone={phone} />

        {/* the stage: pedestal, cup, pot */}
        <svg
          ref={svgRef}
          viewBox={phone ? '150 80 600 1000' : '0 0 1000 1000'}
          preserveAspectRatio={phone ? 'xMidYMid slice' : 'xMidYMid meet'}
          className="absolute inset-0 h-full w-full"
          role="img"
          aria-label={t.label}
        >
          <defs>
            <filter id="bn-blur" x="-30%" y="-30%" width="160%" height="160%">
              <feGaussianBlur stdDeviation="9" />
            </filter>
            <filter id="bn-blur2" x="-30%" y="-30%" width="160%" height="160%">
              <feGaussianBlur stdDeviation="3" />
            </filter>
            <linearGradient id="bn-left" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" {...g('cube', 0.2)} />
              <stop offset="0.55" {...g('cube', 0.55)} />
              <stop offset="1" {...g('cube', 0.9)} />
            </linearGradient>
            <linearGradient id="bn-right" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" {...g('cube', -0.12)} />
              <stop offset="0.55" {...g('cube', 0.3)} />
              <stop offset="1" {...g('cube', 0.85)} />
            </linearGradient>
            <linearGradient id="bn-top" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0" {...g('cube', 0.55)} />
              <stop offset="1" {...g('cube', 0.25)} />
            </linearGradient>
            <linearGradient id="bn-body" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0" {...g('obj', -0.3)} />
              <stop offset="0.3" {...g('obj', 0.34)} />
              <stop offset="0.52" {...g('obj', 0.02)} />
              <stop offset="1" {...g('obj', -0.46)} />
            </linearGradient>
            <linearGradient id="bn-neck" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0" {...g('obj', -0.25)} />
              <stop offset="0.35" {...g('obj', 0.3)} />
              <stop offset="1" {...g('obj', -0.42)} />
            </linearGradient>
            <linearGradient id="bn-dark" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0" {...g('obj', -0.5)} />
              <stop offset="1" {...g('obj', -0.72)} />
            </linearGradient>
            <linearGradient id="bn-band" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0" {...g('obj', -0.42)} />
              <stop offset="0.4" {...g('obj', -0.1)} />
              <stop offset="1" {...g('obj', -0.6)} />
            </linearGradient>
            <linearGradient id="bn-cup" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0" stopColor="#ece3d6" />
              <stop offset="0.4" stopColor="#ffffff" />
              <stop offset="1" stopColor="#c9bcab" />
            </linearGradient>
            <clipPath id="bn-cupclip">
              <ellipse cx="500" cy="548" rx="33" ry="8.5" />
            </clipPath>
          </defs>

          {/* pedestal */}
          <g ref={pedRef}>
            <polygon points="280,568 500,631 500,1250 280,1190" fill="url(#bn-left)" />
            <polygon points="500,631 720,568 720,1190 500,1250" fill="url(#bn-right)" />
            <polygon points="500,505 720,568 500,631 280,568" fill="url(#bn-top)" />
            <polyline points="280,568 500,631 720,568" fill="none" stroke="rgba(255,255,255,.55)" strokeWidth="1.2" />
            <ellipse ref={shadowRef} cx="500" cy="572" rx="80" ry="15" fill="#2a1a10" filter="url(#bn-blur)" opacity="0.2" />

            {/* cup */}
            <g>
              <ellipse cx="500" cy="584" rx="30" ry="7" fill="#2a1a10" opacity="0.28" filter="url(#bn-blur2)" />
              <path d="M466 548 C466 570, 474 584, 500 585 C526 584, 534 570, 534 548 Z" fill="url(#bn-cup)" />
              <ellipse cx="500" cy="548" rx="34" ry="9" fill="#2b150b" />
              <g clipPath="url(#bn-cupclip)">
                <ellipse ref={coffeeRef} cx="500" cy="568" rx="21" ry="4.4" fill="#5a2f16" opacity="0" />
              </g>
              <ellipse cx="500" cy="548" rx="34" ry="9" fill="none" stroke="#fff" strokeWidth="2.2" opacity="0.95" />
              <path d="M472 556 C474 566, 480 574, 488 577" fill="none" stroke="#fff" strokeWidth="2" strokeLinecap="round" opacity="0.7" />
            </g>

          </g>

          {/* stream */}
          <path ref={streamRef} d="M0 0" fill="none" stroke="#4a2412" strokeWidth="5.5" strokeLinecap="round" style={{ strokeDasharray: 1, strokeDashoffset: 1, opacity: 0 }} />
          <path ref={streamHi} d="M0 0" fill="none" stroke="#b07a4d" strokeWidth="1.6" strokeLinecap="round" style={{ strokeDasharray: 1, strokeDashoffset: 1, opacity: 0 }} />

          {/* jebena */}
          <g ref={jebRef} transform="translate(500 384) scale(0.86)">
            <g transform="translate(-200 -400)">
              {/* soft halo so the pot lifts off the sky */}
              <ellipse cx="200" cy="330" rx="150" ry="230" fill="#fff" opacity="0.28" filter="url(#bn-blur)" />
              {/* spout */}
              <g ref={(el) => { jebParts.current.spout = el; }}>
              <path d="M268 414 C338 380, 352 292, 326 172 L306 176 C326 290, 314 348, 258 376 Z" fill="url(#bn-neck)" />
              <ellipse cx="316" cy="170" rx="11" ry="5" transform="rotate(-12 316 170)" fill="url(#bn-dark)" />
              </g>
              {/* handle */}
              <g ref={(el) => { jebParts.current.handle = el; }}>
              <path d="M168 138 C74 112 44 236 112 326" fill="none" stroke="url(#bn-dark)" strokeWidth="17" strokeLinecap="round" />
              <path d="M168 138 C74 112 44 236 112 326" fill="none" stroke="url(#bn-body)" strokeWidth="7" strokeLinecap="round" opacity="0.7" />
              </g>
              {/* body */}
              <g ref={(el) => { jebParts.current.body = el; }}>
              <path
                d="M142 518 C98 506 84 440 110 382 C130 340 160 312 172 262 C176 230 171 190 168 152 L162 114 Q160 98 174 94 L226 94 Q240 98 238 114 L232 152 C229 190 224 230 228 262 C240 312 270 340 290 382 C316 440 302 506 258 518 Q200 531 142 518 Z"
                fill="url(#bn-body)"
              />
              {/* foot */}
              <path d="M150 514 Q200 530 250 514 L246 530 Q200 544 154 530 Z" fill="url(#bn-dark)" />
              {/* belly band with a woven edge */}
              <path d="M104 424 Q200 456 296 424 L300 446 Q200 480 100 446 Z" fill="url(#bn-band)" />
              {Array.from({ length: 11 }).map((_, i) => {
                const x = 112 + i * 17.6;
                const y = 440 + Math.sin(((x - 100) / 200) * Math.PI) * 20;
                return <path key={i} d={`M${x} ${y} l 7 -14 l 7 14 Z`} fill="rgba(255,255,255,.42)" />;
              })}
              <ellipse cx="150" cy="418" rx="15" ry="62" fill="#fff" opacity="0.34" filter="url(#bn-blur2)" transform="rotate(8 150 418)" />
              </g>
              {/* straw rings around the neck */}
              <g ref={(el) => { jebParts.current.neck = el; }}>
              <path d="M168 150 Q200 164 232 150 L231 170 Q200 184 169 170 Z" fill="url(#bn-band)" />
              <path d="M170 210 Q200 224 230 210 L229 228 Q200 242 171 228 Z" fill="url(#bn-band)" />
              <path d="M172 160 Q200 172 230 160 M173 220 Q200 233 229 220" fill="none" stroke="rgba(255,255,255,.4)" strokeWidth="1.4" />
              {/* rim and mouth */}
              <ellipse cx="200" cy="96" rx="40" ry="10.5" fill="url(#bn-neck)" />
              <ellipse cx="200" cy="96" rx="31" ry="7" fill="#2b150b" />
              <path d="M163 112 Q200 126 237 112" fill="none" stroke="rgba(255,255,255,.35)" strokeWidth="1.6" />
              {/* highlights */}
              <ellipse cx="186" cy="190" rx="4.5" ry="44" fill="#fff" opacity="0.4" filter="url(#bn-blur2)" />
              </g>
              {/* steam */}
              <g className="bn-steam" fill="none" stroke="#fff" strokeLinecap="round" strokeWidth="5" opacity="0.5">
                <path className="bn-s1" d="M186 78 C174 56 198 44 186 22" />
                <path className="bn-s2" d="M202 76 C214 52 190 38 204 12" />
                <path className="bn-s3" d="M218 78 C206 60 226 46 216 28" />
              </g>
            </g>
          </g>
        </svg>

        <CloudLayer cfgs={FRONT} innerRefs={frontRefs} phone={phone} />

        {/* colour switch: shown once the pour starts so it never covers the heading */}
        <div
          ref={swRef}
          className="absolute z-20 flex items-center gap-2 rounded-full bg-black/10 p-[7px] backdrop-blur-md"
          data-sw=""
          style={
            phone
              ? { right: '5vw', top: 'calc(56px + 2.2svh)' }
              : { left: '5vw', top: '24svh' }
          }
          role="radiogroup"
          aria-label={t.colour}
        >
          {THEMES.map((th, i) => (
            <button
              key={i}
              type="button"
              role="radio"
              aria-checked={theme === i}
              aria-label={t.names[i]}
              onClick={() => setTheme(i)}
              className="h-7 w-7 rounded-full border-2 transition-transform duration-300 hover:scale-110 active:scale-95"
              style={{ background: th.dot, borderColor: theme === i ? '#1b1008' : 'rgba(255,255,255,.85)', transform: theme === i ? 'scale(1.12)' : undefined }}
            />
          ))}
        </div>

        {/* the welcome: what the site is and what you will find */}
        <div
          ref={heroRef}
          className="absolute z-20 text-[#24160d] will-change-transform"
          style={
            phone
              ? { left: '5vw', right: '5vw', bottom: 'calc(5svh + 66px)' }
              : { left: '5vw', top: '50%', marginTop: '-30svh', width: 'min(33vw, 560px)' }
          }
        >
          <div
            className="transition-all duration-[1100ms] ease-[cubic-bezier(.2,.7,.2,1)]"
            style={{ opacity: ready ? 1 : 0, transform: ready ? 'none' : 'translateY(26px)' }}
          >
            {!phone && (
              <div className="flex items-center gap-2 text-[12px] font-semibold uppercase tracking-[0.14em] text-[#24160d]/65">
                <span className="h-2 w-2 rounded-full bg-[var(--accent)]" />
                {t.eyebrow}
              </div>
            )}
            <h1
              className="mt-3 text-[#1b1008]"
              style={{
                fontFamily: lang === 'am' ? 'var(--font-sans)' : 'var(--font-display)',
                fontWeight: 800,
                lineHeight: lang === 'am' ? 1.12 : 0.92,
                letterSpacing: lang === 'am' ? '-0.02em' : '-0.005em',
                fontSize: phone ? (lang === 'am' ? '27px' : '40px') : lang === 'am' ? 'clamp(30px,3.2vw,54px)' : 'clamp(46px,5.1vw,92px)',
                textTransform: lang === 'am' ? 'none' : 'uppercase',
                textWrap: 'balance',
              }}
            >
              {t.h1}
            </h1>
            <p className={`mt-4 max-w-[46ch] leading-relaxed text-[#24160d]/80 ${phone ? 'line-clamp-3 text-[14px]' : 'text-[16px]'}`}>{t.desc}</p>
            <form
              className="mt-5 flex max-w-[460px] items-center gap-2 rounded-full bg-white/70 py-1.5 pl-5 pr-1.5 shadow-[0_10px_40px_-14px_rgba(40,20,5,.45)] backdrop-blur-md"
              onSubmit={(e) => {
                e.preventDefault();
                onSearch(q.trim());
              }}
            >
              <input
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder={t.search}
                aria-label={t.search}
                className="min-w-0 flex-1 bg-transparent py-2 text-[16px] text-[#1b1008] outline-none placeholder:text-[#24160d]/45"
              />
              <button
                type="submit"
                className="h-10 shrink-0 rounded-full bg-[#1b1008] px-5 text-[14px] font-semibold text-white transition-transform duration-300 hover:scale-[1.05] active:scale-95"
              >
                {t.go}
              </button>
            </form>
            {!phone && (
              <ul className="mt-5 flex max-w-[520px] flex-wrap gap-2">
                {t.chips.map((c) => (
                  <li key={c} className="rounded-full border border-[#24160d]/20 bg-white/40 px-3.5 py-1.5 text-[13px] font-medium text-[#24160d] backdrop-blur-sm">
                    {c}
                  </li>
                ))}
              </ul>
            )}
            <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-1 text-[12px] font-medium text-[#24160d]/65">
              <span>
                <b className="text-[#1b1008]">{String(count).padStart(2, '0')}</b> {t.listings}
              </span>
              <span>
                <b className="text-[#1b1008]">{String(catCount).padStart(2, '0')}</b> {t.categories}
              </span>
              <span>{t.places}</span>
            </div>
          </div>
        </div>

        {/* the kitfo plate, parallel to the jebena */}
        <div
          ref={kitRef}
          className="absolute z-20"
          style={phone ? { right: '3vw', bottom: 'calc(5svh + 66px)', opacity: 0 } : { right: '6vw', top: '14svh', opacity: 0 }}
        >
          <KitfoStage lang={lang} phone={phone} />
        </div>

        {/* the pour: ceremony round and the way into the cafes */}
        <div
          ref={capRef}
          className="absolute z-20 text-[#24160d]"
          style={
            phone
              ? { left: '5vw', width: '46vw', bottom: 'calc(5svh + 66px)', opacity: 0 }
              : { left: '5vw', bottom: 'calc(5svh + 74px)', width: 'min(330px, 26vw)', opacity: 0 }
          }
        >
          <div key={`n${theme}`} className="fx-blurin text-[17px] font-semibold tracking-tight">
            {t.names[theme]}
          </div>
          <p key={`l${theme}`} className={`fx-blurin mt-1.5 leading-snug text-[#24160d]/75 ${phone ? "line-clamp-3 text-[13px]" : "text-[15px]"}`}>
            {t.lines[theme]}
          </p>
          <div className="mt-3 flex flex-wrap items-center gap-1.5" role="group" aria-label={t.partsLabel}>
            {JEB_KEYS.map((k) => (
              <button
                key={k}
                type="button"
                aria-pressed={jp === k}
                onClick={() => setJp((c) => (c === k ? null : k))}
                className={`cursor-pointer rounded-full border px-2.5 py-1 text-[12px] font-medium transition-colors ${jp === k ? 'border-[#1b1008] bg-[#1b1008] text-white' : 'border-[#24160d]/25 bg-white/40 text-[#24160d] hover:bg-white/70'}`}
              >
                {t.jp[k]}
              </button>
            ))}
          </div>
          {jp && !phone && (
            <p key={jp} className="fx-blurin mt-2 text-[13px] leading-snug text-[#24160d]/75">
              {t.jpLine[jp]}
            </p>
          )}
          <button
            type="button"
            onClick={onFindCafes}
            className="mt-4 inline-flex h-10 items-center gap-2 rounded-full bg-[#1b1008] px-5 text-[14px] font-semibold text-white transition-transform duration-300 hover:scale-[1.05] active:scale-95"
          >
            {t.cta}
            <span aria-hidden="true">↗</span>
          </button>
        </div>

        <div className="pointer-events-none absolute bottom-[3svh] left-1/2 z-20 max-sm:hidden -translate-x-1/2 font-mono text-[10px] uppercase tracking-[0.3em] text-[#24160d]/45">
          {t.hint} ↓
        </div>

        </div>

        <div ref={irisRef} className="pointer-events-none absolute inset-0 z-30" />
        <div ref={barTRef} className="pointer-events-none absolute inset-x-0 top-0 z-[31] bg-[#0A0604]" style={{ height: 0 }} />
        <div ref={barBRef} className="pointer-events-none absolute inset-x-0 bottom-0 z-[31] bg-[#0A0604]" style={{ height: 0 }} />
        <div
          ref={veilRef}
          className="pointer-events-none absolute inset-0 z-[32] bg-[#0A0604]"
          style={{ opacity: 0, backgroundImage: "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='160' height='160'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.9' numOctaves='2' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)' opacity='.09'/%3E%3C/svg%3E\")" }}
        />
        <div ref={outRef} className="pointer-events-none absolute inset-0 z-[33] flex flex-col items-center justify-center gap-5 text-center text-[#F6EBD6]" style={{ opacity: 0 }}>
          <span ref={lineRef} className="block h-px w-[min(320px,60vw)] origin-center bg-[#F6EBD6]/60" style={{ transform: 'scaleX(0)' }} />
          <span className="font-mono text-[11px] uppercase sm:text-[12px]">{t.outro}</span>
        </div>
      </div>
    </section>
  );
}
