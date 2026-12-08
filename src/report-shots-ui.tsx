/*
 * Screenshots on a report, on screen (0.838).
 *
 *   ShotPicker  on Flag a problem and Share feedback: Add a screenshot
 *               opens the phone's photos (the owner's 2a), up to three
 *               (3b), each shown small with a way to take it off again
 *   ShotThumbs  on a report being read: small pictures, fetched one by one
 *               after the list is drawn so the list never waits for them,
 *               and one tap shows a picture full size (4a)
 */

import { useCallback, useEffect, useRef, useState } from "react";
import * as API from "./courses-api.ts";
import { COPY_REFUSED, Icon, Screen, useSnackbar } from "./shared.tsx";
import { copyTextAndPicture, joinShots, MAX_SHOTS, shotFromFile } from "./report-shots.ts";
import { shotPlan, type ShotNumbers } from "./flag-export.ts";

export function ShotPicker({ shots, onChange }: { shots: string[]; onChange: (next: string[]) => void }) {
  const input = useRef<HTMLInputElement | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  async function add(files: FileList | null) {
    const picked = files ? Array.from(files) : [];
    if (!picked.length) return;
    setError("");
    setBusy(true);
    let next = shots.slice();
    try {
      for (const f of picked) {
        if (next.length >= MAX_SHOTS) break;
        next = next.concat([await shotFromFile(f)]);
      }
    } catch (e) {
      setError("That picture couldn't be read. Try another screenshot.");
    } finally {
      setBusy(false);
      if (input.current) input.current.value = "";
    }
    onChange(next.slice(0, MAX_SHOTS));
  }
  return (
    <div className="at-shotpick" data-el="shot-picker">
      <div className="at-flagnote-label">
        Screenshots
        <span className="at-flagnote-need">{`Optional · up to ${MAX_SHOTS}`}</span>
      </div>
      {shots.length ? (
        <div className="at-shotrow">
          {shots.map((src, i) => (
            <span className="at-shot" key={i}>
              <img src={src} alt={`Screenshot ${i + 1}`} />
              <button
                type="button"
                className="at-shotoff"
                aria-label={`Remove screenshot ${i + 1}`}
                onClick={() => onChange(shots.filter((_, j) => j !== i))}
              >
                <Icon name="close" size={14} />
              </button>
            </span>
          ))}
        </div>
      ) : null}
      {shots.length < MAX_SHOTS && (
        <button type="button" className="at-shotadd" data-el="shot-add" disabled={busy} onClick={() => input.current && input.current.click()}>
          <Icon name="add" size={16} />
          {busy ? "Adding…" : shots.length ? "Add another" : "Add a screenshot"}
        </button>
      )}
      <input
        ref={input}
        type="file"
        accept="image/*"
        multiple
        hidden
        data-el="shot-input"
        onChange={(e) => void add(e.target.files)}
      />
      {error && <p className="at-shoterr">{error}</p>}
    </div>
  );
}

/* Fetched once each while the app is open: the list is read again and
   again, and a picture never changes once sent. */
const SEEN = new Map<string, Promise<string>>();
export function fetchShot(of: "flag" | "feedback", id: string, n: number): Promise<string> {
  const key = `${of}:${id}:${n}`;
  let p = SEEN.get(key);
  if (!p) {
    p = API.reportShot(of, id, n).then((r) => r.data);
    p.catch(() => SEEN.delete(key));
    SEEN.set(key, p);
  }
  return p;
}

function Thumb({ of, id, n, onOpen }: { of: "flag" | "feedback"; id: string; n: number; onOpen: (src: string) => void }) {
  const [src, setSrc] = useState("");
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    let live = true;
    fetchShot(of, id, n).then(
      (d) => live && setSrc(d),
      () => live && setFailed(true),
    );
    return () => {
      live = false;
    };
  }, [of, id, n]);
  return (
    <button
      type="button"
      className="at-shot at-shotthumb"
      aria-label={`Screenshot ${n + 1}, full size`}
      disabled={!src}
      onClick={(e) => {
        e.stopPropagation();
        if (src) onOpen(src);
      }}
    >
      {src ? <img src={src} alt="" /> : <span className="at-shotwait">{failed ? "—" : ""}</span>}
    </button>
  );
}

export function ShotThumbs({ of, id, count }: { of: "flag" | "feedback"; id: string; count?: number }) {
  const [open, setOpen] = useState<{ n: number; src: string } | null>(null);
  const many = Math.max(0, Math.min(MAX_SHOTS, Number(count) || 0));
  if (!many) return null;
  return (
    <>
      <div className="at-shotrow" data-el="report-shots">
        {Array.from({ length: many }, (_, n) => (
          <Thumb key={n} of={of} id={id} n={n} onOpen={(src) => setOpen({ n, src })} />
        ))}
      </div>
      {open && (
        <Screen title={many > 1 ? `Screenshot ${open.n + 1} of ${many}` : "Screenshot"} onBack={() => setOpen(null)} rise>
          <img className="at-shotfull" src={open.src} alt={`Screenshot ${open.n + 1}`} />
        </Screen>
      )}
    </>
  );
}

/*
 * Copy reports as text with their screenshots as one numbered picture
 * (0.838; the owner's 8a). Called straight from the tap: the clipboard is
 * handed both as promises before anything is fetched, which is what a
 * phone requires. `makeText` is given the number each report's
 * screenshots carry, for the text to say. Reports with no screenshots are
 * copied as text alone, exactly as before.
 *
 * Answers what was copied and the text, so a caller that shows the text to
 * copy by hand when the clipboard refuses still can.
 */
export function useCopyReports() {
  const snack = useSnackbar();
  return useCallback(
    async (
      of: "flag" | "feedback",
      records: { id: string; shots?: number }[],
      makeText: (numbers: ShotNumbers) => string | Promise<string>,
      said: string,
      { quietFailure = false }: { quietFailure?: boolean } = {},
    ): Promise<{ copied: "both" | "text" | "none"; text: string }> => {
      const plan = shotPlan(records);
      const text = Promise.resolve().then(() => makeText(plan.numbers));
      const picture = plan.refs.length
        ? Promise.all(
            plan.refs.map((r) =>
              fetchShot(of, r.id, r.n).then(
                (data) => ({ number: r.number, data }),
                () => null,
              ),
            ),
          ).then((list) => joinShots(list.filter((x): x is { number: number; data: string } => !!x)))
        : Promise.resolve(null);
      let copied: "both" | "text" | "none";
      /* Without a picture the text says where the screenshots can be seen
         instead: in the app, on each report. */
      let alone: Promise<string> | null = null;
      const plain = () => (alone = alone || Promise.resolve().then(() => makeText({})));
      if (plan.refs.length) {
        copied = await copyTextAndPicture(text, picture, plain);
      } else {
        try {
          if (typeof navigator === "undefined" || !navigator.clipboard) throw new Error("no-clipboard");
          await navigator.clipboard.writeText(await text);
          copied = "text";
        } catch (e) {
          copied = "none";
        }
      }
      const done = copied === "text" && alone ? await alone : await text;
      if (copied === "both") {
        snack(`${said}, with ${plan.refs.length === 1 ? "1 screenshot" : `${plan.refs.length} screenshots`}`, "good");
      } else if (copied === "text" && plan.refs.length) {
        snack(`${said}. This browser wouldn't copy the screenshots too: they're on the reports in the app.`, "warn");
      } else if (copied === "text") {
        snack(said, "good");
      } else if (!quietFailure) {
        snack(COPY_REFUSED, "warn");
      }
      return { copied, text: done };
    },
    [snack],
  );
}
