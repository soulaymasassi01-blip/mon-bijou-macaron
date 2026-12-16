// Passerelle de TEST imitant l'API Supabase (/rest/v1 → PostgREST, /auth/v1 et
// /storage/v1 simulés) pour exécuter le site et l'administration de bout en bout
// sans Docker. NE PAS utiliser en production : l'authentification réelle est
// assurée par Supabase Auth.
import http from "node:http";
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";

const PORT = Number(process.env.GATEWAY_PORT || 54321);
const PGRST = process.env.PGRST_URL || "http://127.0.0.1:54322";
const SECRET = process.env.JWT_SECRET;
const STORE = process.env.STORAGE_DIR;
const PSQL = JSON.parse(process.env.PSQL_ARGS); // ex. ["-h","/tmp/x","-p","54329","-U","postgres","-d","mbm"]
const users = new Map(); // email → { id, password, user_metadata }

const b64 = (o) => Buffer.from(typeof o === "string" ? o : JSON.stringify(o)).toString("base64url");
export function sign(payload) {
  const head = b64({ alg: "HS256", typ: "JWT" });
  const body = b64(payload);
  const sig = crypto.createHmac("sha256", SECRET).update(`${head}.${body}`).digest("base64url");
  return `${head}.${body}.${sig}`;
}
function verify(token) {
  const [h, b, s] = String(token || "").split(".");
  if (!s) return null;
  const sig = crypto.createHmac("sha256", SECRET).update(`${h}.${b}`).digest("base64url");
  if (sig !== s) return null;
  const p = JSON.parse(Buffer.from(b, "base64url").toString());
  return p.exp && p.exp < Date.now() / 1000 ? null : p;
}
const sql = (q) => execFileSync("psql", [...PSQL, "-At", "-v", "ON_ERROR_STOP=1", "-c", q], { encoding: "utf8" }).trim();
const lit = (v) => `'${String(v).replace(/'/g, "''")}'`;

function createUser(email, password, meta = {}) {
  const id = crypto.randomUUID();
  sql(`insert into auth.users (id, email, raw_user_meta_data) values (${lit(id)}, ${lit(email)}, ${lit(JSON.stringify(meta))}::jsonb)`);
  users.set(email, { id, password, user_metadata: meta });
  return id;
}
const userObj = (email, u) => ({ id: u.id, aud: "authenticated", role: "authenticated", email, app_metadata: { provider: "email" }, user_metadata: u.user_metadata, created_at: new Date().toISOString() });
function session(email) {
  const u = users.get(email);
  const now = Math.floor(Date.now() / 1000);
  const access_token = sign({ sub: u.id, email, role: "authenticated", aud: "authenticated", iat: now, exp: now + 3600 });
  return { access_token, token_type: "bearer", expires_in: 3600, expires_at: now + 3600, refresh_token: b64(email) + "." + crypto.randomUUID(), user: userObj(email, u) };
}

const readBody = (req) => new Promise((r) => { const c = []; req.on("data", (d) => c.push(d)); req.on("end", () => r(Buffer.concat(c))); });
const json = (res, code, o) => { res.writeHead(code, { "content-type": "application/json", "access-control-allow-origin": "*" }); res.end(JSON.stringify(o)); };

async function auth(req, res, url) {
  const p = url.pathname.replace("/auth/v1", "");
  const body = req.method === "GET" ? {} : JSON.parse((await readBody(req)).toString() || "{}");
  const bearer = (req.headers.authorization || "").replace(/^Bearer /i, "");
  if (p === "/token" && url.searchParams.get("grant_type") === "password") {
    const u = users.get(String(body.email).toLowerCase());
    if (!u || u.password !== body.password) return json(res, 400, { error: "invalid_grant", error_description: "Invalid login credentials", code: "invalid_credentials", msg: "Invalid login credentials" });
    return json(res, 200, session(String(body.email).toLowerCase()));
  }
  if (p === "/token" && url.searchParams.get("grant_type") === "refresh_token") {
    const email = Buffer.from(String(body.refresh_token).split(".")[0], "base64url").toString();
    if (!users.has(email)) return json(res, 400, { error: "invalid_grant", msg: "Invalid Refresh Token" });
    return json(res, 200, session(email));
  }
  if (p === "/user") {
    const claims = verify(bearer);
    if (!claims || claims.role !== "authenticated") return json(res, 401, { code: 401, msg: "invalid JWT" });
    const u = users.get(claims.email);
    if (req.method === "PUT" && body.password) u.password = body.password;
    return json(res, 200, userObj(claims.email, u));
  }
  if (p === "/logout") { res.writeHead(204); return res.end(); }
  if (p === "/recover") return json(res, 200, {});
  if (p === "/invite") {
    const claims = verify(bearer);
    if (claims?.role !== "service_role") return json(res, 403, { msg: "forbidden" });
    const email = String(body.email).toLowerCase();
    if (users.has(email)) return json(res, 422, { msg: "A user with this email address has already been registered" });
    createUser(email, crypto.randomUUID(), body.data || {});
    return json(res, 200, userObj(email, users.get(email)));
  }
  if (p.startsWith("/admin/users/") && p.endsWith("/logout")) { res.writeHead(204); return res.end(); }
  if (p === "/admin/users" && req.method === "POST") {
    const claims = verify(bearer);
    if (claims?.role !== "service_role") return json(res, 403, { msg: "forbidden" });
    const id = createUser(String(body.email).toLowerCase(), body.password, body.user_metadata || {});
    return json(res, 200, { ...userObj(body.email, users.get(String(body.email).toLowerCase())), id });
  }
  return json(res, 404, { msg: "not implemented in mock: " + p });
}

async function storage(req, res, url) {
  const p = decodeURIComponent(url.pathname.replace("/storage/v1", ""));
  let m;
  if (req.method === "GET" && (m = p.match(/^\/object\/public\/([^/]+)\/(.+)$/))) {
    if (m[1] !== "media") return json(res, 400, { message: "bucket not public" });
    return serve(res, m[1], m[2]);
  }
  if (req.method === "GET" && (m = p.match(/^\/object\/sign\/([^/]+)\/(.+)$/))) {
    const claims = verify(url.searchParams.get("token"));
    if (!claims || claims.path !== `${m[1]}/${m[2]}`) return json(res, 400, { message: "invalid signature" });
    return serve(res, m[1], m[2]);
  }
  const claims = verify((req.headers.authorization || "").replace(/^Bearer /i, ""));
  if (!claims || claims.role === "anon") return json(res, 403, { message: "Unauthorized" });
  if (req.method === "POST" && (m = p.match(/^\/object\/sign\/([^/]+)\/(.+)$/))) {
    const token = sign({ path: `${m[1]}/${m[2]}`, exp: Math.floor(Date.now() / 1000) + 600 });
    return json(res, 200, { signedURL: `/object/sign/${m[1]}/${m[2]}?token=${token}` });
  }
  if ((req.method === "POST" || req.method === "PUT") && (m = p.match(/^\/object\/([^/]+)\/(.+)$/))) {
    const buf = await readBody(req);
    let data = buf;
    const ct = req.headers["content-type"] || "";
    if (ct.startsWith("multipart/form-data")) {
      const boundary = ct.split("boundary=")[1];
      const parts = buf.toString("latin1").split("--" + boundary);
      const filePart = parts.find((x) => /filename=/.test(x)) || parts.find((x) => /name="file"|name=""/.test(x));
      const start = filePart.indexOf("\r\n\r\n") + 4;
      data = Buffer.from(filePart.slice(start, filePart.lastIndexOf("\r\n")), "latin1");
    }
    const file = path.join(STORE, m[1], m[2]);
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, data);
    fs.writeFileSync(file + ".ct", req.headers["x-content-type"] || (ct.startsWith("multipart") ? "application/octet-stream" : ct));
    return json(res, 200, { Id: crypto.randomUUID(), Key: `${m[1]}/${m[2]}` });
  }
  if (req.method === "DELETE" && (m = p.match(/^\/object\/([^/]+)$/))) {
    const { prefixes = [] } = JSON.parse((await readBody(req)).toString() || "{}");
    for (const f of prefixes) fs.rmSync(path.join(STORE, m[1], f), { force: true });
    return json(res, 200, prefixes.map((name) => ({ name })));
  }
  return json(res, 404, { message: "not implemented in mock: " + p });
}
function serve(res, bucket, key) {
  const file = path.join(STORE, bucket, key);
  if (!file.startsWith(STORE) || !fs.existsSync(file)) return json(res, 404, { message: "not found" });
  const ext = path.extname(file).slice(1);
  const type = { webp: "image/webp", png: "image/png", jpg: "image/jpeg", jpeg: "image/jpeg", svg: "image/svg+xml", mp4: "video/mp4" }[ext] || "application/octet-stream";
  res.writeHead(200, { "content-type": type, "cache-control": "public, max-age=60" });
  fs.createReadStream(file).pipe(res);
}

async function rest(req, res, url) {
  const target = PGRST + url.pathname.replace("/rest/v1", "") + url.search;
  const headers = { ...req.headers };
  delete headers.host; delete headers.connection; delete headers["content-length"];
  const body = ["GET", "HEAD"].includes(req.method) ? undefined : await readBody(req);
  const r = await fetch(target, { method: req.method, headers, body });
  const out = Buffer.from(await r.arrayBuffer());
  const h = {};
  r.headers.forEach((v, k) => { if (!["content-encoding", "transfer-encoding", "connection", "content-length"].includes(k)) h[k] = v; });
  res.writeHead(r.status, h);
  res.end(out);
}

http.createServer(async (req, res) => {
  const url = new URL(req.url, "http://localhost");
  try {
    if (req.method === "OPTIONS") { res.writeHead(204, { "access-control-allow-origin": "*", "access-control-allow-headers": "*", "access-control-allow-methods": "*" }); return res.end(); }
    if (url.pathname.startsWith("/rest/v1")) return await rest(req, res, url);
    if (url.pathname.startsWith("/auth/v1")) return await auth(req, res, url);
    if (url.pathname.startsWith("/storage/v1")) return await storage(req, res, url);
    json(res, 404, { msg: "unknown" });
  } catch (e) {
    console.error(e);
    json(res, 500, { msg: String(e) });
  }
}).listen(PORT, () => {
  // Compte administrateur de test
  const email = process.env.TEST_ADMIN_EMAIL || "admin@test.local";
  const id = createUser(email, process.env.TEST_ADMIN_PASSWORD || "MotDePasse-Test-2026", { full_name: "Admin Test" });
  sql(`update public.profiles set role = 'admin', is_active = true, full_name = 'Admin Test' where id = ${lit(id)}`);
  console.log(`gateway ready on :${PORT} (admin ${email})`);
});
