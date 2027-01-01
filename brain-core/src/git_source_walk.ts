/**
 * git_source_walk.ts — Gitignore-Aware Source File Enumerator for @fac/brain-core.
 *
 * When `rootPath` is inside a Git worktree, enumerates tracked + unignored files via
 * `git ls-files --cached --others --exclude-standard -z` so multi-GB gitignored
 * state/container/worktree directories are NEVER walked. Falls back to sorted
 * directory recursion for non-Git directories, always pruning `skipDirs` and dotfiles.
 */

import * as Fs from "node:fs";
import * as Path from "node:path";

export const DEFAULT_SOURCE_SKIP_DIRS: ReadonlySet<string> = new Set([
  "node_modules",
  ".git",
  "__pycache__",
  ".pytest_cache",
  "dist",
  ".venv",
  "venv",
  "fixtures",
  "testing",
  "tests",
  "test",
  "visual",
  "docs",
  "build",
  "out",
  ".next",
  ".turbo",
  "data",
  "reports",
  "baseline",
  "graphify-out",
  "cache",
  "artifacts",
  "state",
  "containers",
  "worktrees",
  ".agy-ct",
  ".cm-worktrees",
  ".codegraph",
  ".omp",
]);

function hasSkippedSegment(relPath: string, skipDirs: ReadonlySet<string>): boolean {
  const parts = relPath.split(/[\\/]+/).filter(Boolean);
  // Check directory segments (all except filename) + hidden segments
  for (let i = 0; i < parts.length - 1; i++) {
    const seg = parts[i]!;
    if (skipDirs.has(seg) || seg.startsWith(".")) {
      return true;
    }
  }
  const base = parts[parts.length - 1] ?? "";
  if (base.startsWith(".")) return true;
  return false;
}

function tryGitLsFiles(
  absDir: string,
  allowedExts: ReadonlySet<string>,
  skipDirs: ReadonlySet<string>,
): string[] | null {
  const check = Bun.spawnSync(["git", "-C", absDir, "rev-parse", "--is-inside-work-tree"], {
    stdout: "pipe",
    stderr: "pipe",
  });
  if (check.exitCode !== 0 || new TextDecoder().decode(check.stdout).trim() !== "true") {
    return null;
  }

  const ls = Bun.spawnSync(
    ["git", "-C", absDir, "ls-files", "--cached", "--others", "--exclude-standard", "-z"],
    {
      stdout: "pipe",
      stderr: "pipe",
      maxBuffer: 64 * 1024 * 1024,
    },
  );
  if (ls.exitCode !== 0) {
    return null;
  }

  const raw = new TextDecoder().decode(ls.stdout);
  if (!raw) return [];

  const out: string[] = [];
  for (const rel of raw.split("\0")) {
    if (!rel) continue;
    if (hasSkippedSegment(rel, skipDirs)) continue;
    const ext = Path.extname(rel).toLowerCase();
    if (!allowedExts.has(ext)) continue;
    const full = Path.join(absDir, rel);
    try {
      if (Fs.existsSync(full) && Fs.statSync(full).isFile()) {
        out.push(full);
      }
    } catch (statErr) {
      const code = (statErr as NodeJS.ErrnoException)?.code;
      if (code !== "ENOENT") {
        process.stderr.write(
          `[git_source_walk] stat(${full}) skipped: ${statErr instanceof Error ? statErr.message : String(statErr)}\n`,
        );
      }
    }
  }
  out.sort((a, b) => a.localeCompare(b));
  return out;
}

export function listGitAwareSourceFiles(
  rootPath: string,
  allowedExts: ReadonlySet<string>,
  skipDirs: ReadonlySet<string> = DEFAULT_SOURCE_SKIP_DIRS,
): string[] {
  const abs = Path.resolve(rootPath);
  if (!Fs.existsSync(abs)) {
    throw new Error(`SOURCE_WALK_TARGET_MISSING: target path does not exist: ${abs}`);
  }
  const st = Fs.statSync(abs);
  if (st.isFile()) {
    return allowedExts.has(Path.extname(abs).toLowerCase()) ? [abs] : [];
  }

  const gitFiles = tryGitLsFiles(abs, allowedExts, skipDirs);
  if (gitFiles !== null) {
    return gitFiles;
  }

  const out: string[] = [];
  const walk = (dir: string): void => {
    const entries = Fs.readdirSync(dir, { withFileTypes: true }).sort((a, b) =>
      a.name.localeCompare(b.name),
    );
    for (const entry of entries) {
      if (skipDirs.has(entry.name) || entry.name.startsWith(".")) continue;
      const full = Path.join(dir, entry.name);
      if (entry.isDirectory()) {
        walk(full);
      } else if (entry.isFile() && allowedExts.has(Path.extname(entry.name).toLowerCase())) {
        out.push(full);
      }
    }
  };
  walk(abs);
  return out;
}
