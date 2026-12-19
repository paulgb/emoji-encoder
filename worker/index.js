import files from "./files.json"
const decode = (b64) => Uint8Array.from(atob(b64), (c) => c.charCodeAt(0))
export default {
  async fetch(request) {
    const url = new URL(request.url)
    let path = url.pathname
    if (path === "/") path = "/index.html"
    let entry = files[path]
    let status = 200
    if (!entry) { entry = files[path + ".html"] }
    if (!entry) { entry = files["/404.html"]; status = 404 }
    const [type, b64] = entry
    const immutable = path.startsWith("/_next/static/")
    return new Response(decode(b64), { status, headers: { "content-type": type, "cache-control": immutable ? "public, max-age=31536000, immutable" : "public, max-age=300" } })
  },
}
