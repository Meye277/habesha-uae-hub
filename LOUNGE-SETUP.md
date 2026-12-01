# Switching on the Lounge (free)

The Lounge runs in preview mode until it is connected to Firebase, Google's free
database. Firebase's free plan covers tens of thousands of messages a day.

1. Go to https://console.firebase.google.com and sign in with your Google account.
2. "Create a project", name it `habesha-uae-hub`. You can turn Google Analytics off.
3. In the project: **Build → Authentication → Get started → Google → Enable → Save.**
4. Authentication → **Settings → Authorized domains → Add domain**:
   `habesha-uae-hub.pages.dev` (your live site address).
5. **Build → Firestore Database → Create database** → pick a location near the UAE
   (for example `me-central1` or `europe-west1`) → start in production mode.
6. Firestore → **Rules**: paste everything from `firestore.rules`, put your own Gmail
   address in `isAdmin()`, then **Publish**.
7. Project overview → **</> (Web app)** → register the app → copy the `firebaseConfig`.
8. Open `src/config.ts`:
   - paste the config into `FIREBASE_CONFIG`
   - put your Gmail address in `LOUNGE_ADMIN_EMAILS`
9. Upload the changed `src/config.ts` to GitHub. The live site updates by itself.

Signed in as the admin email, you see "Delete" on every message.

## Blocked words

- The list lives in `src/data/blockedWords.ts`. Add words in any language
  (English letters, Ge'ez, or Arabic) and upload the file to GitHub.
- `firestore.rules` has a shorter list the server also refuses, so nobody can
  get around the website. If you add a very bad word, add it there too and
  publish the rules again in Firebase.
