import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import { ADMIN_WHATSAPP_NUMBER, FIREBASE_CONFIG, LOUNGE_ADMIN_EMAILS } from '../config';
import type { Language } from '../i18n';
import { Scramble } from './fx';
import { hasBlockedWord } from '../data/blockedWords';

/*
  The Lounge: open chat rooms for the community.
  - Anyone can read. To write, people sign in with Google (free, and it keeps
    spammers and fake accounts down).
  - Every message has a Report button; 3 reports hide it. Admins can delete.
  - Without FIREBASE_CONFIG it runs in preview mode: messages stay on this phone.
*/

export interface Msg {
  id: string;
  text: string;
  name: string;
  uid: string;
  at: number;
  reports: number;
}
interface Me {
  uid: string;
  name: string;
  email?: string;
}

const ROOMS = [
  { id: 'general', en: 'Everyone', am: 'ሁሉም' },
  { id: 'jobs', en: 'Jobs & rooms', am: 'ስራ እና ቤት' },
  { id: 'food', en: 'Food & coffee', am: 'ምግብ እና ቡና' },
  { id: 'sharjah', en: 'Sharjah', am: 'ሻርጃ' },
  { id: 'dubai', en: 'Dubai', am: 'ዱባይ' },
  { id: 'abudhabi', en: 'Abu Dhabi', am: 'አቡ ዳቢ' },
] as const;
type RoomId = (typeof ROOMS)[number]['id'];

const HIDE_AFTER_REPORTS = 3;
const MAX_LEN = 500;
const LIVE = FIREBASE_CONFIG !== null;

/* ------------------------------------------------------------------ */
/* Backend: Firebase when configured, this phone's storage otherwise    */
/* ------------------------------------------------------------------ */
interface Backend {
  watchUser(cb: (me: Me | null) => void): () => void;
  signIn(name?: string): Promise<void>;
  signOut(): Promise<void>;
  watch(room: RoomId, cb: (m: Msg[]) => void): () => void;
  send(room: RoomId, me: Me, text: string): Promise<void>;
  report(room: RoomId, id: string): Promise<void>;
  remove(room: RoomId, id: string): Promise<void>;
}

function localBackend(): Backend {
  const key = (r: RoomId) => `habesha_lounge_${r}`;
  const read = (r: RoomId): Msg[] => {
    try {
      return JSON.parse(localStorage.getItem(key(r)) || '[]');
    } catch {
      return [];
    }
  };
  const subs = new Map<RoomId, Set<(m: Msg[]) => void>>();
  const emit = (r: RoomId) => subs.get(r)?.forEach((cb) => cb(read(r)));
  const write = (r: RoomId, m: Msg[]) => {
    localStorage.setItem(key(r), JSON.stringify(m.slice(-150)));
    emit(r);
  };
  let userCbs: ((me: Me | null) => void)[] = [];
  const me = (): Me | null => {
    const n = localStorage.getItem('habesha_lounge_name');
    return n ? { uid: 'this-phone', name: n } : null;
  };
  return {
    watchUser(cb) {
      userCbs.push(cb);
      cb(me());
      return () => (userCbs = userCbs.filter((x) => x !== cb));
    },
    async signIn(name) {
      if (name) localStorage.setItem('habesha_lounge_name', name.slice(0, 40));
      userCbs.forEach((cb) => cb(me()));
    },
    async signOut() {
      localStorage.removeItem('habesha_lounge_name');
      userCbs.forEach((cb) => cb(null));
    },
    watch(r, cb) {
      if (!subs.has(r)) subs.set(r, new Set());
      subs.get(r)!.add(cb);
      cb(read(r));
      return () => subs.get(r)!.delete(cb);
    },
    async send(r, u, text) {
      write(r, [...read(r), { id: `${Date.now()}`, text, name: u.name, uid: u.uid, at: Date.now(), reports: 0 }]);
    },
    async report(r, id) {
      write(r, read(r).map((m) => (m.id === id ? { ...m, reports: m.reports + 1 } : m)));
    },
    async remove(r, id) {
      write(r, read(r).filter((m) => m.id !== id));
    },
  };
}

async function firebaseBackend(): Promise<Backend> {
  const [{ initializeApp }, auth, fs] = await Promise.all([import('firebase/app'), import('firebase/auth'), import('firebase/firestore')]);
  const app = initializeApp(FIREBASE_CONFIG!);
  const a = auth.getAuth(app);
  const db = fs.getFirestore(app);
  const col = (r: RoomId) => fs.collection(db, 'rooms', r, 'messages');
  return {
    watchUser(cb) {
      return auth.onAuthStateChanged(a, (u) => cb(u ? { uid: u.uid, name: u.displayName || 'Guest', email: u.email ?? undefined } : null));
    },
    async signIn() {
      await auth.signInWithPopup(a, new auth.GoogleAuthProvider());
    },
    async signOut() {
      await auth.signOut(a);
    },
    watch(r, cb) {
      const q = fs.query(col(r), fs.orderBy('at', 'asc'), fs.limitToLast(60));
      return fs.onSnapshot(q, (snap) =>
        cb(
          snap.docs.map((d) => {
            const v = d.data();
            return { id: d.id, text: v.text, name: v.name, uid: v.uid, reports: v.reports ?? 0, at: v.at?.toMillis?.() ?? Date.now() };
          })
        )
      );
    },
    async send(r, u, text) {
      await fs.addDoc(col(r), { text, name: u.name.slice(0, 40), uid: u.uid, at: fs.serverTimestamp(), reports: 0 });
    },
    async report(r, id) {
      await fs.updateDoc(fs.doc(db, 'rooms', r, 'messages', id), { reports: fs.increment(1) });
    },
    async remove(r, id) {
      await fs.deleteDoc(fs.doc(db, 'rooms', r, 'messages', id));
    },
  };
}

/* ------------------------------------------------------------------ */
/* Page                                                                 */
/* ------------------------------------------------------------------ */
const T = {
  en: {
    title: 'Lounge',
    sub: 'Talk with Habesha people across the UAE. Ask for a good barber, find a room, share where the best tibs is.',
    preview: 'Preview mode: messages stay on this phone until the lounge is switched on.',
    join: 'Sign in with Google to talk',
    joinPreview: 'Pick a name to talk',
    namePh: 'Your name',
    go: 'Join',
    say: 'Write a message…',
    send: 'Send',
    report: 'Report',
    reported: 'Reported',
    del: 'Delete',
    out: 'Sign out',
    empty: 'No messages here yet. Say selam.',
    rules: 'Be respectful. No swearing, no selling visas, no money transfers, no personal phone numbers of other people. Reported messages are hidden.',
    wait: 'Wait a moment before sending again.',
    blocked: 'This message has a word that isn’t allowed in the Lounge. Please change it.',
    error: 'Could not send. Check your connection.',
    help: 'Report a problem',
  },
  am: {
    title: 'ላውንጅ',
    sub: 'በዩኤኢ ካሉ ሀበሻዎች ጋር ይወያዩ። ጥሩ ፀጉር ቤት ይጠይቁ፣ ቤት ይፈልጉ፣ ምርጥ ጥብስ የት እንዳለ ያጋሩ።',
    preview: 'የሙከራ ሁኔታ፦ ላውንጁ እስኪከፈት ድረስ መልዕክቶች በዚህ ስልክ ላይ ብቻ ይቀራሉ።',
    join: 'ለመጻፍ በGoogle ይግቡ',
    joinPreview: 'ለመጻፍ ስም ይምረጡ',
    namePh: 'ስምዎ',
    go: 'ግባ',
    say: 'መልዕክት ይጻፉ…',
    send: 'ላክ',
    report: 'ሪፖርት',
    reported: 'ሪፖርት ተደርጓል',
    del: 'አጥፋ',
    out: 'ውጣ',
    empty: 'እስካሁን መልዕክት የለም። ሰላም ይበሉ።',
    rules: 'ሰውን ያክብሩ። ስድብ፣ ቪዛ መሸጥ፣ የገንዘብ ዝውውር እና የሌሎች ሰዎችን ስልክ ቁጥር ማጋራት አይፈቀድም። ሪፖርት የተደረጉ መልዕክቶች ይደበቃሉ።',
    wait: 'እንደገና ከመላክዎ በፊት ትንሽ ይጠብቁ።',
    blocked: 'ይህ መልዕክት በላውንጁ ያልተፈቀደ ቃል አለው። እባክዎ ይቀይሩት።',
    error: 'መላክ አልተቻለም። ኢንተርኔትዎን ያረጋግጡ።',
    help: 'ችግር ሪፖርት ያድርጉ',
  },
};

const hue = (s: string) => {
  let h = 0;
  for (const c of s) h = (h * 31 + c.charCodeAt(0)) % 360;
  return h;
};
const time = (ms: number) => new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Dubai' }).format(ms);

export function LoungePage({ lang }: { lang: Language }) {
  const t = T[lang];
  const [be, setBe] = useState<Backend | null>(LIVE ? null : localBackend());
  const [room, setRoom] = useState<RoomId>('general');
  const [msgs, setMsgs] = useState<Msg[]>([]);
  const [me, setMe] = useState<Me | null>(null);
  const [text, setText] = useState('');
  const [name, setName] = useState('');
  const [note, setNote] = useState('');
  const [reportedIds, setReportedIds] = useState<Set<string>>(() => new Set());
  const listRef = useRef<HTMLDivElement>(null);
  const lastSend = useRef(0);
  const atBottom = useRef(true);
  const isAdmin = !!me?.email && LOUNGE_ADMIN_EMAILS.includes(me.email);

  useEffect(() => {
    if (LIVE) firebaseBackend().then(setBe).catch(() => setNote(t.error));
  }, [t.error]);
  useEffect(() => (be ? be.watchUser(setMe) : undefined), [be]);
  useEffect(() => (be ? be.watch(room, setMsgs) : undefined), [be, room]);

  // keep the newest message in view, unless the person scrolled up to read
  useEffect(() => {
    const el = listRef.current;
    if (el && atBottom.current) el.scrollTop = el.scrollHeight;
  }, [msgs]);

  const visible = useMemo(() => msgs.filter((m) => m.reports < HIDE_AFTER_REPORTS), [msgs]);

  const send = async (e: FormEvent) => {
    e.preventDefault();
    const v = text.trim().slice(0, MAX_LEN);
    if (!v || !be || !me) return;
    if (hasBlockedWord(v)) {
      setNote(t.blocked);
      return;
    }
    if (Date.now() - lastSend.current < 4000) {
      setNote(t.wait);
      return;
    }
    lastSend.current = Date.now();
    setText('');
    setNote('');
    atBottom.current = true;
    try {
      await be.send(room, me, v);
    } catch {
      setNote(t.error);
      setText(v);
    }
  };

  return (
    <div className="h-[100svh] flex flex-col pt-[68px] sm:pt-[84px] px-4 sm:px-8 pb-[calc(76px+env(safe-area-inset-bottom))] sm:pb-[92px]">
      <div className="flex items-end justify-between gap-4 shrink-0">
        <div className="min-w-0">
          <h1>
            <Scramble text={t.title} run className="fx-display block text-[clamp(44px,8vw,120px)]" />
          </h1>
          <p className="mt-2 text-[14px] sm:text-[15px] text-[var(--mute)] max-w-[52ch] line-clamp-2 sm:line-clamp-none">{t.sub}</p>
        </div>
        <span className="flex items-center gap-2 fx-hud shrink-0">
          <span className="fx-dot fx-blink" style={{ background: LIVE ? 'var(--honey)' : 'var(--mute)' }} />
          {LIVE ? (lang === 'am' ? 'ቀጥታ' : 'Live') : lang === 'am' ? 'ሙከራ' : 'Preview'}
        </span>
      </div>

      {/* rooms */}
      <div className="mt-4 shrink-0 -mx-4 px-4 sm:mx-0 sm:px-0 flex gap-2 overflow-x-auto no-scrollbar">
        {ROOMS.map((r) => (
          <button
            key={r.id}
            type="button"
            onClick={() => {
              atBottom.current = true;
              setRoom(r.id);
            }}
            aria-pressed={room === r.id}
            className={`shrink-0 rounded-full px-4 py-2 text-[14px] font-medium cursor-pointer transition-colors ${
              room === r.id ? 'bg-[var(--ink)] text-[var(--bg)]' : 'border border-[var(--line)] text-[var(--ink)]/80 hover:border-[var(--accent)]'
            }`}
          >
            {r[lang]}
          </button>
        ))}
      </div>

      {/* chat window */}
      <section className="mt-3 flex-1 min-h-0 rounded-3xl border border-[var(--line)] bg-[var(--bg2)] overflow-hidden flex flex-col" aria-label={t.title}>
        {!LIVE && <p className="px-4 py-2 text-[12px] leading-snug text-[var(--honey)] bg-[var(--honey)]/10 shrink-0">{t.preview}</p>}
        <div
          ref={listRef}
          data-lenis-prevent
          onScroll={(e) => {
            const el = e.currentTarget;
            atBottom.current = el.scrollHeight - el.scrollTop - el.clientHeight < 80;
          }}
          className="flex-1 overflow-y-auto overscroll-contain px-3 sm:px-5 py-4 space-y-3"
          aria-live="polite"
        >
          {visible.length === 0 && <p className="h-full flex items-center justify-center text-[14px] text-[var(--mute)]">{t.empty}</p>}
          {visible.map((m, i) => {
            const mine = me?.uid === m.uid;
            const grouped = i > 0 && visible[i - 1].uid === m.uid && m.at - visible[i - 1].at < 5 * 60 * 1000;
            return (
              <div key={m.id} className={`group flex gap-2.5 fx-in ${mine ? 'flex-row-reverse' : ''}`} style={{ ['--i' as string]: 0 }}>
                <span
                  aria-hidden="true"
                  className={`w-8 h-8 rounded-full shrink-0 flex items-center justify-center text-[13px] font-medium text-white ${grouped ? 'invisible' : ''}`}
                  style={{ background: `hsl(${hue(m.uid)} 45% 38%)` }}
                >
                  {m.name.trim()[0]?.toUpperCase() ?? '?'}
                </span>
                <div className={`max-w-[80%] ${mine ? 'items-end text-right' : ''} flex flex-col`}>
                  {!grouped && (
                    <span className="text-[12px] text-[var(--mute)] mb-1">
                      {mine ? (lang === 'am' ? 'እርስዎ' : 'You') : m.name} · {time(m.at)}
                    </span>
                  )}
                  <p
                    className={`inline-block text-left whitespace-pre-wrap break-words rounded-2xl px-3.5 py-2 text-[15px] leading-snug ${
                      mine ? 'bg-[var(--accent)] text-white rounded-tr-md' : 'bg-white/[.07] text-[var(--ink)] rounded-tl-md'
                    }`}
                  >
                    {m.text}
                  </p>
                  <span className={`mt-1 flex gap-3 text-[11px] text-[var(--faint)] ${mine ? 'justify-end' : ''}`}>
                    {!mine && me && (
                      <button
                        type="button"
                        disabled={reportedIds.has(m.id)}
                        onClick={() => {
                          be?.report(room, m.id);
                          setReportedIds((s) => new Set(s).add(m.id));
                        }}
                        className="cursor-pointer hover:text-[var(--accent)] disabled:cursor-default"
                      >
                        {reportedIds.has(m.id) ? t.reported : t.report}
                      </button>
                    )}
                    {(mine || isAdmin) && (
                      <button type="button" onClick={() => be?.remove(room, m.id)} className="cursor-pointer hover:text-[var(--accent)]">
                        {t.del}
                      </button>
                    )}
                  </span>
                </div>
              </div>
            );
          })}
        </div>

        {/* composer */}
        <div className="border-t border-[var(--line)] p-2.5 sm:p-3 shrink-0">
          {me ? (
            <form onSubmit={send} className="flex items-end gap-2">
              <textarea
                value={text}
                onChange={(e) => {
                  const v = e.target.value.slice(0, MAX_LEN);
                  setText(v);
                  setNote(hasBlockedWord(v) ? t.blocked : '');
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !e.shiftKey && window.matchMedia('(hover: hover)').matches) {
                    e.preventDefault();
                    send(e);
                  }
                }}
                rows={1}
                placeholder={t.say}
                aria-label={t.say}
                className="flex-1 resize-none max-h-32 bg-white/[.05] border border-[var(--line)] focus:border-[var(--accent)] rounded-2xl px-4 py-2.5 text-[16px] outline-none placeholder:text-[var(--faint)]"
              />
              <button type="submit" disabled={!text.trim()} className="shrink-0 h-[46px] rounded-full bg-[var(--accent)] text-white px-5 text-[14px] font-medium cursor-pointer disabled:opacity-40">
                {t.send}
              </button>
            </form>
          ) : LIVE ? (
            <button type="button" onClick={() => be?.signIn().catch(() => setNote(t.error))} className="w-full h-[46px] rounded-full bg-[var(--ink)] text-[var(--bg)] text-[14px] font-medium cursor-pointer">
              {t.join}
            </button>
          ) : (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (name.trim()) be?.signIn(name.trim());
              }}
              className="flex gap-2"
            >
              <input value={name} onChange={(e) => setName(e.target.value)} placeholder={t.namePh} aria-label={t.joinPreview} maxLength={40} className="flex-1 min-w-0 bg-white/[.05] border border-[var(--line)] focus:border-[var(--accent)] rounded-full px-4 h-[46px] text-[16px] outline-none placeholder:text-[var(--faint)]" />
              <button type="submit" className="shrink-0 h-[46px] rounded-full bg-[var(--ink)] text-[var(--bg)] px-5 text-[14px] font-medium cursor-pointer">
                {t.go}
              </button>
            </form>
          )}
          {note && <p className="mt-2 px-2 text-[12px] text-[var(--accent)]">{note}</p>}
        </div>
      </section>

      <div className="mt-2 shrink-0 flex items-start justify-between gap-4 text-[11px] sm:text-[12px] text-[var(--mute)]">
        <p className="max-w-[60ch] line-clamp-2 sm:line-clamp-none">{t.rules}</p>
        <div className="flex gap-4 shrink-0">
          {me && (
            <button type="button" onClick={() => be?.signOut()} className="fx-link cursor-pointer">
              {t.out} ({me.name})
            </button>
          )}
          <a href={`https://wa.me/${ADMIN_WHATSAPP_NUMBER}?text=${encodeURIComponent('Lounge report: ')}`} target="_blank" rel="noopener noreferrer" className="fx-link">
            {t.help}
          </a>
        </div>
      </div>
    </div>
  );
}
