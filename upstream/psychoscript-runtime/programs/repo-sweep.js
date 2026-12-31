// repo-sweep — census every git repo under a root: which are dirty, on which branch.
// COMPILED FROM: the batch-audit recipe (agent-loop version burned 5-15 turns).
// Bindings: { reposRoot: string }  (absolute path)
// Returns:  { checked: number, dirty: [{ repo, branch, dirtyFiles }] }
//           branch is "(no commits)" for a fresh git-init repo (HEAD unborn).
// Budgets:  timeoutMs 60000, maxOutputBytes 16384 recommended.
const entries = await fs.list(reposRoot, 500);
const dirty = [];
let checked = 0;
for (const e of entries) {
  if (!e.isDir) continue;
  const p = reposRoot + "/" + e.name;
  const gitDir = await fs.stat(p + "/.git");
  if (!gitDir.exists) continue;
  checked += 1;
  const status = await git.status(p);
  const files = status ? status.split("\n").filter(Boolean) : [];
  if (files.length > 0) {
    let branch = "(unknown)";
    try {
      branch = (await git.branch(p)).trim() || "(detached)";
    } catch (err) {
      branch = "(no commits)";
    }
    dirty.push({ repo: e.name, branch, dirtyFiles: files.length });
  }
}
return { checked, dirty };
