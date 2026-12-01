import { ADMIN_WHATSAPP_NUMBER } from '../config';

/*
===============================================================================
  HABESHA UAE HUB — FIELD GUIDE
  NOTE: the listings now live in src/data/listings.json and are easiest to edit
  from the admin page (your site address + #admin). The templates below show
  every field a business or job can have.
===============================================================================

  STEP 1: SET YOUR REAL ADMIN WHATSAPP NUMBER
  -------------------------------------------
  Open `src/config.ts` and replace `971500000000` with your real UAE WhatsApp
  number (no "+" and no spaces, e.g., '971501234567').
  All "+ List Your Business", "+ Post a Job", and Demo Listing buttons
  automatically route to that number.

  STEP 2: TURN A DEMO BUSINESS INTO A REAL LIVE BUSINESS
  ------------------------------------------------------
  Find the business in `BUSINESSES` below and update these 3 fields:
    isDemo: false,
    whatsappNumber: '971501234567',      // Real UAE WhatsApp (no "+" or spaces)
    phoneDisplay: '+971 50 123 4567',    // Real phone shown on mini-site

  STEP 3: TEMPLATE TO ADD A NEW REAL BUSINESS (RESTAURANT, BARBER, TRANSPORT, SALON, OR CARGO)
  --------------------------------------------------------------------------------------------
  Copy and paste the template below inside the `export const BUSINESSES` array:

  {
    id: 'unique-business-slug',          // Lowercase, hyphens only
    name: 'Real Business Name',
    nameAm: 'የንግዱ ስም በአማርኛ',           // Optional Amharic name
    category: 'Restaurants & Cafes',     // Options: 'Restaurants & Cafes' | 'Beauty Salons' | "Men's Barber Shops" | 'Transport & Car Lift' | 'Cargo & Travel' | 'Shops & Fashion' | 'Community Jobs'
    cityFilter: 'Sharjah (Al Qasimiah)', // Options: 'Sharjah (Al Qasimiah)' | 'Dubai (Deira)' | 'Abu Dhabi'
    area: 'Al Qasimiah, Sharjah',
    areaAm: 'አል ቃሲሚያ፣ ሻርጃ',
    exactLocation: 'Street Name, Building, Landmark, Emirate',
    exactLocationAm: 'ትክክለኛ አድራሻ በአማርኛ',
    mapsQuery: 'Building Name Al Qasimiah Sharjah',
    googleMapsUrl: 'https://maps.app.goo.gl/...', // Optional: exact GPS pin link from Google Maps Share
    isFeatured: true,                    // true = shows in Featured section
    isVerified: true,                    // true = shows Gold Verified badge
    isOpen: true,
    hoursLabel: 'Open · Closes 11:00 PM',
    operatingHours: 'Daily: 9:00 AM – 11:00 PM',
    operatingHoursAm: 'በየቀኑ: 9:00 AM – 11:00 PM',
    coverImage: '/src/assets/images/abyssinia_star_restaurant_1795986878448.jpg',
    imageAlt: 'Short description of the business photo',
    description: 'Short 1-2 line description of what the business offers.',
    descriptionAm: 'አጭር መግለጫ በአማርኛ',
    isDemo: false,                       // Set to false when real number is added
    whatsappNumber: '971501234567',      // Real UAE number (no "+" or spaces)
    phoneDisplay: '+971 50 123 4567',    // Real display phone number
    socialLinks: {                       // Optional: omit any platform the business doesn't use
      whatsapp: '971501234567',
      instagram: 'https://instagram.com/yourbusiness',
      tiktok: 'https://tiktok.com/@yourbusiness',
      facebook: 'https://facebook.com/yourbusiness',
      website: 'https://yourbusiness.ae',
    },
    gallery: [                           // Optional: 3–5 photo URLs or { url, branchName, caption } objects
      '/src/assets/images/abyssinia_star_restaurant_1795986878448.jpg',
      '/src/assets/images/menu_beyaynetu_platter_1795987153546.jpg',
      '/src/assets/images/menu_kitfo_tibs_1795987153809.jpg',
    ],
    branches: [                          // Optional: add 1 or more branches for multi-branch businesses
      {
        id: 'main-sharjah',
        name: 'Sharjah — Al Qasimiah Main Branch',
        nameAm: 'ሻርጃ — አል ቃሲሚያ ዋና ቅርንጫፍ',
        area: 'King Faisal St, Al Qasimiah, Sharjah',
        areaAm: 'ኪንግ ፋይሰል ስትሪት፣ አል ቃሲሚያ፣ ሻርጃ',
        phone: '+971 50 123 4567',
        whatsapp: '971501234567',
        googleMapsUrl: 'https://maps.app.goo.gl/...',
        hours: 'Daily: 9:00 AM – 11:30 PM',
        hoursAm: 'በየቀኑ: 9:00 AM – 11:30 PM',
      },
      {
        id: 'dubai-deira',
        name: 'Dubai — Deira Branch',
        nameAm: 'ዱባይ — ዴራ ቅርንጫፍ',
        area: 'Al Rigga Road, Deira, Dubai',
        areaAm: 'አል ሪጋ መንገድ፣ ዴራ፣ ዱባይ',
        phone: '+971 50 987 6543',
        whatsapp: '971509876543',
        googleMapsUrl: 'https://maps.app.goo.gl/...',
        hours: 'Daily: 10:00 AM – 12:00 AM',
        hoursAm: 'በየቀኑ: 10:00 AM – 12:00 AM',
      },
    ],
    keywords: ['injera', 'kitfo', 'sharjah'],
    menuItems: [
      {
        id: 'item-unique-id',
        name: 'Special Beyaynetu / Braids / Air Cargo',
        nameAm: 'የምግብ ወይም የአገልግሎት ስም',
        description: 'Short description of this menu item or service.',
        descriptionAm: 'አጭር መግለጫ',
        priceAed: 45,                    // Price in AED (use 0 for inquiry items)
        unitLabel: 'per kg',             // Optional: 'per kg', 'per month', etc.
        section: 'Main Dishes',          // Section tab name
        image: '/src/assets/images/menu_beyaynetu_platter_1795987153546.jpg',
        imageAlt: 'Photo description',
      },
    ],
  },

  STEP 4: TEMPLATE TO ADD AN APPROVED COMMUNITY JOB POST
  ------------------------------------------------------
  Copy and paste inside `export const COMMUNITY_POSTS` at the bottom of this file:

  {
    id: 'unique-post-id',
    type: 'Job',
    title: 'Experienced Barista & Cafe Server',
    titleAm: 'ልምድ ያለው ባሪስታ እና አስተናጋጅ',
    cityFilter: 'Dubai (Deira)',
    area: 'Al Rigga, Deira, Dubai',
    areaAm: 'አል ሪጋ፣ ዴራ፣ ዱባይ',

    description: 'Full-time specialty coffee & Habesha cafe opening near Al Rigga Metro.',
    descriptionAm: 'ከአል ሪጋ ሜትሮ አጠገብ ባለ ካፌ ውስጥ የሙሉ ጊዜ ስራ።',
    isDemo: false,
    whatsappNumber: '971501234567',
  },

===============================================================================
*/

export type CityFilter =
  | 'All UAE'
  | 'Sharjah (Al Qasimiah)'
  | 'Dubai (Deira)'
  | 'Abu Dhabi';

export type CategoryId =
  | 'All'
  | 'Restaurants & Cafes'
  | 'Beauty Salons'
  | "Men's Barber Shops"
  | 'Transport & Car Lift'
  | 'Cargo & Travel'
  | 'Shops & Fashion'
  | 'Community Jobs';

export interface MenuItem {
  id: string;
  name: string;
  nameAm?: string;
  description: string;
  descriptionAm?: string;
  priceAed: number;
  unitLabel?: string;
  unitLabelAm?: string;
  detailBadge?: string;
  detailBadgeAm?: string;
  detailBadgeIcon?: 'time' | 'delivery' | 'schedule';
  section: string;
  sectionAm?: string;
  image: string;
  imageAlt: string;
}

export interface SocialLinks {
  whatsapp?: string;
  instagram?: string;
  tiktok?: string;
  facebook?: string;
  website?: string;
}

export interface BusinessBranch {
  id: string;
  name: string;
  nameAm?: string;
  area: string;
  areaAm?: string;
  phone: string;
  whatsapp?: string;
  googleMapsUrl?: string;
  hours?: string;
  hoursAm?: string;
  lat?: number;
  lng?: number;
}

export interface GalleryPhoto {
  url: string;
  caption?: string;
  captionAm?: string;
  branchName?: string;
  branchNameAm?: string;
}

export interface BusinessListing {
  id: string;
  name: string;
  nameAm?: string;
  category: Exclude<CategoryId, 'All'>;
  cityFilter: Exclude<CityFilter, 'All UAE'>;
  area: string;
  areaAm?: string;
  exactLocation: string;
  exactLocationAm?: string;
  mapsQuery: string;
  googleMapsUrl?: string;
  isFeatured: boolean;
  isVerified: boolean;
  isOpen: boolean;
  hoursLabel: string;
  operatingHours: string;
  operatingHoursAm?: string;
  coverImage: string;
  imageAlt: string;
  description: string;
  descriptionAm?: string;
  isDemo?: boolean;
  whatsappNumber: string;
  phoneDisplay: string;
  socialLinks?: SocialLinks;
  gallery?: (string | GalleryPhoto)[];
  branches?: BusinessBranch[];
  keywords: string[];
  menuItems: MenuItem[];
  /** map position, used for "Closest to me" */
  lat?: number;
  lng?: number;
  /** shown first in its own city, and near people who are close to it */
  pinned?: boolean;
  /** the page's highlight colour, e.g. '#2E7D5B' */
  accent?: string;
}

export type CommunityPostType = 'Job';

export interface CommunityPost {
  id: string;
  type: CommunityPostType;
  title: string;
  titleAm?: string;
  cityFilter: Exclude<CityFilter, 'All UAE'>;
  area: string;
  areaAm?: string;
  amountAed?: number;
  description: string;
  descriptionAm?: string;
  isDemo?: boolean;
  whatsappNumber: string;
}

export const CITY_OPTIONS: CityFilter[] = [
  'All UAE',
  'Sharjah (Al Qasimiah)',
  'Dubai (Deira)',
  'Abu Dhabi',
];

export const CATEGORY_OPTIONS: CategoryId[] = [
  'All',
  'Restaurants & Cafes',
  'Beauty Salons',
  "Men's Barber Shops",
  'Transport & Car Lift',
  'Cargo & Travel',
  'Shops & Fashion',
  'Community Jobs',
];

export function formatAed(amount: number): string {
  return `AED ${amount.toLocaleString('en-AE')}`;
}

export function isDemoListing(listing: {
  whatsappNumber?: string;
  isDemo?: boolean;
}): boolean {
  const cleaned = (listing.whatsappNumber ?? '').replace(/\D/g, '');
  return Boolean(listing.isDemo) || cleaned.length < 9;
}

export function getSafeWhatsappNumber(whatsappNumber?: string): string {
  const cleaned = (whatsappNumber ?? '').replace(/\D/g, '');
  return cleaned.length >= 9 ? cleaned : ADMIN_WHATSAPP_NUMBER;
}

const BILINGUAL_SEARCH_GROUPS: readonly (readonly string[])[] = [
  ['doro', 'doro wat', 'dorowat', 'ዶሮ', 'ዶሮ ወጥ'],
  ['injera', 'enjera', 'እንጀራ', 'teff', 'ጤፍ'],
  ['buna', 'coffee', 'jebena', 'ቡና', 'ጀበና', 'sini', 'ሲኒ'],
  ['kitfo', 'ክትፎ'],
  ['tibs', 'shekla', 'ጥብስ', 'ሸክላ'],
  ['beyaynetu', 'በያይነቱ', 'fasting', 'ጾም'],
  ['shiro', 'ሽሮ'],
  ['ful', 'foul', 'ፉል'],
  ['kitcha', 'chechebsa', 'fit-fit', 'ቂጣ', 'ፍትፍት'],
  ['sambusa', 'samosa', 'ሳምቡሳ'],
  ['qasimiah', 'qasimiya', 'qasimiyah', 'ቃሲሚያ', 'አል ቃሲሚያ'],
  ['sharjah', 'ሻርጃ'],
  ['deira', 'ዴራ'],
  ['rigga', 'ሪጋ', 'አል ሪጋ'],
  ['muraqqabat', 'ሙራቃባት'],
  ['dubai', 'ዱባይ'],
  ['abudhabi', 'abu dhabi', 'አቡ ዳቢ'],
  ['salon', 'beauty', 'ሳሎን', 'ውበት'],
  ['shuruba', 'braid', 'braids', 'cornrows', 'knotless', 'ሹሩባ'],
  ['barber', 'barbershop', 'haircut', 'fade', 'beard', 'shave', 'ፀጉር', 'ፂም', 'ፌድ'],
  ['cargo', 'shipping', 'parcel', 'freight', 'ካርጎ', 'እሽግ'],
  ['carlift', 'car lift', 'transport', 'airport', 'dxb', 'pickup', 'ካር ሊፍት', 'ትራንስፖርት', 'ኤርፖርት'],
  ['kemis', 'dress', 'netela', 'fashion', 'ቀሚስ', 'ነጠላ', 'ልብስ'],
  ['berbere', 'mitmita', 'spice', 'spices', 'በርበሬ', 'ሚጥሚጣ', 'ቅመም'],
  ['job', 'jobs', 'work', 'barista', 'driver', 'ስራ', 'ስራዎች', 'ሹፌር', 'ባሪስታ'],
  ['restaurant', 'cafe', 'food', 'ምግብ', 'ሬስቶራንት', 'ካፌ'],
];

/**
 * Matches multi-word English or Amharic queries against a business or post haystack,
 * expanding common Ethiopian/Eritrean food, service, and UAE area terms across languages.
 */
export function matchesSearchQuery(haystack: string, rawQuery: string): boolean {
  const normalizedQuery = rawQuery.trim().toLowerCase();
  if (!normalizedQuery) return true;

  const normalizedHaystack = haystack.toLowerCase();
  if (normalizedHaystack.includes(normalizedQuery)) return true;

  const tokens = normalizedQuery.split(/[\s,]+/).filter(Boolean);
  if (tokens.length === 0) return true;

  return tokens.every((token) => {
    if (normalizedHaystack.includes(token)) return true;

    for (const group of BILINGUAL_SEARCH_GROUPS) {
      const tokenInGroup = group.some(
        (term) => term === token || (token.length >= 3 && term.includes(token))
      );
      if (tokenInGroup) {
        if (group.some((alias) => normalizedHaystack.includes(alias))) {
          return true;
        }
      }
    }

    return false;
  });
}

/**
 * Business directory entries.
 * All sample listings currently use `isDemo: true` with empty phone numbers
 * and route safely to ADMIN_WHATSAPP_NUMBER until real business numbers are added.
 */
import LISTINGS from './listings.json';

/*
  The listings live in `src/data/listings.json`.
  The easy way to change them: open your site with `#admin` at the end of the
  address, edit, then press "Download listings.json" and replace that file on
  GitHub. The live site updates by itself.

  While you edit on the admin page, your changes are kept as a draft in this
  browser only, so you can preview them before anyone else sees them.
*/
export const ADMIN_DRAFT_KEY = 'habesha_hub_admin_draft';

interface ListingsFile {
  businesses: BusinessListing[];
  jobs: CommunityPost[];
}

function loadListings(): ListingsFile {
  const base = LISTINGS as unknown as ListingsFile;
  if (typeof window === 'undefined') return base;
  try {
    const raw = window.localStorage.getItem(ADMIN_DRAFT_KEY);
    if (raw) {
      const d = JSON.parse(raw) as ListingsFile;
      if (Array.isArray(d.businesses) && Array.isArray(d.jobs)) return d;
    }
  } catch {
    /* ignore a broken draft */
  }
  return base;
}

const DATA = loadListings();
export const PUBLISHED_LISTINGS = LISTINGS as unknown as ListingsFile;
export const BUSINESSES: BusinessListing[] = DATA.businesses;
export const COMMUNITY_POSTS: CommunityPost[] = DATA.jobs;
export const HAS_ADMIN_DRAFT = DATA !== LISTINGS;

/** distance in km between two points */
export function distanceKm(a: { lat: number; lng: number }, b: { lat: number; lng: number }): number {
  const R = 6371;
  const dLat = ((b.lat - a.lat) * Math.PI) / 180;
  const dLng = ((b.lng - a.lng) * Math.PI) / 180;
  const s =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((a.lat * Math.PI) / 180) * Math.cos((b.lat * Math.PI) / 180) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(s));
}

/** closest point of a business (main location or any branch) to the person */
export function businessDistanceKm(b: BusinessListing, me: { lat: number; lng: number }): number | null {
  const pts = [b, ...(b.branches ?? [])].filter(
    (p): p is { lat: number; lng: number } & typeof p => typeof p.lat === 'number' && typeof p.lng === 'number'
  );
  if (!pts.length) return null;
  return Math.min(...pts.map((p) => distanceKm(p as { lat: number; lng: number }, me)));
}
