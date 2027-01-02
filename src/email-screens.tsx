/*
 * Email on screen (0.933; the public launch, 3a, 4a, 5a and 6a): signing in
 * with a six-digit code, a teacher opening a space, and an account's own
 * address. None of it shows on a site that cannot send email.
 *
 * And the sign-in page itself (0.941), in the homepage's look: the frame
 * every screen before the app stands in, and its first screen.
 */
import { homepageHref } from "./front-door.ts";
import { useEffect, useId, useRef, useState } from "react";
import type { ReactNode } from "react";
import * as API from "./courses-api.ts";
import { BrandMark, Button, CheckList, Field, Help, Icon, Lede, Notice } from "./shared.tsx";
import { keptCard, likelyLang, placeFirstCard, suits } from "./first-card.ts";
import { LANGUAGES } from "./languages.ts";
import type { LangId, User } from "./types.ts";

export interface Doors {
  email: boolean;
  signup: boolean;
  /** Whether the site has answered. */
  known: boolean;
  /** Answered, or it could not be asked: no use waiting any longer. */
  settled: boolean;
}

/** Which ways in this site offers; neither until it has answered. */
export function useDoors(): Doors {
  const [doors, setDoors] = useState<Doors>({ email: false, signup: false, known: false, settled: false });
  useEffect(() => {
    let live = true;
    API.doors().then((r) => live && setDoors({ email: !!r.email, signup: !!r.signup, known: true, settled: true }), () => live && setDoors((d) => ({ ...d, settled: true })));
    /* A slow answer is not waited for: the key needs none of this. */
    const late = setTimeout(() => live && setDoors((d) => ({ ...d, settled: true })), 2500);
    return () => {
      live = false;
      clearTimeout(late);
    };
  }, []);
  return doors;
}

/** One go at something, with its button's busy state and what went wrong. */
function useGo() {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const go = async (what: () => Promise<void>) => {
    setBusy(true);
    setError("");
    try {
      await what();
    } catch (e) {
      setError(API.explain(e));
    } finally {
      setBusy(false);
    }
  };
  return { busy, error, setError, go };
}

function EmailBox({ value, onChange, autoFocus, id }: { value: string; onChange: (v: string) => void; autoFocus?: boolean; id?: string }) {
  return (
    <input
      id={id}
      className="at-input"
      type="email"
      inputMode="email"
      autoComplete="email"
      autoCapitalize="none"
      spellCheck={false}
      placeholder="sara@example.com"
      aria-label="Email"
      value={value}
      autoFocus={autoFocus}
      onChange={(e) => onChange(e.target.value)}
    />
  );
}

/**
 * The code that was sent, typed in. Filled by the phone itself where it
 * offers to, and sent as soon as it has six digits.
 */
function CodeEntry({ email, onCode, onAgain, action }: {
  email: string;
  onCode: (code: string) => Promise<void>;
  onAgain: () => Promise<void>;
  action: string;
}) {
  const [code, setCode] = useState("");
  const [again, setAgain] = useState(false);
  const { busy, error, setError, go } = useGo();
  const send = (c: string) => go(() => onCode(c));
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        if (code.length === 6 && !busy) void send(code);
      }}
    >
      <Help>We sent a six-digit code to {email}. It can take a minute, and may be in your spam folder.</Help>
      <input
        className="at-input at-mt3"
        inputMode="numeric"
        autoComplete="one-time-code"
        aria-label="Six-digit code"
        placeholder="123456"
        value={code}
        onChange={(e) => {
          const c = e.target.value.replace(/\D+/g, "").slice(0, 6);
          setCode(c);
          setError("");
          if (c.length === 6 && c !== code && !busy) void send(c);
        }}
      />
      <Notice kind="error">{error}</Notice>
      {again && !error ? <Notice kind="ok">Sent again.</Notice> : null}
      <Button variant="primary" wide className="at-mt4" type="submit" disabled={code.length !== 6 || busy}>
        {busy ? "Checking…" : action}
      </Button>
      <Button variant="ghost" wide className="at-mt3 ob-link" disabled={busy}
        onClick={() => go(async () => {
          setAgain(false);
          await onAgain();
          setCode("");
          setAgain(true);
        })}
      >
        Send another code
      </Button>
    </form>
  );
}

/** The way back from a screen that follows the sign-in page. */
export function BackLink({ onClick }: { onClick: () => void }) {
  return <Button variant="ghost" wide className="ob-link" onClick={onClick}>Back</Button>;
}

/**
 * What every screen before the app stands in (0.941): the homepage's dark
 * green and loops, with the name, and a plain sheet for what is asked. On a
 * wide window the two are side by side. At a space's own address the name
 * and logo are the space's (5a).
 */
export function SignInFrame({ org, children }: { org?: { name: string; logoData: string }; children: ReactNode }) {
  return (
    <div className="ob ob-site">
      <div className="ob-top">
        <img className="ob-loops" src="/logo-loops.svg" alt="" />
        {org ? (
          <div className="ob-brand ob-ofspace">
            {org.logoData ? <img className="ob-mark" src={org.logoData} alt="" /> : <BrandMark size={42} className="ob-mark" />}
            <span>{org.name}</span>
          </div>
        ) : (
          <a className="ob-brand" href={homepageHref(window.location)}>
            <BrandMark size={42} className="ob-mark" />
            <span>ManyTongues</span>
          </a>
        )}
        <div className="ob-say" aria-hidden={org ? true : undefined}>
          {org ? <p className="ob-big">{org.name}</p> : (
            <>
              <p className="ob-big">Teach your language.<br />Your material.<br />Your way.</p>
              <p>The practice app where your students learn what you teach, between lessons.</p>
            </>
          )}
        </div>
      </div>
      <main className="ob-sheet">
        <div className="ob-form">{children}</div>
        <footer className="ob-foot">
          {org ? <p>Made with ManyTongues</p> : null}
          <a href="/help">Help</a>
          <a href="/privacy">Privacy</a>
          <a href="/terms">Terms</a>
        </footer>
      </main>
    </div>
  );
}

/** One way in for somebody new: what they have, and who it is for. */
function NewRow({ title, note, onClick }: { title: string; note: string; onClick: () => void }) {
  return (
    <button type="button" className="ob-row" onClick={onClick}>
      <span><b>{title}</b><small>{note}</small></span>
      <Icon name="chevronRight" size={22} />
    </button>
  );
}

/**
 * The first screen (0.941): signing in comes first, by email where the site
 * can send one, with the key behind a second button (2b); then the answer
 * for somebody who can't (4a), and the two ways in for somebody new (3a).
 */
export function SignInPage({ doors, withKey, onWithKey, onKey, keyForm, error, notices, onJoin, onTeach }: {
  doors: Doors;
  withKey: boolean;
  onWithKey: (v: boolean) => void;
  onKey: (key: string) => Promise<void>;
  /** The key's box and button: its form is Onboarding's, which checks it. */
  keyForm: ReactNode;
  error: string;
  notices: ReactNode;
  onJoin: (() => void) | null;
  onTeach: (() => void) | null;
}) {
  const [email, setEmail] = useState("");
  const [ticket, setTicket] = useState("");
  const [stuck, setStuck] = useState(false);
  const form = useRef<HTMLFormElement>(null);
  const stuckId = useId();
  const go = useGo();
  const ask = async () => setTicket((await API.emailCode(email)).ticket);
  const byKey = withKey || !doors.email;
  if (ticket && !byKey) {
    return (
      <>
        <h1>Check your email</h1>
        <CodeEntry email={email} action="Sign in" onAgain={ask}
          onCode={async (code) => onKey((await API.emailSignIn(email, ticket, code)).key)} />
        <Notice kind="error">{error}</Notice>
        <BackLink onClick={() => setTicket("")} />
      </>
    );
  }
  return (
    <>
      <h1>Sign in</h1>
      {notices}
      {!doors.settled && !withKey ? <div className="ob-wait" aria-busy="true" /> : byKey ? keyForm : (
        <form
          ref={form}
          noValidate
          onSubmit={(e) => {
            e.preventDefault();
            if (go.busy) return;
            if (email.trim()) void go.go(ask);
            else form.current?.querySelector("input")?.focus();
          }}
        >
          <label className="at-label" htmlFor="signin-email">Your email</label>
          <EmailBox id="signin-email" value={email} onChange={(v) => { setEmail(v); go.setError(""); }} />
          <Notice kind="error">{go.error || error}</Notice>
          <Button variant="primary" wide className="at-mt4" type="submit" disabled={go.busy}>
            {go.busy ? "Sending…" : "Email me a code"}
          </Button>
        </form>
      )}
      {doors.email ? (
        <Button variant="ghost" wide className="at-mt3" onClick={() => onWithKey(!withKey)}>
          {withKey ? "Use my email" : "Use my sign-in key"}
        </Button>
      ) : null}
      <button type="button" className="ob-link ob-stuck" aria-expanded={stuck} aria-controls={stuckId} onClick={() => setStuck(!stuck)}>
        Can't sign in?
      </button>
      <div id={stuckId} className="ob-answer" hidden={!stuck}>
        <p><b>Students:</b> ask your teacher or your school for a new sign-in link.</p>
        <p><b>Teachers:</b> {doors.email ? "use the email on your account, or ask your space's admin for a new key." : "ask your space's admin for a new key."}</p>
        <p>Still stuck? <a href="mailto:ManyTongues@proton.me">ManyTongues@proton.me</a></p>
      </div>
      {onJoin || (onTeach && doors.signup) ? (
        <section className="ob-new">
          <h2>New here?</h2>
          {onJoin ? <NewRow title="I have a code" note="From your teacher or your school" onClick={onJoin} /> : null}
          {onTeach && doors.signup ? <NewRow title="I teach a language" note="Open your own space" onClick={onTeach} /> : null}
        </section>
      ) : null}
    </>
  );
}

/** A teacher opening a space: three things asked, then the code, which can wait. */
export function TeacherSignUp({ doors, onKey, onBack }: { doors: Doors; onKey: (key: string) => Promise<void>; onBack: () => void }) {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [card] = useState(keptCard);
  const [lang, setLang] = useState<LangId | "">(() => likelyLang(window.location.search, card));
  const [agreed, setAgreed] = useState(false);
  const [made, setMade] = useState<{ key: string; ticket: string } | null>(null);
  const { busy, error, go } = useGo();
  if (!doors.signup) {
    /* Come straight from the homepage (0.939), before the site has
       answered, or while it is not taking new teachers yet. */
    return (
      <>
        <h1>Open your own space</h1>
        {doors.known ? (
          <Lede>
            New spaces aren't open yet. Write to <a className="at-linkbtn" href="mailto:ManyTongues@proton.me?subject=I'd%20like%20to%20teach%20with%20ManyTongues">ManyTongues@proton.me</a> and
            you'll hear when they are.
          </Lede>
        ) : <Lede>One moment…</Lede>}
        <BackLink onClick={onBack} />
      </>
    );
  }
  if (made) {
    return (
      <>
        <h1>Confirm your email</h1>
        <CodeEntry email={email} action="Confirm"
          onAgain={async () => {
            const r = await API.setEmail(email, made.key);
            setMade({ ...made, ticket: r.ticket });
          }}
          onCode={async (code) => {
            await API.confirmEmail(email, made.ticket, code, made.key);
            await onKey(made.key);
          }} />
        <Button variant="ghost" wide className="at-mt3" onClick={() => void onKey(made.key)}>Do this later</Button>
        <Help>You can make cards straight away. Students can join once your email is confirmed.</Help>
      </>
    );
  }
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        if (!name.trim() || !email.trim() || !lang || !agreed || busy) return;
        void go(async () => {
          const L = LANGUAGES[lang];
          const r = await API.signUpSpace({
            displayName: name.trim(), email, language: lang, agreed,
            spaceName: `${name.trim()}'s ${L.name}`, courseTitle: L.name,
          });
          if (suits(card, lang)) await placeFirstCard(card, lang, r.key);
          setMade({ key: r.key, ticket: r.ticket });
        });
      }}
    >
      <h1>Open your own space</h1>
      <Lede>For teachers. Your students join it with a link from you.</Lede>
      {lang && suits(card, lang) ? <Notice kind="ok">Your card will be waiting: {card.word}, “{card.mean}”.</Notice> : null}
      <Field label="Your name" lede="Your students see this.">
        <input className="at-input" autoComplete="name" placeholder="Sara" aria-label="Your name" value={name} autoFocus
          onChange={(e) => setName(e.target.value)} />
      </Field>
      <Field label="Email" lede="You sign in with it. Students don't see it.">
        <EmailBox value={email} onChange={setEmail} />
      </Field>
      <Field label="What do you teach?" htmlFor="signup-lang"
        hint={lang && LANGUAGES[lang].basicOnly ? "Words, phrases and plain sentences, for now." : undefined}
      >
        <select id="signup-lang" className="at-input" value={lang} onChange={(e) => setLang(e.target.value as LangId)}>
          <option value="" disabled>Choose a language</option>
          {Object.values(LANGUAGES).sort((a, b) => a.name.localeCompare(b.name)).map((L) => <option key={L.id} value={L.id}>{L.name}</option>)}
        </select>
      </Field>
      <div className="at-mt3">
        <CheckList options={[{ id: "terms", title: "I'm 16 or older, and I agree to the terms." }]}
          chosen={agreed ? ["terms"] : []} onToggle={(_id, was) => setAgreed(!was)} />
        <Help>Read the <a className="at-linkbtn" href="/terms" target="_blank" rel="noreferrer">terms</a> and <a className="at-linkbtn" href="/privacy" target="_blank" rel="noreferrer">how your information is used</a>.</Help>
      </div>
      <Notice kind="error">{error}</Notice>
      <Button variant="primary" wide className="at-mt4" type="submit" disabled={!name.trim() || !email.trim() || !lang || !agreed || busy}>
        {busy ? "Opening…" : "Start teaching"}
      </Button>
      <BackLink onClick={onBack} />
    </form>
  );
}

/* The account as the server has it now, kept, and the app started again on
   it: what the email changed is read all over the app. */
async function startAgain() {
  const key = API.currentAccountKey();
  const r = await API.whoAmI(key, API.lastSpace());
  API.saveAccount({ ...r.user, key });
  window.location.reload();
}

/**
 * An account's own address: written, confirmed, changed or removed. In
 * Your account, and in place of the invitation link while a space waits
 * for it (`confirm`).
 */
export function OwnEmail({ me, confirm = false }: { me: User; confirm?: boolean }) {
  const doors = useDoors();
  const waiting = !!me.email && !me.emailOk;
  const [email, setEmail] = useState(waiting ? me.email || "" : "");
  const [ticket, setTicket] = useState("");
  const [open, setOpen] = useState(waiting);
  /* A confirmed email is left only with a code sent to it (0.958; 30a). */
  const [leaving, setLeaving] = useState<"" | "change" | "remove">("");
  const [oldTicket, setOldTicket] = useState("");
  const { busy, error, go } = useGo();
  if (!doors.email) return null;
  /* A pass that has run out meanwhile: back to the old address's code. */
  const passed = async <T,>(what: () => Promise<T>): Promise<T | null> => {
    try {
      return await what();
    } catch (e) {
      if (!(e instanceof Error) || e.message !== "old-email-first") throw e;
      await askOld();
      setTicket("");
      setLeaving("change");
      return null;
    }
  };
  const ask = async () => {
    const r = await passed(() => API.setEmail(email));
    if (r) setTicket(r.ticket);
  };
  const askOld = async () => setOldTicket((await API.askOldEmail()).ticket);
  const remove = async () => {
    await API.removeEmail();
    await startAgain();
  };
  const leave = (how: "change" | "remove") => go(async () => {
    if (me.emailOk && !me.emailFree) {
      await askOld();
      setLeaving(how);
    } else if (how === "remove") await remove();
    else setOpen(true);
  });
  const inner = leaving ? (
    <>
      <p className="at-label">First, your current email</p>
      <CodeEntry key="old" email={me.email || ""} action={leaving === "remove" ? "Remove my email" : "Next"} onAgain={askOld}
        onCode={async (code) => {
          await API.oldEmailSaid(oldTicket, code);
          if (leaving === "remove") await remove();
          setLeaving("");
          setOpen(true);
        }} />
      <Button variant="ghost" wide className="at-mt3 ob-link" onClick={() => setLeaving("")}>Cancel</Button>
      <Help>Can't read that address any more? Write to <a href="mailto:ManyTongues@proton.me">ManyTongues@proton.me</a>.</Help>
    </>
  ) : ticket ? (
    <CodeEntry key="new" email={email} action="Confirm" onAgain={ask}
      onCode={async (code) => {
        if (await passed(() => API.confirmEmail(email, ticket, code))) await startAgain();
      }} />
  ) : open ? (
    <>
      {me.emailOk ? <p className="at-label">Your new email</p> : null}
      <div className={confirm ? "at-mt3" : ""}><EmailBox value={email} onChange={setEmail} /></div>
      <Notice kind="error">{error}</Notice>
      <div className="at-row at-mt3">
        <Button variant="primary" size="sm" disabled={!email.trim() || busy} onClick={() => go(ask)}>
          {busy ? "Sending…" : "Send me a code"}
        </Button>
        {waiting ? null : <Button variant="ghost" size="sm" onClick={() => setOpen(false)}>Cancel</Button>}
      </div>
    </>
  ) : (
    <>
      {me.email ? <p className="at-handle">{me.email}</p> : null}
      <Notice kind="error">{error}</Notice>
      <div className="at-row at-mt3">
        <Button variant="ghost" size="sm" disabled={busy} onClick={() => leave("change")}>{me.email ? "Change it" : "Add my email"}</Button>
        {me.email && !me.byEmail ? (
          <Button variant="ghost" size="sm" disabled={busy}
            onClick={() => leave("remove")}
          >
            Remove it
          </Button>
        ) : null}
      </div>
    </>
  );
  if (confirm) {
    return (
      <>
        <Help>Confirm your email to invite students. We'll send you a code.</Help>
        {inner}
      </>
    );
  }
  return (
    <Field label="Email"
      lede={waiting ? "Not confirmed yet." : me.email ? "You can sign in with it. Teachers and classmates don't see it." : "Add it to sign in without your key. Teachers and classmates don't see it."}
    >
      {inner}
    </Field>
  );
}

/* Said already in this sitting: the account kept on the device learns it at
   the next launch. */
const agreedIn = new Set<string>();

/**
 * What a teacher who opened a space does before inviting anyone (5a, 10a):
 * confirms their email, and says they have permission for students under
 * 16. Wrapped around every link and code that lets somebody in; anywhere
 * else it shows what it holds and nothing of its own.
 */
export function BeforeInviting({ children }: { children: ReactNode }) {
  const me = API.loadAccount();
  const here = API.currentOrg();
  const space = me && ((me.orgs || []).find((o) => o.id === here) || (typeof me.org === "object" && me.org.id === here ? me.org : null)) as API.OrgCard | null;
  const [, setAgreed] = useState(false);
  const { busy, error, go } = useGo();
  if (me && space && space.unconfirmed) {
    return me.byEmail && !me.emailOk
      ? <OwnEmail me={me} confirm />
      : <Help>Whoever opened this space has to confirm their email before students can join.</Help>;
  }
  if (space && space.askAges && !agreedIn.has(here)) {
    return (
      <>
        <CheckList
          options={[{ id: "ages", title: "All my students are 13 or older. For any under 16, I have a parent's or school's permission.", disabled: busy }]}
          onToggle={() => void go(async () => {
            await API.agesAgreed();
            agreedIn.add(here);
            setAgreed(true);
          })} />
        <Notice kind="error">{error}</Notice>
      </>
    );
  }
  return <>{children}</>;
}
