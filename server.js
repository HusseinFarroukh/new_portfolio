const http = require("http");
const fs = require("fs");
const fsp = fs.promises;
const path = require("path");
const crypto = require("crypto");

const root = __dirname;
const publicDir = path.join(root, "public");
const uploadDir = path.join(publicDir, "uploads");
const dataDir = path.join(root, "data");
const dataFile = path.join(dataDir, "images.json");
const port = Number(process.env.PORT || 3000);
const password = process.env.DASHBOARD_PASSWORD || "portfolio-dashboard";

async function ensureStorage() {
  await fsp.mkdir(uploadDir, { recursive: true });
  await fsp.mkdir(dataDir, { recursive: true });
  try { await fsp.access(dataFile); } catch { await fsp.writeFile(dataFile, "[]"); }
}

async function readItems() {
  await ensureStorage();
  return JSON.parse(await fsp.readFile(dataFile, "utf8"));
}

async function writeItems(items) {
  await ensureStorage();
  await fsp.writeFile(dataFile, JSON.stringify(items, null, 2));
}

function authorized(req) {
  const header = req.headers.authorization || "";
  if (!header.startsWith("Basic ")) return false;
  const decoded = Buffer.from(header.slice(6), "base64").toString("utf8");
  const colon = decoded.indexOf(":");
  return colon >= 0 && decoded.slice(colon + 1) === password;
}

function requireAuth(res) {
  res.writeHead(401, {
    "Content-Type": "text/plain",
    "WWW-Authenticate": 'Basic realm="Dashboard"',
  });
  res.end("Authentication required");
}

function sendJson(res, status, value) {
  res.writeHead(status, { "Content-Type": "application/json", "Cache-Control": "no-store" });
  res.end(JSON.stringify(value));
}

async function readMultipart(req) {
  const contentType = req.headers["content-type"] || "";
  const match = contentType.match(/boundary=(?:"([^"]+)"|([^;]+))/i);
  if (!match) throw new Error("Missing multipart boundary");
  const boundary = Buffer.from(`--${match[1] || match[2]}`);
  const chunks = [];
  for await (const chunk of req) chunks.push(chunk);
  const body = Buffer.concat(chunks);
  const fields = {};
  let file = null;

  let start = 0;
  while (true) {
    const marker = Buffer.concat([boundary, Buffer.from("\r\n")]);
    start = body.indexOf(marker, start);
    if (start < 0) break;
    start += marker.length;
    const next = body.indexOf(Buffer.concat([Buffer.from("\r\n"), boundary]), start);
    if (next < 0) break;
    const section = body.subarray(start, next);
    const separator = section.indexOf(Buffer.from("\r\n\r\n"));
    if (separator < 0) break;
    const header = section.subarray(0, separator).toString("utf8");
    const data = section.subarray(separator + 4);
    const nameMatch = header.match(/name="([^"]+)"/i);
    if (!nameMatch) break;
    const name = nameMatch[1];
    const fileNameMatch = header.match(/filename="([^"]*)"/i);
    if (fileNameMatch) {
      const typeMatch = header.match(/Content-Type:\s*([^\r\n]+)/i);
      file = {
        name: fileNameMatch[1],
        type: typeMatch ? typeMatch[1].trim() : "application/octet-stream",
        data,
      };
    } else {
      fields[name] = data.toString("utf8");
    }
  }
  return { fields, file };
}

const dashboardHtml = `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Portfolio Dashboard</title><style>
body{font-family:Arial,sans-serif;margin:0;background:#eef1f4;color:#14202b}main{max-width:760px;margin:auto;padding:32px 20px}
header{display:flex;justify-content:space-between;align-items:center}a{color:inherit}form{display:grid;gap:12px;max-width:480px}
input,select,button{font:inherit;padding:10px}button{cursor:pointer}ul{list-style:none;padding:0}li{display:flex;justify-content:space-between;gap:12px;border-top:1px solid #c9d2da;padding:10px 0}
</style></head><body><main><header><h1>Dashboard</h1><a href="/portfolio.html">View portfolio</a></header>
<form id="form"><select name="kind"><option value="project">Project</option><option value="certification">Certification</option></select>
<input name="name" required maxlength="80" placeholder="Name"><input name="file" type="file" accept="image/*" required>
<button type="submit">Add and publish</button></form><p id="message" role="status"></p><h2>Published items</h2><ul id="items"></ul></main>
<script>
const form=document.getElementById('form'),message=document.getElementById('message'),items=document.getElementById('items');
async function load(){const r=await fetch('/api/images');if(!r.ok)return;const data=await r.json();items.textContent='';
for(const item of data){const li=document.createElement('li'),label=document.createElement('span'),button=document.createElement('button');
label.textContent=(item.kind==='project'?'Project':'Certification')+': '+item.name;button.textContent='Remove';
button.onclick=async()=>{if(!confirm('Remove this item?'))return;const remove=await fetch('/api/images/'+item.id,{method:'DELETE'});if(remove.ok){message.textContent='Removed.';load()}else message.textContent='Could not remove it.'};li.append(label,button);items.appendChild(li)}}
form.onsubmit=async e=>{e.preventDefault();message.textContent='Uploading...';const r=await fetch('/api/images',{method:'POST',body:new FormData(form)});if(r.ok){form.reset();message.textContent='Published.';load()}else message.textContent='Could not publish. Use an image smaller than 50 MB.'};load();
</script></body></html>`;

async function serveStatic(req, res, pathname) {
  let relative = pathname === "/" ? "portfolio.html" : pathname.replace(/^\/+/, "");
  const file = path.resolve(publicDir, relative);
  if (!file.startsWith(publicDir + path.sep)) {
    res.writeHead(403); res.end("Forbidden"); return;
  }
  try {
    const stat = await fsp.stat(file);
    if (stat.isDirectory()) return serveStatic(req, res, pathname.replace(/\/?$/, "/portfolio.html"));
    const data = await fsp.readFile(file);
    const ext = path.extname(file).toLower();
    const types = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".png": "image/png", ".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".svg": "image/svg+xml" };
    res.writeHead(200, { "Content-Type": types[ext] || "application/octet-stream", "Cache-Control": "no-cache" });
    res.end(data);
  } catch {
    res.writeHead(404); res.end("Not found");
  }
}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, `http://${req.headers.host || "localhost"}`);
  const pathname = url.pathname;

  if (pathname === "/dashboard") {
    if (!authorized(req)) return requireAuth(res);
    res.writeHead(200, { "Content-Type": "text/html; charset=utf-8" });
    return res.end(dashboardHtml);
  }

  if (pathname === "/" || pathname === "/index.html" || pathname === "/portfolio.html") {
    try {
      const data = await fsp.readFile(path.join(publicDir, "portfolio.html"));
      res.writeHead(200, { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-cache" });
      return res.end(data);
    } catch {
      res.writeHead(404);
      return res.end("Portfolio file not found");
    }
  }

  if (pathname === "/api/images" && req.method === "GET") {
    const items = await readItems();
    return sendJson(res, 200, items.map(({ id, kind, name }) => ({ id, kind, name })));
  }

  if (pathname === "/api/images" && req.method === "POST") {
    if (!authorized(req)) return requireAuth(res);
    try {
      const { fields, file } = await readMultipart(req);
      const name = (fields.name || "").trim();
      const kind = fields.kind;
      if (!file || !name || name.length > 80 || !["project", "certification"].includes(kind) ||
          !file.type.startsWith("image/") || file.data.length > 50 * 1024 * 1024) {
        return sendJson(res, 400, { error: "Invalid input" });
      }
      const items = await readItems();
      const id = items.length ? Math.max(...items.map((item) => item.id)) + 1 : 1;
      const extension = path.extname(file.name) || ".img";
      const fileName = `${crypto.randomUUID()}${extension}`;
      await fsp.writeFile(path.join(uploadDir, fileName), file.data);
      const item = { id, kind, name, mimeType: file.type, fileName };
      await writeItems([item, ...items]);
      return sendJson(res, 201, { id });
    } catch (error) {
      return sendJson(res, 400, { error: error.message });
    }
  }

  const imageMatch = pathname.match(/^\/api\/images\/(\d+)$/);
  if (imageMatch) {
    const id = Number(imageMatch[1]);
    const items = await readItems();
    const item = items.find((entry) => entry.id === id);
    if (!item) { res.writeHead(404); return res.end("Not found"); }
    if (req.method === "GET") {
      try {
        const data = await fsp.readFile(path.join(uploadDir, item.fileName));
        res.writeHead(200, { "Content-Type": item.mimeType, "Cache-Control": "no-cache" });
        return res.end(data);
      } catch { res.writeHead(404); return res.end("Not found"); }
    }
    if (req.method === "DELETE") {
      if (!authorized(req)) return requireAuth(res);
      await fsp.unlink(path.join(uploadDir, item.fileName)).catch(() => {});
      await writeItems(items.filter((entry) => entry.id !== id));
      res.writeHead(204); return res.end();
    }
  }

  return serveStatic(req, res, pathname);
});

ensureStorage().then(() => {
  server.listen(port, "0.0.0.0", () => {
    console.log(`Portfolio running at http://localhost:${port}`);
  });
});
