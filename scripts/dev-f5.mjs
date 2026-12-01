import { spawn, spawnSync } from "node:child_process";
import { existsSync, unlinkSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const projectDir = path.resolve(__dirname, "..");
const nextBin = path.join(projectDir, "node_modules", "next", "dist", "bin", "next");
const lockPath = path.join(projectDir, ".next", "dev", "lock");
const shouldOpenDirectly = process.argv.includes("--open");

function stripAnsi(text) {
  return text.replace(/\x1b\[[0-9;]*m/g, "");
}

function openInBrowser(url) {
  if (process.platform === "win32") {
    spawn("cmd", ["/c", "start", "", url], { detached: true, stdio: "ignore" }).unref();
  } else if (process.platform === "darwin") {
    spawn("open", [url], { detached: true, stdio: "ignore" }).unref();
  } else {
    spawn("xdg-open", [url], { detached: true, stdio: "ignore" }).unref();
  }
}

async function isYuTaraAlive(url, timeoutMs = 4000) {
  try {
    const res = await fetch(url, { signal: AbortSignal.timeout(timeoutMs) });
    if (!res.ok) return false;
    const html = await res.text();
    return html.includes("YuTara");
  } catch {
    return false;
  }
}

async function findRunningYuTaraUrl(extraUrl = null) {
  const candidates = [
    extraUrl,
    "http://localhost:3000",
    "http://localhost:3001",
    "http://localhost:3002",
  ].filter(Boolean);

  for (const url of [...new Set(candidates)]) {
    if (await isYuTaraAlive(url, 4000)) {
      return url;
    }
  }
  return null;
}

async function waitForReady(url, child, isAlreadyRunning) {
  for (let attempt = 0; attempt < 40; attempt += 1) {
    if (isAlreadyRunning() || child.exitCode !== null) return false;
    try {
      const res = await fetch(url, { signal: AbortSignal.timeout(15000) });
      if (res.status < 500) {
        return true;
      }
    } catch {
      // Server still compiling or warming up; retry shortly.
    }
    await new Promise((resolve) => setTimeout(resolve, 500));
  }
  return false;
}

function emitReady(url) {
  process.stdout.write(`\nYUTARA_READY ${url}\n`);
  if (shouldOpenDirectly) {
    openInBrowser(url);
  }
}

function killTree(pid) {
  if (!pid) return;
  if (process.platform === "win32") {
    spawnSync("taskkill", ["/PID", String(pid), "/T", "/F"], { stdio: "ignore" });
  } else {
    try {
      process.kill(pid, "SIGTERM");
    } catch {
      // already exited
    }
  }
}

async function main() {
  if (!existsSync(nextBin)) {
    process.stderr.write(
      `Missing Next.js binary at ${nextBin}. Run "npm install" inside ${projectDir} first.\n`,
    );
    process.exit(1);
  }

  const runningUrl = await findRunningYuTaraUrl();
  if (runningUrl) {
    process.stdout.write(`YuTara dev server is already running at ${runningUrl}.\n`);
    emitReady(runningUrl);
    // Keep the process alive briefly so VS Code serverReadyAction finishes opening the browser.
    setTimeout(() => process.exit(0), 2500);
    return;
  }

  // Clear a stale Next.js lock file if no YuTara server is actually responding.
  if (existsSync(lockPath)) {
    try {
      unlinkSync(lockPath);
      process.stdout.write("Cleared stale .next/dev/lock file.\n");
    } catch {
      // File is actively locked by another running Next.js instance; let Next report it cleanly.
    }
  }

  const child = spawn(process.execPath, [nextBin, "dev"], {
    cwd: projectDir,
    shell: false,
    stdio: ["inherit", "pipe", "pipe"],
    env: { ...process.env, FORCE_COLOR: "1" },
  });

  let candidateUrl = null;
  let existingServerUrl = null;
  let readyEmitted = false;
  let alreadyRunning = false;
  let pollingStarted = false;

  const startPolling = async (url) => {
    if (pollingStarted || readyEmitted || alreadyRunning) return;
    pollingStarted = true;
    const alive = await waitForReady(url, child, () => alreadyRunning);
    if (alive && !readyEmitted && !alreadyRunning && child.exitCode === null) {
      readyEmitted = true;
      emitReady(url);
    }
  };

  const handleChunk = (chunk, targetStream) => {
    targetStream.write(chunk);
    const clean = stripAnsi(chunk.toString("utf8"));

    if (/Another next dev server is already running|Unable to acquire lock/i.test(clean)) {
      alreadyRunning = true;
    }

    const urlMatch = clean.match(/Local:\s+(https?:\/\/localhost:\d+)/);
    if (urlMatch) {
      if (alreadyRunning) {
        existingServerUrl = urlMatch[1];
      } else {
        candidateUrl = urlMatch[1];
      }
    }

    if (!alreadyRunning && !readyEmitted && candidateUrl && /Ready in\s+/i.test(clean)) {
      void startPolling(candidateUrl);
    }
  };

  child.stdout.on("data", (chunk) => handleChunk(chunk, process.stdout));
  child.stderr.on("data", (chunk) => handleChunk(chunk, process.stderr));

  child.on("exit", async (code) => {
    if (!readyEmitted && alreadyRunning) {
      const existing = await findRunningYuTaraUrl(existingServerUrl);
      if (existing) {
        readyEmitted = true;
        process.stdout.write(`YuTara is already running — opening ${existing}\n`);
        emitReady(existing);
        setTimeout(() => process.exit(0), 2500);
        return;
      }
    }
    process.exit(code ?? 0);
  });

  const cleanup = () => {
    killTree(child.pid);
    process.exit(0);
  };

  process.on("SIGINT", cleanup);
  process.on("SIGTERM", cleanup);
  process.on("SIGHUP", cleanup);
}

main().catch((err) => {
  process.stderr.write(`${err instanceof Error ? err.stack || err.message : String(err)}\n`);
  process.exit(1);
});
