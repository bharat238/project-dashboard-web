import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import data from "./data.json";
import InstallPrompt, { InstallButton } from "./InstallPrompt.jsx";

const { members, days, milestones, learn, prompts, helpers, endOfDay, standup } = data;
const byKey = Object.fromEntries(members.map((m) => [m.key, m]));
const slug = (m) => m.name.toLowerCase();
const CACHE = "lodgelink-done-v1";
const ME = "lodgelink-me-v1";

const isoToday = () => {
  const d = new Date();
  const p = (n) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
};
const fmtDate = (iso, long) =>
  new Date(iso + "T00:00:00").toLocaleDateString("en-GB", long
    ? { weekday: "long", day: "numeric", month: "long" }
    : { weekday: "short", day: "numeric", month: "short" });
const ago = (t) => {
  const s = Math.max(1, Math.round((Date.now() - t) / 1000));
  if (s < 60) return "just now";
  if (s < 3600) return `${Math.floor(s / 60)} min ago`;
  if (s < 86400) return `${Math.floor(s / 3600)} h ago`;
  return `${Math.floor(s / 86400)} d ago`;
};

const tasks = days.flatMap((d) =>
  members.flatMap((m) =>
    d.tasks[m.key].map((t) => ({ ...t, m: m.key, day: d.day, date: d.date, theme: d.theme }))
  )
);
const taskById = Object.fromEntries(tasks.map((t) => [t.id, t]));
members.forEach((m) => learn[m.key].items.forEach((l) => (taskById[l.id] = { ...l, m: m.key, learn: true })));

function useSharedState() {
  const [done, setDone] = useState(() => {
    try { return JSON.parse(localStorage.getItem(CACHE)) || {}; } catch { return {}; }
  });
  const [status, setStatus] = useState("connecting");
  const [reason, setReason] = useState("");
  const pending = useRef(0);
  const lastWrite = useRef(0);

  const pull = useCallback(async () => {
    if (pending.current > 0) return;
    const started = Date.now();
    try {
      const r = await fetch("/api/state");
      if (!r.ok) {
        let m = "";
        try { m = (await r.json()).error || ""; } catch {}
        throw new Error(m || `Server answered ${r.status}`);
      }
      const j = await r.json();
      if (pending.current > 0 || started < lastWrite.current) return;
      setDone(j.done || {});
      localStorage.setItem(CACHE, JSON.stringify(j.done || {}));
      setStatus("live"); setReason("");
    } catch (e) { setStatus("offline"); setReason(e.message || ""); }
  }, []);

  useEffect(() => {
    pull();
    const t = setInterval(pull, 4000);
    const v = () => document.visibilityState === "visible" && pull();
    document.addEventListener("visibilitychange", v);
    return () => { clearInterval(t); document.removeEventListener("visibilitychange", v); };
  }, [pull]);

  const toggle = useCallback(async (id, by) => {
    const next = { ...done };
    const on = !next[id];
    if (on) next[id] = { by, at: Date.now() }; else delete next[id];
    setDone(next);
    localStorage.setItem(CACHE, JSON.stringify(next));
    pending.current++;
    lastWrite.current = Date.now();
    try {
      const r = await fetch("/api/state", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, done: on, by }),
      });
      if (!r.ok) throw new Error(`Save failed (${r.status})`);
      setStatus("live"); setReason("");
    } catch (e) { setStatus("offline"); setReason(e.message || "Save failed"); }
    finally { pending.current--; lastWrite.current = Date.now(); }
  }, [done]);

  return { done, status, reason, toggle };
}

function useRoute() {
  const read = () => location.hash.replace(/^#\/?/, "") || "overview";
  const [route, setRoute] = useState(read);
  useEffect(() => {
    const f = () => { setRoute(read()); window.scrollTo(0, 0); };
    window.addEventListener("hashchange", f);
    return () => window.removeEventListener("hashchange", f);
  }, []);
  return route;
}

export default function App() {
  const { done, status, reason, toggle } = useSharedState();
  const route = useRoute();
  const [me, setMe] = useState(() => localStorage.getItem(ME) || "");
  const [nudge, setNudge] = useState(false);
  const today = isoToday();

  const pick = (n) => { setMe(n); localStorage.setItem(ME, n); setNudge(false); };
  const tick = (id) => { if (!me) { setNudge(true); return; } toggle(id, me); };

  const stats = useMemo(() => {
    const s = {};
    members.forEach((m) => {
      const mine = tasks.filter((t) => t.m === m.key);
      const d = mine.filter((t) => done[t.id]).length;
      const ln = learn[m.key].items;
      s[m.key] = {
        total: mine.length, done: d, pct: Math.round((d / mine.length) * 100),
        behind: mine.filter((t) => t.date < today && !done[t.id]).length,
        next: mine.find((t) => !done[t.id]),
        learnDone: ln.filter((l) => done[l.id]).length, learnTotal: ln.length,
      };
    });
    const total = tasks.length, d = tasks.filter((t) => done[t.id]).length;
    s.all = { total, done: d, pct: Math.round((d / total) * 100), behind: members.reduce((a, m) => a + s[m.key].behind, 0) };
    return s;
  }, [done, today]);

  const label = status === "live" ? "Live, shared with team" : status === "offline" ? `Not synced, only on this device${reason ? ": " + reason : ""}` : "Connecting";
  const dayNow = Math.max(1, days.filter((d) => d.date <= today).length);
  const daysLeft = Math.ceil((new Date(data.deadline) - new Date(today)) / 864e5);
  const member = members.find((m) => slug(m) === route);

  return (
    <div className="shell">
      <header className="top">
        <a className="brand" href="#/overview">LodgeLink <span>team dashboard</span></a>
        <div className="who" role="group" aria-label="Who are you">
          <span>You are</span>
          {members.map((m) => (
            <button key={m.key} className={me === m.name ? "on" : ""} onClick={() => pick(m.name)}>{m.name}</button>
          ))}
          <InstallButton />
        </div>
      </header>

      <nav className="tabs" aria-label="Pages">
        <a href="#/overview" className={route === "overview" || (!member && route !== "prompts") ? "on" : ""}>Overview</a>
        {members.map((m) => (
          <a key={m.key} href={`#/${slug(m)}`} className={member === m ? "on" : ""}>{m.name}</a>
        ))}
        <a href="#/prompts" className={route === "prompts" ? "on" : ""}>Prompts</a>
        <span className={`sync d ${status}`}>{label}</span>
      </nav>
      <p className={`sync m ${status}`}>{label}</p>

      {nudge && <p className="nudge" role="alert">Choose your name at the top, then tick again.</p>}

      <main>
        {member
          ? <Member m={member} done={done} stats={stats[member.key]} today={today} tick={tick} />
          : route === "prompts" ? <PromptsPage />
          : <Overview done={done} stats={stats} today={today} dayNow={dayNow} daysLeft={daysLeft} />}
      </main>
      <InstallPrompt />
    </div>
  );
}

function Section({ title, note, action, children }) {
  return (
    <section className="sec">
      <div className="sec-head">
        <div><h2>{title}</h2>{note && <p>{note}</p>}</div>
        {action}
      </div>
      {children}
    </section>
  );
}

function Bar({ pct }) {
  return <div className="bar" role="progressbar" aria-valuenow={pct} aria-valuemin="0" aria-valuemax="100"><i style={{ width: pct + "%" }} /></div>;
}

function Overview({ done, stats, today, dayNow, daysLeft }) {
  const strip = days.map((d) => {
    const ts = tasks.filter((t) => t.day === d.day);
    const n = ts.filter((t) => done[t.id]).length;
    return { ...d, f: n / ts.length, n, total: ts.length };
  });
  const recent = Object.entries(done)
    .filter(([id]) => taskById[id]).sort((a, b) => b[1].at - a[1].at).slice(0, 8);

  return (
    <>
      <Section title="Progress" note="How the whole team is doing right now.">
        <div className="card hero">
          <h1>Day {dayNow} of {days.length}. {daysLeft > 0 ? `${daysLeft} days to submission.` : daysLeft === 0 ? "Submission day." : "Submitted."}</h1>
          <p className="lede">{stats.all.done} of {stats.all.total} tasks done by the team ({stats.all.pct}%).</p>
          <div className="strip" aria-label="Completion for each working day">
            {strip.map((d) => (
              <div key={d.day} className={`col ${d.date === today ? "now" : ""} ${d.date > today ? "future" : ""}`}
                title={`Day ${d.day}, ${fmtDate(d.date)}: ${d.n} of ${d.total} done`}>
                <b style={{ height: d.f * 100 + "%" }} />
              </div>
            ))}
          </div>
          <div className="strip-cap"><span>9 Dec</span><span>Each column is one working day</span><span>7 Jan</span></div>
        </div>
        <div className="grid stats">
          <div className="card stat"><strong>{stats.all.pct}%</strong><span>Project complete</span></div>
          <div className="card stat"><strong>{stats.all.done}<small>/{stats.all.total}</small></strong><span>Tasks done</span></div>
          <div className="card stat"><strong>{stats.all.behind}</strong><span>Tasks overdue</span></div>
          <div className="card stat"><strong>{Math.max(daysLeft, 0)}</strong><span>Days to submission</span></div>
        </div>
      </Section>

      <Section title="Team" note="One card per member. Open a card to see the tasks.">
        <div className="grid cols3">
          {members.map((m) => {
            const s = stats[m.key];
            return (
              <article key={m.key} className="card member">
                <header>
                  <div><h3>{m.name}</h3><p className="role">{m.role}</p></div>
                  <span className="count">{s.done}<small>/{s.total}</small></span>
                </header>
                <Bar pct={s.pct} />
                <dl>
                  <div><dt>Progress</dt><dd>{s.pct}%</dd></div>
                  <div><dt>Overdue</dt><dd>{s.behind}</dd></div>
                  <div><dt>Learning</dt><dd>{s.learnDone}/{s.learnTotal}</dd></div>
                </dl>
                {s.next && <p className="next"><span>Next up</span>{s.next.text}</p>}
                <a className="btn" href={`#/${slug(m)}`}>Open {m.name}'s tasks</a>
              </article>
            );
          })}
        </div>
      </Section>

      <Section title="Milestones" note="Weekly reports and the final submission. Percent = tasks due by that date that are done.">
        <div className="grid cols-auto tight">
          {milestones.map((ms) => {
            const due = tasks.filter((t) => t.date <= ms.date);
            const d = due.filter((t) => done[t.id]).length;
            const pct = Math.round((d / due.length) * 100);
            const state = ms.date < today ? (pct === 100 ? "Complete" : "Past due") : ms.date === today ? "Due today" : "Upcoming";
            return (
              <article key={ms.id} className="card mile">
                <div className="mile-top"><span className="tag">{state}</span><span className="when">{fmtDate(ms.date)}</span></div>
                <h3>{ms.title}</h3>
                <p>{ms.goal}</p>
                <Bar pct={pct} />
                <div className="mile-pct">{pct}% ready</div>
              </article>
            );
          })}
        </div>
      </Section>

      <Section title="Recent activity" note="Latest ticks from all three members.">
        <div className="card">
          {recent.length === 0 ? <p className="empty">Nothing ticked yet. Open a member page and tick the first task.</p> : (
            <ul className="feed">
              {recent.map(([id, v]) => (
                <li key={id}><b>{v.by}</b><span>finished {taskById[id].text}</span><time>{ago(v.at)}</time></li>
              ))}
            </ul>
          )}
        </div>
      </Section>
    </>
  );
}

async function copy(text) {
  try { if (navigator.clipboard) { await navigator.clipboard.writeText(text); return; } } catch {}
  const t = document.createElement("textarea"); t.value = text; t.style.position = "fixed"; t.style.opacity = "0";
  document.body.appendChild(t); t.select(); document.execCommand("copy"); t.remove();
}

function PromptBlock({ p }) {
  const [ok, setOk] = useState(false);
  const go = async () => { try { await copy(p.text); setOk(true); setTimeout(() => setOk(false), 1500); } catch {} };
  return (
    <div className="prompt">
      <div className="prompt-top"><strong>{p.id ? `${p.id}: ` : ""}{p.title}</strong><button className="ghost sm" onClick={go}>{ok ? "Copied" : "Copy prompt"}</button></div>
      {p.about && <p className="about">{p.about}</p>}
      <pre>{p.text}</pre>
      {p.done && (
        <dl className="facts">
          <div><dt>Done when</dt><dd>{p.done}</dd></div>
          <div><dt>Check it yourself</dt><dd>{p.check}</dd></div>
          <div><dt>Words to learn</dt><dd>{p.words}</dd></div>
        </dl>
      )}
    </div>
  );
}

function Check({ id, text, done, tick, prompt }) {
  const v = done[id];
  const [show, setShow] = useState(false);
  return (
    <li className={v ? "done" : ""}>
      <button role="checkbox" aria-checked={!!v} aria-label={text} onClick={() => tick(id)} className="box">
        {v && <svg viewBox="0 0 12 12" aria-hidden="true"><path d="M2 6.5l2.6 2.6L10 3.4" /></svg>}
      </button>
      <div className="txt">
        <span>{text}</span>
        {v && <small>Done by {v.by}, {ago(v.at)}</small>}
        {prompt && (
          <>
            <button className="chip" aria-expanded={show} onClick={() => setShow(!show)}>
              {show ? "Hide prompt" : `Show prompt ${prompt.id}`}
            </button>
            {show && <PromptBlock p={prompt} />}
          </>
        )}
      </div>
    </li>
  );
}

function DayCard({ d, m, done, today, tick, openOnly }) {
  const all = d.tasks[m.key];
  const dn = all.filter((t) => done[t.id]).length;
  const isNow = d.date === today;
  const [open, setOpen] = useState(isNow || (d.date < today && dn < all.length));
  const list = openOnly ? all.filter((t) => !done[t.id]) : all;
  if (openOnly && list.length === 0) return null;
  return (
    <details className={`card day ${isNow ? "now" : ""}`} open={open} onToggle={(e) => setOpen(e.currentTarget.open)}>
      <summary>
        <div className="day-main">
          <span className="dn">Day {d.day}{isNow && <em>today</em>}</span>
          <span className="dt">{d.theme}</span>
          <span className="dd">{fmtDate(d.date)}</span>
        </div>
        <div className="day-side"><span className="dc">{dn}/{all.length}</span><Bar pct={Math.round((dn / all.length) * 100)} /></div>
      </summary>
      <ul className="checks">
        {list.map((t) => <Check key={t.id} id={t.id} text={t.text} done={done} tick={tick} prompt={t.prompt ? prompts[t.prompt] : null} />)}
      </ul>
      {d.learn[m.key] && <p className="learn"><span>Learn, 30 min</span>{d.learn[m.key]}</p>}
    </details>
  );
}

function Member({ m, done, stats, today, tick }) {
  const [openOnly, setOpenOnly] = useState(false);
  const ln = learn[m.key];
  return (
    <>
      <Section title={m.name} note={m.role}>
        <div className="grid stats">
          <div className="card stat"><strong>{stats.pct}%</strong><span>{stats.done} of {stats.total} tasks</span></div>
          <div className="card stat"><strong>{stats.behind}</strong><span>Overdue</span></div>
          <div className="card stat"><strong>{stats.learnDone}<small>/{stats.learnTotal}</small></strong><span>Learning topics</span></div>
          <div className="card stat"><strong>{days.reduce((a, d) => a + d.tasks[m.key].filter((t) => t.prompt).length, 0)}</strong><span>Prompts to run</span></div>
        </div>
        <Bar pct={stats.pct} />
      </Section>

      <Section title="Daily routine" note="Same every day. Read it once.">
        <details className="card routine">
          <summary>Stand up and 3:00 end of day checklist</summary>
          <p>{standup}</p>
          <ul>{endOfDay.map((x) => <li key={x}>{x}</li>)}</ul>
        </details>
      </Section>

      <Section title="Tasks by day" note="Tick a task when it is finished. Tasks with a prompt have a Show prompt button."
        action={<button className="ghost" onClick={() => setOpenOnly(!openOnly)}>{openOnly ? "Show all tasks" : "Hide finished tasks"}</button>}>
        <div className="stack">
          {days.map((d) => <DayCard key={d.day} d={d} m={m} done={done} today={today} tick={tick} openOnly={openOnly} />)}
        </div>
      </Section>

      <Section title="Learning path" note="Topics to study at your own pace.">
        <div className="card"><ul className="checks">
          {ln.items.map((l) => <Check key={l.id} id={l.id} text={l.text} done={done} tick={tick} />)}
        </ul></div>
      </Section>
    </>
  );
}

function PromptsPage() {
  const [f, setF] = useState("all");
  const [openId, setOpenId] = useState(null);
  const list = Object.values(prompts).filter((p) =>
    f === "all" || (f === "helpers" ? false : f === "everyone" ? p.owner === "All" : p.owner === f));
  const chips = [["all", "All"], ["M1", "Bharat"], ["M2", "Abhishek"], ["M3", "Akash"], ["everyone", "Everyone"], ["helpers", "Helpers"]];
  return (
    <>
      <Section title="Prompt library" note="One prompt, one feature, one branch. Copy a prompt and paste it into the coding agent.">
        <div className="chips" role="group" aria-label="Filter prompts">
          {chips.map(([k, l]) => <button key={k} className={`ghost ${f === k ? "on" : ""}`} onClick={() => setF(k)}>{l}</button>)}
        </div>
      </Section>
      {f !== "helpers" && (
        <div className="grid cols-auto wide">
          {list.map((p) => {
            const who = p.owner === "All" ? "Everyone" : byKey[p.owner]?.name;
            return (
              <article key={p.id} className="card pcard">
                <div className="mile-top"><span className="tag">{p.id}</span><span className="when">{who}</span></div>
                <h3>{p.title}</h3>
                <p>{p.about}</p>
                <button className="chip" aria-expanded={openId === p.id} onClick={() => setOpenId(openId === p.id ? null : p.id)}>
                  {openId === p.id ? "Hide prompt" : "Show prompt"}
                </button>
                {openId === p.id && <PromptBlock p={{ ...p, title: p.title, id: "" }} />}
              </article>
            );
          })}
        </div>
      )}
      {(f === "all" || f === "helpers") && (
        <Section title="Helper prompts" note="Use any day.">
          <div className="grid cols-auto wide">
            {helpers.map((h) => (
              <article key={h.id} className="card pcard">
                <div className="mile-top"><span className="tag">{h.id}</span></div>
                <PromptBlock p={{ title: h.title, text: h.text }} />
              </article>
            ))}
          </div>
        </Section>
      )}
    </>
  );
}
