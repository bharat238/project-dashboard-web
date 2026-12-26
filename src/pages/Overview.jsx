import { live, patch, now, stats, fmt, ago, short, askGuide, STATUS } from "../lib.js";
import { Icon, Avatar } from "../ui.jsx";

/* Reading order: 1. the task to do now, 2. time left, 3. where you are on the route, 4. the rest. */
export default function Overview({ p, code, me, edit }) {
  const s = stats(p);
  const to = (v) => `#/${code}/${v}`;
  const open = s.tasks.filter((t) => !t.done);
  const inPhase = open.filter((t) => t.phase === s.cur?.id);
  const [first, ...rest] = inPhase.length ? inPhase : open;
  const mem = live(p.members);
  const docs = live(p.docs);
  const recent = s.tasks.filter((t) => t.done && t.at).sort((x, y) => y.at - x.at).slice(0, 4);
  const openPhase = (id) => { sessionStorage.setItem("pm-sel", id); location.hash = to("plan"); };
  const phaseOf = (t) => s.phases.find((x) => x.id === t.phase);
  return (<>
    <section className="now">
      <div className="now-task">
        <p className="now-label">Do this now{first && ` · ${short(phaseOf(first)?.name)}`}</p>
        <h1>{first ? first.title : "All tasks are done. Check your documents, then submit."}</h1>
        {first?.due && <p className={`due ${first.due < s.today ? "late" : ""}`}>{first.due < s.today ? "Overdue since" : "Due"} {fmt(first.due)}</p>}
        <div className="actions">
          {first ? <>
            <button className="btn primary lg" onClick={() => edit((d) => patch(d.tasks, first.id, { done: true, by: me, at: now() }))}>Mark as done</button>
            <a className="textlink" href={to("guide")} onClick={() => askGuide(first.title)}>How do I do this?</a>
          </> : <a className="btn primary lg" href={to("docs")}>Check documents <Icon n="next" /></a>}
        </div>
      </div>
      <div className="now-time">
        <strong>{s.daysLeft < 0 ? "0" : s.daysLeft}</strong>
        <span>days to submission<br />{fmt(p.meta.deadline)}</span>
      </div>
    </section>

    <dl className="figures">
      <div><dt>Complete</dt><dd>{s.pct}%</dd></div>
      <div><dt>Tasks done</dt><dd>{s.done}<small> of {s.total}</small></dd></div>
      <div className={s.overdue ? "alarm" : ""}><dt>Overdue</dt><dd>{s.overdue}</dd></div>
      <div><dt>Documents ready</dt><dd>{s.docsDone}<small> of {s.docsTotal}</small></dd></div>
    </dl>

    <section className="section">
      <header><h2>Your route</h2><a className="textlink" href={to("plan")}>Open the plan</a></header>
      <ol className="stations">{s.phases.map((ph, i) => (
        <li key={ph.id} className={ph.id === s.cur?.id ? "here" : ph.total && ph.pct === 100 ? "done" : ""}>
          <button onClick={() => openPhase(ph.id)} aria-current={ph.id === s.cur?.id ? "step" : undefined}>
            <b>{i + 1}</b><span>{short(ph.name)}</span><small>{ph.done}/{ph.total} · {fmt(ph.end)}</small>
          </button>
        </li>))}</ol>
    </section>

    <div className="columns">
      <section className="section">
        <header><h2>After that</h2></header>
        {rest.length ? <ul className="list">{rest.slice(0, 5).map((t) => <li key={t.id}><span className="grow">{t.title}<small>{t.due && `Due ${fmt(t.due)}`}</small></span><a className="textlink" href={to("guide")} onClick={() => askGuide(t.title)}>Explain</a></li>)}</ul>
          : <p className="empty">Nothing else waiting in this phase.</p>}
      </section>
      <div>
        <section className="section">
          <header><h2>Team</h2><a className="textlink" href={to("team")}>Manage</a></header>
          <ul className="list">{mem.map((m) => { const own = s.tasks.filter((t) => t.assignee === m.id); const d = own.filter((t) => t.done).length;
            return (<li key={m.id}><Avatar name={m.name} /><span className="grow">{m.name}<small>{m.role || "No role yet"}</small></span><span className="quiet">{own.length ? `${d} of ${own.length} done` : "No tasks yet"}</span></li>); })}</ul>
        </section>
        <section className="section">
          <header><h2>Documents</h2><a className="textlink" href={to("docs")}>Update</a></header>
          <div className="seg-bar" aria-hidden="true">{STATUS.map(([k]) => <i key={k} className={k} style={{ flexGrow: docs.filter((d) => d.status === k).length }} />)}</div>
          <ul className="legend">{STATUS.map(([k, l]) => <li key={k}><i className={k} />{l} <b>{docs.filter((d) => d.status === k).length}</b></li>)}</ul>
        </section>
        {recent.length > 0 && <section className="section">
          <header><h2>Recently done</h2></header>
          <ul className="list">{recent.map((t) => <li key={t.id}><span className="grow">{t.title}<small>{mem.find((m) => m.id === t.by)?.name || "Team"} · {ago(t.at)}</small></span></li>)}</ul>
        </section>}
      </div>
    </div>
  </>);
}
