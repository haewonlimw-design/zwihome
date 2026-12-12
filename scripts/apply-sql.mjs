/**
 * Applies the SQL files in supabase/migrations to the zwihome-kr project.
 *
 * The sandbox has no route to Postgres (port 5432 is refused), so the SQL goes
 * through the Supabase Management API over HTTPS with the scoped PAT that the
 * vault holds as SUPABASE_MGMT_PAT.
 *
 * Usage: node scripts/apply-sql.mjs [file ...]   (default: every migration in order)
 */
import { readFile, readdir } from "node:fs/promises";
import path from "node:path";

const PROJECT_REF = process.env.SUPABASE_KR_REF ?? "dpmmfhnjfrfrcxzayxys";
const token = process.env.SUPABASE_MGMT_PAT;
if (!token) {
  console.error("SUPABASE_MGMT_PAT is not set");
  process.exit(1);
}

const dir = path.resolve("supabase/migrations");
const wanted = process.argv.slice(2);
const files = wanted.length
  ? wanted
  : (await readdir(dir)).filter((f) => f.endsWith(".sql")).sort();

async function runSql(sql, label) {
  const res = await fetch(`https://api.supabase.com/v1/projects/${PROJECT_REF}/database/query`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ query: sql }),
  });
  const text = await res.text();
  if (!res.ok) {
    throw new Error(`${label}: HTTP ${res.status} ${text.slice(0, 900)}`);
  }
  return text;
}

for (const file of files) {
  const isMig = path.basename(file) !== file && !file.includes("/");
  const filePath = path.isAbsolute(file) ? file : isMig ? path.join(dir, file) : path.resolve(file);
  const sql = await readFile(filePath, "utf8");
  process.stdout.write(`${path.basename(filePath)} ... `);
  try {
    const out = await runSql(sql, path.basename(filePath));
    console.log(`ok ${out.slice(0, 160).replace(/\s+/g, " ")}`);
  } catch (error) {
    console.log("FAILED");
    console.error(String(error.message ?? error));
    process.exit(1);
  }
}
console.log("all files applied");
