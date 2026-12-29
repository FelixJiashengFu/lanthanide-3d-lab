import { existsSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

process.chdir(fileURLToPath(new URL("../", import.meta.url)));
const env = join("work", "engine-env");
const python = join(env, process.platform === "win32" ? "Scripts/python.exe" : "bin/python");
const args = process.argv.slice(2);
function run(command, ...parameters) {
  const result = spawnSync(command, parameters, {
    stdio: "inherit",
    env: { ...process.env, PYTHONUTF8: "1" },
  });
  if (result.error) throw result.error;
  if (result.status !== 0) process.exit(result.status ?? 1);
}

if (args[0] === "--setup") {
  if (!existsSync(python)) run("uv", "venv", "--python", "3.12", env);
  const install = ["pip", "install", "--python", python];
  if (process.platform === "darwin") run("uv", ...install, "torch==2.8.0");
  else run("uv", ...install, "--index", "https://download.pytorch.org/whl/cpu", "torch==2.8.0+cpu");
  run("uv", ...install, "-r", "engine/requirements.txt");
  run(python, "engine/weights.py");
} else {
  if (!existsSync(python)) {
    console.error("Run npm run ai:setup to prepare the local Python environment.");
    process.exit(1);
  }
  await import("./offline.mjs");
  run(python, "-u", "engine/serve.py", ...args);
}
