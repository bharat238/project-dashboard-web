import { ThemeToggle, Icon } from "../ui.jsx";
import { readCache } from "../lib.js";

const PHASES = ["Choose and define", "Team and rules", "Plan and timeline", "Research and design", "Build", "Test", "Deploy and demo", "Report and viva"];
const FEATURES = [
  ["plan", "A ready plan", "Eight phases with tasks, dates and tips, worked back from your submission date."],
  ["team", "Clear team roles", "Give every task one owner and see who is doing what."],
  ["docs", "Every document", "Track each file your college may ask for, from synopsis to final report."],
  ["tools", "Right tools", "A short list for your project type, free options first."],
  ["guide", "A guide, not a ghostwriter", "It explains the next step. It does not write your project for you."],
  ["overview", "Live for the whole team", "Share one link. Everyone sees the same progress."],
];

export default function Landing() {
  const last = localStorage.getItem("pm-last");
  const saved = last && readCache(last);
  return (
    <div className="public">
      <nav className="pnav">
        <a className="logo" href="#/">Student Project Manager</a>
        <div>
          {saved && <a className="btn ghost hide-sm" href={`#/${last}/overview`}>Continue project</a>}
          <ThemeToggle />
          <a className="btn" href="#/new">Add project</a>
        </div>
      </nav>

      <header className="hero">
        <p className="kicker">For final year students</p>
        <h1>Know exactly what to do next in your project.</h1>
        <p className="lede">Tell us your idea and team. You get a ready plan with tasks, dates, documents, tools and a guide who explains each step.</p>
        <div className="row center">
          <a className="btn lg" href="#/new">Start your project <Icon n="next" /></a>
          {saved && <a className="btn ghost lg" href={`#/${last}/overview`}>Continue “{saved.meta.title}”</a>}
        </div>
      </header>

      <div className="stage" aria-label="Example of the dashboard">
        <div className="stage-tab">Example dashboard</div>
        <div className="stage-body">
          <div className="demo-stats">
            <div className="card"><span>Complete</span><strong>38%</strong></div>
            <div className="card"><span>Tasks done</span><strong>16<small>/42</small></strong></div>
            <div className="card ticket"><span>Days left</span><strong>74</strong></div>
          </div>
          <div className="card">
            <div className="chart demo">{[100, 100, 100, 55, 12, 0, 0, 0].map((v, i) => (
              <div key={i} className={`cbar ${i === 3 ? "now" : ""}`}><div className="track"><i style={{ height: v + "%" }} />{i === 3 && <em style={{ bottom: v + "%" }}>{v}%</em>}</div><span>{i + 1}</span></div>))}
            </div>
          </div>
        </div>
      </div>

      <section className="block">
        <h2>What it is</h2>
        <p className="sub">A project manager made for teams who have never run a project before.</p>
        <div className="features">{FEATURES.map(([i, t, d]) => <article className="card" key={t}><span className="badge"><Icon n={i} /></span><h3>{t}</h3><p>{d}</p></article>)}</div>
      </section>

      <section className="block split2">
        <div>
          <h2>Your whole project, in order</h2>
          <p className="sub">Start at phase one. Finish at the viva. Rename, add or delete anything.</p>
          <a className="btn" href="#/new">Add project</a>
        </div>
        <ol className="route card">{PHASES.map((x) => <li key={x}>{x}</li>)}</ol>
      </section>

      <footer className="pfoot">No password needed. Your project opens with its private link.</footer>
    </div>);
}
