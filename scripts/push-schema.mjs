import "dotenv/config";
import { createClient } from "@libsql/client";
import { readFileSync } from "node:fs";

const db = createClient({
  url: process.env.TURSO_DATABASE_URL,
  authToken: process.env.TURSO_AUTH_TOKEN,
});

const sql = readFileSync("init.sql", "utf8").replace(/^\uFEFF/, "");
await db.executeMultiple(sql);

const r = await db.execute("select name from sqlite_master where type='table'");
console.log(r.rows.map((x) => x.name));