import { MongoMemoryServer } from "mongodb-memory-server-core";
import { spawn } from "node:child_process";
import { randomBytes } from "node:crypto";
import { once } from "node:events";
import { setTimeout as delay } from "node:timers/promises";

const browser = process.argv.includes("--browser");
const db = await MongoMemoryServer.create();
const env = {
  ...process.env, MONGO_URI: db.getUri("jobtrack_test"), PORT: "5119",
  JWT_SECRET: randomBytes(48).toString("hex"), NODE_ENV: browser ? "production" : "test",
  BIND_HOST: "127.0.0.1", CLIENT_URL: "http://localhost:5119", TRUST_PROXY: "0"
};
const run = args => spawn(process.execPath, args, { env, stdio: "inherit", windowsHide: true });
const server = run(["server.js"]);
try {
  for (let i = 0; i < 100; i++) {
    if (server.exitCode !== null) throw new Error("Test server stopped");
    const ready = await fetch("http://127.0.0.1:5119/api/health").catch(() => null);
    if (ready?.ok) break;
    if (i === 99) throw new Error("Test server not ready");
    await delay(150);
  }
  const suite = run(["--test", browser ? "test/browser.js" : "test/api.test.js"]);
  const [code] = await once(suite, "exit");
  process.exitCode = code ?? 1;
} finally {
  if (server.exitCode === null) {
    const ended = once(server, "exit");
    server.kill();
    await ended;
  }
  await db.stop();
}
