/*
 * Practice days (0.882): the learner's own plan — which days, at what time,
 * after what — and one quiet notification to keep it. See reminder.ts for
 * the device's half and server/reminders.js for the server's.
 *
 * Opened from Settings. Nothing counts whether the plan was kept: no
 * streak, and nothing said about a day missed.
 */

import { useCallback, useEffect, useState } from "react";
import * as API from "./courses-api.ts";
import { Field as FormField, Notice, Screen, Button, isInstalled, useReach } from "./shared.tsx";
import { installHow } from "./install-steps.ts";
import { WEEK, forgetReminderHere, planLine, reminderHere, reminderIsHere, reminderWords, saveReminder, thisBrowser } from "./reminder.ts";
import type { ReminderPlan } from "./reminder.ts";

const FIRST: ReminderPlan = { days: [], time: "08:00", after: "" };

export function PracticeDaysScreen({ onClose }: { onClose: () => void }) {
  const [plan, setPlan] = useState<ReminderPlan>(FIRST);
  /** The key a browser needs to be asked with, fetched before the tap. */
  const [key, setKey] = useState("");
  const [held, setHeld] = useState<(ReminderPlan & { endpoint: string }) | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const reach = useReach({ detail: "Practice days need a connection to set." });
  const browser = thisBrowser(isInstalled());
  const can = reminderHere(browser);

  const read = useCallback(async () => {
    try {
      const { publicKey, reminder } = await API.reminder();
      reach.ok();
      setKey(publicKey);
      setHeld(reminder);
      if (reminder) setPlan({ days: reminder.days, time: reminder.time, after: reminder.after });
    } catch (e) {
      if (!reach.caught(e, read)) setError(API.explain(e));
    }
  }, [reach]);
  useEffect(() => {
    read();
  }, [read]);

  const act = async (what: () => Promise<unknown>) => {
    setBusy(true);
    setError("");
    try {
      await what();
      reach.ok();
      onClose();
    } catch (e) {
      if (!reach.caught(e, () => act(what))) setError(API.explain(e));
      setBusy(false);
    }
  };
  const save = () => act(() => saveReminder(plan, key));
  const stop = () => act(async () => {
    await API.reminderDrop();
    await forgetReminderHere();
  });

  const install = can === "install" ? installHow({ ua: browser.ua, touch: browser.touch }) : null;
  return (
    <Screen
      title="Practice days"
      onBack={onClose}
      className="cardform"
      footer={
        <>
          {held && <Button variant="ghost" disabled={busy} onClick={stop}>Stop the reminder</Button>}
          {can === "yes" && (
            <Button variant="primary" disabled={busy || !key || !plan.days.length || !plan.time} onClick={save}>
              Save
            </Button>
          )}
        </>
      }
    >
      {held && !reminderIsHere(held.endpoint) && (
        <Notice kind="info">
          {`You have a reminder on another device: ${planLine(held)}. Save here to have it on this one instead.`}
        </Notice>
      )}
      {can === "install" && (
        <Notice kind="info">
          {`On an iPhone or iPad, reminders work only once ManyTongues is on your home screen. ${install ? install.steps : ""} Then open it from there and come back to this screen.`}
        </Notice>
      )}
      {can === "blocked" && (
        <Notice kind="warn">
          Notifications are turned off for ManyTongues. Allow them in your phone's or browser's settings, then come back.
        </Notice>
      )}
      {can === "no" && <Notice kind="info">This browser can't show reminders. Try your phone's own browser, once it is up to date.</Notice>}
      {can === "yes" && (
        <>
          <FormField label="Which days?" lede="Pick the days that suit you. A few you can keep are better than all seven.">
            <div className="at-daypick" role="group" aria-label="Which days?" data-el="practice-days">
              {WEEK.map((name, d) => {
                const on = plan.days.includes(d);
                return (
                  <button
                    key={name}
                    type="button"
                    className={`at-daybtn${on ? " on" : ""}`}
                    aria-pressed={on}
                    aria-label={name}
                    onClick={() => setPlan((p) => ({ ...p, days: on ? p.days.filter((x) => x !== d) : p.days.concat([d]).sort() }))}
                  >
                    {name[0]}
                  </button>
                );
              })}
            </div>
          </FormField>
          <FormField label="After what?" htmlFor="at-reminder-after" optional lede="Practice is easier to remember right after something you already do.">
            <input
              id="at-reminder-after"
              className="at-input"
              type="text"
              value={plan.after}
              placeholder="morning coffee"
              maxLength={60}
              onChange={(e) => setPlan((p) => ({ ...p, after: e.target.value }))}
            />
          </FormField>
          <FormField label="At what time?" htmlFor="at-reminder-time" lede="One silent notification, only on those days, and none if you've already practised that day.">
            <input
              id="at-reminder-time"
              className="at-input"
              type="time"
              value={plan.time}
              onChange={(e) => setPlan((p) => ({ ...p, time: e.target.value }))}
            />
          </FormField>
          <p className="at-reminderlook" data-el="reminder-words">
            <b>ManyTongues</b>
            <span>{reminderWords(plan.after)}</span>
          </p>
        </>
      )}
      <Notice kind="error">{error}</Notice>
    </Screen>
  );
}
