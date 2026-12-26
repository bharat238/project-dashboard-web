import { live, stats, fmt, ago, short, askGuide, STATUS } from "../lib.js";
import { Card, PageHead, Avatar, Go, Bar } from "../ui.jsx";

export default function Overview({ p, code, me }) {
  const s = stats(p);
  const to = (v) => `#/${code}/${v}`;
  const next = s.tasks.filter((t) => !t.done && t.phase === s.cur?.id).slice(0, 4);
  const mem = live(p.members);
  const mine = mem.find((m) => m.id === me);
  const recent = s.tasks.filter((t) => t.done && t.at).sort((x, y) => y.at - x.at).slice(0, 5);
  const openPhase = (id) => { sessionStorage.setItem("pm-sel", id); location.hash = to("plan"); };
  const curNo = s.phases.findIndex((x) => x.id === s.cur?.id) + 1;
  return (<>
    <PageHead title={mine ? `Hello, ${mine.name.split(" ")[0]}` : "Dashboard"} note="Where your project stands today.">
      <span className="pill big">Submission {fmt(p.meta.deadline)}</span>
    </PageHead>

    <div className="bento">
      <section className="card countdown span5">
        <div><span className="label">{s.daysLeft < 0 ? "Deadline" : "Days left"}</span><strong>{s.daysLeft < 0 ? "Passed" : s.daysLeft}</strong></div>
        <div className="platform"><span>Phase</span><b>{curNo || "-"}</b></div>
        <p className={`state ${s.overdue ? "warn" : ""}`}>{s.overdue ? `${s.overdue} tasks overdue` : "On track, nothing overdue"} · {short(s.cur?.name)}</p>
      </section>

      <section className="card stat span2"><header><span className="label">Complete</span><Go href={to("plan")} label="Open plan" /></header>
        <strong>{s.pct}%</strong><Bar pct={s.pct} /></section>
      <section className="card stat span2"><header><span className="label">Tasks</span><Go href={to("plan")} label="Open tasks" /></header>
        <strong>{s.done}<small>/{s.total}</small></strong>
        <div className="dots" aria-hidden="true">{Array.from({ length: 30 }, (_, i) => <i key={i} className={i < Math.round(s.pct * 0.3) ? "on" : ""} />)}</div></section>
      <section className="card stat span3"><header><span className="label">Documents</span><Go href={to("docs")} label="Open documents" /></header>
        <strong>{s.docsDone}<small>/{s.docsTotal}</small></strong>
        <div className="seg-bar" aria-hidden="true">{STATUS.map(([k]) => <i key={k} className={k} style={{ flexGrow: live(p.docs).filter((d) => d.status === k).length }} />)}</div>
        <ul className="legend">{STATUS.map(([k, l]) => <li key={k}><i className={k} />{l} <b>{live(p.docs).filter((d) => d.status === k).length}</b></li>)}</ul></section>

      <Card className="span8" title="Phase progress" note="Select a bar to open that phase." go={[to("plan"), "Open plan"]}>
        <div className="chart">{s.phases.map((ph, i) => (
          <button key={ph.id} className={`cbar ${ph.id === s.cur?.id ? "now" : ""}`} onClick={() => openPhase(ph.id)} aria-label={`${ph.name}: ${ph.done} of ${ph.total} tasks done`} title={`${ph.name}: ${ph.done}/${ph.total}`}>
            <div className="track"><i style={{ height: ph.pct + "%" }} />{ph.id === s.cur?.id && <em style={{ bottom: ph.pct + "%" }}>{ph.pct}%</em>}</div>
            <span><u>{short(ph.name)}</u><s>{i + 1}</s></span>
          </button>))}
        </div>
      </Card>

      <Card className="span4" title="Timeline">
        <ol className="route compact">{s.phases.map((ph) => (
          <li key={ph.id} className={ph.id === s.cur?.id ? "now" : ph.total && ph.pct === 100 ? "done" : ""}>
            <button onClick={() => openPhase(ph.id)}>{short(ph.name)}</button><time>{fmt(ph.end)}</time></li>))}</ol>
      </Card>

      <Card className="span6" title="Do this next" note={s.cur?.why} go={[to("plan"), "Open the full plan"]}>
        {next.length ? <ul className="list">{next.map((t) => <li key={t.id}><span className="grow">{t.title}<small>{t.due && `Due ${fmt(t.due)}`}</small></span><a className="chip" href={to("guide")} onClick={() => askGuide(t.title)}>Ask the guide</a></li>)}</ul>
          : <p className="empty">All tasks are done. Check the Documents page, then submit.</p>}
      </Card>

      <Card className="span6" title="Team" go={[to("team"), "Open team"]}>
        <ul className="list">{mem.map((m) => { const own = s.tasks.filter((t) => t.assignee === m.id); const d = own.filter((t) => t.done).length;
          return (<li key={m.id}><Avatar name={m.name} /><span className="grow">{m.name}<small>{m.role || "No role yet"}</small></span><span className="pill">{own.length ? `${d}/${own.length} done` : "No tasks"}</span></li>); })}</ul>
      </Card>

      <Card className="span12" title="Recently done">
        {recent.length ? <ul className="list">{recent.map((t) => { const who = mem.find((m) => m.id === t.by)?.name || "Team";
          return <li key={t.id}><Avatar name={who} /><span className="grow">{t.title}<small>{who}</small></span><time>{ago(t.at)}</time></li>; })}</ul>
          : <p className="empty">Nothing done yet. Tick your first task on the Plan page.</p>}
      </Card>
    </div>
  </>);
}
