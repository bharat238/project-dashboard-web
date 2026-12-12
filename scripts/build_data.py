import re, json, glob, os
V = "/home/claude/work/LodgeLink-Vault"
members = {"M1": "Bharat", "M2": "Abhishek", "M3": "Akash"}
lib = open(f"{V}/05 Prompts/Prompt Library.md", encoding="utf-8").read()
prompts = {}
for m in re.finditer(r"^## (P\d\d)\nOwner: (\w+)\n\n\*\*P\d\d: (.+?)\*\*\n(.*?)\n```text\n(.*?)\n```\n\* Done when: (.*?)\n\* Check it yourself: (.*?)\n\* Words to learn: (.*?)(?:\n|$)", lib, re.M | re.S):
    prompts[m.group(1)] = {"id": m.group(1), "owner": m.group(2), "title": m.group(3), "about": m.group(4).strip(), "text": m.group(5), "done": m.group(6), "check": m.group(7), "words": m.group(8)}
helpers = [{"id": a, "title": b, "text": c} for a, b, c in re.findall(r"^### (H\d) ([^\n]+)\n```text\n(.*?)\n```", lib, re.M | re.S)]
days = []
for f in sorted(glob.glob(f"{V}/04 Daily/*.md")):
    t = open(f, encoding="utf-8").read()
    date = os.path.basename(f)[:10]
    m = re.search(r"^# Day (\d+): (\w+ \d+ \w+): (.+)$", t, re.M)
    n, theme = int(m.group(1)), m.group(3).strip()
    tasks = {}; learnt = {}
    for k in members:
        b = re.search(rf"<!-- today:{k} -->\n(.*?)<!-- end:{k} -->", t, re.S)
        items = re.findall(r"^- \[[ x]\] (.+)$", b.group(1), re.M) if b else []
        out = []
        for i, s in enumerate(items):
            o = {"id": f"d{n}-{k}-{i+1}", "text": s.strip()}
            pm = re.match(r"(?:Prompt|Run) (P\d\d)\b", s)
            if pm and pm.group(1) in prompts: o["prompt"] = pm.group(1)
            out.append(o)
        tasks[k] = out
        lm = re.search(rf"<!-- end:{k} -->\s*\n\*\*Learn \(30 min\):\*\* (.*?)(?: See \[\[Glossary\]\]\.)?\n", t)
        learnt[k] = lm.group(1).strip() if lm else ""
    days.append({"day": n, "date": date, "theme": theme, "tasks": tasks, "learn": learnt})
learn = {}
for k, i in zip(members, (1, 2, 3)):
    t = open(f"{V}/07 Learn/Member {i} Path.md", encoding="utf-8").read()
    role = re.match(r"# Member \d: (.+)", t).group(1)
    items = re.findall(r"^- \[ \] (.+)$", t, re.M)
    learn[k] = {"role": role, "items": [{"id": f"l-{k}-{j+1}", "text": s} for j, s in enumerate(items)]}
data = {
  "deadline": "2027-01-07",
  "members": [{"key": k, "name": n, "role": learn[k]["role"]} for k, n in members.items()],
  "milestones": [
    {"id": "r1", "title": "Report 1", "date": "2026-12-12", "goal": "Repo, CI, database, screen mock ups"},
    {"id": "r2", "title": "Report 2", "date": "2026-12-19", "goal": "Login, rooms, check in (fake router), APK on phone"},
    {"id": "r3", "title": "Report 3", "date": "2026-12-26", "goal": "Checkout, real router cut off, live call"},
    {"id": "r4", "title": "Report 4", "date": "2027-01-02", "goal": "Whole journey, deployed, feature freeze"},
    {"id": "fin", "title": "Final submission", "date": "2027-01-07", "goal": "Release, documents, demo"}],
  "learn": learn, "prompts": prompts, "helpers": helpers,
  "endOfDay": ["Ran lint, typecheck and tests", "Committed and pushed my branch (this is the backup)", "Opened or updated a pull request", "Reviewed one teammate pull request", "Ticked finished boxes. Unticked boxes move to tomorrow", "Wrote my 3 lines: built today, problem, next step"],
  "standup": "9:30 stand up (10 minutes). Each says: finished yesterday, doing today, blocked by. Then git checkout main and git pull.",
  "days": days}
json.dump(data, open("src/data.json", "w"), ensure_ascii=False, indent=1)
tot = sum(len(d["tasks"][k]) for d in days for k in members)
print(len(prompts), "prompts", len(helpers), "helpers", sum(1 for d in days for k in members for t in d["tasks"][k] if "prompt" in t), "tasks with prompt", sum(1 for d in days for k in members if d["learn"][k]), "learn lines"); print(len(days), "days", tot, "tasks", {k: sum(len(d["tasks"][k]) for d in days) for k in members})
print([ (d["day"], [len(d["tasks"][k]) for k in members]) for d in days if min(len(d["tasks"][k]) for k in members)==0])
