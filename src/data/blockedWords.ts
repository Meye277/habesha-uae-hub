/*
  Words the Lounge will not send.
  Add or remove words here (any language). Keep them lowercase.
  - LATIN: English, and Amharic/Tigrinya/Arabic typed in English letters.
    Matched as whole words, plus longer forms ("fuck" also catches "fucking").
  - SCRIPT: words in Ge'ez (ፊደል) or Arabic letters. Matched anywhere in the message.
  After changing this file, also update STRICT in firestore.rules if you want the
  server to block that word too (the website already blocks everything listed here).
*/

export const LATIN = [
  // English
  'fuck', 'fucker', 'fucking', 'motherfucker', 'shit', 'bullshit', 'bitch', 'bastard', 'asshole', 'arsehole',
  'dick', 'dickhead', 'pussy', 'cunt', 'whore', 'slut', 'nigger', 'nigga', 'faggot', 'fag', 'retard',
  'wanker', 'prick', 'twat', 'cock', 'cocksucker', 'porn', 'sex', 'nude', 'nudes',
  // Amharic / Tigrinya written in English letters
  'shermuta', 'shermutta', 'sharmuta', 'shermota', 'dikala', 'diqala', 'dkala', 'dedeb', 'agasess',
  // Arabic written in English letters
  'sharmouta', 'sharmoota', 'sharmota', 'kuss', 'kus', 'kosomak', 'koso5tak', 'ayre', 'ayreh', 'manyak',
  'manyook', 'gahba', 'qahba', 'kahba', 'ars', 'a7a',
];

export const SCRIPT = [
  // Amharic / Tigrinya
  'ሸርሙጣ', 'ሽርሙጣ', 'ሸርሙት', 'ዲቃላ', 'ድቃላ', 'ደደብ', 'አጋሰስ', 'ሴሰኛ', 'ቅጥ ያጣ',
  // Arabic
  'شرموطة', 'شرموطه', 'قحبة', 'قحبه', 'منيوك', 'عرص', 'كس امك', 'كسمك', 'زبي', 'خرا',
];

const LEET: Record<string, string> = { '0': 'o', '1': 'i', '3': 'e', '4': 'a', '5': 's', '7': 't', '@': 'a', $: 's', '!': 'i' };

/** lowercase, undo look-alike numbers, drop dots/stars inside words */
const base = (w: string) =>
  w
    .toLowerCase()
    .replace(/[013457@$!]/g, (c) => LEET[c] ?? c)
    .replace(/[^a-z]/g, '');
/** two spellings of each word: long letter runs squashed ("fuuuuck"), and every double squashed ("fuuck") */
const forms = (w: string) => {
  const b = base(w);
  return { a: b.replace(/(.)\1{2,}/g, '$1'), b: b.replace(/(.)\1+/g, '$1') };
};

// words with a real double letter ("nigger", "faggot") are only matched with their doubles,
// so ordinary words like "Niger" stay allowed
const LATIN_N = LATIN.map((w) => {
  const f = forms(w);
  return { a: f.a, b: f.a === f.b ? f.b : null };
});
/** so strong they are blocked even inside another word ("motherfucking", "fuckface") */
const STRONG = ['fuck', 'shermuta', 'sharmouta', 'sharmuta', 'nigger', 'faggot'];
const ENDINGS = ['', 's', 'es', 'y', 'ed', 'er', 'ers', 'ing', 'in', 'head', 'face', 'hole'];

const matchWord = (tok: string, w: string | null) =>
  !!w && tok.startsWith(w) && ENDINGS.includes(tok.slice(w.length)) && (tok.length === w.length || w.length >= 3);

/** returns true when the text contains a blocked word */
export function hasBlockedWord(text: string): boolean {
  const lower = text.toLowerCase();
  if (SCRIPT.some((w) => lower.includes(w))) return true;

  // "f u c k" / "f.u.c.k": join runs of single letters before checking
  const tokens = lower.split(/\s+/);
  const joined: string[] = [];
  let run = '';
  for (const t of tokens) {
    if (/^[a-z0-9@$!*.\-_]$/i.test(t)) run += t;
    else {
      if (run) joined.push(run);
      run = '';
      joined.push(t);
    }
  }
  if (run) joined.push(run);

  for (const tok of joined) {
    const f = forms(tok);
    if (!f.a) continue;
    if (STRONG.some((w) => f.a.includes(w) || (w === forms(w).b && f.b.includes(w)))) return true;
    // the word itself, or with a common ending: "shitty", "bitches", "dicks"
    if (LATIN_N.some((w) => matchWord(f.a, w.a) || matchWord(f.b, w.b))) return true;
  }
  return false;
}
