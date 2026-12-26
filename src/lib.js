import { useCallback, useEffect, useRef, useState } from "react";
import { merge } from "./merge.js";

export const now = () => Date.now();
const uid = () => Math.random().toString(36).slice(2, 9);
export const live = (a) => (a || []).filter((x) => !x.del).sort((x, y) => x.o - y.o);
export const patch = (list, id, ch) => { const x = list.find((i) => i.id === id); if (x) Object.assign(x, ch, { u: now() }); };
export const add = (list, item) => list.push({ ...item, id: uid(), u: now(), o: Math.max(0, ...list.map((i) => i.o)) + 1 });
export const drop = (list, id) => patch(list, id, { del: true });
export const iso = (d = new Date()) => { const p = (n) => String(n).padStart(2, "0"); return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`; };
export const fmt = (s) => (s ? new Date(s + "T00:00:00").toLocaleDateString("en-GB", { day: "numeric", month: "short" }) : "");
export const CK = (c) => `pm-cache-${c}`;
export const ago = (t) => { const m = Math.round((Date.now() - t) / 60000); return m < 1 ? "just now" : m < 60 ? `${m} min ago` : m < 1440 ? `${Math.floor(m / 60)} h ago` : `${Math.floor(m / 1440)} d ago`; };
export const short = (name = "") => name.replace(/^\d+\.\s*/, "");
export const STATUS = [["todo", "Not started"], ["writing", "Writing"], ["review", "In review"], ["done", "Done"]];
export const askGuide = (title) => sessionStorage.setItem("pm-prefill", `How do I do this step: "${title}"? I do not know where to start.`);
export const readCache = (code) => { try { return JSON.parse(localStorage.getItem(CK(code))); } catch { return null; } };

/* local first, shared through /api/project */
export function useProject(code) {
  const [p, setP] = useState(() => readCache(code));
  const [status, setStatus] = useState("connecting");
  const ref = useRef(p);
  const timer = useRef(null);
  const busy = useRef(false);
  const keep = (v) => { ref.current = v; setP(v); try { localStorage.setItem(CK(code), JSON.stringify(v)); } catch {} };
  const url = `/api/project?code=${code}`;

  const push = useCallback(async () => {
    busy.current = true;
    try {
      const r = await fetch(url, { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ project: ref.current }) });
      if (!r.ok) throw new Error((await r.json().catch(() => ({}))).error || r.status);
      keep(merge(ref.current, (await r.json()).project)); setStatus("live");
    } catch (e) { setStatus("offline:" + (e.message || "")); }
    finally { busy.current = false; }
  }, [code]);

  const pull = useCallback(async () => {
    if (busy.current || timer.current || document.visibilityState === "hidden") return;
    try {
      const r = await fetch(url);
      if (r.status === 404) { if (ref.current) push(); else setStatus("missing"); return; }
      if (!r.ok) throw new Error((await r.json().catch(() => ({}))).error || r.status);
      const m = merge(ref.current, (await r.json()).project);
      if (JSON.stringify(m) !== JSON.stringify(ref.current)) keep(m);
      setStatus("live");
    } catch (e) { setStatus("offline:" + (e.message || "")); }
  }, [code, push]);

  useEffect(() => {
    ref.current = readCache(code); setP(ref.current); setStatus("connecting");
    pull();
    const t = setInterval(pull, 8000);
    const v = () => document.visibilityState === "visible" && pull();
    document.addEventListener("visibilitychange", v);
    return () => { clearInterval(t); document.removeEventListener("visibilitychange", v); };
  }, [code]);

  const edit = useCallback((fn) => {
    if (!ref.current) return;
    const d = structuredClone(ref.current);
    fn(d);
    keep(d);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => { timer.current = null; push(); }, 600);
  }, [push]);

  return { p, status, edit };
}

export function stats(p) {
  const tasks = live(p.tasks), today = iso();
  const done = tasks.filter((t) => t.done).length;
  const phases = live(p.phases).map((ph) => {
    const ts = tasks.filter((t) => t.phase === ph.id);
    const d = ts.filter((t) => t.done).length;
    return { ...ph, total: ts.length, done: d, pct: ts.length ? Math.round((d / ts.length) * 100) : 0 };
  });
  const cur = phases.find((x) => x.total > x.done) || phases[phases.length - 1];
  const docs = live(p.docs);
  return { tasks, today, done, total: tasks.length, pct: tasks.length ? Math.round((done / tasks.length) * 100) : 0, phases, cur,
    overdue: tasks.filter((t) => !t.done && t.due && t.due < today).length,
    docsDone: docs.filter((d) => d.status === "done").length, docsTotal: docs.length,
    daysLeft: Math.ceil((new Date(p.meta.deadline) - new Date(today)) / 864e5) };
}
