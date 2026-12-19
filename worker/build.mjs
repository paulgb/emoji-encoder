import { readdirSync, statSync, readFileSync, writeFileSync } from "node:fs"
import { join, extname } from "node:path"
const types = {".html":"text/html; charset=utf-8",".js":"text/javascript",".css":"text/css",".txt":"text/plain; charset=utf-8",".svg":"image/svg+xml",".png":"image/png",".jpg":"image/jpeg",".ico":"image/x-icon",".woff2":"font/woff2",".json":"application/json",".map":"application/json"}
const files = {}
const walk = (d) => { for (const n of readdirSync(d)) { const p = join(d,n); if (statSync(p).isDirectory()) walk(p); else files["/"+p.slice(4)] = [types[extname(p)]||"application/octet-stream", readFileSync(p).toString("base64")] } }
walk("out")
writeFileSync("worker/files.json", JSON.stringify(files))
