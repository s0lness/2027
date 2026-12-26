import { join } from "node:path";

const racine = join(import.meta.dir, "..", "..");
Bun.spawnSync(["git", "pull", "-q", "--ff-only"], { cwd: racine, windowsHide: true });
const r = Bun.spawnSync([process.execPath, "veille/veille.ts", "relever"], { cwd: racine, stdout: "pipe", stderr: "pipe", windowsHide: true });
if (r.stderr.length) console.error(r.stderr.toString().trim());
if (r.exitCode) process.exit(r.exitCode);
if (r.stdout.length) console.log(`Relevé des sites :\n\n${r.stdout.toString().trim()}`);
