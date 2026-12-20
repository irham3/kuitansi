// Forks BNB Chain at the block 0xbow's ASP has indexed, so the snapshot and the
// forked chain describe the same history.
import { spawn } from "node:child_process";
import { BNB } from "../src/pool/bnb";

export async function startFork(forkUrl: string, port: number) {
  const snapshot = (await (
    await fetch(`${BNB.aspUrl}/56/public/event-snapshot/payload?entrypoint=${BNB.deployment.entrypointAddress}`)
  ).json()) as { snapshotBlockNumber: string };
  const url = `http://127.0.0.1:${port}`;
  const body = JSON.stringify({ jsonrpc: "2.0", id: 1, method: "eth_chainId", params: [] });
  const ping = () =>
    fetch(url, { method: "POST", headers: { "content-type": "application/json" }, body }).then(
      (response) => response.ok,
      () => false,
    );
  if (await ping()) throw new Error(`Port ${port} is already serving a chain; refusing to use it`);
  // A shell watches this process so the fork never outlives it, however it ends.
  const watchdog = 'anvil "$@" & a=$!; trap "kill $a" EXIT; trap "exit" INT TERM; while kill -0 "$PARENT" 2>/dev/null && kill -0 $a; do sleep 1; done';
  const args = ["--fork-url", forkUrl, "--fork-block-number", snapshot.snapshotBlockNumber, "--port", String(port), "--retries", "20", "--no-rate-limit"];
  const child = spawn("sh", ["-c", watchdog, "sh", ...args], { stdio: "ignore", env: { ...process.env, PARENT: String(process.pid) } });
  for (let attempt = 0; attempt < 120; attempt++) {
    const ready = await ping();
    if (child.exitCode !== null) break;
    if (ready) return { url, stop: () => child.kill() };
    await new Promise((done) => setTimeout(done, 500));
  }
  throw new Error("anvil did not start; check FORK_URL and that port is free");
}
