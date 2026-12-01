import { ADMIN_WHATSAPP_NUMBER, SITE_NAME } from '../config';
import {
  CATEGORY_OPTIONS,
  CITY_OPTIONS,
  COMMUNITY_POSTS,
  BUSINESSES,
  getSafeWhatsappNumber,
  isDemoListing,
  type BusinessListing,
  type CategoryId,
  type CityFilter,
} from '../data/businesses';
import { CATEGORY_LABELS, CITY_LABELS, UI_TEXT, type Language } from '../i18n';
import type { View } from './Shell';

export type BizCategory = Exclude<CategoryId, 'All' | 'Community Jobs'>;
export const BIZ_CATEGORIES = CATEGORY_OPTIONS.filter((c) => c !== 'All' && c !== 'Community Jobs') as BizCategory[];

export const BLURB: Record<BizCategory, Record<Language, string>> = {
  'Restaurants & Cafes': {
    en: 'Injera, kitfo, tibs and a proper jebena buna.',
    am: 'እንጀራ፣ ክትፎ፣ ጥብስ እና የጀበና ቡና።',
  },
  'Beauty Salons': {
    en: 'Shuruba, knotless braids and bridal styling.',
    am: 'ሹሩባ፣ ኖትለስ ሹሩባ እና የሙሽራ ፀጉር ስራ።',
  },
  "Men's Barber Shops": {
    en: 'Fades, beard trims and Afro cuts.',
    am: 'ፌድ፣ የፂም ማስተካከያ እና የአፍሮ ቁርጥ።',
  },
  'Transport & Car Lift': {
    en: 'Daily Sharjah to Dubai lifts and airport pickups.',
    am: 'የየቀኑ የሻርጃ–ዱባይ ካር ሊፍት እና የኤርፖርት ትራንስፖርት።',
  },
  'Cargo & Travel': {
    en: 'Parcels to Addis Ababa and Asmara, priced per kilo.',
    am: 'እቃዎን ወደ አዲስ አበባ እና አስመራ ይላኩ።',
  },
  'Shops & Fashion': {
    en: 'Habesha kemis, netela, teff, berbere and jebena sets.',
    am: 'የሀበሻ ቀሚስ፣ ነጠላ፣ ጤፍ፣ በርበሬ እና የጀበና እቃዎች።',
  },
};

const Heading = ({ title, sub, right }: { title: string; sub?: string; right?: React.ReactNode }) => (
  <div className="fx-in flex flex-wrap items-end justify-between gap-x-8 gap-y-3 px-5 sm:px-8 pt-[88px] sm:pt-[100px]" style={{ ['--i' as any]: 0 }}>
    <div>
      <h1 className="fx-display text-[clamp(64px,11vw,168px)]">{title}</h1>
      {sub && <p className="mt-4 text-[15px] text-[var(--mute)] max-w-[56ch] leading-snug">{sub}</p>}
    </div>
    {right}
  </div>
);

/* ------------------------------------------------------------------ */
/* Businesses ("Works")                                                */
/* ------------------------------------------------------------------ */
interface WorksProps {
  lang: Language;
  businesses: BusinessListing[];
  searchQuery: string;
  onSearch: (q: string) => void;
  city: CityFilter;
  onCity: (c: CityFilter) => void;
  category: CategoryId;
  onCategory: (c: CategoryId) => void;
  onOpen: (b: BusinessListing) => void;
  onReset: () => void;
  onList: () => void;
  near: NearState;
  onNear: () => void;
  distances: Record<string, number>;
}

export type NearState = 'off' | 'asking' | 'on' | 'denied';

export function WorksPage(p: WorksProps) {
  const t = UI_TEXT[p.lang];
  const chip = (active: boolean) =>
    `fx-link cursor-pointer whitespace-nowrap ${active ? 'text-[var(--ink)]' : 'text-[var(--mute)] hover:text-[var(--ink)]'}`;
  return (
    <div>
      <Heading
        title={p.lang === 'am' ? 'ንግዶች' : 'Businesses'}
        sub={
          p.lang === 'am'
            ? 'በሻርጃ፣ ዱባይ እና አቡ ዳቢ ያሉ የሀበሻ ንግዶች።'
            : 'Habesha restaurants, salons, barbers, transport and cargo in Sharjah, Dubai and Abu Dhabi.'
        }
      />

      <div className="fx-in px-5 sm:px-8 mt-7 space-y-3 text-[14px] font-medium" style={{ ['--i' as any]: 1 }}>
        <div className="flex gap-x-5 gap-y-1.5 overflow-x-auto no-scrollbar whitespace-nowrap -mx-5 px-5 sm:mx-0 sm:px-0 sm:flex-wrap">
          <button type="button" aria-current={p.category === 'All' ? 'true' : undefined} onClick={() => p.onCategory('All')} className={chip(p.category === 'All')}>
            {CATEGORY_LABELS[p.lang].All}
          </button>
          {BIZ_CATEGORIES.map((c) => (
            <button key={c} type="button" aria-current={p.category === c ? 'true' : undefined} onClick={() => p.onCategory(c)} className={chip(p.category === c)}>
              {CATEGORY_LABELS[p.lang][c]}
            </button>
          ))}
        </div>
        <div className="flex flex-wrap items-center justify-between gap-x-5 gap-y-3">
          <div className="flex gap-x-5 gap-y-1.5 overflow-x-auto no-scrollbar whitespace-nowrap -mx-5 px-5 sm:mx-0 sm:px-0 sm:flex-wrap">
            {CITY_OPTIONS.map((c) => (
              <button key={c} type="button" aria-current={p.city === c ? 'true' : undefined} onClick={() => p.onCity(c)} className={chip(p.city === c)}>
                {c === 'All UAE' ? CATEGORY_LABELS[p.lang].All : CITY_LABELS[p.lang][c]}
              </button>
            ))}
          </div>
          <button
            type="button"
            onClick={p.onNear}
            aria-pressed={p.near === 'on'}
            className={`inline-flex items-center gap-2 rounded-full border px-3.5 py-2 text-[13px] cursor-pointer transition-colors ${
              p.near === 'on' ? 'border-[var(--accent)] bg-[var(--accent)] text-[var(--ink)]' : 'border-[var(--line)] text-[var(--ink)] hover:border-[var(--accent)]'
            }`}
          >
            <span className={`fx-dot ${p.near === 'asking' ? 'fx-blink' : ''}`} style={p.near === 'on' ? { background: 'var(--ink)' } : undefined} />
            {p.near === 'asking'
              ? p.lang === 'am' ? 'ቦታዎን በማግኘት ላይ…' : 'Finding you…'
              : p.near === 'denied'
              ? p.lang === 'am' ? 'ቦታ አልተፈቀደም' : 'Location blocked'
              : p.lang === 'am' ? 'ቅርብ ያሉትን አሳይ' : 'Closest to me'}
          </button>
          <label className="flex items-center gap-3 border-b border-[var(--line)] focus-within:border-[var(--accent)] transition-colors w-full sm:w-[320px]">
            <span className="sr-only">{t.searchAriaLabel}</span>
            <input
              type="search"
              value={p.searchQuery}
              onChange={(e) => p.onSearch(e.target.value)}
              placeholder={p.lang === 'am' ? 'ፈልግ…' : 'Search injera, barber, cargo…'}
              className="flex-1 bg-transparent py-2 text-[16px] font-medium placeholder:text-[var(--faint)] outline-none"
            />
          </label>
        </div>
      </div>

      <div className="px-5 sm:px-8 mt-8">
        {p.businesses.length === 0 ? (
          <div className="fx-in py-20 text-[14px]" style={{ ['--i' as any]: 2 }}>
            <p className="text-[18px] font-medium tracking-[-0.02em]">{t.emptyTitle}</p>
            <p className="mt-2 text-[var(--mute)] max-w-[48ch]">{t.emptySubtitle}</p>
            <div className="mt-5 flex gap-6">
              <button type="button" onClick={p.onReset} className="fx-link cursor-pointer">
                {t.resetAllFilters}
              </button>
              <button type="button" onClick={p.onList} className="fx-link cursor-pointer">
                {t.suggestListBusiness}
              </button>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-[3px]">
            {p.businesses.map((b, i) => {
              const demo = isDemoListing(b);
              const name = p.lang === 'am' && b.nameAm ? b.nameAm : b.name;
              const area = p.lang === 'am' && b.areaAm ? b.areaAm : b.area;
              return (
                <button
                  key={b.id}
                  type="button"
                  onClick={() => p.onOpen(b)}
                  className="fx-tile fx-in group relative block overflow-hidden aspect-[3/2] bg-[var(--bg2)] text-left cursor-pointer focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-black/60 focus-visible:ring-inset"
                  style={{ ['--i' as any]: i + 2 }}
                >
                  <img src={b.coverImage} alt={b.imageAlt} className="absolute inset-0 w-full h-full object-cover" />
                  <span className="absolute inset-x-0 bottom-0 h-1/3 bg-gradient-to-t from-black/55 to-transparent" aria-hidden="true" />
                  <span className="absolute inset-x-0 bottom-0 p-4 sm:p-5 flex items-end justify-between gap-4 text-white text-[13px] font-medium">
                    <span className="text-[15px] tracking-[-0.01em]">{name}</span>
                    <span className="text-right text-white/80 hidden sm:block">
                      {CATEGORY_LABELS[p.lang][b.category]} · {area}
                    </span>
                  </span>
                  <span className="absolute top-3 left-3 sm:top-4 sm:left-4 flex flex-wrap gap-1.5">
                    {b.pinned && (
                      <span className="rounded-full bg-[var(--accent)] text-[var(--ink)] text-[12px] font-medium px-2.5 py-1">
                        {p.lang === 'am' ? 'ተመራጭ' : 'Pinned'}
                      </span>
                    )}
                    {demo && (
                      <span className="rounded-full bg-[var(--bg)]/80 backdrop-blur text-[var(--ink)] text-[12px] font-medium px-2.5 py-1">
                        {p.lang === 'am' ? 'ናሙና' : 'Sample listing'}
                      </span>
                    )}
                  </span>
                  {p.distances[b.id] !== undefined && (
                    <span className="absolute top-3 right-3 sm:top-4 sm:right-4 rounded-full bg-[var(--bg)]/80 backdrop-blur text-[var(--honey)] text-[12px] font-medium px-2.5 py-1 tabular-nums">
                      {p.distances[b.id] < 1 ? `${Math.round(p.distances[b.id] * 1000)} m` : `${p.distances[b.id].toFixed(1)} km`}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        )}
        {p.businesses.length > 0 && (
          <p className="mt-4 text-[13px] text-[var(--mute)] tabular-nums">
            {p.businesses.length} {p.businesses.length === 1 ? t.businessSingular : t.businessPlural}
          </p>
        )}
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Categories ("Services")                                             */
/* ------------------------------------------------------------------ */
export function CategoriesPage({ lang, onPick }: { lang: Language; onPick: (c: BizCategory) => void }) {
  return (
    <div>
      <Heading
        title={lang === 'am' ? 'ምድቦች' : 'Categories'}
        sub={lang === 'am' ? 'ስድስት የሀበሻ አገልግሎቶች፣ በአንድ ቦታ።' : 'Six kinds of Habesha business, all in one place.'}
      />
      <div className="px-5 sm:px-8 mt-10 grid grid-cols-2 lg:grid-cols-3 gap-x-[3px] gap-y-10">
        {BIZ_CATEGORIES.map((c, i) => {
          const list = BUSINESSES.filter((b) => b.category === c);
          const img = list[0]?.coverImage;
          return (
            <button
              key={c}
              type="button"
              onClick={() => onPick(c)}
              className="fx-tile fx-in text-left cursor-pointer group focus-visible:outline-none"
              style={{ ['--i' as any]: i + 1 }}
            >
              <span className="block overflow-hidden aspect-[4/5] bg-[var(--bg2)] relative group-focus-visible:ring-4 group-focus-visible:ring-black/60">
                {img && <img src={img} alt="" className="absolute inset-0 w-full h-full object-cover" />}
                <span className="absolute inset-x-0 bottom-0 h-1/4 bg-gradient-to-t from-black/45 to-transparent" aria-hidden="true" />
                <span className="absolute left-3 bottom-3 text-white text-[13px] font-medium tabular-nums">
                  {list.length} {lang === 'am' ? 'ንግዶች' : list.length === 1 ? 'listing' : 'listings'}
                </span>
              </span>
              <span className="block mt-3 text-[15px] font-medium tracking-[-0.01em]">{CATEGORY_LABELS[lang][c]}</span>
              <span className="block mt-1 text-[13px] text-[var(--mute)] leading-snug max-w-[34ch] pr-3">{BLURB[c][lang]}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Jobs                                                                */
/* ------------------------------------------------------------------ */
export function JobsPage({
  lang,
  city,
  onCity,
  onPost,
}: {
  lang: Language;
  city: CityFilter;
  onCity: (c: CityFilter) => void;
  onPost: () => void;
}) {
  const t = UI_TEXT[lang];
  const posts = COMMUNITY_POSTS.filter((x) => city === 'All UAE' || x.cityFilter === city);
  const chip = (active: boolean) =>
    `fx-link cursor-pointer whitespace-nowrap ${active ? 'text-[var(--ink)]' : 'text-[var(--mute)] hover:text-[var(--ink)]'}`;
  return (
    <div>
      <Heading
        title={t.communityTitle}
        sub={t.communitySubtitle}
        right={
          <button type="button" onClick={onPost} className="fx-link cursor-pointer text-[14px] font-medium">
            {t.postJob}
          </button>
        }
      />
      <div className="fx-in px-5 sm:px-8 mt-7 flex flex-wrap gap-x-5 gap-y-1.5 text-[14px] font-medium" style={{ ['--i' as any]: 1 }}>
        {CITY_OPTIONS.map((c) => (
          <button key={c} type="button" aria-current={city === c ? 'true' : undefined} onClick={() => onCity(c)} className={chip(city === c)}>
            {c === 'All UAE' ? CATEGORY_LABELS[lang].All : CITY_LABELS[lang][c]}
          </button>
        ))}
      </div>

      <div className="px-5 sm:px-8 mt-8">
        {posts.length === 0 && <p className="py-16 text-[14px] text-[var(--mute)]">{t.noCommunityPosts}</p>}
        {posts.map((post, i) => {
          const demo = isDemoListing(post);
          const title = lang === 'am' && post.titleAm ? post.titleAm : post.title;
          const area = lang === 'am' && post.areaAm ? post.areaAm : post.area;
          const desc = lang === 'am' && post.descriptionAm ? post.descriptionAm : post.description;
          const msg = demo
            ? `Selam! I saw the demo job listing "${post.title}" (${post.area}) on ${SITE_NAME} and would like to inquire.`
            : `Selam! I am contacting you regarding "${post.title}" (${post.area}) listed on ${SITE_NAME}.`;
          return (
            <article
              key={post.id}
              className="fx-in grid grid-cols-1 md:grid-cols-[1.1fr_1.4fr_auto] gap-x-10 gap-y-2 py-6 border-t border-[var(--line)] text-[14px]"
              style={{ ['--i' as any]: i + 2 }}
            >
              <div>
                <h2 className="text-[18px] font-medium tracking-[-0.02em] leading-snug">{title}</h2>
                <p className="mt-1 text-[var(--mute)]">{area}</p>
              </div>
              <div>
                <p className="text-[var(--ink)]/80 leading-snug max-w-[58ch]">{desc}</p>
                {demo && <p className="mt-2 text-[var(--mute)]">{t.demoListingNotice}</p>}
              </div>
              <div className="md:text-right">
                <a
                  href={`https://wa.me/${getSafeWhatsappNumber(post.whatsappNumber)}?text=${encodeURIComponent(msg)}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="fx-link inline-block mt-3 font-medium"
                >
                  {demo ? t.inquireAdmin : t.inquirePoster}
                </a>
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* About                                                               */
/* ------------------------------------------------------------------ */
export function AboutPage({
  lang,
  onList,
  onPickCity,
  onPickCategory,
}: {
  lang: Language;
  onList: () => void;
  onPickCity: (c: CityFilter) => void;
  onPickCategory: (c: BizCategory) => void;
}) {
  const t = UI_TEXT[lang];
  const colTitle = 'text-[var(--mute)] mb-3';
  const li = 'py-[3px] block text-left';
  return (
    <div>
      <Heading title={lang === 'am' ? 'ስለ እኛ' : 'About'} />
      <div className="fx-in px-5 sm:px-8 mt-4 text-[14px] leading-snug max-w-[52ch] space-y-4" style={{ ['--i' as any]: 1 }}>
        <p>{t.footerMission}</p>
        <p>
          {lang === 'am' ? 'ንግድ አለዎት? ' : 'Have a business? '}
          <button type="button" onClick={onList} className="fx-link cursor-pointer text-[var(--mute)] hover:text-[var(--ink)]">
            {lang === 'am' ? 'ንግድዎን ያስመዝግቡ' : 'List your business'}
          </button>
        </p>
      </div>

      <div className="fx-in px-5 sm:px-8 mt-14 grid grid-cols-2 lg:grid-cols-4 gap-x-8 gap-y-10 text-[14px] font-medium" style={{ ['--i' as any]: 2 }}>
        <div>
          <p className={colTitle}>{lang === 'am' ? 'ምድቦች' : 'Categories'}</p>
          {BIZ_CATEGORIES.map((c) => (
            <button key={c} type="button" onClick={() => onPickCategory(c)} className={`${li} fx-link cursor-pointer`}>
              {CATEGORY_LABELS[lang][c]}
            </button>
          ))}
        </div>
        <div>
          <p className={colTitle}>{lang === 'am' ? 'ከተሞች' : 'Cities'}</p>
          {CITY_OPTIONS.filter((c) => c !== 'All UAE').map((c) => (
            <button key={c} type="button" onClick={() => onPickCity(c)} className={`${li} fx-link cursor-pointer`}>
              {CITY_LABELS[lang][c]}
            </button>
          ))}
        </div>
        <div>
          <p className={colTitle}>{lang === 'am' ? 'ቋንቋዎች' : 'Languages'}</p>
          <span className={li}>English</span>
          <span className={li}>አማርኛ</span>
        </div>
        <div>
          <p className={colTitle}>{lang === 'am' ? 'ያግኙን' : 'Contact'}</p>
          <a href={`https://wa.me/${ADMIN_WHATSAPP_NUMBER}`} target="_blank" rel="noopener noreferrer" className={`${li} fx-link`}>
            WhatsApp
          </a>
        </div>
      </div>

      <p className="fx-in px-5 sm:px-8 mt-16 text-[13px] text-[var(--mute)] max-w-[70ch] leading-snug" style={{ ['--i' as any]: 3 }}>
        {t.footerDisclaimer}
      </p>
    </div>
  );
}

export type { View };
