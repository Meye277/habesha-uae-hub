import { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import { SITE_NAME, SITE_URL } from '../config';
import { BUSINESSES, type BusinessListing } from '../data/businesses';
import { CATEGORY_LABELS } from '../i18n';

export const SITE_URL_KEY = 'habesha_hub_site_url';

/** The address QR codes point at. Set it on the admin page once the site is live. */
export function getSiteUrl(): string {
  try {
    const saved = window.localStorage.getItem(SITE_URL_KEY);
    if (saved) return saved.replace(/\/+$/, '') + '/';
  } catch {
    /* ignore */
  }
  // on the live site use its own address; elsewhere (previews) use SITE_URL from config
  if (import.meta.env.BASE_URL === '/' && !/localhost|127\.0\.0\.1/.test(window.location.hostname)) return window.location.origin + '/';
  return SITE_URL.replace(/\/+$/, '') + '/';
}

/** the business's own page, e.g. https://…/b/ermias-cafe/ (works with Google and link previews) */
export function businessUrl(b: BusinessListing): string {
  return `${getSiteUrl()}b/${encodeURIComponent(b.id)}/`;
}

export function usePosterQr(url: string) {
  const [svg, setSvg] = useState('');
  useEffect(() => {
    QRCode.toString(url, { type: 'svg', margin: 0, errorCorrectionLevel: 'Q', color: { dark: '#1A0F09', light: '#00000000' } }).then(setSvg);
  }, [url]);
  return svg;
}

export async function downloadQrPng(b: BusinessListing) {
  const data = await QRCode.toDataURL(businessUrl(b), { width: 1200, margin: 4, errorCorrectionLevel: 'Q', color: { dark: '#1A0F09', light: '#FFFFFF' } });
  const a = document.createElement('a');
  a.href = data;
  a.download = `${b.id}-qr.png`;
  a.click();
}

export async function downloadSiteQrPng() {
  const data = await QRCode.toDataURL(getSiteUrl(), { width: 1200, margin: 4, errorCorrectionLevel: 'Q', color: { dark: '#1A0F09', light: '#FFFFFF' } });
  const a = document.createElement('a');
  a.href = data;
  a.download = 'habesha-uae-hub-site-qr.png';
  a.click();
}

/* ------------------------------------------------------------------ */
/* Printable A4 poster: open with ?poster=<business-id>                 */
/* ------------------------------------------------------------------ */
export function PosterPage({ id }: { id: string }) {
  const b = BUSINESSES.find((x) => x.id === id);
  const [light, setLight] = useState(true);
  // shrink the A4 sheet to fit a phone screen (printing is always full size)
  const [fit, setFit] = useState(1);
  useEffect(() => {
    const f = () => setFit(Math.min(1, (window.innerWidth - 16) / 794));
    f();
    window.addEventListener('resize', f);
    return () => window.removeEventListener('resize', f);
  }, []);
  const url = b ? businessUrl(b) : '';
  const svg = usePosterQr(url);

  useEffect(() => {
    if (b) document.title = `${b.name} poster | ${SITE_NAME}`;
  }, [b]);

  if (!b) return <p className="p-8 text-[var(--ink)]">No business with the id “{id}”.</p>;

  const accent = b.accent || '#8C4A2B';
  const bg = light ? '#F6EBD6' : '#1D120B';
  const ink = light ? '#2A1B12' : '#F6EBD6';
  const mute = light ? '#77634C' : '#B9A78C';
  const cat = CATEGORY_LABELS.en[b.category];
  const catAm = CATEGORY_LABELS.am[b.category];
  const action =
    b.category === "Men's Barber Shops" || b.category === 'Beauty Salons'
      ? { en: 'Scan to see prices and book on WhatsApp', am: 'ዋጋ ለማየት እና ቀጠሮ ለመያዝ ይቃኙ' }
      : b.category === 'Transport & Car Lift' || b.category === 'Cargo & Travel'
      ? { en: 'Scan to see prices and book on WhatsApp', am: 'ዋጋ ለማየት እና ለማስያዝ ይቃኙ' }
      : { en: 'Scan for our menu and order on WhatsApp', am: 'ሜኑ ለማየት እና ለማዘዝ ይቃኙ' };

  return (
    <div className="min-h-screen bg-[#2a2522] py-8 overflow-x-hidden print:p-0 print:bg-white print:overflow-visible">
      <style>{`
        @page { size: A4 portrait; margin: 0; }
        @media print { .poster { zoom: 1 !important; } html, body { background: ${bg} !important; } .no-print { display: none !important; } .poster { box-shadow: none !important; margin: 0 !important; } }
        .poster, .poster * { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
      `}</style>

      <div className="no-print fx max-w-[210mm] mx-auto mb-5 px-4 flex flex-wrap items-center justify-between gap-3 text-[14px] text-[#F2ECE3]">
        <a href={window.location.pathname + '#admin'} className="fx-link">Back to admin</a>
        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={() => setLight((v) => !v)} className="rounded-full border border-white/20 px-4 py-2 cursor-pointer">
            {light ? 'Dark poster' : 'Light poster (saves ink)'}
          </button>
          <button type="button" onClick={() => downloadQrPng(b)} className="rounded-full border border-white/20 px-4 py-2 cursor-pointer">
            QR only (PNG)
          </button>
          <button type="button" onClick={() => window.print()} className="rounded-full bg-[var(--accent)] text-white px-4 py-2 cursor-pointer">
            Print or save PDF
          </button>
        </div>
        <p className="w-full text-[12px] text-white/60 break-all">QR opens: {url}</p>
      </div>

      <article
        className="poster fx relative mx-auto overflow-hidden shadow-[0_30px_80px_rgba(0,0,0,.6)]"
        style={{ width: '210mm', height: '297mm', background: bg, color: ink, zoom: fit }}
      >
        <div className="absolute inset-x-[12mm] top-[10mm] flex justify-between text-[11pt]" style={{ color: mute }}>
          <span className="flex items-center gap-2">
            <span className="inline-block w-[7px] h-[7px] rounded-full" style={{ background: accent }} />
            {SITE_NAME}
          </span>
          <span>
            {cat} · {catAm}
          </span>
        </div>

        <div className="absolute left-[12mm] right-[12mm] top-[20mm] h-[112mm] overflow-hidden">
          <img src={b.coverImage} alt="" className="w-full h-full object-cover" />
          {[
            'top-0 left-0 border-t-[3px] border-l-[3px]',
            'top-0 right-0 border-t-[3px] border-r-[3px]',
            'bottom-0 left-0 border-b-[3px] border-l-[3px]',
            'bottom-0 right-0 border-b-[3px] border-r-[3px]',
          ].map((c) => (
            <span key={c} className={`absolute w-[9mm] h-[9mm] ${c}`} style={{ borderColor: accent }} />
          ))}
        </div>

        <div className="absolute left-[12mm] right-[12mm] top-[138mm]">
          <h1 className="fx-display" style={{ fontSize: b.name.length > 22 ? '44pt' : '60pt', color: ink }}>
            {b.name}
          </h1>
          {b.nameAm && (
            <p className="mt-[2mm] text-[20pt] font-medium" lang="am">
              {b.nameAm}
            </p>
          )}
        </div>

        <div className="absolute left-[12mm] right-[12mm] bottom-[14mm] grid grid-cols-[1fr_74mm] gap-[10mm] items-end">
          <div>
            <p className="fx-display text-[34pt]" style={{ color: accent }}>
              {action.en}
            </p>
            <p className="mt-[3mm] text-[17pt] font-medium" lang="am">
              {action.am}
            </p>
            <p className="mt-[8mm] text-[11pt] leading-snug" style={{ color: mute }}>
              {b.exactLocation}
              <br />
              {b.operatingHours}
            </p>
          </div>
          <div className="relative p-[6mm] bg-white" style={{ outline: `3px solid ${accent}`, outlineOffset: '3mm' }}>
            <div className="w-full aspect-square [&>svg]:w-full [&>svg]:h-full" dangerouslySetInnerHTML={{ __html: svg }} />
          </div>
        </div>
      </article>
    </div>
  );
}
