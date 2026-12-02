import { lazy, Suspense, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  BadgeCheck,
  Calendar,
  CalendarClock,
  Car,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  ExternalLink,
  Globe,
  Images,
  MapPin,
  MessageCircle,
  Minus,
  Package,
  Phone,
  Plus,
  Scissors,
  Share2,
  QrCode,
  ShoppingBag,
  Store,
  Truck,
  Utensils,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { ADMIN_WHATSAPP_NUMBER, SITE_NAME } from '../config';
const QrModal = lazy(() => import('../fiber/QrCard').then((m) => ({ default: m.QrModal })));
import { Corners, GlitchDefs, Scramble, useInView } from '../fiber/fx';
import {
  BUSINESSES as ALL_BUSINESSES,
  formatAed,
  getSafeWhatsappNumber,
  isDemoListing,
  type BusinessBranch,
  type BusinessListing,
  type MenuItem,
} from '../data/businesses';
import {
  CATEGORY_LABELS,
  CITY_LABELS,
  UI_TEXT,
  type Language,
} from '../i18n';

interface BusinessMiniSiteProps {
  business: BusinessListing;
  lang: Language;
  onChangeLang: (lang: Language) => void;
  onBack: () => void;
  onOpenBusiness?: (b: BusinessListing) => void;
}

type CheckoutMode = 'order' | 'appointment' | 'service';
type FulfillmentType = 'delivery' | 'pickup';

const TIME_SLOTS = [
  '11:00 AM',
  '1:30 PM',
  '4:00 PM',
  '5:30 PM',
  '7:00 PM',
  '8:30 PM',
];

const DELIVERY_AREA_SUGGESTIONS = [
  'Al Qasimiah, Sharjah',
  'Al Majaz, Sharjah',
  'Al Nahda, Sharjah',
  'Al Rigga, Deira, Dubai',
  'Al Muraqqabat, Deira, Dubai',
  'Madinat Zayed, Abu Dhabi',
];

const ROUTE_SUGGESTIONS = [
  'Al Qasimiah to Deira, Dubai',
  'Al Qasimiah to Dubai Airport (DXB)',
  'Al Qasimiah to Downtown Dubai',
  'Al Rigga, Deira to Al Qasimiah, Sharjah',
  'Al Majaz, Sharjah',
];

function getLocalIsoDate(offsetDays = 0): string {
  const date = new Date();
  date.setDate(date.getDate() + offsetDays);
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function getCheckoutMode(category: BusinessListing['category']): CheckoutMode {
  if (category === 'Restaurants & Cafes' || category === 'Shops & Fashion') {
    return 'order';
  }
  if (category === "Men's Barber Shops" || category === 'Beauty Salons') {
    return 'appointment';
  }
  return 'service';
}

function getCategoryFallbackIcon(category: BusinessListing['category']) {
  switch (category) {
    case "Men's Barber Shops":
    case 'Beauty Salons':
      return Scissors;
    case 'Transport & Car Lift':
      return Car;
    case 'Cargo & Travel':
      return Package;
    case 'Shops & Fashion':
      return ShoppingBag;
    case 'Restaurants & Cafes':
      return Utensils;
    default:
      return Store;
  }
}

function DetailBadge({ item, lang }: { item: MenuItem; lang: Language }) {
  const text =
    lang === 'am' && item.detailBadgeAm ? item.detailBadgeAm : item.detailBadge;
  if (!text) return null;

  const Icon =
    item.detailBadgeIcon === 'delivery'
      ? Truck
      : item.detailBadgeIcon === 'schedule'
      ? CalendarClock
      : Clock;

  return (
    <div className="mt-1.5 inline-flex items-center gap-1.5 text-[12px] font-medium text-[var(--honey)]">
      <Icon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
      <span>{text}</span>
    </div>
  );
}

function MenuItemPhoto({
  item,
  category,
}: {
  item: MenuItem;
  category: BusinessListing['category'];
}) {
  const [failed, setFailed] = useState(false);
  const FallbackIcon = getCategoryFallbackIcon(category);

  useEffect(() => {
    setFailed(false);
  }, [item.image]);

  if (failed) {
    return (
      <div className="w-[92px] h-[92px] sm:w-[132px] sm:h-[132px] bg-[var(--bg2)] flex items-center justify-center shrink-0">
        <FallbackIcon className="w-6 h-6 text-[var(--mute)]" aria-hidden="true" />
      </div>
    );
  }

  return (
    <div className="w-[92px] h-[92px] sm:w-[132px] sm:h-[132px] overflow-hidden bg-[var(--bg2)] shrink-0">
      <img
        src={item.image}
        alt={item.imageAlt}
        referrerPolicy="no-referrer"
        onError={() => setFailed(true)}
        className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-[1.06]"
        loading="lazy"
        decoding="async"
      />
    </div>
  );
}

function InstagramIcon({ className = 'w-4 h-4' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <rect width="20" height="20" x="2" y="2" rx="5" ry="5" />
      <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
      <line x1="17.5" x2="17.51" y1="6.5" y2="6.5" />
    </svg>
  );
}

function TikTokIcon({ className = 'w-4 h-4' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      className={className}
      aria-hidden="true"
    >
      <path
        d="M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 0 1-2.88 2.5 2.89 2.89 0 0 1-2.89-2.89 2.89 2.89 0 0 1 2.89-2.89c.28 0 .54.04.79.1v-3.5a6.37 6.37 0 0 0-.79-.05A6.34 6.34 0 0 0 3.15 15.2a6.34 6.34 0 0 0 6.34 6.34 6.34 6.34 0 0 0 6.34-6.34V8.81a8.26 8.26 0 0 0 4.76 1.5v-3.4a4.85 4.85 0 0 1-1-.22z"
        fill="#25F4EE"
        transform="translate(-0.7 -0.5)"
      />
      <path
        d="M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 0 1-2.88 2.5 2.89 2.89 0 0 1-2.89-2.89 2.89 2.89 0 0 1 2.89-2.89c.28 0 .54.04.79.1v-3.5a6.37 6.37 0 0 0-.79-.05A6.34 6.34 0 0 0 3.15 15.2a6.34 6.34 0 0 0 6.34 6.34 6.34 6.34 0 0 0 6.34-6.34V8.81a8.26 8.26 0 0 0 4.76 1.5v-3.4a4.85 4.85 0 0 1-1-.22z"
        fill="#FE2C55"
        transform="translate(0.7 0.5)"
      />
      <path
        d="M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 0 1-2.88 2.5 2.89 2.89 0 0 1-2.89-2.89 2.89 2.89 0 0 1 2.89-2.89c.28 0 .54.04.79.1v-3.5a6.37 6.37 0 0 0-.79-.05A6.34 6.34 0 0 0 3.15 15.2a6.34 6.34 0 0 0 6.34 6.34 6.34 6.34 0 0 0 6.34-6.34V8.81a8.26 8.26 0 0 0 4.76 1.5v-3.4a4.85 4.85 0 0 1-1-.22z"
        fill="currentColor"
      />
    </svg>
  );
}

function FacebookIcon({ className = 'w-4 h-4' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="currentColor"
      className={className}
      aria-hidden="true"
    >
      <path d="M13.5 22v-8.5h2.85l.43-3.3H13.5V8.1c0-.96.27-1.61 1.64-1.61h1.75V3.54c-.3-.04-1.34-.13-2.55-.13-2.52 0-4.25 1.54-4.25 4.37v2.42H7.24v3.3h2.85V22h3.41z" />
    </svg>
  );
}

function normalizeWhatsappHref(value: string): string {
  const trimmed = value.trim();
  if (trimmed.startsWith('http://') || trimmed.startsWith('https://')) {
    return trimmed;
  }
  const digits = trimmed.replace(/\D/g, '');
  return `https://wa.me/${digits}`;
}

function normalizeInstagramHref(value: string): string {
  const trimmed = value.trim();
  if (trimmed.startsWith('http://') || trimmed.startsWith('https://')) {
    return trimmed;
  }
  if (trimmed.includes('instagram.com')) {
    return `https://${trimmed.replace(/^\/+/, '')}`;
  }
  const handle = trimmed.replace(/^@/, '');
  return `https://www.instagram.com/${handle}/`;
}

function normalizeTikTokHref(value: string): string {
  const trimmed = value.trim();
  if (trimmed.startsWith('http://') || trimmed.startsWith('https://')) {
    return trimmed;
  }
  if (trimmed.includes('tiktok.com')) {
    return `https://${trimmed.replace(/^\/+/, '')}`;
  }
  const handle = trimmed.startsWith('@') ? trimmed : `@${trimmed}`;
  return `https://www.tiktok.com/${handle}`;
}

function normalizeFacebookHref(value: string): string {
  const trimmed = value.trim();
  if (trimmed.startsWith('http://') || trimmed.startsWith('https://')) {
    return trimmed;
  }
  if (trimmed.includes('facebook.com') || trimmed.includes('fb.com')) {
    return `https://${trimmed.replace(/^\/+/, '')}`;
  }
  const handle = trimmed.replace(/^@/, '');
  return `https://www.facebook.com/${handle}`;
}

function normalizeWebsiteHref(value: string): string {
  const trimmed = value.trim();
  if (trimmed.startsWith('http://') || trimmed.startsWith('https://')) {
    return trimmed;
  }
  return `https://${trimmed.replace(/^\/+/, '')}`;
}

function normalizeGoogleMapsHref(value: string): string | null {
  const trimmed = value.trim();
  if (!trimmed) return null;
  if (/^https?:\/\//i.test(trimmed)) {
    return trimmed;
  }
  if (/^(javascript|data|vbscript):/i.test(trimmed)) {
    return null;
  }
  return `https://${trimmed.replace(/^\/+/, '')}`;
}

interface NormalizedGalleryPhoto {
  url: string;
  caption?: string;
  branchName?: string;
}

function GalleryThumb({
  photo,
  alt,
  category,
  onClick,
}: {
  photo: NormalizedGalleryPhoto;
  alt: string;
  category: BusinessListing['category'];
  onClick: () => void;
}) {
  const [failed, setFailed] = useState(false);
  const FallbackIcon = getCategoryFallbackIcon(category);
  const hasLabel = Boolean(photo.branchName || photo.caption);

  useEffect(() => {
    setFailed(false);
  }, [photo.url]);

  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={alt}
      className="group relative aspect-[4/3] w-full rounded-2xl overflow-hidden bg-slate-100 border border-slate-200/90 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1c1c1c]"
    >
      {!failed ? (
        <img
          src={photo.url}
          alt={alt}
          referrerPolicy="no-referrer"
          onError={() => setFailed(true)}
          loading="lazy"
          decoding="async"
          className="w-full h-full object-cover transition-transform duration-200 group-hover:scale-[1.03]"
        />
      ) : (
        <div className="w-full h-full flex flex-col items-center justify-center gap-2 bg-gradient-to-br from-[#FAFAFA] via-slate-100 to-amber-50/50 p-4">
          <FallbackIcon className="w-6 h-6 text-[var(--mute)]" aria-hidden="true" />
        </div>
      )}

      {hasLabel && (
        <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-slate-950/85 via-slate-950/45 to-transparent px-3 pt-7 pb-2.5 text-left pointer-events-none">
          {photo.branchName && (
            <p className="text-[11px] font-semibold text-[#FDE68A] truncate">
              {photo.branchName}
            </p>
          )}
          {photo.caption && (
            <p className="text-xs font-medium text-white truncate">
              {photo.caption}
            </p>
          )}
        </div>
      )}

      <span
        aria-hidden="true"
        className="absolute top-2.5 right-2.5 w-8 h-8 rounded-xl bg-slate-950/65 text-white flex items-center justify-center opacity-90 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity"
      >
        <ZoomIn className="w-4 h-4" />
      </span>
    </button>
  );
}

export function BusinessMiniSite({
  business,
  lang,
  onChangeLang,
  onBack,
  onOpenBusiness,
}: BusinessMiniSiteProps) {
  const [coverFailed, setCoverFailed] = useState(false);
  const [failedGalleryUrls, setFailedGalleryUrls] = useState<
    Record<string, boolean>
  >({});
  const [quantities, setQuantities] = useState<Record<string, number>>({});
  const [activeTab, setActiveTab] = useState<'menu' | 'gallery'>('menu');
  const [activeSection, setActiveSection] = useState<string>('All');
  const [copiedToast, setCopiedToast] = useState(false);
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);
  const [isZoomed, setIsZoomed] = useState(false);

  // Smart Checkout Drawer/Modal state
  const [isCheckoutOpen, setIsCheckoutOpen] = useState(false);
  const [confirmedWhatsappUrl, setConfirmedWhatsappUrl] = useState<string | null>(
    null
  );
  const [customerName, setCustomerName] = useState('');
  const [fulfillmentType, setFulfillmentType] =
    useState<FulfillmentType>('delivery');
  const [deliveryAddress, setDeliveryAddress] = useState('');
  const [preferredDate, setPreferredDate] = useState(() => getLocalIsoDate(0));
  const [preferredTime, setPreferredTime] = useState('4:00 PM');
  const [pickupRoute, setPickupRoute] = useState('');
  const [serviceNotes, setServiceNotes] = useState('');

  const t = UI_TEXT[lang];
  const isDemo = isDemoListing(business);
  const safeWhatsapp = getSafeWhatsappNumber(business.whatsappNumber);
  const checkoutMode = getCheckoutMode(business.category);
  const todayIso = getLocalIsoDate(0);
  const tomorrowIso = getLocalIsoDate(1);
  const galleryPhotos: NormalizedGalleryPhoto[] = useMemo(() => {
    return (business.gallery ?? []).map((entry) => {
      if (typeof entry === 'string') {
        return { url: entry };
      }
      return {
        url: entry.url,
        caption:
          lang === 'am' && entry.captionAm ? entry.captionAm : entry.caption,
        branchName:
          lang === 'am' && entry.branchNameAm
            ? entry.branchNameAm
            : entry.branchName,
      };
    });
  }, [business.gallery, lang]);
  const branches: BusinessBranch[] = business.branches ?? [];

  const displayName =
    lang === 'am' && business.nameAm ? business.nameAm : business.name;
  const displayDesc =
    lang === 'am' && business.descriptionAm
      ? business.descriptionAm
      : business.description;
  const displayLocation =
    lang === 'am' && business.exactLocationAm
      ? business.exactLocationAm
      : business.exactLocation;
  const displayHours =
    lang === 'am' && business.operatingHoursAm
      ? business.operatingHoursAm
      : business.operatingHours;
  const displayCategory = CATEGORY_LABELS[lang][business.category];
  const displayCity = CITY_LABELS[lang][business.cityFilter];

  useEffect(() => {
    setCoverFailed(false);
    setFailedGalleryUrls({});
    setQuantities({});
    setActiveTab('menu');
    setActiveSection('All');
    setLightboxIndex(null);
    setIsZoomed(false);
    setIsCheckoutOpen(false);
    setConfirmedWhatsappUrl(null);
    setCustomerName('');
    setFulfillmentType('delivery');
    setDeliveryAddress('');
    setPreferredDate(getLocalIsoDate(0));
    setPreferredTime('4:00 PM');
    setPickupRoute('');
    setServiceNotes('');
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, [business.id]);

  useEffect(() => {
    if (!copiedToast) return;
    const timer = window.setTimeout(() => setCopiedToast(false), 2400);
    return () => window.clearTimeout(timer);
  }, [copiedToast]);

  useEffect(() => {
    if (!isCheckoutOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setIsCheckoutOpen(false);
        setConfirmedWhatsappUrl(null);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isCheckoutOpen]);

  useEffect(() => {
    if (lightboxIndex === null) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setLightboxIndex(null);
        setIsZoomed(false);
      } else if (e.key === 'ArrowLeft' && galleryPhotos.length > 1) {
        setIsZoomed(false);
        setLightboxIndex((prev) =>
          prev === null
            ? null
            : (prev - 1 + galleryPhotos.length) % galleryPhotos.length
        );
      } else if (e.key === 'ArrowRight' && galleryPhotos.length > 1) {
        setIsZoomed(false);
        setLightboxIndex((prev) =>
          prev === null ? null : (prev + 1) % galleryPhotos.length
        );
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [lightboxIndex, galleryPhotos.length]);

  const sections = useMemo(() => {
    const seen = new Set<string>();
    const list: { key: string; label: string }[] = [];
    for (const item of business.menuItems) {
      if (!seen.has(item.section)) {
        seen.add(item.section);
        list.push({
          key: item.section,
          label:
            lang === 'am' && item.sectionAm ? item.sectionAm : item.section,
        });
      }
    }
    return list;
  }, [business.menuItems, lang]);

  const visibleItems = useMemo(() => {
    if (activeSection === 'All') return business.menuItems;
    return business.menuItems.filter((item) => item.section === activeSection);
  }, [business.menuItems, activeSection]);

  const groupedVisibleItems = useMemo(() => {
    const groups: { section: string; label: string; items: MenuItem[] }[] = [];
    const map = new Map<string, MenuItem[]>();
    for (const item of visibleItems) {
      const existing = map.get(item.section);
      if (existing) {
        existing.push(item);
      } else {
        const arr = [item];
        map.set(item.section, arr);
        groups.push({
          section: item.section,
          label:
            lang === 'am' && item.sectionAm ? item.sectionAm : item.section,
          items: arr,
        });
      }
    }
    return groups;
  }, [visibleItems, lang]);

  const selectedItems = useMemo(() => {
    return business.menuItems
      .map((item) => ({
        item,
        qty: quantities[item.id] ?? 0,
      }))
      .filter((entry) => entry.qty > 0);
  }, [business.menuItems, quantities]);

  const totalCount = useMemo(
    () => selectedItems.reduce((sum, entry) => sum + entry.qty, 0),
    [selectedItems]
  );

  const totalAed = useMemo(
    () =>
      selectedItems.reduce(
        (sum, entry) => sum + entry.item.priceAed * entry.qty,
        0
      ),
    [selectedItems]
  );

  const incrementItem = (itemId: string) => {
    setQuantities((prev) => ({
      ...prev,
      [itemId]: (prev[itemId] ?? 0) + 1,
    }));
  };

  const decrementItem = (itemId: string) => {
    setQuantities((prev) => {
      const current = prev[itemId] ?? 0;
      if (current <= 1) {
        const next = { ...prev };
        delete next[itemId];
        return next;
      }
      return { ...prev, [itemId]: current - 1 };
    });
  };

  const clearCart = () => {
    setQuantities({});
    setIsCheckoutOpen(false);
    setConfirmedWhatsappUrl(null);
  };

  const shareUrl = useMemo(() => {
    if (typeof window === 'undefined') return '';
    // the live site has a real page per business, which shows the photo and name when shared on WhatsApp
    if (import.meta.env.BASE_URL === '/' && !/localhost|127\.0\.0\.1/.test(window.location.hostname)) {
      return `${window.location.origin}/b/${business.id}/`;
    }
    const url = new URL(window.location.href);
    url.searchParams.set('business', business.id);
    return url.toString();
  }, [business.id]);

  const [qrOpen, setQrOpen] = useState(false);
  const handleShareLink = async () => {
    const urlToCopy = shareUrl || window.location.href;
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(urlToCopy);
      } else {
        const textarea = document.createElement('textarea');
        textarea.value = urlToCopy;
        textarea.setAttribute('readonly', '');
        textarea.style.position = 'fixed';
        textarea.style.opacity = '0';
        document.body.appendChild(textarea);
        textarea.select();
        document.execCommand('copy');
        document.body.removeChild(textarea);
      }
      setCopiedToast(true);
    } catch {
      const textarea = document.createElement('textarea');
      textarea.value = urlToCopy;
      textarea.setAttribute('readonly', '');
      textarea.style.position = 'fixed';
      textarea.style.opacity = '0';
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand('copy');
      document.body.removeChild(textarea);
      setCopiedToast(true);
    }
  };

  const customMapsHref = business.googleMapsUrl
    ? normalizeGoogleMapsHref(business.googleMapsUrl)
    : null;
  const mapsUrl =
    customMapsHref ??
    `https://maps.google.com/?q=${encodeURIComponent(
      `${business.name} ${business.area}`
    )}`;

  const directWhatsappUrl = `https://wa.me/${safeWhatsapp}?text=${encodeURIComponent(
    isDemo
      ? `Selam! I saw the demo listing for "${business.name}" on ${SITE_NAME} and would like to claim or inquire about it.`
      : `Selam ${business.name}! I found your page on ${SITE_NAME} and would like to inquire.`
  )}`;

  const primaryActionLabel =
    checkoutMode === 'appointment'
      ? t.bookAppointment
      : checkoutMode === 'service'
      ? t.requestService
      : t.orderViaWhatsapp;

  const checkoutModalTitle =
    checkoutMode === 'appointment'
      ? t.checkoutAppointmentTitle
      : checkoutMode === 'service'
      ? t.checkoutServiceTitle
      : t.checkoutOrderTitle;

  const checkoutModalSubtitle =
    checkoutMode === 'appointment'
      ? t.checkoutAppointmentSubtitle
      : checkoutMode === 'service'
      ? t.checkoutServiceSubtitle
      : t.checkoutOrderSubtitle;

  const handleOpenCheckout = () => {
    setConfirmedWhatsappUrl(null);
    setIsCheckoutOpen(true);
  };

  const handleCloseCheckout = () => {
    setIsCheckoutOpen(false);
    setConfirmedWhatsappUrl(null);
  };

  const handleConfirmCheckout = (e: React.FormEvent) => {
    e.preventDefault();

    const itemLines = selectedItems.map(({ item, qty }) => {
      if (item.priceAed === 0) {
        return `• ${qty}x ${item.name} (Inquiry)`;
      }
      const lineTotal = item.priceAed * qty;
      const unitText = item.unitLabel ? ` (${item.unitLabel})` : '';
      return `• ${qty}x ${item.name}${unitText} — ${formatAed(lineTotal)}`;
    });

    const headerLine = isDemo
      ? `Selam Admin! Request via demo listing "${business.name}" on ${SITE_NAME}:`
      : checkoutMode === 'appointment'
      ? `Selam ${business.name}! Appointment Request via ${SITE_NAME}:`
      : checkoutMode === 'service'
      ? `Selam ${business.name}! Service Request via ${SITE_NAME}:`
      : `Selam ${business.name}! New Order via ${SITE_NAME}:`;

    const detailLines: string[] = [];
    const trimmedName = customerName.trim();

    if (checkoutMode === 'order') {
      detailLines.push(
        `• Order Type: ${
          fulfillmentType === 'delivery' ? 'Delivery' : 'Self Pickup'
        }`
      );
      if (fulfillmentType === 'delivery' && deliveryAddress.trim()) {
        detailLines.push(`• Delivery Location: ${deliveryAddress.trim()}`);
      }
      if (trimmedName) {
        detailLines.push(`• Customer Name: ${trimmedName}`);
      }
    } else if (checkoutMode === 'appointment') {
      if (trimmedName) {
        detailLines.push(`• Customer Name: ${trimmedName}`);
      }
      detailLines.push(`• Preferred Date: ${preferredDate}`);
      detailLines.push(`• Preferred Time: ${preferredTime}`);
    } else {
      if (pickupRoute.trim()) {
        detailLines.push(`• Pickup / Route: ${pickupRoute.trim()}`);
      }
      if (serviceNotes.trim()) {
        detailLines.push(`• Preferred Date / Notes: ${serviceNotes.trim()}`);
      }
      if (trimmedName) {
        detailLines.push(`• Customer Name: ${trimmedName}`);
      }
    }

    const totalLine =
      totalAed > 0
        ? `Total Amount: ${formatAed(totalAed)}`
        : 'Please share availability and next steps.';

    const message = [
      headerLine,
      '',
      ...itemLines,
      '',
      totalLine,
      '',
      ...detailLines,
      '',
      'Thank you!',
    ].join('\n');

    const url = `https://wa.me/${safeWhatsapp}?text=${encodeURIComponent(
      message
    )}`;

    setConfirmedWhatsappUrl(url);

    const link = document.createElement('a');
    link.href = url;
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const accent = business.accent || '#8C4A2B';
  const heroImg = useRef<HTMLDivElement>(null);
  const [scrolled, setScrolled] = useState(false);
  const menuRef = useRef<HTMLElement>(null);
  const menuSeen = useInView(menuRef);
  const nearby = useMemo(
    () =>
      ALL_BUSINESSES.filter((b) => b.id !== business.id && b.category !== 'Community Jobs')
        .sort(
          (a, b) =>
            Number(b.cityFilter === business.cityFilter) - Number(a.cityFilter === business.cityFilter) ||
            Number(b.category === business.category) - Number(a.category === business.category)
        )
        .slice(0, 6),
    [business.id, business.cityFilter, business.category]
  );

  useEffect(() => {
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let raf = 0;
    const onScroll = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        const y = window.scrollY;
        setScrolled(y > window.innerHeight * 0.55);
        if (heroImg.current && !reduce) heroImg.current.style.transform = `translate3d(0, ${y * 0.35}px, 0)`;
      });
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('scroll', onScroll);
    };
  }, [business.id]);

  const L = (en: string, am: string) => (lang === 'am' ? am : en);
  const actionHref = isDemo
    ? directWhatsappUrl
    : business.socialLinks?.whatsapp
    ? normalizeWhatsappHref(business.socialLinks.whatsapp)
    : directWhatsappUrl;
  const socials = [
    business.socialLinks?.instagram && { label: 'Instagram', href: normalizeInstagramHref(business.socialLinks.instagram), icon: <InstagramIcon className="w-4 h-4" /> },
    business.socialLinks?.tiktok && { label: 'TikTok', href: normalizeTikTokHref(business.socialLinks.tiktok), icon: <TikTokIcon className="w-4 h-4" /> },
    business.socialLinks?.facebook && { label: 'Facebook', href: normalizeFacebookHref(business.socialLinks.facebook), icon: <FacebookIcon className="w-4 h-4" /> },
    business.socialLinks?.website && { label: L('Website', 'ዌብሳይት'), href: normalizeWebsiteHref(business.socialLinks.website), icon: <Globe className="w-4 h-4" aria-hidden="true" /> },
  ].filter(Boolean) as { label: string; href: string; icon: React.ReactNode }[];
  const marqueeWords = business.menuItems.map((m) => (lang === 'am' && m.nameAm ? m.nameAm : m.name));
  const ownerWa = `https://wa.me/${ADMIN_WHATSAPP_NUMBER}?text=${encodeURIComponent(
    `Hi! I saw the page for ${business.name} on ${SITE_NAME}. I want a page like this for my business.`
  )}`;
  const label = (n: string, text: string) => (
    <div className="flex items-center justify-between fx-hud">
      <span className="flex items-center gap-2">
        <span className="fx-dot" /> {text}
      </span>
      <span className="tabular-nums">{n}</span>
    </div>
  );

  return (
    <div
      className="fx min-h-screen bg-[var(--bg)] text-[var(--ink)]"
      style={{ ['--accent' as string]: accent }}
      lang={lang === 'am' ? 'am' : 'en'}
    >
      <GlitchDefs />

      {/* Top bar */}
      <header className="fixed top-0 inset-x-0 z-40 h-14 px-4 sm:px-8 flex items-center justify-between gap-3 text-[14px] font-medium">
        <div aria-hidden="true" className={`absolute inset-0 -z-10 transition-opacity duration-500 bg-[var(--bg)]/85 backdrop-blur-xl border-b border-[var(--line)] ${scrolled ? 'opacity-100' : 'opacity-0'}`} />
        <div aria-hidden="true" className={`absolute inset-x-0 top-0 h-24 -z-20 bg-gradient-to-b from-black/60 to-transparent transition-opacity ${scrolled ? 'opacity-0' : 'opacity-100'}`} />
        <button type="button" onClick={onBack} className="inline-flex items-center gap-2 min-h-[40px] cursor-pointer shrink-0">
          <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          <span className="fx-link">{L('Directory', 'ማውጫ')}</span>
        </button>
        <span className={`truncate text-center flex-1 transition-all duration-500 ${scrolled ? 'opacity-100 translate-y-0' : 'opacity-0 -translate-y-2'}`}>
          {displayName}
        </span>
        <div className="flex items-center gap-3 shrink-0">
          <div className="flex items-center gap-2" role="group" aria-label="Language">
            {(['en', 'am'] as const).map((l) => (
              <button
                key={l}
                type="button"
                onClick={() => onChangeLang(l)}
                aria-current={lang === l ? 'true' : undefined}
                className={`fx-link cursor-pointer ${lang === l ? '' : 'text-[var(--mute)]'}`}
              >
                {l === 'en' ? 'EN' : 'አማ'}
              </button>
            ))}
          </div>
          <button
            type="button"
            onClick={() => setQrOpen(true)}
            aria-label={lang === 'am' ? 'QR ኮድ' : 'QR code'}
            className="w-10 h-10 rounded-full border border-white/20 bg-black/30 backdrop-blur flex items-center justify-center cursor-pointer hover:border-[var(--accent)] transition-colors"
          >
            <QrCode className="w-4 h-4" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={handleShareLink}
            aria-label={t.shareLink}
            className="w-10 h-10 rounded-full border border-white/20 bg-black/30 backdrop-blur flex items-center justify-center cursor-pointer hover:border-[var(--accent)] transition-colors"
          >
            {copiedToast ? <Check className="w-4 h-4" aria-hidden="true" /> : <Share2 className="w-4 h-4" aria-hidden="true" />}
          </button>
        </div>
      </header>

      {qrOpen && (
        <Suspense fallback={null}>
          <QrModal title={business.name} id={business.id} lang={lang} onClose={() => setQrOpen(false)} />
        </Suspense>
      )}

      {copiedToast && (
        <div role="status" aria-live="polite" className="fixed top-16 left-1/2 -translate-x-1/2 z-50 px-4 py-2.5 rounded-full bg-[var(--ink)] text-[var(--bg)] text-[13px] font-medium pointer-events-none fx-in">
          {t.linkCopiedToast}
        </div>
      )}

      {/* Hero */}
      <section className="relative h-[92svh] min-h-[560px] overflow-hidden">
        <div ref={heroImg} className="absolute inset-0 will-change-transform">
          {!coverFailed ? (
            <img
              src={business.coverImage}
              alt={business.imageAlt}
              onError={() => setCoverFailed(true)}
              className="fx-kenburns absolute inset-0 w-full h-full object-cover"
            />
          ) : (
            <div className="absolute inset-0 bg-[var(--bg2)]" />
          )}
        </div>
        <div aria-hidden="true" className="absolute inset-0 bg-[linear-gradient(180deg,rgba(17,15,13,.35)_0%,rgba(17,15,13,.15)_35%,rgba(17,15,13,.85)_75%,var(--bg)_100%)]" />
        <div aria-hidden="true" className="fx-scanline absolute inset-x-0 h-px bg-[var(--accent)] shadow-[0_0_14px_2px_var(--accent)]" />
        <Corners inset={14} />

        <div className="absolute top-[72px] inset-x-4 sm:inset-x-8 flex justify-between fx-hud text-white/80">
          <span className="flex items-center gap-2">
            <span className="fx-dot" /> {displayCategory}
          </span>
          <span className="flex items-center gap-2">
            <span className="fx-dot fx-blink" style={{ background: business.isOpen ? 'var(--honey)' : 'var(--mute)' }} />
            {business.isOpen ? t.openNow : t.closed}
          </span>
        </div>

        <div className="absolute inset-x-0 bottom-0 px-4 sm:px-8 pb-8 sm:pb-12">
          <div aria-hidden="true" className="fx-display fx-outline text-[clamp(44px,9vw,150px)] leading-none opacity-45 mb-2 whitespace-nowrap overflow-hidden">
            {displayCity.split(' (')[0]}
          </div>
          <h1 className="max-w-[16ch]">
            <Scramble key={displayName} text={displayName} run className="fx-display block text-[clamp(52px,10vw,150px)] text-[var(--ink)]" />
          </h1>
          <div className="mt-4 flex flex-wrap items-center gap-2">
            {business.isVerified && (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--honey)]/15 text-[var(--honey)] px-3 py-1 text-[12px] font-medium">
                <BadgeCheck className="w-3.5 h-3.5" aria-hidden="true" /> {t.verified}
              </span>
            )}
            {isDemo && (
              <span className="rounded-full bg-white/10 backdrop-blur px-3 py-1 text-[12px] font-medium text-[var(--ink)]/85">{L('Sample listing', 'ናሙና')}</span>
            )}
          </div>
          <p className="mt-4 max-w-[48ch] text-[16px] leading-snug text-[var(--ink)]/85">{displayDesc}</p>
          <div className="mt-6 flex flex-wrap gap-2.5">
            {business.menuItems.length > 0 && (
              <a
                href="#menu"
                onClick={(e) => {
                  e.preventDefault();
                  menuRef.current?.scrollIntoView({ behavior: 'smooth' });
                }}
                className="rounded-full bg-[var(--accent)] text-white px-5 py-3 text-[15px] font-medium hover:brightness-110 transition"
              >
                {checkoutMode === 'appointment' ? t.bookAppointment : checkoutMode === 'service' ? t.requestService : L('See menu and order', 'ሜኑ እና ትዕዛዝ')}
              </a>
            )}
            <a href={actionHref} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 rounded-full border border-white/30 bg-black/25 backdrop-blur px-5 py-3 text-[15px] font-medium hover:border-[var(--accent)] transition-colors">
              <MessageCircle className="w-4 h-4" aria-hidden="true" /> {isDemo ? t.contactAdmin : 'WhatsApp'}
            </a>
            <a href={mapsUrl} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 rounded-full border border-white/30 bg-black/25 backdrop-blur px-5 py-3 text-[15px] font-medium hover:border-[var(--accent)] transition-colors">
              <MapPin className="w-4 h-4" aria-hidden="true" /> {L('Directions', 'አቅጣጫ')}
            </a>
          </div>
        </div>
      </section>

      {/* Info strip */}
      <section className="px-4 sm:px-8 py-6 grid sm:grid-cols-3 gap-4 border-y border-[var(--line)] text-[14px]">
        <div className="flex gap-3">
          <MapPin className="w-4 h-4 mt-0.5 text-[var(--accent)] shrink-0" aria-hidden="true" />
          <span className="text-[var(--ink)]/85">{displayLocation}</span>
        </div>
        <div className="flex gap-3">
          <Clock className="w-4 h-4 mt-0.5 text-[var(--accent)] shrink-0" aria-hidden="true" />
          <span className="text-[var(--ink)]/85">{displayHours}</span>
        </div>
        <div className="flex gap-3">
          {!isDemo && business.phoneDisplay ? (
            <>
              <Phone className="w-4 h-4 mt-0.5 text-[var(--accent)] shrink-0" aria-hidden="true" />
              <a href={`tel:+${safeWhatsapp}`} className="fx-link">{business.phoneDisplay}</a>
            </>
          ) : (
            <>
              <MessageCircle className="w-4 h-4 mt-0.5 text-[var(--accent)] shrink-0" aria-hidden="true" />
              <span className="text-[var(--ink)]/85">{isDemo ? t.demoListingNotice : L('Message on WhatsApp', 'በዋትስአፕ ይጻፉ')}</span>
            </>
          )}
        </div>
      </section>

      {socials.length > 0 && (
        <div className="px-4 sm:px-8 py-5 flex flex-wrap gap-2 border-b border-[var(--line)]">
          {socials.map((s) => (
            <a key={s.label} href={s.href} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 rounded-full border border-[var(--line)] px-4 py-2 text-[13px] font-medium hover:border-[var(--accent)] hover:text-[var(--accent)] transition-colors">
              {s.icon} {s.label}
            </a>
          ))}
        </div>
      )}

      {/* Moving strip of what they offer */}
      {marqueeWords.length > 2 && (
        <div className="overflow-hidden py-4 border-b border-[var(--line)]" aria-hidden="true">
          <div className="fx-marquee flex w-max">
            {[0, 1].map((k) => (
              <div key={k} className="flex items-center shrink-0">
                {marqueeWords.map((w, i) => (
                  <span key={i} className="flex items-center">
                    <span className={`fx-display text-[clamp(40px,7vw,96px)] px-5 ${i % 2 ? 'fx-outline' : ''}`}>{w}</span>
                    <span className="w-2.5 h-2.5 rounded-full bg-[var(--accent)] shrink-0" />
                  </span>
                ))}
              </div>
            ))}
          </div>
        </div>
      )}

      <main className={`${totalCount > 0 ? 'pb-36' : 'pb-28'}`}>
        {/* Menu / price list */}
        {business.menuItems.length > 0 && (
          <section ref={menuRef} id="menu" aria-labelledby="menu-price-heading" className="pt-16 sm:pt-24 scroll-mt-14">
            <div className="px-4 sm:px-8">
              {label(`${String(business.menuItems.length).padStart(2, '0')} ${business.menuItems.length === 1 ? t.offeringSingular : t.offeringPlural}`, t.menuPriceHeading)}
              <h2 id="menu-price-heading" className="mt-5">
                <Scramble text={checkoutMode === 'order' ? L('Order', 'ይዘዙ') : checkoutMode === 'appointment' ? L('Book', 'ቀጠሮ') : L('Services', 'አገልግሎቶች')} run={menuSeen} className="fx-display block text-[clamp(64px,12vw,180px)]" />
              </h2>
              <p className="mt-2 text-[14px] text-[var(--mute)] max-w-[52ch]">{t.menuPriceSubtitle}</p>
            </div>

            {sections.length > 1 && (
              <div className="sticky top-14 z-30 mt-8 bg-[var(--bg)]/90 backdrop-blur-xl border-y border-[var(--line)]">
                <div className="flex gap-6 overflow-x-auto no-scrollbar px-4 sm:px-8 py-3 text-[14px] font-medium whitespace-nowrap">
                  {[{ key: 'All', label: t.allSections }, ...sections].map((sec) => (
                    <button
                      key={sec.key}
                      type="button"
                      onClick={() => setActiveSection(sec.key)}
                      aria-current={activeSection === sec.key ? 'true' : undefined}
                      className={`fx-link cursor-pointer ${activeSection === sec.key ? 'text-[var(--ink)]' : 'text-[var(--mute)]'}`}
                    >
                      {sec.label}
                    </button>
                  ))}
                </div>
              </div>
            )}

            <div className="px-4 sm:px-8 mt-6 space-y-12">
              {groupedVisibleItems.map((group) => (
                <div key={group.section}>
                  {sections.length > 1 && <h3 className="fx-hud mb-2">{group.label}</h3>}
                  <div className="grid lg:grid-cols-2 lg:gap-x-10">
                    {group.items.map((item, idx) => {
                      const qty = quantities[item.id] ?? 0;
                      const itemName = lang === 'am' && item.nameAm ? item.nameAm : item.name;
                      const itemDesc = lang === 'am' && item.descriptionAm ? item.descriptionAm : item.description;
                      const itemUnit = lang === 'am' && item.unitLabelAm ? item.unitLabelAm : item.unitLabel;
                      return (
                        <article
                          key={item.id}
                          className={`group relative grid grid-cols-[92px_1fr] sm:grid-cols-[132px_1fr] gap-4 py-5 border-t border-[var(--line)] ${menuSeen ? 'fx-in' : 'opacity-0'}`}
                          style={{ ['--i' as string]: idx }}
                        >
                          {qty > 0 && <span aria-hidden="true" className="absolute left-0 top-0 h-[2px] w-full bg-[var(--accent)]" />}
                          <MenuItemPhoto item={item} category={business.category} />
                          <div className="min-w-0 flex flex-col">
                            <h4 className="text-[18px] sm:text-[20px] font-medium tracking-[-0.02em] leading-snug">{itemName}</h4>
                            <p className="mt-1 text-[14px] text-[var(--mute)] leading-snug line-clamp-2">{itemDesc}</p>
                            <DetailBadge item={item} lang={lang} />
                            <div className="mt-auto pt-3 flex items-center justify-between gap-3">
                              <span className="tabular-nums">
                                {item.priceAed > 0 ? (
                                  <>
                                    <span className="text-[17px] font-medium text-[var(--honey)]">{formatAed(item.priceAed)}</span>
                                    {itemUnit && <span className="text-[12px] text-[var(--mute)]"> / {itemUnit}</span>}
                                  </>
                                ) : (
                                  <span className="text-[13px] text-[var(--ink)]/80">{t.freeListing}</span>
                                )}
                              </span>
                              {qty === 0 ? (
                                <button
                                  type="button"
                                  onClick={() => incrementItem(item.id)}
                                  aria-label={`${t.add} ${itemName}`}
                                  className="min-h-[40px] px-4 rounded-full border border-[var(--accent)] text-[var(--ink)] text-[13px] font-medium inline-flex items-center gap-1.5 hover:bg-[var(--accent)] active:scale-95 transition cursor-pointer"
                                >
                                  <Plus className="w-3.5 h-3.5" aria-hidden="true" /> {t.add}
                                </button>
                              ) : (
                                <div className="inline-flex items-center rounded-full bg-[var(--accent)] text-white">
                                  <button type="button" onClick={() => decrementItem(item.id)} aria-label={`− ${itemName}`} className="w-10 h-10 flex items-center justify-center cursor-pointer">
                                    <Minus className="w-4 h-4" aria-hidden="true" />
                                  </button>
                                  <span className="min-w-[1.5rem] text-center text-[14px] font-medium tabular-nums" aria-live="polite">{qty}</span>
                                  <button type="button" onClick={() => incrementItem(item.id)} aria-label={`+ ${itemName}`} className="w-10 h-10 flex items-center justify-center cursor-pointer">
                                    <Plus className="w-4 h-4" aria-hidden="true" />
                                  </button>
                                </div>
                              )}
                            </div>
                          </div>
                        </article>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* Photos */}
        {galleryPhotos.length > 0 && (
          <section aria-labelledby="gallery-heading" className="pt-20 sm:pt-28">
            <div className="px-4 sm:px-8">
              {label(`${String(galleryPhotos.length).padStart(2, '0')} ${galleryPhotos.length === 1 ? t.photoSingular : t.photoPlural}`, t.galleryHeading)}
              <h2 id="gallery-heading" className="sr-only">{t.galleryHeading}</h2>
            </div>
            <div className="mt-6 flex gap-[3px] overflow-x-auto snap-x snap-mandatory no-scrollbar px-4 sm:px-8 scroll-px-4 sm:scroll-px-8">
              {galleryPhotos.map((photo, idx) =>
                failedGalleryUrls[photo.url] ? null : (
                  <button
                    key={`${photo.url}-${idx}`}
                    type="button"
                    onClick={() => {
                      setIsZoomed(false);
                      setLightboxIndex(idx);
                    }}
                    aria-label={photo.caption || `${displayName} — ${t.photoSingular} ${idx + 1}`}
                    className="fx-tile group relative shrink-0 snap-start w-[78vw] sm:w-[44vw] lg:w-[30vw] aspect-[4/5] overflow-hidden bg-[var(--bg2)] cursor-pointer fx-glitch-hover"
                  >
                    <img
                      src={photo.url}
                      alt=""
                      loading="lazy"
                      onError={() => setFailedGalleryUrls((p) => ({ ...p, [photo.url]: true }))}
                      className="absolute inset-0 w-full h-full object-cover"
                    />
                    {(photo.caption || photo.branchName) && (
                      <span className="absolute inset-x-0 bottom-0 p-4 text-left bg-gradient-to-t from-black/75 to-transparent">
                        {photo.branchName && <span className="block fx-hud text-[var(--honey)]">{photo.branchName}</span>}
                        {photo.caption && <span className="block text-[14px] font-medium text-white">{photo.caption}</span>}
                      </span>
                    )}
                  </button>
                )
              )}
            </div>
          </section>
        )}

        {/* Branches */}
        {branches.length > 0 && (
          <section aria-labelledby="branches-section-heading" className="pt-20 sm:pt-28 px-4 sm:px-8">
            {label(`${String(branches.length).padStart(2, '0')} ${branches.length === 1 ? t.branchSingular : t.branchPlural}`, t.ourBranchesHeading)}
            <h2 id="branches-section-heading" className="sr-only">{t.ourBranchesHeading}</h2>
            <div className="mt-6">
              {branches.map((branch, i) => {
                const branchName = lang === 'am' && branch.nameAm ? branch.nameAm : branch.name;
                const branchArea = lang === 'am' && branch.areaAm ? branch.areaAm : branch.area;
                const branchHours = lang === 'am' && branch.hoursAm ? branch.hoursAm : branch.hours;
                const branchMapsHref =
                  (branch.googleMapsUrl ? normalizeGoogleMapsHref(branch.googleMapsUrl) : null) ??
                  `https://maps.google.com/?q=${encodeURIComponent(`${business.name} ${branch.area}`)}`;
                const branchWa = `https://wa.me/${getSafeWhatsappNumber(branch.whatsapp || branch.phone || business.whatsappNumber)}?text=${encodeURIComponent(
                  isDemo
                    ? `Selam! I saw the demo listing for "${business.name}" (${branch.name}) on ${SITE_NAME} and would like to inquire.`
                    : `Selam ${business.name} (${branch.name})! I found your branch on ${SITE_NAME} and would like to inquire.`
                )}`;
                return (
                  <article key={branch.id} className="grid sm:grid-cols-[3rem_1fr_auto] gap-x-6 gap-y-3 py-6 border-t border-[var(--line)] last:border-b">
                    <span className="fx-hud text-[var(--accent)]">B-{String(i + 1).padStart(2, '0')}</span>
                    <div>
                      <h3 className="fx-display text-[clamp(30px,4vw,52px)]">{branchName}</h3>
                      <p className="mt-1 text-[14px] text-[var(--ink)]/80">{branchArea}</p>
                      {branchHours && <p className="text-[13px] text-[var(--mute)]">{branchHours}</p>}
                    </div>
                    <div className="flex flex-wrap items-start gap-2">
                      <a href={branchMapsHref} target="_blank" rel="noopener noreferrer" className="rounded-full border border-[var(--line)] px-4 py-2 text-[13px] font-medium hover:border-[var(--accent)] transition-colors">
                        {t.branchGoogleMaps}
                      </a>
                      <a href={branchWa} target="_blank" rel="noopener noreferrer" className="rounded-full bg-[var(--ink)] text-[var(--bg)] px-4 py-2 text-[13px] font-medium hover:bg-[var(--accent)] hover:text-white transition-colors">
                        {isDemo ? t.contactAdmin : t.branchWhatsapp}
                      </a>
                    </div>
                  </article>
                );
              })}
            </div>
          </section>
        )}

        {/* More nearby */}
        {onOpenBusiness && nearby.length > 0 && (
          <section className="pt-20 sm:pt-28">
            <div className="px-4 sm:px-8">{label(String(nearby.length).padStart(2, '0'), L('More on the hub', 'ሌሎች ንግዶች'))}</div>
            <div className="mt-6 flex gap-[3px] overflow-x-auto snap-x no-scrollbar px-4 sm:px-8">
              {nearby.map((b) => (
                <button key={b.id} type="button" onClick={() => onOpenBusiness(b)} className="fx-tile group relative shrink-0 snap-start w-[64vw] sm:w-[30vw] lg:w-[22vw] aspect-[3/4] overflow-hidden text-left cursor-pointer bg-[var(--bg2)]">
                  <img src={b.coverImage} alt="" loading="lazy" className="absolute inset-0 w-full h-full object-cover" />
                  <span className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/10 to-transparent" />
                  <span className="absolute inset-x-0 bottom-0 p-4">
                    <span className="block fx-hud text-white/70">{CATEGORY_LABELS[lang][b.category]}</span>
                    <span className="block fx-display text-[34px] text-white">{lang === 'am' && b.nameAm ? b.nameAm : b.name}</span>
                  </span>
                </button>
              ))}
            </div>
          </section>
        )}

        {/* Footer: who made the page, and a quiet offer to other owners */}
        <footer className="mt-24 px-4 sm:px-8 pt-8 border-t border-[var(--line)] flex flex-wrap items-end justify-between gap-6">
          <div>
            <p className="fx-hud">{L('This page is part of', 'ይህ ገጽ የሚገኘው በ')}</p>
            <button type="button" onClick={onBack} className="fx-display text-[44px] cursor-pointer hover:text-[var(--accent)] transition-colors">{SITE_NAME}</button>
          </div>
          <a href={ownerWa} target="_blank" rel="noopener noreferrer" className="fx-link text-[14px] font-medium">
            {L('Own a business? Get a page like this', 'ንግድ አለዎት? እንደዚህ ያለ ገጽ ያግኙ')}
          </a>
        </footer>
      </main>

      {/* Bottom bar: quick actions, or the cart once something is picked */}
      <div className="fixed bottom-0 inset-x-0 z-40 px-3 pb-[max(12px,env(safe-area-inset-bottom))] pt-3 pointer-events-none">
        {totalCount > 0 ? (
          <div className="pointer-events-auto mx-auto max-w-xl flex items-center justify-between gap-3 rounded-full bg-[#221e1b]/95 backdrop-blur-xl border border-white/10 pl-5 pr-1.5 py-1.5 shadow-[0_12px_40px_-8px_rgba(0,0,0,.8)] fx-in">
            <div className="min-w-0">
              <div className="text-[12px] text-[var(--mute)] tabular-nums">
                {totalCount} {totalCount === 1 ? t.itemSingular : t.itemPlural} ·{' '}
                <button type="button" onClick={clearCart} className="underline cursor-pointer hover:text-[var(--ink)]">{t.clear}</button>
              </div>
              <div className="text-[16px] font-medium tabular-nums truncate">{totalAed > 0 ? formatAed(totalAed) : t.inquirySelected}</div>
            </div>
            <button type="button" onClick={handleOpenCheckout} className="min-h-[46px] rounded-full bg-[var(--accent)] text-white px-5 text-[14px] font-medium inline-flex items-center gap-2 cursor-pointer hover:brightness-110 active:scale-[.98] transition">
              {checkoutMode === 'appointment' ? <Calendar className="w-4 h-4" aria-hidden="true" /> : <MessageCircle className="w-4 h-4" aria-hidden="true" />}
              {primaryActionLabel}
            </button>
          </div>
        ) : (
          <div className={`pointer-events-auto mx-auto max-w-xl grid grid-cols-2 gap-1.5 rounded-full bg-[#221e1b]/95 backdrop-blur-xl border border-white/10 p-1.5 shadow-[0_12px_40px_-8px_rgba(0,0,0,.8)] transition-all duration-500 ${scrolled ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-6 !pointer-events-none'}`}>
            <a href={actionHref} target="_blank" rel="noopener noreferrer" className="min-h-[44px] rounded-full bg-[var(--accent)] text-white text-[14px] font-medium inline-flex items-center justify-center gap-2">
              <MessageCircle className="w-4 h-4" aria-hidden="true" /> WhatsApp
            </a>
            <a href={mapsUrl} target="_blank" rel="noopener noreferrer" className="min-h-[44px] rounded-full text-[14px] font-medium inline-flex items-center justify-center gap-2 hover:bg-white/5">
              <MapPin className="w-4 h-4" aria-hidden="true" /> {L('Directions', 'አቅጣጫ')}
            </a>
          </div>
        )}
      </div>

      {/* Smart Category-Adaptive Checkout Drawer / Modal */}
      {isCheckoutOpen && totalCount > 0 && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/70 backdrop-blur-sm p-0 sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="smart-checkout-title"
          onClick={handleCloseCheckout}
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
                  id="smart-checkout-title"
                  className="font-display text-xl font-bold text-[var(--ink)]"
                >
                  {checkoutModalTitle}
                </h2>
                <p className="mt-1 text-xs sm:text-sm text-[var(--ink)]/70">
                  {checkoutModalSubtitle}
                </p>
              </div>
              <button
                type="button"
                onClick={handleCloseCheckout}
                aria-label={t.cancel}
                className="min-w-[44px] min-h-[44px] -mr-2 -mt-1 flex items-center justify-center rounded-2xl text-[var(--mute)] hover:text-[var(--ink)]/80 hover:bg-white/10 transition-colors cursor-pointer shrink-0"
              >
                <X className="w-5 h-5" aria-hidden="true" />
              </button>
            </div>

            {/* Compact Selected Items Summary */}
            <div className="px-5 py-3.5 sm:px-6 bg-white/[.04] border-b border-white/10 space-y-2">
              <div className="flex items-center justify-between text-xs font-semibold text-[var(--mute)]">
                <span>{t.selectedSummaryLabel}</span>
                <span className="tabular-nums">
                  {totalCount}{' '}
                  {totalCount === 1 ? t.itemSingular : t.itemPlural}
                </span>
              </div>
              <ul className="space-y-1 text-xs sm:text-sm text-[var(--ink)]/80">
                {selectedItems.map(({ item, qty }) => {
                  const itemName =
                    lang === 'am' && item.nameAm ? item.nameAm : item.name;
                  return (
                    <li
                      key={item.id}
                      className="flex items-center justify-between gap-3"
                    >
                      <span className="truncate">
                        <span className="font-semibold text-[var(--ink)] tabular-nums">
                          {qty}x
                        </span>{' '}
                        {itemName}
                      </span>
                      <span className="font-semibold text-[var(--ink)] tabular-nums whitespace-nowrap shrink-0">
                        {item.priceAed > 0
                          ? formatAed(item.priceAed * qty)
                          : t.freeListing}
                      </span>
                    </li>
                  );
                })}
              </ul>
              {totalAed > 0 && (
                <div className="pt-2 border-t border-white/10 flex items-center justify-between text-sm font-bold text-[var(--ink)]">
                  <span>{t.totalLabel}</span>
                  <span className="tabular-nums text-[var(--ink)]">
                    {formatAed(totalAed)}
                  </span>
                </div>
              )}
            </div>

            {!confirmedWhatsappUrl ? (
              <form
                onSubmit={handleConfirmCheckout}
                className="p-5 sm:p-6 space-y-4"
              >
                {/* MODE 1: ORDER (Restaurants & Cafes / Shops & Fashion) */}
                {checkoutMode === 'order' && (
                  <>
                    <div>
                      <span className="block text-xs font-semibold text-[var(--ink)]/80 mb-1.5">
                        {t.fulfillmentLabel}
                      </span>
                      <div className="grid grid-cols-2 gap-2">
                        <button
                          type="button"
                          onClick={() => setFulfillmentType('delivery')}
                          aria-pressed={fulfillmentType === 'delivery'}
                          className={`min-h-[44px] px-3 py-2 rounded-2xl border text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer ${
                            fulfillmentType === 'delivery'
                              ? 'bg-[var(--accent)] border-[var(--accent)] text-white'
                              : 'bg-[#1F1B18] border-white/10 text-[var(--ink)]/80 hover:bg-white/5'
                          }`}
                        >
                          <Truck className="w-4 h-4 shrink-0" aria-hidden="true" />
                          <span>{t.deliveryOption}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setFulfillmentType('pickup')}
                          aria-pressed={fulfillmentType === 'pickup'}
                          className={`min-h-[44px] px-3 py-2 rounded-2xl border text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer ${
                            fulfillmentType === 'pickup'
                              ? 'bg-[var(--accent)] border-[var(--accent)] text-white'
                              : 'bg-[#1F1B18] border-white/10 text-[var(--ink)]/80 hover:bg-white/5'
                          }`}
                        >
                          <Store className="w-4 h-4 shrink-0" aria-hidden="true" />
                          <span>{t.pickupOption}</span>
                        </button>
                      </div>
                    </div>

                    {fulfillmentType === 'delivery' && (
                      <div>
                        <label
                          htmlFor="checkout-delivery-address"
                          className="block text-xs font-semibold text-[var(--ink)]/80 mb-1.5"
                        >
                          {t.deliveryAddressLabel}
                        </label>
                        <input
                          id="checkout-delivery-address"
                          type="text"
                          required
                          list="checkout-delivery-areas"
                          value={deliveryAddress}
                          onChange={(e) => setDeliveryAddress(e.target.value)}
                          placeholder={t.deliveryAddressPlaceholder}
                          className="w-full min-h-[44px] px-3.5 py-2 rounded-2xl border border-white/10 text-sm text-[var(--ink)] placeholder:text-[var(--mute)] focus:outline-none focus:border-[var(--accent)] focus:ring-2 focus:ring-[var(--accent)]/15"
                        />
                        <datalist id="checkout-delivery-areas">
                          {DELIVERY_AREA_SUGGESTIONS.map((area) => (
                            <option key={area} value={area} />
                          ))}
                        </datalist>
                      </div>
                    )}

                    <div>
                      <label
                        htmlFor="checkout-customer-name"
                        className="block text-xs font-semibold text-[var(--ink)]/80 mb-1.5"
                      >
                        {t.customerNameOptionalLabel}
                      </label>
                      <input
                        id="checkout-customer-name"
                        type="text"
                        value={customerName}
                        onChange={(e) => setCustomerName(e.target.value)}
                        placeholder={t.customerNamePlaceholder}
                        className="w-full min-h-[44px] px-3.5 py-2 rounded-2xl border border-white/10 text-sm text-[var(--ink)] placeholder:text-[var(--mute)] focus:outline-none focus:border-[var(--accent)] focus:ring-2 focus:ring-[var(--accent)]/15"
                      />
                    </div>
                  </>
                )}

                {/* MODE 2: APPOINTMENT BOOKING (Barber Shops / Beauty Salons) */}
                {checkoutMode === 'appointment' && (
                  <>
                    <div>
                      <div className="flex items-center justify-between gap-2 mb-1.5">
                        <label
                          htmlFor="checkout-preferred-date"
                          className="text-xs font-semibold text-[var(--ink)]/80"
                        >
                          {t.preferredDateLabel}
                        </label>
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => setPreferredDate(todayIso)}
                            className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                              preferredDate === todayIso
                                ? 'bg-[var(--accent)] text-white'
                                : 'bg-white/10 text-[var(--ink)]/80 hover:bg-slate-200'
                            }`}
                          >
                            {t.todayLabel}
                          </button>
                          <button
                            type="button"
                            onClick={() => setPreferredDate(tomorrowIso)}
                            className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                              preferredDate === tomorrowIso
                                ? 'bg-[var(--accent)] text-white'
                                : 'bg-white/10 text-[var(--ink)]/80 hover:bg-slate-200'
                            }`}
                          >
                            {t.tomorrowLabel}
                          </button>
                        </div>
                      </div>
                      <input
                        id="checkout-preferred-date"
                        type="date"
                        required
                        min={todayIso}
                        value={preferredDate}
                        onChange={(e) => setPreferredDate(e.target.value)}
                        className="w-full min-h-[44px] px-3.5 py-2 rounded-2xl border border-white/10 text-sm text-[var(--ink)] tabular-nums focus:outline-none focus:border-[var(--accent)] focus:ring-2 focus:ring-[var(--accent)]/15"
                      />
                    </div>

                    <div>
                      <span className="block text-xs font-semibold text-[var(--ink)]/80 mb-1.5">
                        {t.preferredTimeLabel}
                      </span>
                      <div className="grid grid-cols-3 gap-2">
                        {TIME_SLOTS.map((slot) => {
                          const isSelected = preferredTime === slot;
                          return (
                            <button
                              key={slot}
                              type="button"
                              onClick={() => setPreferredTime(slot)}
                              aria-pressed={isSelected}
                              className={`min-h-[44px] px-2 py-2 rounded-2xl border text-xs font-semibold tabular-nums whitespace-nowrap transition-colors cursor-pointer ${
                                isSelected
                                  ? 'bg-[var(--accent)] border-[var(--accent)] text-white'
                                  : 'bg-[#1F1B18] border-white/10 text-[var(--ink)]/80 hover:bg-white/5'
                              }`}
                            >
                              {slot}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    <div>
                      <label
                        htmlFor="checkout-appointment-name"
                        className="block text-xs font-semibold text-[var(--ink)]/80 mb-1.5"
                      >
                        {t.customerNameRequiredLabel}
                      </label>
                      <input
                        id="checkout-appointment-name"
                        type="text"
                        required
                        value={customerName}
                        onChange={(e) => setCustomerName(e.target.value)}
                        placeholder={t.customerNamePlaceholder}
                        className="w-full min-h-[44px] px-3.5 py-2 rounded-2xl border border-white/10 text-sm text-[var(--ink)] placeholder:text-[var(--mute)] focus:outline-none focus:border-[var(--accent)] focus:ring-2 focus:ring-[var(--accent)]/15"
                      />
                    </div>
                  </>
                )}

                {/* MODE 3: SERVICE REQUEST (Transport & Car Lift / Cargo & Travel) */}
                {checkoutMode === 'service' && (
                  <>
                    <div>
                      <label
                        htmlFor="checkout-pickup-route"
                        className="block text-xs font-semibold text-[var(--ink)]/80 mb-1.5"
                      >
                        {t.pickupRouteLabel}
                      </label>
                      <input
                        id="checkout-pickup-route"
                        type="text"
                        required
                        list="checkout-route-suggestions"
                        value={pickupRoute}
                        onChange={(e) => setPickupRoute(e.target.value)}
                        placeholder={t.pickupRoutePlaceholder}
                        className="w-full min-h-[44px] px-3.5 py-2 rounded-2xl border border-white/10 text-sm text-[var(--ink)] placeholder:text-[var(--mute)] focus:outline-none focus:border-[var(--accent)] focus:ring-2 focus:ring-[var(--accent)]/15"
                      />
                      <datalist id="checkout-route-suggestions">
                        {ROUTE_SUGGESTIONS.map((route) => (
                          <option key={route} value={route} />
                        ))}
                      </datalist>
                    </div>

                    <div>
                      <label
                        htmlFor="checkout-service-notes"
                        className="block text-xs font-semibold text-[var(--ink)]/80 mb-1.5"
                      >
                        {t.serviceScheduleNotesLabel}
                      </label>
                      <input
                        id="checkout-service-notes"
                        type="text"
                        value={serviceNotes}
                        onChange={(e) => setServiceNotes(e.target.value)}
                        placeholder={t.serviceScheduleNotesPlaceholder}
                        className="w-full min-h-[44px] px-3.5 py-2 rounded-2xl border border-white/10 text-sm text-[var(--ink)] placeholder:text-[var(--mute)] focus:outline-none focus:border-[var(--accent)] focus:ring-2 focus:ring-[var(--accent)]/15"
                      />
                    </div>

                    <div>
                      <label
                        htmlFor="checkout-service-name"
                        className="block text-xs font-semibold text-[var(--ink)]/80 mb-1.5"
                      >
                        {t.customerNameOptionalLabel}
                      </label>
                      <input
                        id="checkout-service-name"
                        type="text"
                        value={customerName}
                        onChange={(e) => setCustomerName(e.target.value)}
                        placeholder={t.customerNamePlaceholder}
                        className="w-full min-h-[44px] px-3.5 py-2 rounded-2xl border border-white/10 text-sm text-[var(--ink)] placeholder:text-[var(--mute)] focus:outline-none focus:border-[var(--accent)] focus:ring-2 focus:ring-[var(--accent)]/15"
                      />
                    </div>
                  </>
                )}

                <div className="pt-2 flex items-center gap-3">
                  <button
                    type="button"
                    onClick={handleCloseCheckout}
                    className="min-h-[44px] px-4 py-2 rounded-2xl border border-white/10 text-sm font-semibold text-[var(--ink)]/80 hover:bg-white/5 cursor-pointer"
                  >
                    {t.cancel}
                  </button>
                  <button
                    type="submit"
                    className="flex-1 min-h-[44px] px-4 py-2 rounded-2xl bg-[var(--accent)] hover:brightness-110 text-white text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer whitespace-nowrap"
                  >
                    <MessageCircle
                      className="w-4 h-4 shrink-0"
                      aria-hidden="true"
                    />
                    <span>{t.confirmWhatsappBtn}</span>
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
                    {t.whatsappCheckoutReadyDesc}
                  </p>
                </div>

                <div className="space-y-2.5">
                  <a
                    href={confirmedWhatsappUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="w-full min-h-[44px] px-4 py-2.5 rounded-2xl bg-[var(--accent)] hover:brightness-110 text-white text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors"
                  >
                    <MessageCircle
                      className="w-4 h-4 shrink-0"
                      aria-hidden="true"
                    />
                    <span>{t.openWhatsappChat}</span>
                    <ExternalLink
                      className="w-3.5 h-3.5 shrink-0"
                      aria-hidden="true"
                    />
                  </a>

                  <button
                    type="button"
                    onClick={() => setConfirmedWhatsappUrl(null)}
                    className="w-full min-h-[44px] px-4 py-2 rounded-2xl border border-white/10 text-[var(--ink)]/80 hover:bg-white/5 text-sm font-semibold transition-colors cursor-pointer"
                  >
                    {t.editDetailsBtn}
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
      {/* Full-Screen Zoomable Photo Preview Modal */}
      {lightboxIndex !== null && galleryPhotos[lightboxIndex] && (() => {
        const currentPhoto = galleryPhotos[lightboxIndex];
        return (
        <div
          className="fixed inset-0 z-50 bg-slate-950/95 backdrop-blur-sm flex flex-col"
          role="dialog"
          aria-modal="true"
          aria-label={`${displayName} ${t.photosGalleryTab}`}
          onClick={() => {
            setLightboxIndex(null);
            setIsZoomed(false);
          }}
        >
          {/* Top Lightbox Controls */}
          <div
            className="flex items-center justify-between gap-3 px-4 py-3 text-white border-b border-white/10 shrink-0"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="min-w-0 flex items-center gap-2.5">
              <span className="text-sm font-semibold text-white truncate">
                {displayName}
              </span>
              <span className="text-xs text-slate-300 tabular-nums whitespace-nowrap shrink-0">
                {lightboxIndex + 1} / {galleryPhotos.length}
              </span>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setIsZoomed((z) => !z)}
                aria-label={isZoomed ? t.zoomOut : t.zoomIn}
                className="min-w-[44px] min-h-[44px] px-3 rounded-2xl bg-[#1F1B18]/10 hover:bg-[#1F1B18]/20 text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 whitespace-nowrap transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
              >
                {isZoomed ? (
                  <>
                    <ZoomOut className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span className="hidden sm:inline">{t.zoomOut}</span>
                  </>
                ) : (
                  <>
                    <ZoomIn className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span className="hidden sm:inline">{t.zoomIn}</span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={() => {
                  setLightboxIndex(null);
                  setIsZoomed(false);
                }}
                aria-label={t.closePreview}
                className="min-w-[44px] min-h-[44px] rounded-2xl bg-[#1F1B18]/10 hover:bg-[#1F1B18]/20 text-white inline-flex items-center justify-center transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
              >
                <X className="w-5 h-5" aria-hidden="true" />
              </button>
            </div>
          </div>

          {/* Main Zoomable Stage */}
          <div
            className={`relative flex-1 flex items-center justify-center p-3 sm:p-6 ${
              isZoomed ? 'overflow-auto' : 'overflow-hidden'
            }`}
          >
            {galleryPhotos.length > 1 && !isZoomed && (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setIsZoomed(false);
                  setLightboxIndex(
                    (lightboxIndex - 1 + galleryPhotos.length) %
                      galleryPhotos.length
                  );
                }}
                aria-label={t.previousPhoto}
                className="absolute left-2 sm:left-4 z-10 min-w-[44px] min-h-[44px] rounded-full bg-slate-900/75 hover:bg-slate-900 text-white border border-white/15 inline-flex items-center justify-center transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
              >
                <ChevronLeft className="w-5 h-5" aria-hidden="true" />
              </button>
            )}

            <div
              onClick={(e) => {
                e.stopPropagation();
                if (!failedGalleryUrls[currentPhoto.url]) {
                  setIsZoomed((z) => !z);
                }
              }}
              className={`flex items-center justify-center ${
                failedGalleryUrls[currentPhoto.url]
                  ? 'cursor-default'
                  : isZoomed
                  ? 'cursor-zoom-out'
                  : 'cursor-zoom-in max-h-full max-w-full'
              }`}
            >
              {!failedGalleryUrls[currentPhoto.url] ? (
                <img
                  src={currentPhoto.url}
                  alt={
                    currentPhoto.caption
                      ? `${displayName} — ${currentPhoto.caption}`
                      : `${displayName} — ${t.photoSingular} ${lightboxIndex + 1}`
                  }
                  referrerPolicy="no-referrer"
                  loading="lazy"
                  decoding="async"
                  onError={() => {
                    const failedUrl = currentPhoto.url;
                    if (failedUrl) {
                      setFailedGalleryUrls((prev) => ({
                        ...prev,
                        [failedUrl]: true,
                      }));
                    }
                  }}
                  className={`rounded-2xl shadow-2xl select-none transition-transform duration-200 ${
                    isZoomed
                      ? 'scale-150 sm:scale-[1.85] origin-center max-w-[90vw] max-h-[75vh] object-contain my-16 mx-16'
                      : 'max-w-full max-h-[75vh] object-contain'
                  }`}
                />
              ) : (
                <div className="w-72 h-56 sm:w-96 sm:h-72 rounded-2xl bg-slate-900 border border-white/15 flex flex-col items-center justify-center gap-3 p-6 text-center text-slate-300">
                  <Images className="w-10 h-10 text-[#D4AF37]" aria-hidden="true" />
                  <span className="font-display text-sm font-semibold text-white">
                    {displayName}
                  </span>
                </div>
              )}
            </div>

            {galleryPhotos.length > 1 && !isZoomed && (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setIsZoomed(false);
                  setLightboxIndex((lightboxIndex + 1) % galleryPhotos.length);
                }}
                aria-label={t.nextPhoto}
                className="absolute right-2 sm:right-4 z-10 min-w-[44px] min-h-[44px] rounded-full bg-slate-900/75 hover:bg-slate-900 text-white border border-white/15 inline-flex items-center justify-center transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
              >
                <ChevronRight className="w-5 h-5" aria-hidden="true" />
              </button>
            )}
          </div>

          {(currentPhoto.branchName || currentPhoto.caption) && (
            <div
              className="px-4 py-2 text-center border-t border-white/10 shrink-0"
              onClick={(e) => e.stopPropagation()}
            >
              {currentPhoto.branchName && (
                <p className="text-xs font-semibold text-[#FDE68A]">
                  {currentPhoto.branchName}
                </p>
              )}
              {currentPhoto.caption && (
                <p className="text-xs sm:text-sm text-white">
                  {currentPhoto.caption}
                </p>
              )}
            </div>
          )}

          {/* Bottom Thumbnail Strip */}
          {galleryPhotos.length > 1 && (
            <div
              className="px-4 py-3 border-t border-white/10 flex items-center justify-center gap-2 overflow-x-auto no-scrollbar shrink-0"
              onClick={(e) => e.stopPropagation()}
            >
              {galleryPhotos.map((thumb, idx) => {
                const isCurrent = idx === lightboxIndex;
                const isThumbFailed = Boolean(failedGalleryUrls[thumb.url]);
                return (
                  <button
                    key={`lightbox-thumb-${idx}`}
                    type="button"
                    onClick={() => {
                      setIsZoomed(false);
                      setLightboxIndex(idx);
                    }}
                    aria-label={`${t.photoSingular} ${idx + 1}`}
                    aria-current={isCurrent ? 'true' : undefined}
                    className={`w-14 h-11 rounded-lg overflow-hidden shrink-0 border-2 transition-all cursor-pointer ${
                      isCurrent
                        ? 'border-[#D4AF37] opacity-100'
                        : 'border-transparent opacity-60 hover:opacity-90'
                    }`}
                  >
                    {!isThumbFailed ? (
                      <img
                        src={thumb.url}
                        alt=""
                        referrerPolicy="no-referrer"
                        loading="lazy"
                        decoding="async"
                        onError={() =>
                          setFailedGalleryUrls((prev) => ({
                            ...prev,
                            [thumb.url]: true,
                          }))
                        }
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <div className="w-full h-full bg-slate-800 flex items-center justify-center">
                        <Images
                          className="w-4 h-4 text-[var(--mute)]"
                          aria-hidden="true"
                        />
                      </div>
                    )}
                  </button>
                );
              })}
            </div>
          )}
        </div>
        );
      })()}
    </div>
  );
}
