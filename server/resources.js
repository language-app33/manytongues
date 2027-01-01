/*
 * How much the app has left of what it runs on, looked at every five
 * minutes (0.947). alerts.js decides what is worth an email.
 *
 * Only what this process can see: its storage, its memory and how busy it
 * is. Not Railway's bill or its usage limits, which Railway emails about.
 */
import { statfs } from "node:fs/promises";
import { totalmem } from "node:os";
import { performance } from "node:perf_hooks";
import { getHeapStatistics } from "node:v8";
import { noteLevels, noteSignup } from "./alerts.js";

const EVERY = 5 * 60 * 1000;

/**
 * The share of a disk in use. Room for files and the number of files are
 * separate limits, and a site of many small documents can meet the second
 * first. Some disks have no such number and say 0.
 * @param {{ blocks: number, bfree: number, bavail: number, files: number, ffree: number }} d
 */
export function diskLevel(d) {
  const used = d.blocks - d.bfree;
  const room = used + d.bavail > 0 ? used / (used + d.bavail) : 0;
  return Math.max(room, d.files > 0 ? 1 - d.ffree / d.files : 0);
}

/**
 * The share of memory in use: of what the host allows, or of what Node
 * allows its own objects, whichever is nearer its end. Either one ends the
 * process.
 */
export function memoryLevel() {
  const machine = totalmem();
  /* 0, or a number beyond any machine, where no limit is set. */
  const limit = process.constrainedMemory();
  const heap = getHeapStatistics();
  return Math.max(process.memoryUsage.rss() / (limit > 0 && limit < machine ? limit : machine), heap.used_heap_size / heap.heap_size_limit);
}

/**
 * The month's totals, once a day (0.949): see keepUsageMonth. A while after
 * the start, so a deploy is not slowed by it, and then asked every hour.
 * @param {() => Promise<unknown>} keep
 */
export function startUsageMonths(keep) {
  const once = () => void keep().catch((err) => console.error("usage not kept:", err.message));
  const soon = setTimeout(once, 10 * 60 * 1000);
  const timer = setInterval(once, 60 * 60 * 1000);
  soon.unref();
  timer.unref();
  return () => {
    clearTimeout(soon);
    clearInterval(timer);
  };
}

/** @param {string} root  The data folder, for the disk it is on. */
export function startWatching(root) {
  /* The app answers on one thread, so what counts is how much of the time
     that thread was busy, and not how many processors the host has. */
  let before = performance.eventLoopUtilization();
  const look = async () => {
    const at = performance.eventLoopUtilization();
    const processor = performance.eventLoopUtilization(at, before).utilization;
    before = at;
    const disk = await statfs(root).then(diskLevel, () => undefined);
    await noteLevels(root, { disk, memory: memoryLevel(), processor });
    await noteSignup(root, null);
  };
  const timer = setInterval(() => void look(), EVERY);
  timer.unref();
  return () => clearInterval(timer);
}
