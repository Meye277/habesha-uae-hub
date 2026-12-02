import { useEffect, useMemo, useState, type ReactNode } from 'react';
import {
  ADMIN_DRAFT_KEY,
  BUSINESSES,
  CATEGORY_OPTIONS,
  COMMUNITY_POSTS,
  HAS_ADMIN_DRAFT,
  PUBLISHED_LISTINGS,
  type BusinessListing,
  type CategoryId,
  type CityFilter,
  type CommunityPost,
  type MenuItem,
} from '../data/businesses';
import { ADMIN_WHATSAPP_NUMBER, SITE_NAME } from '../config';
import { businessUrl, downloadQrPng, downloadSiteQrPng, getSiteUrl, SITE_URL_KEY } from './Poster';

/*
  Admin page. Open your site with #admin at the end of the address.
  Nothing here changes the live site by itself: edits are kept as a draft in this
  browser (so you can preview them), and "Download listings.json" gives you the
  file to put on GitHub, which then updates the live site.
*/

type Cat = Exclude<CategoryId, 'All'>;
type City = Exclude<CityFilter, 'All UAE'>;
const CATS = CATEGORY_OPTIONS.filter((c) => c !== 'All') as Cat[];
const CITIES: City[] = ['Sharjah (Al Qasimiah)', 'Dubai (Deira)', 'Abu Dhabi'];

const slug = (s: string) =>
  s
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 48) || `business-${Date.now()}`;

function blankBusiness(): BusinessListing {
  return {
    id: `new-business-${Date.now().toString(36)}`,
    name: 'New business',
    category: 'Restaurants & Cafes',
    cityFilter: 'Sharjah (Al Qasimiah)',
    area: 'Al Qasimiah, Sharjah',
    exactLocation: '',
    mapsQuery: '',
    isFeatured: false,
    isVerified: false,
    isOpen: true,
    hoursLabel: 'Open',
    operatingHours: 'Daily: 9:00 AM – 11:00 PM',
    coverImage: '',
    imageAlt: '',
    description: '',
    isDemo: false,
    whatsappNumber: '',
    phoneDisplay: '',
    keywords: [],
    menuItems: [],
    pinned: false,
  };
}

function blankItem(): MenuItem {
  return { id: `item-${Date.now().toString(36)}`, name: '', description: '', priceAed: 0, section: 'Menu', image: '', imageAlt: '' };
}

function blankJob(): CommunityPost {
  return {
    id: `job-${Date.now().toString(36)}`,
    type: 'Job',
    title: '',
    cityFilter: 'Sharjah (Al Qasimiah)',
    area: '',

    description: '',
    whatsappNumber: '',
  };
}

/** shrink a picked photo so the data file stays small */
async function photoToDataUrl(file: File, max = 1100): Promise<string> {
  const url = URL.createObjectURL(file);
  const img = new Image();
  img.src = url;
  await img.decode();
  const k = Math.min(1, max / Math.max(img.width, img.height));
  const c = document.createElement('canvas');
  c.width = Math.round(img.width * k);
  c.height = Math.round(img.height * k);
  c.getContext('2d')!.drawImage(img, 0, 0, c.width, c.height);
  URL.revokeObjectURL(url);
  return c.toDataURL('image/webp', 0.74);
}

/* ---------------- small form pieces ---------------- */
const inputCls =
  'w-full bg-white/[.04] border border-white/12 rounded-xl px-3 py-2.5 text-[16px] sm:text-[14px] outline-none focus:border-[var(--accent)] placeholder:text-[var(--faint)]';

function Field({ label, hint, children }: { label: string; hint?: string; children: ReactNode }) {
  return (
    <label className="block">
      <span className="block text-[12px] text-[var(--mute)] mb-1.5">{label}</span>
      {children}
      {hint && <span className="block text-[11px] text-[var(--faint)] mt-1">{hint}</span>}
    </label>
  );
}

function Text({ label, value, onChange, hint, area, placeholder }: { label: string; value?: string; onChange: (v: string) => void; hint?: string; area?: boolean; placeholder?: string }) {
  return (
    <Field label={label} hint={hint}>
      {area ? (
        <textarea rows={3} className={inputCls} value={value ?? ''} placeholder={placeholder} onChange={(e) => onChange(e.target.value)} />
      ) : (
        <input className={inputCls} value={value ?? ''} placeholder={placeholder} onChange={(e) => onChange(e.target.value)} />
      )}
    </Field>
  );
}

function Toggle({ label, on, onChange, hint }: { label: string; on: boolean; onChange: (v: boolean) => void; hint?: string }) {
  return (
    <button type="button" onClick={() => onChange(!on)} className="flex items-start gap-3 text-left cursor-pointer" aria-pressed={on}>
      <span className={`mt-0.5 w-10 h-6 rounded-full p-0.5 transition-colors shrink-0 ${on ? 'bg-[var(--accent)]' : 'bg-white/15'}`}>
        <span className={`block w-5 h-5 rounded-full bg-white transition-transform ${on ? 'translate-x-4' : ''}`} />
      </span>
      <span>
        <span className="block text-[14px]">{label}</span>
        {hint && <span className="block text-[12px] text-[var(--mute)]">{hint}</span>}
      </span>
    </button>
  );
}

function PhotoField({ label, value, onChange }: { label: string; value: string; onChange: (v: string) => void }) {
  const big = value.startsWith('data:') && value.length > 260_000;
  return (
    <Field label={label} hint={big ? 'This photo is large. A smaller one keeps the site fast.' : 'Pick a photo from your phone, or paste a photo address.'}>
      <div className="flex gap-3 items-start">
        <div className="w-20 h-20 shrink-0 bg-white/5 overflow-hidden rounded-lg">{value && <img src={value} alt="" className="w-full h-full object-cover" />}</div>
        <div className="flex-1 space-y-2">
          <input
            type="file"
            accept="image/*"
            className="block w-full text-[13px] file:mr-3 file:rounded-full file:border-0 file:bg-[var(--ink)] file:text-[var(--bg)] file:px-3 file:py-1.5 file:cursor-pointer"
            onChange={async (e) => {
              const f = e.target.files?.[0];
              if (f) onChange(await photoToDataUrl(f));
            }}
          />
          <input className={inputCls} value={value.startsWith('data:') ? '(photo from this phone)' : value} onChange={(e) => onChange(e.target.value)} />
        </div>
      </div>
    </Field>
  );
}

/* ---------------- business editor ---------------- */
function BusinessEditor({ b, onChange, onClose, onDelete }: { b: BusinessListing; onChange: (b: BusinessListing) => void; onClose: () => void; onDelete: () => void }) {
  const set = <K extends keyof BusinessListing>(k: K, v: BusinessListing[K]) => onChange({ ...b, [k]: v });
  const setSocial = (k: 'instagram' | 'tiktok' | 'facebook' | 'website', v: string) => onChange({ ...b, socialLinks: { ...b.socialLinks, [k]: v || undefined } });
  const setItem = (i: number, patch: Partial<MenuItem>) => set('menuItems', b.menuItems.map((m, k) => (k === i ? { ...m, ...patch } : m)));
  const [locMsg, setLocMsg] = useState('');

  return (
    <div className="fixed inset-0 z-[400] bg-black/70 backdrop-blur-sm flex justify-end" role="dialog" aria-modal="true" aria-label={`Edit ${b.name}`} data-lenis-prevent>
      <div className="w-full max-w-2xl h-full overflow-y-auto bg-[var(--bg)] border-l border-white/10">
        <div className="sticky top-0 z-10 flex items-center justify-between gap-3 px-5 py-3 bg-[var(--bg)]/95 backdrop-blur border-b border-white/10">
          <span className="fx-display text-[30px] truncate">{b.name || 'Business'}</span>
          <button type="button" onClick={onClose} className="rounded-full bg-[var(--ink)] text-[var(--bg)] px-5 py-2 text-[14px] font-medium cursor-pointer">
            Done
          </button>
        </div>

        <div className="p-5 space-y-8 pb-24">
          <section className="space-y-4">
            <h3 className="fx-hud">Basics</h3>
            <div className="grid sm:grid-cols-2 gap-4">
              <Text label="Name" value={b.name} onChange={(v) => set('name', v)} />
              <Text label="Name in Amharic" value={b.nameAm} onChange={(v) => set('nameAm', v || undefined)} />
              <Field label="Category">
                <select className={inputCls} value={b.category} onChange={(e) => set('category', e.target.value as Cat)}>
                  {CATS.map((c) => (
                    <option key={c} value={c} className="bg-[#1F1B18]">
                      {c}
                    </option>
                  ))}
                </select>
              </Field>
              <Field label="City">
                <select className={inputCls} value={b.cityFilter} onChange={(e) => set('cityFilter', e.target.value as City)}>
                  {CITIES.map((c) => (
                    <option key={c} value={c} className="bg-[#1F1B18]">
                      {c}
                    </option>
                  ))}
                </select>
              </Field>
              <Text label="Page address name" value={b.id} onChange={(v) => set('id', slug(v))} hint="Used in the link and QR code. Changing it breaks posters already printed." />
              <Field label="Page colour">
                <div className="flex gap-2 items-center">
                  <input type="color" value={b.accent || '#8C4A2B'} onChange={(e) => set('accent', e.target.value)} className="w-12 h-10 bg-transparent cursor-pointer" />
                  {['#8C4A2B', '#B8832A', '#2E9D6A', '#3B82F6', '#B04BD9'].map((c) => (
                    <button key={c} type="button" aria-label={c} onClick={() => set('accent', c)} className="w-7 h-7 rounded-full cursor-pointer" style={{ background: c }} />
                  ))}
                </div>
              </Field>
            </div>
            <Text label="Short description" area value={b.description} onChange={(v) => set('description', v)} />
            <Text label="Short description in Amharic" area value={b.descriptionAm} onChange={(v) => set('descriptionAm', v || undefined)} />
            <PhotoField label="Cover photo" value={b.coverImage} onChange={(v) => onChange({ ...b, coverImage: v, imageAlt: b.imageAlt || b.name })} />
          </section>

          <section className="space-y-4">
            <h3 className="fx-hud">Visibility</h3>
            <div className="grid sm:grid-cols-2 gap-4">
              <Toggle label="Pinned" on={!!b.pinned} onChange={(v) => set('pinned', v)} hint="Shown first in its own city, and near people who are close to it." />
              <Toggle label="Featured on home page" on={b.isFeatured} onChange={(v) => set('isFeatured', v)} />
              <Toggle label="Verified badge" on={b.isVerified} onChange={(v) => set('isVerified', v)} />
              <Toggle label="Open now" on={b.isOpen} onChange={(v) => set('isOpen', v)} />
              <Toggle label="Sample listing" on={!!b.isDemo} onChange={(v) => set('isDemo', v)} hint="Messages go to you instead of the owner." />
            </div>
          </section>

          <section className="space-y-4">
            <h3 className="fx-hud">Contact and location</h3>
            <div className="grid sm:grid-cols-2 gap-4">
              <Text label="Owner's WhatsApp" value={b.whatsappNumber} onChange={(v) => set('whatsappNumber', v.replace(/[^\d]/g, ''))} placeholder="971501234567" hint="Numbers only, starting with 971." />
              <Text label="Phone shown on the page" value={b.phoneDisplay} onChange={(v) => set('phoneDisplay', v)} placeholder="+971 50 123 4567" />
              <Text label="Area" value={b.area} onChange={(v) => set('area', v)} placeholder="Al Qasimiah, Sharjah" />
              <Text label="Area in Amharic" value={b.areaAm} onChange={(v) => set('areaAm', v || undefined)} />
              <Text label="Full address" value={b.exactLocation} onChange={(v) => set('exactLocation', v)} />
              <Text label="Opening hours" value={b.operatingHours} onChange={(v) => set('operatingHours', v)} />
              <Text label="Google Maps link" value={b.googleMapsUrl} onChange={(v) => set('googleMapsUrl', v || undefined)} placeholder="https://maps.app.goo.gl/…" />
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                className="rounded-full border border-white/20 px-4 py-2 text-[13px] cursor-pointer hover:border-[var(--accent)]"
                onClick={() => {
                  setLocMsg('Finding you…');
                  navigator.geolocation?.getCurrentPosition(
                    (p) => {
                      onChange({ ...b, lat: +p.coords.latitude.toFixed(5), lng: +p.coords.longitude.toFixed(5) });
                      setLocMsg('Saved this spot.');
                    },
                    () => setLocMsg('Location was blocked.')
                  );
                }}
              >
                I'm at the shop: use my location
              </button>
              <span className="text-[12px] text-[var(--mute)]">
                {locMsg || (b.lat ? `Map spot: ${b.lat}, ${b.lng}` : 'No map spot yet, so "Closest to me" will skip it.')}
              </span>
            </div>
          </section>

          <section className="space-y-4">
            <h3 className="fx-hud">Social links</h3>
            <div className="grid sm:grid-cols-2 gap-4">
              {(['instagram', 'tiktok', 'facebook', 'website'] as const).map((k) => (
                <Text key={k} label={k[0].toUpperCase() + k.slice(1)} value={b.socialLinks?.[k]} onChange={(v) => setSocial(k, v)} />
              ))}
            </div>
          </section>

          <section className="space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="fx-hud">Menu or price list ({b.menuItems.length})</h3>
              <button type="button" onClick={() => set('menuItems', [...b.menuItems, blankItem()])} className="rounded-full bg-[var(--accent)] text-white px-4 py-1.5 text-[13px] cursor-pointer">
                Add item
              </button>
            </div>
            {b.menuItems.map((m, i) => (
              <div key={m.id} className="rounded-2xl border border-white/10 p-4 space-y-3">
                <div className="grid sm:grid-cols-[1fr_120px_1fr] gap-3">
                  <Text label="Item name" value={m.name} onChange={(v) => setItem(i, { name: v })} />
                  <Field label="Price (AED)" hint="0 shows “Inquire”">
                    <input type="number" min={0} inputMode="numeric" className={inputCls} value={m.priceAed} onChange={(e) => setItem(i, { priceAed: Number(e.target.value) || 0 })} />
                  </Field>
                  <Text label="Section" value={m.section} onChange={(v) => setItem(i, { section: v })} placeholder="Mains, Drinks…" />
                </div>
                <div className="grid sm:grid-cols-2 gap-3">
                  <Text label="Name in Amharic" value={m.nameAm} onChange={(v) => setItem(i, { nameAm: v || undefined })} />
                  <Text label="Description" value={m.description} onChange={(v) => setItem(i, { description: v })} />
                </div>
                <PhotoField label="Photo" value={m.image} onChange={(v) => setItem(i, { image: v, imageAlt: m.imageAlt || m.name })} />
                <button type="button" onClick={() => set('menuItems', b.menuItems.filter((_, k) => k !== i))} className="text-[13px] text-[var(--mute)] hover:text-[var(--accent)] cursor-pointer">
                  Remove this item
                </button>
              </div>
            ))}
          </section>

          <section className="pt-4 border-t border-white/10">
            <button
              type="button"
              onClick={() => {
                if (window.confirm(`Remove ${b.name} from the directory?`)) onDelete();
              }}
              className="text-[14px] text-[var(--accent)] cursor-pointer"
            >
              Remove this business
            </button>
          </section>
        </div>
      </div>
    </div>
  );
}

/* ---------------- page ---------------- */
export function AdminPage() {
  const [biz, setBiz] = useState<BusinessListing[]>(() => structuredClone(BUSINESSES));
  const [jobs, setJobs] = useState<CommunityPost[]>(() => structuredClone(COMMUNITY_POSTS));
  const [tab, setTab] = useState<'businesses' | 'jobs' | 'publish'>('businesses');
  const [editing, setEditing] = useState<string | null>(null);
  const [siteUrl, setSiteUrl] = useState(getSiteUrl);
  const [dirty, setDirty] = useState(HAS_ADMIN_DRAFT);
  const [q, setQ] = useState('');

  useEffect(() => {
    document.title = `Admin | ${SITE_NAME}`;
    const m = document.createElement('meta');
    m.name = 'robots';
    m.content = 'noindex';
    document.head.appendChild(m);
    return () => m.remove();
  }, []);

  // every change is kept as a draft on this device
  const first = useMemo(() => ({ v: true }), []);
  useEffect(() => {
    if (first.v) {
      first.v = false;
      return;
    }
    try {
      window.localStorage.setItem(ADMIN_DRAFT_KEY, JSON.stringify({ businesses: biz, jobs }));
      setDirty(true);
    } catch {
      alert('This phone is out of space for drafts. Use smaller photos, or download the file now.');
    }
  }, [biz, jobs, first]);

  const json = () => JSON.stringify({ businesses: biz, jobs }, null, 2);
  const download = () => {
    const blob = new Blob([json()], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'listings.json';
    a.click();
    URL.revokeObjectURL(a.href);
  };
  const discard = () => {
    if (!window.confirm('Throw away all changes on this device and go back to the live listings?')) return;
    window.localStorage.removeItem(ADMIN_DRAFT_KEY);
    setBiz(structuredClone(PUBLISHED_LISTINGS.businesses));
    setJobs(structuredClone(PUBLISHED_LISTINGS.jobs));
    setTimeout(() => {
      window.localStorage.removeItem(ADMIN_DRAFT_KEY);
      setDirty(false);
    });
  };

  const current = biz.find((b) => b.id === editing) ?? null;
  const shown = biz.filter((b) => !q || `${b.name} ${b.area} ${b.category}`.toLowerCase().includes(q.toLowerCase()));
  const tabBtn = (k: typeof tab, label: string) => (
    <button
      key={k}
      type="button"
      onClick={() => setTab(k)}
      className={`rounded-full px-4 py-2 text-[14px] font-medium cursor-pointer ${tab === k ? 'bg-[var(--ink)] text-[var(--bg)]' : 'text-[var(--mute)] hover:text-[var(--ink)]'}`}
    >
      {label}
    </button>
  );

  return (
    <div className="fx min-h-screen bg-[var(--bg)] text-[var(--ink)] pb-28">
      <header className="sticky top-0 z-50 bg-[var(--bg)]/90 backdrop-blur-xl border-b border-white/10 px-4 sm:px-8 py-3 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <span className="fx-dot" />
          <span className="font-medium">{SITE_NAME} admin</span>
          {dirty && <span className="rounded-full bg-[var(--honey)]/15 text-[var(--honey)] text-[12px] px-2.5 py-0.5">Draft not published</span>}
        </div>
        <div className="flex items-center gap-1 bg-white/5 rounded-full p-1">
          {tabBtn('businesses', `Businesses ${biz.length}`)}
          {tabBtn('jobs', `Jobs ${jobs.length}`)}
          {tabBtn('publish', 'Publish')}
        </div>
      </header>

      {tab === 'businesses' && (
        <section className="px-4 sm:px-8 pt-8">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <input className={`${inputCls} max-w-sm`} placeholder="Find a business" value={q} onChange={(e) => setQ(e.target.value)} />
            <button
              type="button"
              onClick={() => {
                const nb = blankBusiness();
                setBiz((l) => [nb, ...l]);
                setEditing(nb.id);
              }}
              className="rounded-full bg-[var(--accent)] text-white px-5 py-2.5 text-[14px] font-medium cursor-pointer"
            >
              Add a business
            </button>
          </div>

          <div className="mt-6">
            {shown.map((b) => (
              <div key={b.id} className="grid grid-cols-[56px_1fr] sm:grid-cols-[64px_1fr_auto] gap-4 items-center py-4 border-t border-white/10">
                <div className="w-14 h-14 sm:w-16 sm:h-16 bg-white/5 overflow-hidden rounded-lg">{b.coverImage && <img src={b.coverImage} alt="" className="w-full h-full object-cover" />}</div>
                <div className="min-w-0">
                  <div className="font-medium truncate">{b.name}</div>
                  <div className="text-[12px] text-[var(--mute)] truncate">
                    {b.category} · {b.area}
                  </div>
                  <div className="mt-1.5 flex flex-wrap gap-1.5 text-[11px]">
                    {b.pinned && <span className="rounded-full bg-[var(--accent)] text-white px-2 py-0.5">Pinned</span>}
                    {b.isFeatured && <span className="rounded-full bg-white/10 px-2 py-0.5">Featured</span>}
                    {b.isVerified && <span className="rounded-full bg-[var(--honey)]/15 text-[var(--honey)] px-2 py-0.5">Verified</span>}
                    {b.isDemo && <span className="rounded-full bg-white/10 text-[var(--mute)] px-2 py-0.5">Sample</span>}
                    {!b.lat && <span className="rounded-full bg-white/10 text-[var(--mute)] px-2 py-0.5">No map spot</span>}
                  </div>
                </div>
                <div className="col-span-2 sm:col-span-1 flex flex-wrap gap-2">
                  <button type="button" onClick={() => setEditing(b.id)} className="rounded-full bg-[var(--ink)] text-[var(--bg)] px-4 py-2 text-[13px] font-medium cursor-pointer">
                    Edit
                  </button>
                  <button
                    type="button"
                    onClick={() => setBiz((l) => l.map((x) => (x.id === b.id ? { ...x, pinned: !x.pinned } : x)))}
                    className="rounded-full border border-white/20 px-4 py-2 text-[13px] cursor-pointer"
                  >
                    {b.pinned ? 'Unpin' : 'Pin'}
                  </button>
                  <a href={`${window.location.pathname}?poster=${b.id}`} className="rounded-full border border-white/20 px-4 py-2 text-[13px]">
                    QR poster
                  </a>
                  <button type="button" onClick={() => downloadQrPng(b)} className="rounded-full border border-white/20 px-4 py-2 text-[13px] cursor-pointer">
                    QR image
                  </button>
                  <a href={businessUrl(b)} target="_blank" rel="noopener noreferrer" className="rounded-full px-3 py-2 text-[13px] text-[var(--mute)] fx-link">
                    View page
                  </a>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {tab === 'jobs' && (
        <section className="px-4 sm:px-8 pt-8 space-y-4">
          <button type="button" onClick={() => setJobs((l) => [blankJob(), ...l])} className="rounded-full bg-[var(--accent)] text-white px-5 py-2.5 text-[14px] font-medium cursor-pointer">
            Add a job
          </button>
          {jobs.map((j, i) => {
            const setJ = (patch: Partial<CommunityPost>) => setJobs((l) => l.map((x, k) => (k === i ? { ...x, ...patch } : x)));
            return (
              <div key={j.id} className="rounded-2xl border border-white/10 p-4 space-y-3">
                <div className="grid sm:grid-cols-2 gap-3">
                  <Text label="Job title" value={j.title} onChange={(v) => setJ({ title: v })} />
                  <Text label="Job title in Amharic" value={j.titleAm} onChange={(v) => setJ({ titleAm: v || undefined })} />
                  <Field label="City">
                    <select className={inputCls} value={j.cityFilter} onChange={(e) => setJ({ cityFilter: e.target.value as City })}>
                      {CITIES.map((c) => (
                        <option key={c} value={c} className="bg-[#1F1B18]">
                          {c}
                        </option>
                      ))}
                    </select>
                  </Field>
                  <Text label="Area" value={j.area} onChange={(v) => setJ({ area: v })} />
                  <Text label="Employer's WhatsApp" value={j.whatsappNumber} onChange={(v) => setJ({ whatsappNumber: v.replace(/[^\d]/g, '') })} placeholder="971501234567" />
                </div>
                <Text label="Description" area value={j.description} onChange={(v) => setJ({ description: v })} />
                <div className="flex flex-wrap gap-6 items-center">
                  <Toggle label="Sample job" on={!!j.isDemo} onChange={(v) => setJ({ isDemo: v })} />
                  <button type="button" onClick={() => window.confirm('Remove this job?') && setJobs((l) => l.filter((_, k) => k !== i))} className="text-[13px] text-[var(--accent)] cursor-pointer">
                    Remove job
                  </button>
                </div>
              </div>
            );
          })}
        </section>
      )}

      {tab === 'publish' && (
        <section className="px-4 sm:px-8 pt-10 max-w-2xl space-y-10">
          <div>
            <h2 className="fx-display text-[64px]">Publish</h2>
            <p className="mt-3 text-[15px] text-[var(--ink)]/80">
              Your changes are saved on this device only. To put them on the live site:
            </p>
            <ol className="mt-4 space-y-2 text-[15px] list-decimal pl-5 text-[var(--ink)]/85">
              <li>Press “Download listings.json”.</li>
              <li>On GitHub, open your project, go to the folder src/data, and upload the file (replace the old one).</li>
              <li>Press “Commit changes”. The live site updates by itself in about a minute.</li>
            </ol>
            <div className="mt-6 flex flex-wrap gap-3">
              <button type="button" onClick={download} className="rounded-full bg-[var(--accent)] text-white px-6 py-3 text-[15px] font-medium cursor-pointer">
                Download listings.json
              </button>
              <a href={window.location.pathname} className="rounded-full border border-white/20 px-6 py-3 text-[15px] font-medium">
                Preview the site with my changes
              </a>
              {dirty && (
                <button type="button" onClick={discard} className="rounded-full px-4 py-3 text-[15px] text-[var(--mute)] hover:text-[var(--accent)] cursor-pointer">
                  Discard my changes
                </button>
              )}
            </div>
            <p className="mt-3 text-[12px] text-[var(--faint)]">Only this phone or computer sees the preview. Visitors see the live listings until you upload the file.</p>
          </div>

          <div>
            <h3 className="fx-hud">Site address for QR codes</h3>
            <p className="mt-2 text-[14px] text-[var(--ink)]/75">Every QR poster points here, plus the business. Set it to your live address before printing.</p>
            <div className="mt-3 flex gap-2">
              <input className={inputCls} value={siteUrl} onChange={(e) => setSiteUrl(e.target.value)} placeholder="https://habesha-uae-hub.pages.dev/" />
              <button
                type="button"
                onClick={() => {
                  window.localStorage.setItem(SITE_URL_KEY, siteUrl.trim());
                  setSiteUrl(getSiteUrl());
                }}
                className="rounded-full bg-[var(--ink)] text-[var(--bg)] px-5 text-[14px] font-medium cursor-pointer shrink-0"
              >
                Save
              </button>
            </div>
            <button type="button" onClick={() => downloadSiteQrPng()} className="mt-3 rounded-full border border-[var(--ink)]/30 px-5 py-2 text-[14px] font-medium cursor-pointer hover:border-[var(--ink)] transition">
              Download a QR for the whole website (PNG)
            </button>
          </div>

          <div>
            <h3 className="fx-hud">Help</h3>
            <a href={`https://wa.me/${ADMIN_WHATSAPP_NUMBER}`} className="mt-2 inline-block text-[14px] fx-link">
              Your admin WhatsApp: +{ADMIN_WHATSAPP_NUMBER}
            </a>
          </div>
        </section>
      )}

      {current && (
        <BusinessEditor
          b={current}
          onChange={(nb) => {
            setBiz((l) => l.map((x) => (x.id === editing ? nb : x)));
            if (nb.id !== editing) setEditing(nb.id);
          }}
          onClose={() => setEditing(null)}
          onDelete={() => {
            setBiz((l) => l.filter((x) => x.id !== editing));
            setEditing(null);
          }}
        />
      )}
    </div>
  );
}
