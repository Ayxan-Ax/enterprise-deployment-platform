import "dotenv/config";
import { createClient } from "@libsql/client";

const local = createClient({ url: "file:./dev.db" });
const remote = createClient({
  url: process.env.TURSO_DATABASE_URL,
  authToken: process.env.TURSO_AUTH_TOKEN,
});

const res = await local.execute("select name from sqlite_master where type='table'");
const tables = res.rows.map((r) => r.name).filter((t) => !t.startsWith("_") && !t.startsWith("sqlite_"));

for (const t of tables) {
  const { rows, columns } = await local.execute(`select * from "${t}"`);
  const cols = columns.map((c) => `"${c}"`).join(",");
  const marks = columns.map(() => "?").join(",");
  const stmts = rows.map((r) => ({
    sql: `insert or replace into "${t}" (${cols}) values (${marks})`,
    args: columns.map((c) => r[c]),
  }));
  await remote.batch([{ sql: "PRAGMA defer_foreign_keys=ON" }, ...stmts], "write");
  console.log(t, rows.length);
}
