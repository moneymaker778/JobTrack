import { MongoMemoryServer } from "mongodb-memory-server-core";
import { randomBytes } from "node:crypto";

// A separate loopback-only preview. Never inherit an Atlas URI or real signing key.
const db = await MongoMemoryServer.create();
Object.assign(process.env, {
  MONGO_URI: db.getUri("demo"), JWT_SECRET: randomBytes(48).toString("hex"),
  LOCAL_DEMO: "1", BIND_HOST: "127.0.0.1", NODE_ENV: "development",
  CLIENT_URL: "http://127.0.0.1:5120", PORT: "5120", TRUST_PROXY: "0"
});
console.log("Temporary local demo at http://127.0.0.1:5120. Data disappears on shutdown.");
const { app } = await import("./server.js");
app.once("shutdown", () => db.stop());
