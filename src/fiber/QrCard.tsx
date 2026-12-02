import { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import { SITE_NAME } from '../config';
import type { Language } from '../i18n';
import { getSiteUrl } from './Poster';

/** a QR that always has a white quiet zone and dark modules, so any phone camera reads it */
function useQr(url: string) {
  const [svg, setSvg] = useState('');
  useEffect(() => {
    let live = true;
    QRCode.toString(url, { type: 'svg', margin: 2, errorCorrectionLevel: 'Q', color: { dark: '#1A0F09', light: '#FFFFFF' } }).then((s) => live && setSvg(s));
    return () => {
      live = false;
    };
  }, [url]);
  return svg;
}

async function savePng(url: string, name: string) {
  const data = await QRCode.toDataURL(url, { width: 1200, margin: 4, errorCorrectionLevel: 'Q', color: { dark: '#1A0F09', light: '#FFFFFF' } });
  const a = document.createElement('a');
  a.href = data;
  a.download = `${name}-qr.png`;
  a.click();
}

const T = {
  en: { scan: 'Scan with your phone camera', open: 'Opens', save: 'Save QR image', poster: 'Print poster', close: 'Close', site: 'Scan to open the directory on your phone' },
  am: { scan: 'በስልክ ካሜራዎ ስካን ያድርጉ', open: 'ይከፍታል', save: 'QR ምስል ያስቀምጡ', poster: 'ፖስተር አትም', close: 'ዝጋ', site: 'ማውጫውን በስልክዎ ለመክፈት ስካን ያድርጉ' },
};

export function QrModal({ title, id, lang, onClose }: { title: string; id: string; lang: Language; onClose: () => void }) {
  const t = T[lang];
  const url = `${getSiteUrl()}b/${encodeURIComponent(id)}/`;
  const svg = useQr(url);
  useEffect(() => {
    const k = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', k);
    return () => window.removeEventListener('keydown', k);
  }, [onClose]);
  return (
    <div className="fixed inset-0 z-[300] grid place-items-center bg-[#1D120B]/70 p-4 backdrop-blur-sm" role="dialog" aria-modal="true" aria-label={title} onClick={onClose}>
      <div className="w-full max-w-[340px] rounded-3xl bg-[#F6EBD6] p-5 text-center text-[#2A1B12] shadow-2xl" onClick={(e) => e.stopPropagation()}>
        <div className="text-[18px] font-semibold tracking-tight">{title}</div>
        <div className="mx-auto mt-4 aspect-square w-[min(260px,70vw)] overflow-hidden rounded-2xl bg-white p-1 [&>svg]:h-full [&>svg]:w-full" dangerouslySetInnerHTML={{ __html: svg }} />
        <p className="mt-3 text-[14px] font-medium">{t.scan}</p>
        <p className="mt-1 break-all text-[11px] text-[#77634C]">{t.open}: {url}</p>
        <div className="mt-4 flex flex-wrap justify-center gap-2">
          <button type="button" onClick={() => savePng(url, id)} className="cursor-pointer rounded-full bg-[#2A1B12] px-4 py-2 text-[13px] font-semibold text-[#F6EBD6]">{t.save}</button>
          <a href={`${window.location.pathname}?poster=${encodeURIComponent(id)}`} className="rounded-full border border-[#2A1B12]/30 px-4 py-2 text-[13px] font-medium">{t.poster}</a>
          <button type="button" onClick={onClose} className="cursor-pointer rounded-full px-3 py-2 text-[13px] text-[#77634C]">{t.close}</button>
        </div>
      </div>
    </div>
  );
}

/** the directory's own QR, shown to people on a computer so they can pick it up on their phone */
export function SiteQr({ lang }: { lang: Language }) {
  const url = getSiteUrl();
  const svg = useQr(url);
  const t = T[lang];
  return (
    <div className="flex items-center gap-3 rounded-2xl border border-[#F6EBD6]/20 bg-[#F6EBD6]/5 p-2.5 pr-4 backdrop-blur-sm">
      <div className="h-[112px] w-[112px] shrink-0 overflow-hidden rounded-xl bg-white [&>svg]:h-full [&>svg]:w-full" dangerouslySetInnerHTML={{ __html: svg }} />
      <div className="max-w-[16ch] text-left text-[12px] leading-snug text-[#F6EBD6]/80">
        <div className="font-medium text-[#F6EBD6]">{SITE_NAME}</div>
        {t.site}
      </div>
    </div>
  );
}
