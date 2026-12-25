// Starting plan for a student project. Everything here is only a starting point:
// the student can rename, delete, add and re-date any item inside the app.
export const TYPES = {
  web: { label: "Website or web app", tools: [
    ["VS Code", "Write code", "https://code.visualstudio.com"],
    ["Git and GitHub", "Save every change and work together", "https://github.com"],
    ["Figma", "Draw screens before coding", "https://www.figma.com"],
    ["React + Vite", "Build the front end", "https://vite.dev"],
    ["Supabase or Firebase", "Database and login without writing a server", "https://supabase.com"],
    ["Vercel", "Put the site online for free", "https://vercel.com"]],
    build: ["Set up the repo, folders and a README", "Build the login or first main screen", "Connect the database", "Build the main feature end to end"] },
  mobile: { label: "Mobile app", tools: [
    ["Android Studio or Flutter", "Build and run the app", "https://developer.android.com/studio"],
    ["Git and GitHub", "Save every change and work together", "https://github.com"],
    ["Figma", "Draw screens before coding", "https://www.figma.com"],
    ["Firebase", "Database and login", "https://firebase.google.com"]],
    build: ["Create the app project and run an empty app on a phone", "Build the first screen", "Connect the database", "Build the main feature end to end"] },
  iot: { label: "Hardware or IoT", tools: [
    ["Arduino IDE or PlatformIO", "Program the board", "https://www.arduino.cc/en/software"],
    ["Wokwi", "Test circuits online before buying parts", "https://wokwi.com"],
    ["Fritzing or draw.io", "Draw the circuit and block diagram", "https://fritzing.org"],
    ["Git and GitHub", "Save code and files", "https://github.com"]],
    build: ["Buy or borrow every part and check each one works alone", "Build the circuit on a breadboard", "Read one sensor and show the value", "Connect the parts into the full system"] },
  ml: { label: "AI or data project", tools: [
    ["Google Colab", "Run Python notebooks free", "https://colab.research.google.com"],
    ["Kaggle datasets", "Find data to train on", "https://www.kaggle.com/datasets"],
    ["scikit-learn", "Simple machine learning models", "https://scikit-learn.org"],
    ["Git and GitHub", "Save notebooks and code", "https://github.com"]],
    build: ["Find and clean the dataset", "Train the simplest possible model first", "Measure it and write the result down", "Improve it, then wrap it in a small demo"] },
  research: { label: "Research or survey", tools: [
    ["Google Forms", "Collect survey answers", "https://forms.google.com"],
    ["Zotero", "Keep and format references", "https://www.zotero.org"],
    ["Google Sheets or Excel", "Clean and chart your data", "https://sheets.google.com"]],
    build: ["Write the questions and test them on 3 people", "Collect the answers", "Clean the data", "Analyse and chart the results"] },
};

const PHASES = [
  { name: "1. Choose and define", w: 8, why: "A clear, small idea saves months. Decide exactly what you will build and what you will not.",
    tips: ["Pick a problem you can finish in the time you have.", "Small and finished beats big and half done.", "Your supervisor must approve the title and scope."],
    tasks: ["Write the problem in 2 sentences", "List who will use it and what they need", "List 5 must-have features and 5 later features", "Write what you will NOT build", "Get the title and scope approved by your supervisor"] },
  { name: "2. Team and rules", w: 6, why: "Most team projects fail from unclear roles, not from hard code.",
    tips: ["Every task needs one owner.", "Meet at a fixed time every week.", "Agree how to decide when you disagree."],
    tasks: ["Give each member a role", "Fix a weekly meeting time", "Create the shared folder and code repository", "Write 5 working rules (reply time, review, deadlines)"] },
  { name: "3. Plan and timeline", w: 8, why: "Work backward from the submission date and keep a buffer for problems.",
    tips: ["Add at least 2 weeks of buffer before the final date.", "Check college dates for reviews and report submission."],
    tasks: ["Write the phases and dates (this dashboard did a first draft)", "Add the college review dates", "Write the 5 biggest risks and a backup for each", "Decide the weekly check-in routine"] },
  { name: "4. Research and design", w: 16, why: "Design on paper first. Mistakes are cheap here and expensive later.",
    tips: ["Study 3 to 5 similar projects and note what they miss.", "Draw before you build: screens, diagram, data.", "Choose tools you can learn in a week."],
    tasks: ["Study 3 to 5 similar existing projects", "Write the requirements (what the system must do)", "Draw the main screens or block diagram", "Draw how data is stored and how parts talk to each other", "Choose the tools and tech", "Show the design to your supervisor and note feedback"] },
  { name: "5. Build", w: 30, why: "Build the smallest working version first, then add features one at a time.",
    tips: ["Save your work to Git every day.", "Review each other's work before merging.", "Demo something working every week.", "Stop adding features two weeks before submission."],
    tasks: ["Build the smallest working version of the whole idea", "Build must-have feature 1", "Build must-have feature 2", "Build must-have feature 3", "Review each other's work", "Freeze features (no new ones after this)"] },
  { name: "6. Test", w: 12, why: "Testing shows your supervisor and examiners that the system really works.",
    tips: ["Keep screenshots and tables of every test.", "Ask people outside the team to try it."],
    tasks: ["Write a test checklist (what to test, expected result)", "Run every test and record the result", "Let 3 people outside the team try it and note problems", "Fix the serious problems and test again"] },
  { name: "7. Deploy and demo", w: 8, why: "A project nobody can open scores low. Put it online and rehearse the demo.",
    tips: ["Record a backup demo video in case the internet fails.", "Keep one clean copy that you never touch before the demo."],
    tasks: ["Put the project online or build the final version", "Write the demo script (3 to 5 minutes)", "Rehearse the demo twice with the full team", "Record a backup demo video"] },
  { name: "8. Report and viva", w: 12, why: "The report and viva decide a big part of your marks. Start writing early.",
    tips: ["Write the report while building, not at the end.", "Every member must be able to explain the whole project.", "Check the plagiarism limit of your college."],
    tasks: ["Write the report chapters", "Add references in your college format", "Run the plagiarism check and fix", "Make the presentation slides", "Practice likely viva questions", "Final submission and print or upload"] },
];

const DOCS = ["Project proposal or synopsis", "Problem statement and objectives", "Literature survey (existing systems)", "Requirements document (SRS)", "System design (diagrams, architecture)", "Database or data design", "Test plan and test report", "User manual", "Source code link (GitHub)", "Weekly progress reports", "Final project report", "Presentation slides", "Demo video", "Plagiarism report", "Supervisor and department forms"];
const ROLE_TIPS = ["Team Lead", "Developer", "Designer", "Tester", "Documentation", "Researcher", "Presenter"];
export { ROLE_TIPS };

const id = () => Math.random().toString(36).slice(2, 9);
const day = 864e5;
const iso = (t) => new Date(t).toISOString().slice(0, 10);

export function newCode() {
  const a = new Uint8Array(9); crypto.getRandomValues(a);
  return Array.from(a, (x) => "abcdefghjkmnpqrstuvwxyz23456789"[x % 31]).join("");
}

export function buildProject({ title, type, deadline, members, supervisor }) {
  const t = Date.now();
  const start = new Date(); start.setHours(0, 0, 0, 0);
  const total = Math.max(30, Math.round((new Date(deadline) - start) / day));
  const T = TYPES[type] || TYPES.web;
  const mem = members.filter((m) => m.name.trim()).map((m, i) => ({ id: id(), name: m.name.trim(), role: m.role.trim(), o: i, u: t }));
  const p = { v: 1, meta: { title: title.trim(), type, description: "", deadline, supervisor: supervisor || "", college: "", u: t },
    members: mem, phases: [], tasks: [], docs: [], tools: [], tips: [] };
  let cursor = start.getTime(), ti = 0;
  const sum = PHASES.reduce((a, x) => a + x.w, 0);
  PHASES.forEach((ph, i) => {
    const days = Math.max(2, Math.round((total * ph.w) / sum));
    const pid = id();
    p.phases.push({ id: pid, name: ph.name, why: ph.why, start: iso(cursor), end: iso(Math.min(cursor + days * day, new Date(deadline).getTime())), o: i, u: t });
    const list = i === 4 ? [...T.build, ...ph.tasks.slice(1)] : ph.tasks;
    list.forEach((x) => p.tasks.push({ id: id(), phase: pid, title: x, assignee: "", due: iso(cursor + days * day), done: false, o: ti++, u: t }));
    ph.tips.forEach((x, j) => p.tips.push({ id: id(), phase: pid, text: x, o: j, u: t }));
    cursor += days * day;
  });
  DOCS.forEach((d, i) => p.docs.push({ id: id(), title: d, status: "todo", owner: "", due: "", link: "", o: i, u: t }));
  [["This dashboard", "Plan, tick tasks, see progress", ""], ["Google Docs or Word", "Write the report together", "https://docs.google.com"], ["draw.io", "Draw diagrams for the design chapter", "https://app.diagrams.net"], ...T.tools]
    .forEach(([name, purpose, link], i) => p.tools.push({ id: id(), name, purpose, link, o: i, u: t }));
  return p;
}
