// Charge .env.local / .env sans dépendance (scripts d'administration uniquement).
import fs from "node:fs";
for (const f of [".env.local", ".env"]) {
  if (!fs.existsSync(f)) continue;
  for (const line of fs.readFileSync(f, "utf8").split(/\r?\n/)) {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
    if (m && !(m[1] in process.env)) process.env[m[1]] = m[2].replace(/^["']|["']$/g, "");
  }
}
export function need(name) {
  const v = process.env[name];
  if (!v) { console.error(`Variable manquante : ${name} (voir .env.example)`); process.exit(1); }
  return v;
}
