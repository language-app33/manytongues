import React from "react";
import { createRoot } from "react-dom/client";
import { storage, requestPersistence } from "./storage.ts";
import { watchForUpdates } from "./updates.ts";
import ArabicTrainer from "./ArabicTrainer.tsx";
import { takeCard } from "./card-handover.ts";
import { wantsHomepage } from "./front-door.ts";
import { loadAccount } from "./courses-api.ts";
import { recordTokenIn } from "./sign-in-link.ts";
import { ReachSnackbar } from "./shared.tsx";
import "./index.css";
import { applyRememberedTheme } from "./theme-memory.ts";
import { pressPrimaryOnEnter } from "./enter-key.ts";
import { listenForErrors, noteError } from "./report-trail.ts";

/* The page in the theme last used, before anything paints (0.643). */
applyRememberedTheme();

// The component reads window.storage, so point it at the local adapter.
window.storage = storage;

// Ask for durable storage before first paint. Harmless if unsupported.
requestPersistence();

/* Before anything renders: a newly deployed worker can take charge at any
   moment, including during the first paint, and this is what notices. */
watchForUpdates();

/* On a computer, Enter presses the screen's main button (0.654). */
pressPrimaryOnEnter();

const recordToken = recordTokenIn(window.location.search);
const GuestRecording = React.lazy(() => import("./guest-recording.tsx"));

/*
 * The last line of defence. A render error anywhere used to leave a blank
 * page, and because the document is already saved, the same blank page on
 * every launch after that. This catches it, keeps the page usable, and
 * offers the two things that always help: a reload, and a copy of the data
 * as it stands so nothing is lost while the cause is found.
 */
interface RecoveryProps {
  children?: React.ReactNode;
}

interface RecoveryState {
  error: unknown;
}

class Recovery extends React.Component<RecoveryProps, RecoveryState> {
  constructor(props: RecoveryProps) {
    super(props);
    this.state = { error: null };
  }

  static getDerivedStateFromError(error: unknown) {
    return { error };
  }

  componentDidCatch(error: unknown) {
    console.error("Unrecoverable render error:", error);
    noteError(`screen crashed: ${(error && (error as Error).message) || String(error)}`);
  }

  download() {
    const out: Record<string, string | null> = {};
    try {
      for (let i = 0; i < localStorage.length; i++) {
        const k = localStorage.key(i);
        if (k && k.startsWith("arabic-trainer")) out[k] = localStorage.getItem(k);
      }
    } catch (e) {
      /* nothing readable */
    }
    const blob = new Blob([JSON.stringify(out, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `manytongues-data-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  render() {
    if (!this.state.error) return this.props.children;
    const err = this.state.error;
    const msg = String(
      (err && typeof err === "object" && "message" in err && err.message) || err
    );
    return (
      <div style={{ padding: "32px 20px", maxWidth: 480, margin: "0 auto", fontFamily: "system-ui" }}>
        <h2 style={{ marginTop: 0 }}>Something broke</h2>
        <p>
          The app hit an error it couldn't recover from. Your cards and progress are still saved on
          this device.
        </p>
        <p style={{ fontSize: 13, opacity: 0.7, wordBreak: "break-word" }}>{msg}</p>
        <p>
          <button onClick={() => window.location.reload()} style={{ padding: "10px 16px", marginRight: 10 }}>
            Reload
          </button>
          <button onClick={() => this.download()} style={{ padding: "10px 16px" }}>
            Download my data
          </button>
        </p>
      </div>
    );
  }
}

/* Nobody signed in, at the plain address, in a browser: the homepage
   (0.939). The worker answers "/" with the app, so the app hands over. */
function goesToHomepage(): boolean {
  return wantsHomepage({
    host: window.location.host,
    path: window.location.pathname,
    search: window.location.search,
    hash: window.location.hash,
    signedIn: !!loadAccount(),
    installed: window.matchMedia("(display-mode: standalone)").matches || (navigator as { standalone?: boolean }).standalone === true,
    online: navigator.onLine,
  });
}

const host = document.getElementById("root");
if (!host) throw new Error("No #root element: index.html is not the one this build expects.");

/* Errors nobody caught, kept for a report to tell (0.838). */
listenForErrors();

/* The card made on the homepage, when that is at another address (0.972). */
if (takeCard(window.location.hash)) window.history.replaceState(null, "", `${window.location.pathname}${window.location.search}`);

if (goesToHomepage()) window.location.replace(`/home${window.location.hash}`);
else createRoot(host).render(
  <React.StrictMode>
    <Recovery>
      {/* Somebody sent a link to record (0.914) gets that and nothing else,
          whoever this browser is signed in as. */}
      {recordToken ? <React.Suspense fallback={null}><GuestRecording token={recordToken} /></React.Suspense> : <ArabicTrainer />}
      {/* Can't reach the server, with Retry: one bar for every screen,
          the sign-in page included (0.636). */}
      <ReachSnackbar />
    </Recovery>
  </React.StrictMode>
);
