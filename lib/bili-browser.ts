import { biliCoverUrl, biliInfo, biliViewUrl, type BiliData } from "./bili"
import { parseSource, type Source, type VideoInfo } from "./video"

// Bilibili's public JSONP response is executable. Give it a separate, opaque
// origin with no access to the app, and send only the video ID, never a share URL.
function browserView(source: Source, signal: AbortSignal): Promise<BiliData | undefined> {
  return new Promise((resolve) => {
    const frame = document.createElement("iframe")
    frame.hidden = true
    frame.setAttribute("sandbox", "allow-scripts")
    frame.setAttribute("credentialless", "")
    frame.referrerPolicy = "no-referrer"
    const timer = window.setTimeout(cancel, 5000)
    function finish(value?: BiliData) {
      clearTimeout(timer)
      signal.removeEventListener("abort", cancel)
      window.removeEventListener("message", receive)
      frame.remove()
      resolve(value)
    }
    function cancel() {
      finish()
    }
    function receive(event: MessageEvent) {
      if (event.source === frame.contentWindow && event.origin === "null") {
        finish(event.data?.code === 0 ? event.data.data : undefined)
      }
    }
    signal.addEventListener("abort", cancel, { once: true })
    window.addEventListener("message", receive)
    const url = biliViewUrl(source) + "&jsonp=jsonp&callback=pickwave"
    frame.srcdoc = `<meta name="referrer" content="no-referrer">
      <meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline' https://api.bilibili.com">
      <script>function pickwave(result){parent.postMessage(result,"*")}</script>
      <script src="${url}" onerror="pickwave(null)"></script>`
    document.body.appendChild(frame)
  })
}

async function readCover(pic: string, signal: AbortSignal) {
  const url = biliCoverUrl(pic)
  if (!url) return
  const response = await fetch(url, {
    credentials: "omit", referrerPolicy: "no-referrer", redirect: "error",
    signal: AbortSignal.any([signal, AbortSignal.timeout(3000)]),
  })
  if (!response.ok) return
  const blob = await response.blob()
  if (!["image/webp", "image/jpeg"].includes(blob.type) || !blob.size || blob.size > 175000) return
  return new Promise<string | undefined>((resolve) => {
    const reader = new FileReader()
    reader.onloadend = () => resolve(typeof reader.result === "string" ? reader.result : undefined)
    reader.readAsDataURL(blob)
  })
}

export async function completeBiliPreview(info: VideoInfo, signal: AbortSignal) {
  const source = parseSource(info.url)
  if (signal.aborted || !(source?.bv || source?.av)) return info
  const data = await browserView(source, signal)
  if (!data || signal.aborted) return info
  const preview = biliInfo(source, data)
  if (!preview) return info
  if (preview.title) preview.cover = await readCover(data.pic, signal).catch(() => undefined)
  return preview
}
