import { useEffect, useState } from 'react';
import {
  CheckCircle2,
  ExternalLink,
  MessageCircle,
  X,
} from 'lucide-react';
import { ADMIN_WHATSAPP_NUMBER, SITE_NAME } from '../config';
import { UI_TEXT, type Language } from '../i18n';

interface PostCommunityModalProps {
  lang: Language;
  isOpen: boolean;
  onClose: () => void;
}

const COMMUNITY_AREAS = [
  'Al Qasimiah, Sharjah',
  'Al Rigga, Deira, Dubai',
  'Al Muraqqabat, Deira, Dubai',
  'Al Majaz, Sharjah',
  'Karama, Dubai',
  'Madinat Zayed, Abu Dhabi',
];

export function PostCommunityModal({
  lang,
  isOpen,
  onClose,
}: PostCommunityModalProps) {
  const [title, setTitle] = useState('');
  const [areaInUae, setAreaInUae] = useState('Al Qasimiah, Sharjah');
  const [contactPhone, setContactPhone] = useState('');
  const [whatsappLink, setWhatsappLink] = useState<string | null>(null);

  const t = UI_TEXT[lang];

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setWhatsappLink(null);
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedTitle = title.trim();
    const trimmedArea = areaInUae.trim();
    const trimmedPhone = contactPhone.trim();
    if (!trimmedTitle || !trimmedArea || !trimmedPhone) return;

    const message = [
      `Selam Admin! New Community Job submission for ${SITE_NAME}:`,
      '',
      `• Job Title: ${trimmedTitle}`,
      `• Area in UAE: ${trimmedArea}`,
      `• Contact Phone: ${trimmedPhone}`,
      '',
      'Please verify and approve this job post for the UAE community.',
    ].join('\n');

    const url = `https://wa.me/${ADMIN_WHATSAPP_NUMBER}?text=${encodeURIComponent(
      message
    )}`;

    setWhatsappLink(url);

    const link = document.createElement('a');
    link.href = url;
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleResetAndClose = () => {
    setWhatsappLink(null);
    setTitle('');
    setAreaInUae('Al Qasimiah, Sharjah');
    setContactPhone('');
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-[500] flex items-end sm:items-center justify-center bg-black/70 backdrop-blur-sm p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="post-community-title"
      onClick={handleResetAndClose}
    >
      <div
        className="w-full sm:max-w-md bg-[#1F1B18] rounded-t-3xl sm:rounded-2xl shadow-xl overflow-hidden max-h-[92vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="sm:hidden pt-3 pb-1 flex justify-center">
          <span
            className="w-10 h-1.5 rounded-full bg-white/25"
            aria-hidden="true"
          />
        </div>

        <div className="px-5 pt-3 pb-4 sm:p-6 border-b border-white/10 flex items-start justify-between gap-4">
          <div>
            <h2
              id="post-community-title"
              className="font-display text-xl font-bold text-[var(--ink)]"
            >
              {t.postModalTitle}
            </h2>
            <p className="mt-1 text-xs sm:text-sm text-[var(--ink)]/70">
              {t.postModalSubtitle}
            </p>
          </div>
          <button
            type="button"
            onClick={handleResetAndClose}
            aria-label={t.cancel}
            className="min-w-[44px] min-h-[44px] -mr-2 -mt-1 flex items-center justify-center rounded-xl text-[var(--mute)] hover:text-[var(--ink)]/80 hover:bg-white/10 transition-colors cursor-pointer shrink-0"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>

        {!whatsappLink ? (
          <form onSubmit={handleSubmit} className="p-5 sm:p-6 space-y-4">
            {/* Title */}
            <div>
              <label
                htmlFor="post-title"
                className="block text-xs font-semibold text-[var(--ink)]/80 mb-1.5"
              >
                {t.postTitleLabel}
              </label>
              <input
                id="post-title"
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder={t.postTitlePlaceholderJob}
                className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-white/10 text-sm text-[var(--ink)] placeholder:text-[var(--mute)] focus:outline-none focus:border-[var(--accent)] focus:ring-2 focus:ring-[var(--accent)]/15"
              />
            </div>

            {/* Area in UAE */}
            <div>
              <label
                htmlFor="post-area"
                className="block text-xs font-semibold text-[var(--ink)]/80 mb-1.5"
              >
                {t.areaLabel}
              </label>
              <input
                id="post-area"
                type="text"
                required
                list="community-uae-areas"
                value={areaInUae}
                onChange={(e) => setAreaInUae(e.target.value)}
                placeholder={t.areaPlaceholder}
                className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-white/10 text-sm text-[var(--ink)] placeholder:text-[var(--mute)] focus:outline-none focus:border-[var(--accent)] focus:ring-2 focus:ring-[var(--accent)]/15"
              />
              <datalist id="community-uae-areas">
                {COMMUNITY_AREAS.map((area) => (
                  <option key={area} value={area} />
                ))}
              </datalist>
            </div>

            {/* Contact Phone */}
            <div>
              <label
                htmlFor="post-phone"
                className="block text-xs font-semibold text-[var(--ink)]/80 mb-1.5"
              >
                {t.contactPhoneLabel}
              </label>
              <input
                id="post-phone"
                type="tel"
                required
                value={contactPhone}
                onChange={(e) => setContactPhone(e.target.value)}
                placeholder={t.phonePlaceholder}
                className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-white/10 text-sm text-[var(--ink)] placeholder:text-[var(--mute)] focus:outline-none focus:border-[var(--accent)] focus:ring-2 focus:ring-[var(--accent)]/15"
              />
            </div>

            <div className="pt-2 flex items-center gap-3">
              <button
                type="button"
                onClick={handleResetAndClose}
                className="min-h-[44px] px-4 py-2 rounded-xl border border-white/10 text-sm font-semibold text-[var(--ink)]/80 hover:bg-white/5 cursor-pointer"
              >
                {t.cancel}
              </button>
              <button
                type="submit"
                className="flex-1 min-h-[44px] px-4 py-2 rounded-xl bg-[var(--accent)] hover:brightness-110 text-white text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer whitespace-nowrap"
              >
                <MessageCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>{t.sendViaWhatsapp}</span>
              </button>
            </div>
          </form>
        ) : (
          <div className="p-6 text-center space-y-4">
            <div className="w-12 h-12 rounded-full bg-white/10 text-[var(--ink)] mx-auto flex items-center justify-center">
              <CheckCircle2 className="w-6 h-6" aria-hidden="true" />
            </div>
            <div>
              <h3 className="font-display text-lg font-bold text-[var(--ink)]">
                {t.whatsappReadyTitle}
              </h3>
              <p className="mt-1 text-sm text-[var(--ink)]/70 leading-relaxed">
                {t.postReadyDesc}
              </p>
            </div>

            <div className="space-y-2.5">
              <a
                href={whatsappLink}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full min-h-[44px] px-4 py-2.5 rounded-xl bg-[var(--accent)] hover:brightness-110 text-white text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors"
              >
                <MessageCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>{t.openWhatsappChat}</span>
                <ExternalLink className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              </a>

              <button
                type="button"
                onClick={handleResetAndClose}
                className="w-full min-h-[44px] px-4 py-2 rounded-xl border border-white/10 text-[var(--ink)]/80 hover:bg-white/5 text-sm font-semibold transition-colors cursor-pointer"
              >
                {t.backToDirectoryBtn}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
