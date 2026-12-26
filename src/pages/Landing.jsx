import { ThemeToggle, Icon } from "../ui.jsx";
import { readCache } from "../lib.js";

const PHASES = ["Choose and define", "Team and rules", "Plan and timeline", "Research and design", "Build", "Test", "Deploy and demo", "Report and viva"];
const GET = [
  ["A plan with dates", "Eight phases and their tasks, worked backward from your submission date."],
  ["One owner for every task", "Your team sees who does what, and what is late."],
  ["The document list", "Synopsis, SRS, test report, final report and the rest, each with a status."],
  ["A guide that does not write for you", "It explains the next step so that you can do it and defend it in the viva."],
];
const HOW = [["Answer a few questions", "Your name, project title, type, submission date and team."], ["Get your plan", "Tasks, dates, documents and tools for your type of project."], ["Share one link", "Teammates pick their name and tick tasks together."]];

export default function Landing() {
  const last = localStorage.getItem("pm-last");
  const saved = last && readCache(last);
  return (
    <div className="landing">
      <nav className="lnav wrap">
        <a className="logo" href="#/">Student Project Manager</a>
        <div>
          {saved && <a className="textlink hide-sm" href={`#/${last}/overview`}>Continue “{saved.meta.title}”</a>}
          <ThemeToggle />
        </div>
      </nav>

      <header className="hero wrap">
        <div className="hero-copy">
          <p className="kicker">For final year student teams</p>
          <h1>Finish your project without guessing what comes next.</h1>
          <p className="lede">A project planner and guide for teams who have never run a project. Unclear roles and a late report cost marks. This shows your next step, every week, until the viva.</p>
          <div className="actions">
            <a className="btn primary lg" href="#/new">Plan my project <Icon n="next" /></a>
            <a className="textlink" href="#/new">Open a team link</a>
          </div>
          <p className="fine">About a minute. No password.</p>
        </div>
        <div className="map" aria-label="The eight phases of your project">
          <p className="map-title">Your route to submission</p>
          <ol>{PHASES.map((x, i) => <li key={x} className={i === 0 ? "here" : ""}><b>{i + 1}</b><span>{x}</span>{i === 0 && <em>Start here</em>}</li>)}</ol>
        </div>
      </header>

      <section className="wrap band">
        <h2>What your team gets</h2>
        <dl className="rows">{GET.map(([t, d]) => <div key={t}><dt>{t}</dt><dd>{d}</dd></div>)}</dl>
      </section>

      <section className="wrap band">
        <h2>How it starts</h2>
        <ol className="how">{HOW.map(([t, d], i) => <li key={t}><b>{i + 1}</b><h3>{t}</h3><p>{d}</p></li>)}</ol>
      </section>

      <section className="closer">
        <div className="wrap"><h2>Your submission date is fixed. Start the plan now.</h2><a className="btn primary lg" href="#/new">Plan my project <Icon n="next" /></a></div>
      </section>
    </div>);
}
