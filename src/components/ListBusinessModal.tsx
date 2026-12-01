import { useEffect, useState } from 'react';
import {
  Camera,
  Check,
  CheckCircle2,
  Clock,
  ExternalLink,
  MapPin,
  MessageCircle,
  Phone,
  Plus,
  Sparkles,
  X,
} from 'lucide-react';
import { ADMIN_WHATSAPP_NUMBER, SITE_NAME } from '../config';
import { CATEGORY_OPTIONS, type CategoryId } from '../data/businesses';
import { CATEGORY_LABELS, UI_TEXT, type Language } from '../i18n';

interface ListBusinessModalProps {
  lang: Language;
  isOpen: boolean;
  initialCategory?: Exclude<CategoryId, 'All'>;
  onClose: () => void;
}

type WizardStep = 1 | 2 | 3 | 4;

interface ExtraBranchDraft {
  id: string;
  name: string;
  phone: string;
  googleMapsUrl: string;
}

const QUICK_UAE_AREAS = [
  'Sharjah - Al Qasimiah',
  'Dubai - Deira',
  'Abu Dhabi',
];

const UAE_AREA_SUGGESTIONS = [
  'Sharjah - Al Qasimiah',
  'Sharjah - Al Majaz',
  'Dubai - Deira (Al Rigga)',
  'Dubai - Deira (Al Muraqqabat)',
  'Dubai - Karama',
  'Abu Dhabi - Madinat Zayed',
  'Abu Dhabi - Al Khalidiyah',
  'Ajman Downtown, Ajman',
];

export function ListBusinessModal({
  lang,
  isOpen,
  initialCategory = 'Restaurants & Cafes',
  onClose,
}: ListBusinessModalProps) {
  const [step, setStep] = useState<WizardStep>(1);
  const [businessName, setBusinessName] = useState('');
  const [category, setCategory] =
    useState<Exclude<CategoryId, 'All'>>(initialCategory);
  const [tagline, setTagline] = useState('');
  const [operatingHours, setOperatingHours] = useState('');

  const [areaInUae, setAreaInUae] = useState('Sharjah - Al Qasimiah');
  const [phone, setPhone] = useState('');
  const [whatsapp, setWhatsapp] = useState('');
  const [googleMapsUrl, setGoogleMapsUrl] = useState('');
  const [extraBranches, setExtraBranches] = useState<ExtraBranchDraft[]>([]);

  const [instagram, setInstagram] = useState('');
  const [tiktok, setTiktok] = useState('');
  const [facebook, setFacebook] = useState('');

  const [validationError, setValidationError] = useState<string | null>(null);
  const [whatsappLink, setWhatsappLink] = useState<string | null>(null);

  const t = UI_TEXT[lang];
  const categoryLabels = CATEGORY_LABELS[lang];

  useEffect(() => {
    if (!isOpen) return;
    setCategory(initialCategory);
    setStep(1);
    setValidationError(null);
    setWhatsappLink(null);
  }, [isOpen, initialCategory]);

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

  const steps: { id: WizardStep; label: string }[] = [
    { id: 1, label: t.wizardStep1Label },
    { id: 2, label: t.wizardStep2Label },
    { id: 3, label: t.wizardStep3Label },
    { id: 4, label: t.wizardStep4Label },
  ];

  const validateStep = (targetStep: WizardStep): boolean => {
    if (targetStep === 1) {
      if (!businessName.trim()) {
        setValidationError(t.validationNameRequired);
        return false;
      }
    }
    if (targetStep === 2) {
      if (!areaInUae.trim()) {
        setValidationError(t.validationAreaRequired);
        return false;
      }
      const digitsOnly = whatsapp.replace(/\D/g, '');
      if (digitsOnly.length < 7) {
        setValidationError(t.validationWhatsappRequired);
        return false;
      }
      if (extraBranches.some((branch) => !branch.name.trim())) {
        setValidationError(t.validationBranchNameRequired);
        return false;
      }
    }
    setValidationError(null);
    return true;
  };

  const handleAddBranch = () => {
    setValidationError(null);
    setExtraBranches((prev) => [
      ...prev,
      {
        id: `branch-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        name: '',
        phone: '',
        googleMapsUrl: '',
      },
    ]);
  };

  const handleUpdateBranch = (
    id: string,
    field: keyof Omit<ExtraBranchDraft, 'id'>,
    value: string
  ) => {
    setExtraBranches((prev) =>
      prev.map((branch) =>
        branch.id === id ? { ...branch, [field]: value } : branch
      )
    );
    if (validationError) setValidationError(null);
  };

  const handleRemoveBranch = (id: string) => {
    setExtraBranches((prev) => prev.filter((branch) => branch.id !== id));
    if (validationError) setValidationError(null);
  };

  const handleNextStep = () => {
    if (!validateStep(step)) return;
    if (step < 4) {
      setStep((prev) => (prev + 1) as WizardStep);
    }
  };

  const handlePrevStep = () => {
    setValidationError(null);
    if (step > 1) {
      setStep((prev) => (prev - 1) as WizardStep);
    }
  };

  const handleStepClick = (target: WizardStep) => {
    if (target === step) return;
    if (target < step) {
      setValidationError(null);
      setStep(target);
      return;
    }
    // Allow jumping forward only if earlier required steps pass validation
    if (target >= 2 && !validateStep(1)) {
      setStep(1);
      return;
    }
    if (target >= 3 && !validateStep(2)) {
      setStep(2);
      return;
    }
    setValidationError(null);
    setStep(target);
  };

  const buildWhatsappUrl = () => {
    const trimmedName = businessName.trim();
    const trimmedTagline = tagline.trim();
    const trimmedHours = operatingHours.trim();
    const trimmedArea = areaInUae.trim();
    const trimmedPhone = phone.trim();
    const trimmedWhatsapp = whatsapp.trim();
    const trimmedMapsUrl = googleMapsUrl.trim();
    const trimmedInstagram = instagram.trim();
    const trimmedTikTok = tiktok.trim();
    const trimmedFacebook = facebook.trim();

    const validExtraBranches = extraBranches.filter((b) => b.name.trim());
    const hasExtraBranches = validExtraBranches.length > 0;

    const lines = [
      `Selam ${SITE_NAME}! I would like to submit my business for the community directory:`,
      '',
      `• Business Name: ${trimmedName}`,
      `• Category: ${category}`,
      ...(trimmedTagline ? [`• Tagline / Specialty: ${trimmedTagline}`] : []),
      ...(trimmedHours ? [`• Operating Hours: ${trimmedHours}`] : []),
      ...(hasExtraBranches ? ['', 'Main Branch:'] : []),
      `• City & Area: ${trimmedArea}`,
      ...(trimmedPhone ? [`• Phone Number: ${trimmedPhone}`] : []),
      `• WhatsApp Number: ${trimmedWhatsapp}`,
      ...(trimmedMapsUrl ? [`• Google Maps Link: ${trimmedMapsUrl}`] : []),
    ];

    if (hasExtraBranches) {
      lines.push('', `Additional Branches (${validExtraBranches.length}):`);
      validExtraBranches.forEach((branch, index) => {
        lines.push(`• Branch ${index + 2}: ${branch.name.trim()}`);
        if (branch.phone.trim()) {
          lines.push(`  - Phone / WhatsApp: ${branch.phone.trim()}`);
        }
        if (branch.googleMapsUrl.trim()) {
          lines.push(`  - Google Maps: ${branch.googleMapsUrl.trim()}`);
        }
      });
    }

    const socialLines: string[] = [];
    if (trimmedInstagram) {
      socialLines.push(`• Instagram: ${trimmedInstagram}`);
    }
    if (trimmedTikTok) {
      socialLines.push(`• TikTok: ${trimmedTikTok}`);
    }
    if (trimmedFacebook) {
      socialLines.push(`• Facebook: ${trimmedFacebook}`);
    }

    if (socialLines.length > 0) {
      lines.push('', 'Social Media:', ...socialLines);
    }

    lines.push(
      '',
      hasExtraBranches
        ? 'I will attach my Logo, Menu/Price List, and 3–5 Business Photos for all branches in this chat!'
        : 'I will attach my Logo, Menu/Price List, and 3–5 Business Photos in this chat!'
    );

    const message = lines.join('\n');
    return `https://wa.me/${ADMIN_WHATSAPP_NUMBER}?text=${encodeURIComponent(
      message
    )}`;
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (step < 4) {
      handleNextStep();
      return;
    }
    if (!validateStep(1)) {
      setStep(1);
      return;
    }
    if (!validateStep(2)) {
      setStep(2);
      return;
    }

    const url = buildWhatsappUrl();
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
    setStep(1);
    setBusinessName('');
    setTagline('');
    setOperatingHours('');
    setAreaInUae('Sharjah - Al Qasimiah');
    setPhone('');
    setWhatsapp('');
    setGoogleMapsUrl('');
    setExtraBranches([]);
    setInstagram('');
    setTiktok('');
    setFacebook('');
    setValidationError(null);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-[500] flex items-end sm:items-center justify-center bg-black/70 backdrop-blur-sm p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="list-business-title"
      onClick={handleResetAndClose}
    >
      <div
        className="w-full sm:max-w-lg bg-[#1F1B18] rounded-t-3xl sm:rounded-2xl shadow-xl overflow-hidden max-h-[92vh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="sm:hidden pt-3 pb-1 flex justify-center shrink-0">
          <span
            className="w-10 h-1.5 rounded-full bg-white/25"
            aria-hidden="true"
          />
        </div>

        {/* Header */}
        <div className="px-5 pt-3 pb-4 sm:px-6 sm:pt-5 sm:pb-4 border-b border-white/10 flex items-start justify-between gap-4 shrink-0">
          <div>
            <h2
              id="list-business-title"
              className="font-display text-xl font-bold text-[var(--ink)]"
            >
              {t.listModalTitle}
            </h2>
            <p className="mt-1 text-xs sm:text-sm text-[var(--ink)]/70">
              {t.listModalSubtitle}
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

        {/* 4-Step Progress Bar */}
        {!whatsappLink && (
          <div className="px-5 sm:px-6 pt-3.5 pb-3 bg-white/[.04] border-b border-white/10/70 shrink-0">
            <div
              className="h-1.5 w-full bg-white/15/80 rounded-full overflow-hidden mb-3"
              aria-hidden="true"
            >
              <div
                className="h-full bg-[var(--accent)] rounded-full transition-all duration-200"
                style={{ width: `${(step / 4) * 100}%` }}
              />
            </div>

            <nav aria-label="Progress" className="grid grid-cols-4 gap-1.5">
              {steps.map((item) => {
                const isCompleted = item.id < step;
                const isCurrent = item.id === step;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleStepClick(item.id)}
                    aria-current={isCurrent ? 'step' : undefined}
                    className={`min-h-[36px] px-1.5 py-1 rounded-lg text-left flex items-center justify-center sm:justify-start gap-1.5 text-[11px] sm:text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap truncate ${
                      isCurrent
                        ? 'bg-[#1F1B18] text-[var(--ink)] border border-[var(--accent)]/30 shadow-xs'
                        : isCompleted
                        ? 'text-[var(--ink)] hover:bg-[#1F1B18]/70'
                        : 'text-[var(--mute)] hover:text-[var(--ink)]/70'
                    }`}
                  >
                    {isCompleted && (
                      <Check
                        className="w-3.5 h-3.5 text-[var(--ink)] shrink-0 hidden sm:inline"
                        aria-hidden="true"
                      />
                    )}
                    <span className="truncate">{item.label}</span>
                  </button>
                );
              })}
            </nav>
          </div>
        )}

        {/* Body */}
        {!whatsappLink ? (
          <form
            onSubmit={handleSubmit}
            noValidate
            className="flex-1 overflow-y-auto p-5 sm:p-6 space-y-4"
          >
            {validationError && (
              <div
                role="alert"
                className="rounded-xl border border-[#991B1B]/25 bg-[var(--accent)]/10 px-3.5 py-2.5 text-xs font-medium text-[var(--accent)]"
              >
                {validationError}
              </div>
            )}

            {/* STEP 1: BASICS */}
            {step === 1 && (
              <div className="space-y-4">
                <div className="rounded-xl border border-white/15 bg-white/5 px-3.5 py-2.5 flex items-start gap-2.5 text-xs text-[var(--ink)]/85 leading-relaxed">
                  <Sparkles
                    className="w-4 h-4 text-[var(--ink)] shrink-0 mt-0.5"
                    aria-hidden="true"
                  />
                  <p className="font-medium">{t.freeListingNote}</p>
                </div>

                <h3 className="font-display text-sm font-bold text-[var(--ink)]">
                  {t.wizardStep1Heading}
                </h3>

                <div>
                  <label
                    htmlFor="biz-name"
                    className="block text-xs font-semibold text-[var(--ink)]/80 mb-1.5"
                  >
                    {t.businessNameLabel}
                  </label>
                  <input
                    id="biz-name"
                    type="text"
                    required
                    aria-invalid={
                      validationError === t.validationNameRequired
                    }
                    value={businessName}
                    onChange={(e) => {
                      setBusinessName(e.target.value);
                      if (validationError) setValidationError(null);
                    }}
                    placeholder={t.businessNamePlaceholder}
                    className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-white/10 text-sm text-[var(--ink)] placeholder:text-[var(--mute)] focus:outline-none focus:border-[var(--accent)] focus:ring-2 focus:ring-[var(--accent)]/15"
                  />
                </div>

                <div>
                  <label
                    htmlFor="biz-category"
                    className="block text-xs font-semibold text-[var(--ink)]/80 mb-1.5"
                  >
                    {t.categoryLabel}
                  </label>
                  <select
                    id="biz-category"
                    value={category}
                    onChange={(e) =>
                      setCategory(e.target.value as Exclude<CategoryId, 'All'>)
                    }
                    className="w-full min-h-[44px] px-3 py-2 rounded-xl border border-white/10 bg-[#1F1B18] text-sm text-[var(--ink)] focus:outline-none focus:border-[var(--accent)] focus:ring-2 focus:ring-[var(--accent)]/15"
                  >
                    {CATEGORY_OPTIONS.filter(
                      (c): c is Exclude<CategoryId, 'All'> => c !== 'All'
                    ).map((cat) => (
                      <option key={cat} value={cat}>
                        {categoryLabels[cat]}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="biz-tagline"
                    className="block text-xs font-semibold text-[var(--ink)]/80 mb-1.5"
                  >
                    {t.taglineLabel}
                  </label>
                  <input
                    id="biz-tagline"
                    type="text"
                    value={tagline}
                    onChange={(e) => setTagline(e.target.value)}
                    placeholder={t.taglinePlaceholder}
                    className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-white/10 text-sm text-[var(--ink)] placeholder:text-[var(--mute)] focus:outline-none focus:border-[var(--accent)] focus:ring-2 focus:ring-[var(--accent)]/15"
                  />
                </div>

                <div>
                  <label
                    htmlFor="biz-hours"
                    className="flex items-center gap-1.5 text-xs font-semibold text-[var(--ink)]/80 mb-1.5"
                  >
                    <Clock
                      className="w-3.5 h-3.5 text-[var(--mute)] shrink-0"
                      aria-hidden="true"
                    />
                    <span>{t.operatingHoursLabel}</span>
                  </label>
                  <input
                    id="biz-hours"
                    type="text"
                    value={operatingHours}
                    onChange={(e) => setOperatingHours(e.target.value)}
                    placeholder={t.operatingHoursPlaceholder}
                    className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-white/10 text-sm text-[var(--ink)] placeholder:text-[var(--mute)] focus:outline-none focus:border-[var(--accent)] focus:ring-2 focus:ring-[var(--accent)]/15"
                  />
                </div>
              </div>
            )}

            {/* STEP 2: LOCATION & CONTACT */}
            {step === 2 && (
              <div className="space-y-4">
                <h3 className="font-display text-sm font-bold text-[var(--ink)]">
                  {t.wizardStep2Heading}
                </h3>

                <div>
                  <label
                    htmlFor="biz-area"
                    className="block text-xs font-semibold text-[var(--ink)]/80 mb-1.5"
                  >
                    {t.areaLabel}
                  </label>
                  <input
                    id="biz-area"
                    type="text"
                    required
                    list="uae-areas"
                    aria-invalid={
                      validationError === t.validationAreaRequired
                    }
                    value={areaInUae}
                    onChange={(e) => {
                      setAreaInUae(e.target.value);
                      if (validationError) setValidationError(null);
                    }}
                    placeholder={t.areaPlaceholder}
                    className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-white/10 text-sm text-[var(--ink)] placeholder:text-[var(--mute)] focus:outline-none focus:border-[var(--accent)] focus:ring-2 focus:ring-[var(--accent)]/15"
                  />
                  <datalist id="uae-areas">
                    {UAE_AREA_SUGGESTIONS.map((area) => (
                      <option key={area} value={area} />
                    ))}
                  </datalist>

                  <div className="mt-2 flex flex-wrap items-center gap-1.5">
                    <span className="text-[11px] font-medium text-[var(--mute)] mr-0.5">
                      {t.quickAreasLabel}
                    </span>
                    {QUICK_UAE_AREAS.map((preset) => {
                      const isSelected = areaInUae.trim() === preset;
                      return (
                        <button
                          key={preset}
                          type="button"
                          onClick={() => {
                            setAreaInUae(preset);
                            if (validationError) setValidationError(null);
                          }}
                          className={`min-h-[32px] px-2.5 py-1 rounded-lg text-[11px] font-medium transition-colors cursor-pointer whitespace-nowrap ${
                            isSelected
                              ? 'bg-slate-900 text-white'
                              : 'bg-white/10 text-[var(--ink)]/80 hover:bg-white/15/80'
                          }`}
                        >
                          {preset}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <div>
                    <label
                      htmlFor="biz-phone"
                      className="flex items-center gap-1.5 text-xs font-semibold text-[var(--ink)]/80 mb-1.5"
                    >
                      <Phone
                        className="w-3.5 h-3.5 text-[var(--mute)] shrink-0"
                        aria-hidden="true"
                      />
                      <span>{t.phoneLabel}</span>
                    </label>
                    <input
                      id="biz-phone"
                      type="tel"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder={t.phoneNumberPlaceholder}
                      className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-white/10 text-sm text-[var(--ink)] placeholder:text-[var(--mute)] focus:outline-none focus:border-[var(--accent)] focus:ring-2 focus:ring-[var(--accent)]/15"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="biz-whatsapp"
                      className="flex items-center gap-1.5 text-xs font-semibold text-[var(--ink)]/80 mb-1.5"
                    >
                      <MessageCircle
                        className="w-3.5 h-3.5 text-[var(--ink)] shrink-0"
                        aria-hidden="true"
                      />
                      <span>{t.whatsappNumberLabel}</span>
                    </label>
                    <input
                      id="biz-whatsapp"
                      type="tel"
                      required
                      aria-invalid={
                        validationError === t.validationWhatsappRequired
                      }
                      value={whatsapp}
                      onChange={(e) => {
                        setWhatsapp(e.target.value);
                        if (validationError) setValidationError(null);
                      }}
                      placeholder={t.phonePlaceholder}
                      className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-white/10 text-sm text-[var(--ink)] placeholder:text-[var(--mute)] focus:outline-none focus:border-[var(--accent)] focus:ring-2 focus:ring-[var(--accent)]/15"
                    />
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="biz-maps-url"
                    className="flex items-center gap-1.5 text-xs font-semibold text-[var(--ink)]/80 mb-1.5"
                  >
                    <MapPin
                      className="w-3.5 h-3.5 text-[var(--accent)] shrink-0"
                      aria-hidden="true"
                    />
                    <span>{t.googleMapsLinkLabel}</span>
                  </label>
                  <input
                    id="biz-maps-url"
                    type="text"
                    inputMode="url"
                    value={googleMapsUrl}
                    onChange={(e) => setGoogleMapsUrl(e.target.value)}
                    placeholder={t.googleMapsLinkPlaceholder}
                    aria-describedby="biz-maps-hint"
                    className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-white/10 text-sm text-[var(--ink)] placeholder:text-[var(--mute)] focus:outline-none focus:border-[var(--accent)] focus:ring-2 focus:ring-[var(--accent)]/15"
                  />
                  <p
                    id="biz-maps-hint"
                    className="mt-1.5 text-[11px] leading-relaxed text-[var(--mute)]"
                  >
                    {t.googleMapsLinkHint}
                  </p>
                </div>

                {/* Multi-Branch Support */}
                {extraBranches.length > 0 && (
                  <div className="pt-2 space-y-3 border-t border-white/10">
                    <p className="text-xs font-semibold text-[var(--ink)]/80">
                      {t.additionalBranchesHeading} ({extraBranches.length})
                    </p>
                    {extraBranches.map((branch, index) => (
                      <div
                        key={branch.id}
                        className="rounded-xl border border-white/10 bg-white/[.04] p-3.5 space-y-3"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-bold text-[var(--ink)]">
                            {t.branchNumberPrefix} {index + 2}
                          </span>
                          <button
                            type="button"
                            onClick={() => handleRemoveBranch(branch.id)}
                            aria-label={`${t.removeBranchAria} ${index + 2}`}
                            className="min-w-[32px] min-h-[32px] -mr-1 -my-1 flex items-center justify-center rounded-lg text-[var(--mute)] hover:text-[var(--accent)] hover:bg-[var(--accent)]/10 transition-colors cursor-pointer"
                          >
                            <X className="w-4 h-4" aria-hidden="true" />
                          </button>
                        </div>

                        <div>
                          <label
                            htmlFor={`branch-name-${branch.id}`}
                            className="block text-xs font-semibold text-[var(--ink)]/80 mb-1"
                          >
                            {t.branchNameAreaLabel}
                          </label>
                          <input
                            id={`branch-name-${branch.id}`}
                            type="text"
                            required
                            value={branch.name}
                            onChange={(e) =>
                              handleUpdateBranch(
                                branch.id,
                                'name',
                                e.target.value
                              )
                            }
                            placeholder={t.branchNameAreaPlaceholder}
                            className="w-full min-h-[42px] px-3 py-2 rounded-xl border border-white/10 bg-[#1F1B18] text-sm text-[var(--ink)] placeholder:text-[var(--mute)] focus:outline-none focus:border-[var(--accent)] focus:ring-2 focus:ring-[var(--accent)]/15"
                          />
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          <div>
                            <label
                              htmlFor={`branch-phone-${branch.id}`}
                              className="block text-xs font-semibold text-[var(--ink)]/80 mb-1"
                            >
                              {t.branchPhoneWhatsappLabel}
                            </label>
                            <input
                              id={`branch-phone-${branch.id}`}
                              type="tel"
                              value={branch.phone}
                              onChange={(e) =>
                                handleUpdateBranch(
                                  branch.id,
                                  'phone',
                                  e.target.value
                                )
                              }
                              placeholder={t.branchPhoneWhatsappPlaceholder}
                              className="w-full min-h-[42px] px-3 py-2 rounded-xl border border-white/10 bg-[#1F1B18] text-sm text-[var(--ink)] placeholder:text-[var(--mute)] focus:outline-none focus:border-[var(--accent)] focus:ring-2 focus:ring-[var(--accent)]/15"
                            />
                          </div>

                          <div>
                            <label
                              htmlFor={`branch-maps-${branch.id}`}
                              className="block text-xs font-semibold text-[var(--ink)]/80 mb-1"
                            >
                              {t.branchMapsLabel}
                            </label>
                            <input
                              id={`branch-maps-${branch.id}`}
                              type="text"
                              inputMode="url"
                              value={branch.googleMapsUrl}
                              onChange={(e) =>
                                handleUpdateBranch(
                                  branch.id,
                                  'googleMapsUrl',
                                  e.target.value
                                )
                              }
                              placeholder={t.branchMapsPlaceholder}
                              className="w-full min-h-[42px] px-3 py-2 rounded-xl border border-white/10 bg-[#1F1B18] text-sm text-[var(--ink)] placeholder:text-[var(--mute)] focus:outline-none focus:border-[var(--accent)] focus:ring-2 focus:ring-[var(--accent)]/15"
                            />
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                <button
                  type="button"
                  onClick={handleAddBranch}
                  className="w-full min-h-[44px] px-4 py-2 rounded-xl border border-dashed border-[var(--accent)]/45 bg-white/10/40 hover:bg-white/10 text-[var(--ink)] text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
                >
                  <Plus className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>{t.addAnotherBranchBtn.replace(/^\+\s*/, '')}</span>
                </button>
              </div>
            )}

            {/* STEP 3: SOCIAL & PHOTOS */}
            {step === 3 && (
              <div className="space-y-4">
                <h3 className="font-display text-sm font-bold text-[var(--ink)]">
                  {t.wizardStep3Heading}
                </h3>

                <div className="space-y-3">
                  <p className="text-xs font-medium text-[var(--mute)]">
                    {t.socialMediaSectionLabel}
                  </p>

                  <div>
                    <label
                      htmlFor="biz-instagram"
                      className="block text-xs font-semibold text-[var(--ink)]/80 mb-1.5"
                    >
                      {t.instagramLabel}
                    </label>
                    <input
                      id="biz-instagram"
                      type="text"
                      value={instagram}
                      onChange={(e) => setInstagram(e.target.value)}
                      placeholder={t.instagramPlaceholder}
                      className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-white/10 text-sm text-[var(--ink)] placeholder:text-[var(--mute)] focus:outline-none focus:border-[var(--accent)] focus:ring-2 focus:ring-[var(--accent)]/15"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="biz-tiktok"
                      className="block text-xs font-semibold text-[var(--ink)]/80 mb-1.5"
                    >
                      {t.tiktokLabel}
                    </label>
                    <input
                      id="biz-tiktok"
                      type="text"
                      value={tiktok}
                      onChange={(e) => setTiktok(e.target.value)}
                      placeholder={t.tiktokPlaceholder}
                      className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-white/10 text-sm text-[var(--ink)] placeholder:text-[var(--mute)] focus:outline-none focus:border-[var(--accent)] focus:ring-2 focus:ring-[var(--accent)]/15"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="biz-facebook"
                      className="block text-xs font-semibold text-[var(--ink)]/80 mb-1.5"
                    >
                      {t.facebookLabel}
                    </label>
                    <input
                      id="biz-facebook"
                      type="text"
                      value={facebook}
                      onChange={(e) => setFacebook(e.target.value)}
                      placeholder={t.facebookPlaceholder}
                      className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-white/10 text-sm text-[var(--ink)] placeholder:text-[var(--mute)] focus:outline-none focus:border-[var(--accent)] focus:ring-2 focus:ring-[var(--accent)]/15"
                    />
                  </div>
                </div>

                <div className="rounded-xl border border-[#D4AF37]/45 bg-[var(--honey)]/10/85 p-3.5 flex items-start gap-3">
                  <div className="w-8 h-8 rounded-lg bg-[#1F1B18] border border-[#D4AF37]/30 flex items-center justify-center text-[var(--honey)] shrink-0">
                    <Camera className="w-4 h-4" aria-hidden="true" />
                  </div>
                  <div className="text-xs leading-relaxed text-[var(--ink)]/80">
                    <p className="font-semibold text-[var(--ink)]">
                      {t.photoAttachTitle}
                    </p>
                    <p className="mt-0.5">
                      {extraBranches.length > 0
                        ? t.photoAttachNoteAllBranches
                        : t.photoAttachNote}
                    </p>
                  </div>
                </div>
              </div>
            )}

            {/* STEP 4: REVIEW & SUBMIT */}
            {step === 4 && (
              <div className="space-y-4">
                <div>
                  <h3 className="font-display text-sm font-bold text-[var(--ink)]">
                    {t.wizardStep4Heading}
                  </h3>
                  <p className="mt-0.5 text-xs text-[var(--ink)]/70">
                    {t.wizardStep4Subheading}
                  </p>
                </div>

                <dl className="rounded-xl border border-white/10 bg-white/[.04] divide-y divide-slate-200/70 text-xs">
                  <div className="px-3.5 py-2.5 flex items-start justify-between gap-3">
                    <dt className="font-medium text-[var(--mute)] shrink-0">
                      {t.businessNameLabel.replace(' *', '')}
                    </dt>
                    <dd className="font-semibold text-[var(--ink)] text-right break-words">
                      {businessName.trim()}
                    </dd>
                  </div>

                  <div className="px-3.5 py-2.5 flex items-start justify-between gap-3">
                    <dt className="font-medium text-[var(--mute)] shrink-0">
                      {t.categoryLabel.replace(' *', '')}
                    </dt>
                    <dd className="font-semibold text-[var(--ink)] text-right">
                      {categoryLabels[category]}
                    </dd>
                  </div>

                  {tagline.trim() && (
                    <div className="px-3.5 py-2.5 flex items-start justify-between gap-3">
                      <dt className="font-medium text-[var(--mute)] shrink-0">
                        {t.taglineLabel}
                      </dt>
                      <dd className="text-[var(--ink)] text-right break-words max-w-[65%]">
                        {tagline.trim()}
                      </dd>
                    </div>
                  )}

                  {operatingHours.trim() && (
                    <div className="px-3.5 py-2.5 flex items-start justify-between gap-3">
                      <dt className="font-medium text-[var(--mute)] shrink-0">
                        {t.operatingHoursLabel}
                      </dt>
                      <dd className="text-[var(--ink)] text-right">
                        {operatingHours.trim()}
                      </dd>
                    </div>
                  )}

                  <div className="px-3.5 py-2.5 flex items-start justify-between gap-3">
                    <dt className="font-medium text-[var(--mute)] shrink-0">
                      {t.areaLabel.replace(' *', '')}
                    </dt>
                    <dd className="font-medium text-[var(--ink)] text-right">
                      {areaInUae.trim()}
                    </dd>
                  </div>

                  {phone.trim() && (
                    <div className="px-3.5 py-2.5 flex items-start justify-between gap-3">
                      <dt className="font-medium text-[var(--mute)] shrink-0">
                        {t.phoneLabel}
                      </dt>
                      <dd className="text-[var(--ink)] text-right tabular-nums">
                        {phone.trim()}
                      </dd>
                    </div>
                  )}

                  <div className="px-3.5 py-2.5 flex items-start justify-between gap-3">
                    <dt className="font-medium text-[var(--mute)] shrink-0">
                      {t.whatsappNumberLabel.replace(' *', '')}
                    </dt>
                    <dd className="font-semibold text-[var(--ink)] text-right tabular-nums">
                      {whatsapp.trim()}
                    </dd>
                  </div>

                  {googleMapsUrl.trim() && (
                    <div className="px-3.5 py-2.5 flex items-start justify-between gap-3">
                      <dt className="font-medium text-[var(--mute)] shrink-0">
                        {t.googleMapsLinkLabel.replace(' (Optional)', '').replace(' (አማራጭ)', '')}
                      </dt>
                      <dd className="text-[var(--ink)]/80 text-right truncate max-w-[60%]">
                        {googleMapsUrl.trim()}
                      </dd>
                    </div>
                  )}

                  {extraBranches.filter((b) => b.name.trim()).length > 0 && (
                    <div className="px-3.5 py-2.5 space-y-2">
                      <dt className="font-medium text-[var(--mute)]">
                        {t.additionalBranchesHeading} (
                        {extraBranches.filter((b) => b.name.trim()).length})
                      </dt>
                      <dd className="space-y-1.5">
                        {extraBranches
                          .filter((b) => b.name.trim())
                          .map((branch, idx) => (
                            <div
                              key={branch.id}
                              className="rounded-lg bg-[#1F1B18] border border-white/10 px-3 py-2 text-[var(--ink)] space-y-0.5"
                            >
                              <div className="font-semibold text-[var(--ink)]">
                                {t.branchNumberPrefix} {idx + 2}:{' '}
                                {branch.name.trim()}
                              </div>
                              {branch.phone.trim() && (
                                <div className="text-[11px] text-[var(--ink)]/70 tabular-nums">
                                  {branch.phone.trim()}
                                </div>
                              )}
                              {branch.googleMapsUrl.trim() && (
                                <div className="text-[11px] text-[var(--mute)] truncate">
                                  {branch.googleMapsUrl.trim()}
                                </div>
                              )}
                            </div>
                          ))}
                      </dd>
                    </div>
                  )}

                  {(instagram.trim() || tiktok.trim() || facebook.trim()) && (
                    <div className="px-3.5 py-2.5 flex items-start justify-between gap-3">
                      <dt className="font-medium text-[var(--mute)] shrink-0">
                        {t.socialMediaSectionLabel.replace(' (Optional)', '').replace(' (አማራጭ)', '')}
                      </dt>
                      <dd className="text-[var(--ink)] text-right space-y-0.5">
                        {instagram.trim() && <div>IG: {instagram.trim()}</div>}
                        {tiktok.trim() && <div>TikTok: {tiktok.trim()}</div>}
                        {facebook.trim() && <div>FB: {facebook.trim()}</div>}
                      </dd>
                    </div>
                  )}
                </dl>

                <div className="rounded-xl border border-[#D4AF37]/40 bg-[var(--honey)]/10/80 px-3.5 py-2.5 text-xs text-[var(--ink)]/80 leading-relaxed">
                  {extraBranches.length > 0
                    ? t.photoAttachNoteAllBranches
                    : t.photoAttachNote}
                </div>
              </div>
            )}

            {/* Wizard Footer Actions */}
            <div className="pt-2 flex items-center justify-between gap-3 border-t border-white/10">
              {step === 1 ? (
                <button
                  type="button"
                  onClick={handleResetAndClose}
                  className="min-h-[44px] px-4 py-2 rounded-xl border border-white/10 text-sm font-semibold text-[var(--ink)]/80 hover:bg-white/5 cursor-pointer whitespace-nowrap"
                >
                  {t.cancel}
                </button>
              ) : (
                <button
                  type="button"
                  onClick={handlePrevStep}
                  className="min-h-[44px] px-4 py-2 rounded-xl border border-white/10 text-sm font-semibold text-[var(--ink)]/80 hover:bg-white/5 cursor-pointer whitespace-nowrap"
                >
                  {t.wizardBack}
                </button>
              )}

              {step < 4 ? (
                <button
                  type="submit"
                  className="flex-1 min-h-[44px] px-5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-sm font-semibold inline-flex items-center justify-center transition-colors cursor-pointer whitespace-nowrap"
                >
                  {t.wizardNext}
                </button>
              ) : (
                <button
                  type="submit"
                  className="flex-1 min-h-[44px] px-5 py-2 rounded-xl bg-[var(--accent)] hover:brightness-110 active:scale-[0.98] text-white text-sm font-semibold inline-flex items-center justify-center gap-2 transition-all cursor-pointer whitespace-nowrap shadow-sm"
                >
                  <MessageCircle
                    className="w-4 h-4 shrink-0"
                    aria-hidden="true"
                  />
                  <span>{t.sendViaWhatsapp}</span>
                </button>
              )}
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
                <span className="font-semibold">{businessName}</span> (
                {areaInUae}
                {extraBranches.filter((b) => b.name.trim()).length > 0
                  ? ` + ${extraBranches.filter((b) => b.name.trim()).length} ${
                      extraBranches.filter((b) => b.name.trim()).length === 1
                        ? t.branchSingular
                        : t.branchPlural
                    }`
                  : ''}
                )
              </p>
              <p className="mt-2 rounded-xl border border-[#D4AF37]/40 bg-[var(--honey)]/10/80 px-3 py-2 text-xs text-[var(--ink)]/80 leading-relaxed">
                {extraBranches.length > 0
                  ? t.photoAttachNoteAllBranches
                  : t.photoAttachNote}
              </p>
            </div>

            <div className="space-y-2.5">
              <a
                href={whatsappLink}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full min-h-[44px] px-4 py-2.5 rounded-xl bg-[var(--accent)] hover:brightness-110 text-white text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors"
              >
                <MessageCircle
                  className="w-4 h-4 shrink-0"
                  aria-hidden="true"
                />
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
