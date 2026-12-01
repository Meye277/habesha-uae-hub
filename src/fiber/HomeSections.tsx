import { useEffect, useMemo, useRef, useState } from 'react';
import { ADMIN_WHATSAPP_NUMBER, SITE_NAME } from '../config';
import { BUSINESSES, COMMUNITY_POSTS, isDemoListing, type BusinessListing } from '../data/businesses';
import { CATEGORY_LABELS, type Language } from '../i18n';
import { clamp, prefersReducedMotion, Scramble, useInView, useVisible } from './fx';
import { BIZ_CATEGORIES, BLURB, type BizCategory } from './Pages';

const pick = (lang: Language, en: string, am?: string) => (lang === 'am' && am ? am : en);
const wa = (text: string) => `https://wa.me/${ADMIN_WHATSAPP_NUMBER}?text=${encodeURIComponent(text)}`;

function Label({ children, right }: { children: React.ReactNode; right?: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between fx-hud px-5 sm:px-8">
      <span className="flex items-center gap-2">
        <span className="fx-dot" /> {children}
      </span>
      {right && <span>{right}</span>}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Manifesto: words light up as you scroll past                         */
/* ------------------------------------------------------------------ */
const MANIFESTO = {
  en: "Finding a Habesha barber in Deira or fresh injera in Al Qasimiah shouldn't take *ten WhatsApp groups.* So every restaurant, salon, cargo office and car lift lives here, with its own page, its real menu and *one tap to the owner.*",
  am: 'በዴራ የሀበሻ ፀጉር ቤት ወይም በአል ቃሲሚያ ትኩስ እንጀራ ለማግኘት *አስር የዋትስአፕ ግሩፕ* መፈለግ የለብዎትም። ስለዚህ እያንዳንዱ ምግብ ቤት፣ ሳሎን፣ የካርጎ ቢሮ እና ካር ሊፍት እዚህ አለ፤ የራሱ ገጽ፣ እውነተኛ ሜኑ እና *ለባለቤቱ በአንድ ንክኪ።*',
};

export function Manifesto({ lang }: { lang: Language }) {
  const ref = useRef<HTMLDivElement>(null);
  const words = useMemo(() => {
    let em = false;
    return MANIFESTO[lang].split(' ').map((raw) => {
      const start = raw.startsWith('*');
      if (start) em = true;
      const w = { text: raw.replace(/\*/g, ''), em };
      if (raw.endsWith('*') || raw.endsWith('*.') ) em = false;
      return w;
    });
  }, [lang]);

  useEffect(() => {
    const el = ref.current!;
    const spans = Array.from(el.querySelectorAll<HTMLSpanElement>('[data-w]'));
    const reduce = prefersReducedMotion();
    let raf = 0;
    const tick = () => {
      raf = requestAnimationFrame(tick);
      const r = el.getBoundingClientRect();
      const vh = window.innerHeight;
      if (r.bottom < 0 || r.top > vh) return;
      const p = reduce ? 1 : clamp((vh * 0.85 - r.top) / (r.height + vh * 0.35), 0, 1);
      const n = spans.length;
      spans.forEach((s, i) => {
        const o = clamp(p * n * 1.15 - i, 0, 1);
        s.style.opacity = String(0.16 + o * 0.84);
        s.dataset.on = o > 0.5 ? '1' : '0';
      });
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [words]);

  const cities = lang === 'am' ? ['ሻርጃ', 'ዱባይ', 'አቡ ዳቢ', 'ሀበሻ'] : ['Sharjah', 'Dubai', 'Abu Dhabi', 'Habesha'];
  return (
    <section className="py-24 sm:py-36 bg-[var(--bg)]">
      <Label right={lang === 'am' ? 'ለምን' : 'Why it exists'}>{lang === 'am' ? 'ታሪካችን' : 'Our story'}</Label>
      <div ref={ref} className="px-5 sm:px-8 mt-8 max-w-[1100px]">
        <p className="text-[clamp(28px,4.4vw,60px)] leading-[1.08] tracking-[-0.03em] font-medium">
          {words.map((w, i) => (
            <span
              key={i}
              data-w
              className={`transition-colors duration-300 ${w.em ? 'italic text-[var(--accent)]' : ''}`}
              style={{ opacity: 0.16 }}
            >
              {w.text}{' '}
            </span>
          ))}
        </p>
      </div>
      <div className="mx-5 sm:mx-8 mt-12 border-t border-[var(--accent)]/60 pt-3 grid grid-cols-2 sm:grid-cols-4 gap-y-2 fx-hud">
        {cities.map((c) => (
          <span key={c} className="flex items-center gap-2">
            <span className="fx-dot" />
            {c}
          </span>
        ))}
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* Marquee band                                                         */
/* ------------------------------------------------------------------ */
export function Marquee({ lang }: { lang: Language }) {
  const items =
    lang === 'am'
      ? ['እንጀራ', 'ሹሩባ', 'ጀበና ቡና', 'ካርጎ ወደ አዲስ', 'ካር ሊፍት', 'የሀበሻ ቀሚስ', 'ክትፎ', 'ፌድ']
      : ['Injera', 'Shuruba', 'Jebena buna', 'Cargo to Addis', 'Car lift', 'Habesha kemis', 'Kitfo', 'Fades'];
  const row = (
    <div className="flex items-center shrink-0">
      {items.map((it, i) => (
        <span key={i} className="flex items-center">
          <span className={`fx-display text-[clamp(56px,10vw,140px)] px-6 ${i % 2 ? 'fx-outline' : ''}`}>{it}</span>
          <svg viewBox="0 0 24 24" className="w-6 h-6 sm:w-9 sm:h-9 fx-spin shrink-0" fill="none" stroke="var(--accent)" strokeWidth="2.4" strokeLinecap="round" aria-hidden="true">
            {Array.from({ length: 8 }).map((_, k) => (
              <line key={k} x1="12" y1="3" x2="12" y2="21" transform={`rotate(${k * 22.5} 12 12)`} />
            ))}
          </svg>
        </span>
      ))}
    </div>
  );
  return (
    <div className="overflow-hidden border-y border-[var(--line)] py-4 bg-[var(--bg)]" aria-hidden="true">
      <div className="fx-marquee flex w-max">
        {row}
        {row}
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Featured files                                                       */
/* ------------------------------------------------------------------ */
function Tunnel() {
  return (
    <div className="absolute inset-0 overflow-hidden pointer-events-none" aria-hidden="true">
      <svg className="absolute inset-0 w-full h-full" preserveAspectRatio="none" viewBox="0 0 100 100">
        {[
          [0, 0],
          [100, 0],
          [0, 100],
          [100, 100],
          [50, 0],
          [50, 100],
          [0, 50],
          [100, 50],
        ].map(([x, y], i) => (
          <line key={i} x1="50" y1="50" x2={x} y2={y} stroke="rgba(242,236,227,.07)" strokeWidth="0.15" vectorEffect="non-scaling-stroke" />
        ))}
      </svg>
      {[0, 1, 2, 3, 4, 5].map((k) => (
        <span key={k} className="fx-tunnel-ring" style={{ animationDelay: `${-k * 1.5}s` }} />
      ))}
    </div>
  );
}

function FileRow({ b, i, lang, onOpen }: { b: BusinessListing; i: number; lang: Language; onOpen: (b: BusinessListing) => void }) {
  const ref = useRef<HTMLElement>(null);
  const seen = useInView(ref, '0px 0px -25% 0px');
  const name = pick(lang, b.name, b.nameAm);
  const area = pick(lang, b.area, b.areaAm);
  const flip = i % 2 === 1;
  return (
    <article ref={ref} className="relative lg:min-h-[92svh] flex items-center py-10 lg:py-0">
      <Tunnel />
      <div className={`relative w-full px-5 sm:px-8 grid lg:grid-cols-12 gap-6 lg:gap-8 items-end`}>
        <button
          type="button"
          onClick={() => onOpen(b)}
          className={`group relative block aspect-[4/3] lg:aspect-[16/11] overflow-hidden lg:col-span-7 cursor-pointer ${flip ? 'lg:col-start-6' : 'lg:col-start-1'} ${seen ? 'fx-glitch' : 'fx-glitch-pre'}`}
          aria-label={name}
        >
          <img src={b.coverImage} alt={b.imageAlt} loading="lazy" className="absolute inset-0 w-full h-full object-cover transition-transform duration-[1200ms] ease-[cubic-bezier(.2,.7,.2,1)] group-hover:scale-[1.05]" />
          <span className="absolute inset-0 ring-1 ring-inset ring-[var(--accent)]/70" />
          <span className="absolute inset-0 bg-[var(--accent)] mix-blend-multiply opacity-0 group-hover:opacity-20 transition-opacity duration-500" />
          {isDemoListing(b) && (
            <span className="absolute top-3 left-3 rounded-full bg-[var(--bg)]/80 backdrop-blur text-[var(--ink)] text-[11px] px-2.5 py-1">
              {lang === 'am' ? 'ናሙና' : 'Sample listing'}
            </span>
          )}
        </button>
        <div className={`lg:col-span-5 ${flip ? 'lg:col-start-1 lg:row-start-1' : ''}`}>
          <div className={`fx-display fx-outline text-[clamp(64px,9vw,140px)] ${seen ? 'fx-in' : 'opacity-0'}`} style={{ WebkitTextStroke: '1.5px var(--accent)' }}>
            {String(i + 1).padStart(2, '0')}
          </div>
          <h3 className="mt-2">
            <Scramble text={name} run={seen} className="fx-display block text-[clamp(40px,5.6vw,84px)]" />
          </h3>
          <p className="mt-3 fx-hud flex flex-wrap gap-x-3 gap-y-1">
            <span>{CATEGORY_LABELS[lang][b.category]}</span>
            <span className="text-[var(--faint)]">/</span>
            <span>{area}</span>
            {b.isOpen && (
              <>
                <span className="text-[var(--faint)]">/</span>
                <span className="text-[var(--honey)]">{lang === 'am' ? 'ክፍት ነው' : 'Open now'}</span>
              </>
            )}
          </p>
          <p className="mt-4 text-[15px] leading-snug text-[var(--ink)]/75 max-w-[44ch]">{pick(lang, b.description, b.descriptionAm)}</p>
          <button
            type="button"
            onClick={() => onOpen(b)}
            className="mt-6 inline-flex items-center gap-2 rounded-full bg-[var(--ink)] text-[var(--bg)] px-5 py-2.5 text-[14px] font-medium hover:bg-[var(--accent)] hover:text-[var(--ink)] transition-colors cursor-pointer"
          >
            {lang === 'am' ? 'ገጹን ክፈት' : 'Open profile'}
          </button>
        </div>
      </div>
    </article>
  );
}

export function Files({ lang, onOpen }: { lang: Language; onOpen: (b: BusinessListing) => void }) {
  const list = useMemo(
    () => [...BUSINESSES].filter((b) => b.category !== 'Community Jobs').sort((a, b) => Number(b.isFeatured) - Number(a.isFeatured)).slice(0, 6),
    []
  );
  return (
    <section className="pt-24 sm:pt-32 bg-[var(--bg)]">
      <Label right={`${String(list.length).padStart(2, '0')} ${lang === 'am' ? 'ንግዶች' : 'files'}`}>{lang === 'am' ? 'ተመራጭ ንግዶች' : 'Featured businesses'}</Label>
      {list.map((b, i) => (
        <FileRow key={b.id} b={b} i={i} lang={lang} onOpen={onOpen} />
      ))}
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* Category list with a live preview                                    */
/* ------------------------------------------------------------------ */
export function CategoryList({ lang, onPick }: { lang: Language; onPick: (c: BizCategory) => void }) {
  const [active, setActive] = useState(0);
  const rows = useRef<(HTMLButtonElement | null)[]>([]);
  const cover = (c: BizCategory) => BUSINESSES.find((b) => b.category === c)?.coverImage ?? '';
  const count = (c: BizCategory) => BUSINESSES.filter((b) => b.category === c).length;

  // on phones there's no hover, so the row crossing the middle of the screen becomes active
  useEffect(() => {
    const io = new IntersectionObserver(
      (es) =>
        es.forEach((e) => {
          if (e.isIntersecting) setActive(Number((e.target as HTMLElement).dataset.i));
        }),
      { rootMargin: '-48% 0px -48% 0px' }
    );
    rows.current.forEach((r) => r && io.observe(r));
    return () => io.disconnect();
  }, []);

  const c = BIZ_CATEGORIES[active];
  const panelRef = useRef<HTMLDivElement>(null);
  const seen = useInView(panelRef);

  return (
    <section className="py-24 sm:py-32 bg-[var(--bg)]">
      <Label right={lang === 'am' ? 'ምድብ ይምረጡ' : 'Pick one to browse'}>{lang === 'am' ? 'ምድቦች' : 'Categories'}</Label>
      <div className="mt-8 px-5 sm:px-8 grid lg:grid-cols-12 gap-10">
        <div className="lg:col-span-7">
          {BIZ_CATEGORIES.map((cat, i) => {
            const on = i === active;
            return (
              <div key={cat} className="border-t border-[var(--line)] last:border-b">
                <button
                  ref={(e) => {
                    rows.current[i] = e;
                  }}
                  data-i={i}
                  type="button"
                  onMouseEnter={() => setActive(i)}
                  onFocus={() => setActive(i)}
                  onClick={() => onPick(cat)}
                  className="w-full flex items-center gap-4 py-4 sm:py-5 text-left cursor-pointer"
                >
                  <span className={`fx-hud w-12 shrink-0 ${on ? 'text-[var(--accent)]' : ''}`}>C-{String(i + 1).padStart(2, '0')}</span>
                  <span
                    className={`fx-display text-[clamp(34px,5vw,72px)] transition-all duration-500 ease-[cubic-bezier(.2,.7,.2,1)] ${
                      on ? 'text-[var(--ink)] translate-x-2 sm:translate-x-4' : 'text-[var(--ink)]/35'
                    }`}
                  >
                    {CATEGORY_LABELS[lang][cat]}
                  </span>
                  <span className={`ml-auto fx-hud tabular-nums ${on ? 'text-[var(--accent)]' : ''}`}>{String(count(cat)).padStart(2, '0')}</span>
                </button>
                {/* phones: preview opens inline under the active row */}
                <div className={`lg:hidden grid transition-[grid-template-rows] duration-500 ease-[cubic-bezier(.2,.7,.2,1)] ${on ? 'grid-rows-[1fr]' : 'grid-rows-[0fr]'}`}>
                  <div className="overflow-hidden">
                    <button type="button" onClick={() => onPick(cat)} className="relative block w-full aspect-[16/9] mb-5 overflow-hidden cursor-pointer">
                      <img src={cover(cat)} alt="" loading="lazy" className="absolute inset-0 w-full h-full object-cover" />
                      <span className="absolute inset-x-0 bottom-0 p-3 bg-gradient-to-t from-black/80 to-transparent text-left text-[13px] text-white/90">{BLURB[cat][lang]}</span>
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
        <div ref={panelRef} className="hidden lg:block lg:col-span-5">
          <div className="sticky top-24 border border-[var(--line)] p-5">
            <div className="flex justify-between fx-hud">
              <span>C-{String(active + 1).padStart(2, '0')}</span>
              <span className="text-[var(--accent)]">{lang === 'am' ? 'ንቁ' : 'Active'}</span>
            </div>
            <div key={c} className="relative mt-4 aspect-[4/3] overflow-hidden fx-glitch">
              <img src={cover(c)} alt="" className="absolute inset-0 w-full h-full object-cover" />
            </div>
            <h3 className="mt-5 text-[var(--accent)]">
              <Scramble key={c + lang} text={CATEGORY_LABELS[lang][c]} run={seen} className="fx-display block text-[40px]" />
            </h3>
            <p className="mt-2 text-[14px] text-[var(--ink)]/75">{BLURB[c][lang]}</p>
            <div className="mt-5 grid grid-cols-3 gap-2 fx-hud">
              {(['Sharjah (Al Qasimiah)', 'Dubai (Deira)', 'Abu Dhabi'] as const).map((city) => {
                const n = BUSINESSES.filter((b) => b.category === c && b.cityFilter === city).length;
                return (
                  <div key={city}>
                    <div className="h-1 bg-[var(--line)]">
                      <div className="h-full bg-[var(--accent)] transition-[width] duration-700" style={{ width: `${Math.min(100, n * 50)}%` }} />
                    </div>
                    <div className="mt-1.5">
                      {city.split(' ')[0]} {String(n).padStart(2, '0')}
                    </div>
                  </div>
                );
              })}
            </div>
            <button
              type="button"
              onClick={() => onPick(c)}
              className="mt-6 w-full rounded-full border border-[var(--ink)]/30 hover:border-[var(--accent)] hover:text-[var(--accent)] py-2.5 text-[14px] font-medium transition-colors cursor-pointer"
            >
              {lang === 'am' ? 'ይህን ምድብ ይመልከቱ' : 'Browse this category'}
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* For business owners                                                  */
/* ------------------------------------------------------------------ */
const PLANS = {
  en: [
    {
      name: 'Listing',
      lines: ['Your name, category and area', 'A WhatsApp button for customers', 'Shows up in search, filters and Closest to me'],
    },
    {
      name: 'Mini-site',
      hot: true,
      lines: [
        'Your own page with a link to share',
        'Full menu or price list with photos',
        'Orders arrive straight on your WhatsApp',
        'English and Amharic',
        'Branches, hours, map, gallery and socials',
        'A QR poster customers can scan',
      ],
    },
    {
      name: 'Featured',
      lines: ['Everything in Mini-site', 'A printed QR poster for your counter', 'A spot on the home page and featured list', 'Verified badge', 'Pinned first in your own city'],
    },
  ],
  am: [
    { name: 'መመዝገብ', lines: ['ስም፣ ምድብ እና አካባቢ', 'ለደንበኞች የዋትስአፕ ቁልፍ', 'በፍለጋ ውስጥ ይታያል'] },
    {
      name: 'ሚኒ-ዌብሳይት',
      hot: true,
      lines: ['የራስዎ ገጽ እና የሚጋራ ሊንክ', 'ሙሉ ሜኑ ወይም የዋጋ ዝርዝር ከፎቶ ጋር', 'ትዕዛዞች በቀጥታ ወደ ዋትስአፕዎ', 'በእንግሊዝኛ እና በአማርኛ', 'ቅርንጫፎች፣ ሰዓት፣ ካርታ፣ ፎቶዎች'],
    },
    { name: 'ተመራጭ', lines: ['የሚኒ-ዌብሳይት ሁሉም ነገር', 'በመነሻ ገጹ ላይ ቦታ', 'የተረጋገጠ ምልክት', 'በከተማዎ ቀድሞ ይታያል'] },
  ],
};

export function Owners({ lang, onList, onSample }: { lang: Language; onList: () => void; onSample: () => void }) {
  const ref = useRef<HTMLDivElement>(null);
  const seen = useInView(ref);
  const plans = PLANS[lang];
  return (
    <section className="py-24 sm:py-32 bg-[var(--bg2)]">
      <Label right={lang === 'am' ? 'ለንግድ ባለቤቶች' : 'For business owners'}>{lang === 'am' ? 'ፓኬጆች' : 'Plans'}</Label>
      <div ref={ref} className="px-5 sm:px-8 mt-8">
        <h2 className="fx-display text-[clamp(56px,11vw,176px)]">
          <Scramble text={lang === 'am' ? 'ንግድዎን' : 'Get your'} run={seen} className="block" />
          <Scramble text={lang === 'am' ? 'ያሳዩ' : 'shop online'} run={seen} className="block text-[var(--accent)] pl-[8vw]" />
        </h2>
        <p className="mt-6 max-w-[52ch] text-[15px] leading-snug text-[var(--ink)]/75">
          {lang === 'am'
            ? 'ደንበኞችዎ ስልካቸው ላይ ናቸው። ሜኑዎን፣ ዋጋዎን እና አድራሻዎን በአንድ ሊንክ ያሳዩ፤ ትዕዛዝ በቀጥታ ወደ ዋትስአፕዎ ይመጣል።'
            : 'Your customers are on their phones. Give them one link with your menu, prices and location, and let orders land straight in your WhatsApp.'}
        </p>
        <div className="mt-12 grid md:grid-cols-3 border-t border-[var(--line)]">
          {plans.map((p, i) => (
            <div
              key={p.name}
              className={`relative py-8 md:px-6 first:md:pl-0 border-b md:border-b-0 md:border-r last:border-r-0 border-[var(--line)] ${seen ? 'fx-in' : 'opacity-0'}`}
              style={{ ['--i' as string]: i + 1 }}
            >
              {p.hot && <span className="absolute top-0 left-0 md:left-6 right-0 h-[2px] bg-[var(--accent)]" />}
              <div className="flex items-baseline justify-between gap-4">
                <h3 className="fx-display text-[44px]">{p.name}</h3>
                {p.hot && <span className="text-[12px] font-medium text-[var(--accent)]">{lang === 'am' ? 'በብዛት የሚመረጥ' : 'Most chosen'}</span>}
              </div>
              <ul className="mt-4 space-y-2 text-[14px] text-[var(--ink)]/80">
                {p.lines.map((l) => (
                  <li key={l} className="flex gap-3">
                    <span className="mt-[7px] w-1.5 h-1.5 rounded-full bg-[var(--accent)] shrink-0" />
                    {l}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
        <div className="mt-10 flex flex-wrap gap-3">
          <a
            href={wa(lang === 'am' ? 'ሰላም! ስለ ሚኒ-ዌብሳይት እና ተመራጭ ፓኬጆች መረጃ እፈልጋለሁ።' : 'Hi! I would like to know more about getting a Mini-site for my business.')}
            target="_blank"
            rel="noopener noreferrer"
            className="rounded-full bg-[var(--accent)] text-[var(--ink)] px-6 py-3 text-[15px] font-medium hover:brightness-110 transition"
          >
            {lang === 'am' ? 'በዋትስአፕ ይጠይቁን' : 'Ask us on WhatsApp'}
          </a>
          <button type="button" onClick={onList} className="rounded-full border border-[var(--ink)]/30 px-6 py-3 text-[15px] font-medium hover:border-[var(--ink)] transition cursor-pointer">
            {lang === 'am' ? 'ንግድዎን ያስመዝግቡ' : 'List your business'}
          </button>
          <button type="button" onClick={onSample} className="rounded-full px-4 py-3 text-[15px] font-medium text-[var(--mute)] hover:text-[var(--ink)] transition cursor-pointer fx-link">
            {lang === 'am' ? 'የናሙና ሚኒ-ዌብሳይት ይመልከቱ' : 'See a sample mini-site'}
          </button>
        </div>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* Jobs teaser                                                          */
/* ------------------------------------------------------------------ */
export function JobsTeaser({ lang, onAll }: { lang: Language; onAll: () => void }) {
  const ref = useRef<HTMLDivElement>(null);
  const seen = useInView(ref);
  return (
    <section className="py-24 sm:py-32 bg-[var(--bg)]">
      <Label right={<button type="button" onClick={onAll} className="fx-link cursor-pointer text-[var(--ink)]">{lang === 'am' ? 'ሁሉንም ስራዎች' : 'All jobs'}</button>}>
        {lang === 'am' ? 'የስራ እድሎች' : 'Community jobs'}
      </Label>
      <div ref={ref} className="mt-8 px-5 sm:px-8">
        {COMMUNITY_POSTS.slice(0, 3).map((p, i) => (
          <button
            key={p.id}
            type="button"
            onClick={onAll}
            className={`group w-full text-left grid grid-cols-[1fr_auto] sm:grid-cols-[3rem_1fr_auto] items-baseline gap-x-6 gap-y-1 py-6 border-t border-[var(--line)] last:border-b cursor-pointer ${seen ? 'fx-in' : 'opacity-0'}`}
            style={{ ['--i' as string]: i }}
          >
            <span className="hidden sm:block fx-hud">J-{String(i + 1).padStart(2, '0')}</span>
            <span>
              <Scramble text={pick(lang, p.title, p.titleAm)} run={seen} className="fx-display block text-[clamp(30px,4vw,56px)] group-hover:text-[var(--accent)] transition-colors" />
              <span className="fx-hud">{pick(lang, p.area, p.areaAm)}</span>
            </span>
            <span className="text-[14px] font-medium text-[var(--honey)] group-hover:text-[var(--accent)] transition-colors">{lang === 'am' ? 'ይመልከቱ' : 'View'}</span>
          </button>
        ))}
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* Big closing call: text smears into berbere red under the pointer     */
/* ------------------------------------------------------------------ */
function SignalCanvas({ lines }: { lines: [string, string] }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const vis = useVisible(ref);

  useEffect(() => {
    const cv = ref.current!;
    const ctx = cv.getContext('2d')!;
    const off = document.createElement('canvas');
    const tmp = document.createElement('canvas');
    const reduce = prefersReducedMotion();
    let w = 0,
      h = 0,
      dpr = 1,
      fs = 0;
    const ptr = { x: 0.6, y: 0.6, tx: 0.6, ty: 0.6, s: 0, last: -1e9 };

    const paintText = () => {
      const o = off.getContext('2d')!;
      o.setTransform(dpr, 0, 0, dpr, 0, 0);
      o.clearRect(0, 0, w, h);
      o.fillStyle = '#F2ECE3';
      o.textBaseline = 'alphabetic';
      const fam = getComputedStyle(document.documentElement).getPropertyValue('--font-display') || 'sans-serif';
      o.font = `800 ${fs}px ${fam}`;
      try {
        (o as unknown as { fontStretch: string }).fontStretch = 'condensed';
      } catch {
        /* older browsers */
      }
      o.textAlign = 'left';
      o.fillText(lines[0], 0, fs * 0.86);
      o.textAlign = 'right';
      o.fillText(lines[1], w, fs * 1.78);
    };
    const resize = () => {
      dpr = Math.min(2, window.devicePixelRatio || 1);
      w = cv.clientWidth;
      fs = Math.min(w * 0.23, 300);
      h = fs * 1.95;
      cv.style.height = `${h}px`;
      for (const c of [cv, off, tmp]) {
        c.width = w * dpr;
        c.height = h * dpr;
      }
      paintText();
    };
    resize();
    document.fonts?.ready.then(resize);
    window.addEventListener('resize', resize);

    const onMove = (e: PointerEvent) => {
      const r = cv.getBoundingClientRect();
      ptr.tx = (e.clientX - r.left) / r.width;
      ptr.ty = (e.clientY - r.top) / r.height;
      ptr.last = performance.now();
    };
    cv.addEventListener('pointermove', onMove);
    cv.addEventListener('pointerdown', onMove);

    let raf = 0;
    const tick = (now: number) => {
      raf = requestAnimationFrame(tick);
      if (!vis.current) return;
      const idle = now - ptr.last > 1600;
      if (idle && !reduce) {
        const s = now / 1000;
        ptr.tx = 0.5 + Math.sin(s * 0.5) * 0.38;
        ptr.ty = 0.5 + Math.sin(s * 0.9) * 0.3;
      }
      const vx = ptr.tx - ptr.x,
        vy = ptr.ty - ptr.y;
      ptr.x += vx * 0.14;
      ptr.y += vy * 0.14;
      const goal = reduce ? 0 : idle ? 0.75 : 1;
      ptr.s += (goal - ptr.s) * 0.06;

      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, cv.width, cv.height);
      ctx.drawImage(off, 0, 0);
      if (ptr.s < 0.02) return;

      const px = ptr.x * w * dpr,
        py = ptr.y * h * dpr;
      const R = fs * 0.55 * dpr * (0.7 + 0.3 * ptr.s);
      const t = now / 1000;
      const tc = tmp.getContext('2d')!;
      tc.setTransform(1, 0, 0, 1, 0, 0);
      tc.clearRect(0, 0, tmp.width, tmp.height);
      const step = Math.max(2, Math.round(3 * dpr));
      for (let y = Math.max(0, py - R); y < Math.min(cv.height, py + R); y += step) {
        const fall = 1 - Math.abs(y - py) / R;
        const half = Math.sqrt(Math.max(0, R * R - (y - py) * (y - py)));
        const dx = (Math.sin(y * 0.045 + t * 7) * 0.5 + Math.sin(y * 0.11 - t * 4) * 0.3 + (Math.random() - 0.5) * 0.25) * R * 0.45 * fall * ptr.s;
        const sx = px - half;
        tc.drawImage(off, sx, y, half * 2, step, sx + dx, y, half * 2, step);
      }
      tc.globalCompositeOperation = 'source-atop';
      const g = tc.createRadialGradient(px, py, 0, px, py, R);
      g.addColorStop(0, '#E8472B');
      g.addColorStop(0.65, '#E8472B');
      g.addColorStop(1, 'rgba(242,236,227,0.9)');
      tc.fillStyle = g;
      tc.fillRect(0, 0, tmp.width, tmp.height);
      tc.globalCompositeOperation = 'source-over';

      // punch a soft hole in the clean text, then lay the smeared copy in it
      ctx.save();
      ctx.globalCompositeOperation = 'destination-out';
      const hole = ctx.createRadialGradient(px, py, R * 0.6, px, py, R);
      hole.addColorStop(0, 'rgba(0,0,0,1)');
      hole.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = hole;
      ctx.beginPath();
      ctx.arc(px, py, R, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      ctx.drawImage(tmp, 0, 0);
    };
    raf = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', resize);
      cv.removeEventListener('pointermove', onMove);
      cv.removeEventListener('pointerdown', onMove);
    };
  }, [lines, vis]);

  return <canvas ref={ref} aria-hidden="true" className="block w-full" style={{ touchAction: 'pan-y' }} />;
}

export function Signal({ lang, onList }: { lang: Language; onList: () => void }) {
  const lines: [string, string] = lang === 'am' ? ['ሰላም', 'በሉን'] : ['SAY', 'SELAM'];
  const stable = useMemo(() => lines, [lang]); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <footer className="relative pt-24 sm:pt-32 pb-28 bg-[var(--bg)] overflow-hidden">
      <Label right={<span className="flex items-center gap-2"><span className="fx-dot fx-blink" style={{ background: 'var(--honey)' }} />{lang === 'am' ? 'ዛሬ እንመልሳለን' : 'We reply the same day'}</span>}>
        {lang === 'am' ? 'ያግኙን' : 'Contact'}
      </Label>
      <h2 className="sr-only">{lines.join(' ')}</h2>
      <div className="px-5 sm:px-8 mt-8">
        <SignalCanvas lines={stable} />
      </div>
      <div className="px-5 sm:px-8 mt-10 grid lg:grid-cols-2 gap-8 items-end">
        <div>
          <p className="text-[15px] text-[var(--ink)]/70 max-w-[40ch]">
            {lang === 'am'
              ? 'የሀበሻ ንግድ በዩኤኢ አለዎት? አንድ መልዕክት ይላኩ፣ እኛ እናዘጋጅልዎታለን።'
              : 'Run a Habesha business in the UAE? Send one message and we set you up.'}
          </p>
          <a
            href={wa(lang === 'am' ? 'ሰላም! ንግዴን በሀበሻ UAE ሃብ ላይ ማስመዝገብ እፈልጋለሁ።' : 'Hi! I want to put my business on Habesha UAE Hub.')}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-3 inline-block whitespace-nowrap text-[clamp(22px,4vw,48px)] font-medium tracking-[-0.03em] border-b-2 border-[var(--accent)] hover:text-[var(--accent)] transition-colors"
          >
            WhatsApp +{ADMIN_WHATSAPP_NUMBER.replace(/^971(\d{2})(\d{3})(\d+)/, '971 $1 $2 $3')}
          </a>
        </div>
        <div className="flex flex-wrap lg:justify-end gap-x-6 gap-y-2 fx-hud">
          <button type="button" onClick={onList} className="fx-link cursor-pointer text-[var(--ink)]">
            {lang === 'am' ? 'ንግድዎን ያስመዝግቡ' : 'List your business'}
          </button>
          <span>{lang === 'am' ? 'ሻርጃ፣ ዱባይ፣ አቡ ዳቢ' : 'Sharjah, Dubai, Abu Dhabi'}</span>
          <a href="#about" className="fx-link">{lang === 'am' ? 'ስለ እኛ' : 'About'}</a>
          <span>© 2026 {SITE_NAME}</span>
        </div>
      </div>
    </footer>
  );
}
