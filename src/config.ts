/**
 * Central configuration for Habesha UAE Hub.
 *
 * IMPORTANT: Replace ADMIN_WHATSAPP_NUMBER with your real UAE WhatsApp number
 * in international format without "+" or spaces (e.g., "971501234567").
 */
export const ADMIN_WHATSAPP_NUMBER = '971552120814';

export const SITE_NAME = 'Habesha UAE Hub';

/**
 * Your live website address, with no slash at the end.
 * Change this once the site is online (for example after Cloudflare Pages gives
 * you an address). Google, link previews and the sitemap all use it.
 */
export const SITE_URL = 'https://habesha-uae-hub.pages.dev';

/**
 * LOUNGE (live chat). Leave as null to run the lounge in preview mode, where
 * messages stay on the phone that wrote them.
 * To make it live: create a free Firebase project (see LOUNGE-SETUP.md) and
 * paste its web config here, for example:
 *   export const FIREBASE_CONFIG = { apiKey: '…', authDomain: '…', projectId: '…', appId: '…' };
 */
export const FIREBASE_CONFIG: null | {
  apiKey: string;
  authDomain: string;
  projectId: string;
  appId: string;
  storageBucket?: string;
  messagingSenderId?: string;
} = null;

/** Google accounts allowed to delete any lounge message. Must match firestore.rules. */
export const LOUNGE_ADMIN_EMAILS: string[] = [];
