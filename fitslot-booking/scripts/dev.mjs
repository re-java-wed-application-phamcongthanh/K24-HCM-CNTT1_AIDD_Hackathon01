import { spawn } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";

const rootDir = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const backendDir = path.join(rootDir, "backend");
const frontendDir = path.join(rootDir, "frontend");
const isWin = process.platform === "win32";

const backendCmd = isWin ? path.join(backendDir, "gradlew.bat") : "./gradlew";
const backend = spawn(backendCmd, ["bootRun"], {
  cwd: backendDir,
  stdio: "inherit",
  shell: isWin,
});

const frontend = spawn(isWin ? "npm.cmd" : "npm", ["run", "dev"], {
  cwd: frontendDir,
  stdio: "inherit",
  shell: isWin,
});

function shutdown() {
  if (!backend.killed) backend.kill();
  if (!frontend.killed) frontend.kill();
  process.exit(0);
}

process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);

backend.on("exit", (code) => {
  if (code !== null && code !== 0) {
    console.error(`[backend] exited with code ${code}`);
    shutdown();
  }
});

frontend.on("exit", (code) => {
  if (code !== null && code !== 0) {
    console.error(`[frontend] exited with code ${code}`);
    shutdown();
  }
});
