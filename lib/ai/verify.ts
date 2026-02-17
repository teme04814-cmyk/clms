export type AIVerification = {
  verdict: "real" | "forged" | "suspect"
  confidence: number
  checks?: Record<string, any>
  timestamp: string
}

export type CombinedVerification = {
  combined: AIVerification
  client?: AIVerification
  server?: AIVerification
}

const readAsDataURL = (file: File): Promise<string> =>
  new Promise((resolve, reject) => {
    const r = new FileReader()
    r.onload = () => resolve(String(r.result || ""))
    r.onerror = reject
    r.readAsDataURL(file)
  })

const readAsArrayBuffer = (file: File): Promise<ArrayBuffer> =>
  new Promise((resolve, reject) => {
    const r = new FileReader()
    r.onload = () => resolve(r.result as ArrayBuffer)
    r.onerror = reject
    r.readAsArrayBuffer(file)
  })

const loadImageFromUrl = (src: string): Promise<HTMLImageElement> =>
  new Promise((resolve, reject) => {
    const img = new Image()
    img.crossOrigin = "anonymous"
    img.onload = () => resolve(img)
    img.onerror = reject
    img.src = src
  })

const toCanvas = (img: HTMLImageElement, w: number, h: number): HTMLCanvasElement => {
  const c = document.createElement("canvas")
  c.width = w
  c.height = h
  const ctx = c.getContext("2d")
  if (ctx) {
    ctx.drawImage(img, 0, 0, w, h)
  }
  return c
}

const elaMetrics = async (file: File): Promise<{ meanDiff: number; stdDiff: number; highPct: number; width: number; height: number }> => {
  const dataUrl = await readAsDataURL(file)
  const img = await loadImageFromUrl(dataUrl)
  const width = Math.max(64, Math.min(512, img.width || 0))
  const height = Math.max(64, Math.min(512, img.height || 0))
  const c1 = toCanvas(img, width, height)
  const ctx1 = c1.getContext("2d")!
  const recompressed = c1.toDataURL("image/jpeg", 0.85)
  const img2 = await loadImageFromUrl(recompressed)
  const c2 = toCanvas(img2, width, height)
  const ctx2 = c2.getContext("2d")!
  const d1 = ctx1.getImageData(0, 0, width, height).data
  const d2 = ctx2.getImageData(0, 0, width, height).data
  const n = width * height
  let sum = 0
  let sum2 = 0
  const diffs: number[] = new Array(n)
  for (let i = 0, p = 0; i < n; i++, p += 4) {
    const dr = Math.abs(d1[p] - d2[p])
    const dg = Math.abs(d1[p + 1] - d2[p + 1])
    const db = Math.abs(d1[p + 2] - d2[p + 2])
    const diff = (dr + dg + db) / 3
    diffs[i] = diff
    sum += diff
  }
  const mean = sum / n
  for (let i = 0; i < n; i++) {
    const d = diffs[i] - mean
    sum2 += d * d
  }
  const std = Math.sqrt(sum2 / n)
  const threshold = mean + 2.5 * std
  let high = 0
  for (let i = 0; i < n; i++) if (diffs[i] > threshold) high++
  const highPct = n ? high / n : 0
  return { meanDiff: mean, stdDiff: std, highPct, width, height }
}

const analyzePdf = async (file: File): Promise<{ sizeBytes: number; metadataHints: string[] }> => {
  const buf = await readAsArrayBuffer(file)
  const bytes = new Uint8Array(buf)
  const sizeBytes = bytes.byteLength
  const sampleLen = Math.min(sizeBytes, 1024 * 512)
  let text = ""
  try {
    const td = new TextDecoder("utf-8", { fatal: false })
    text = td.decode(bytes.slice(0, sampleLen))
  } catch {
    text = ""
  }
  const hints: string[] = []
  const patterns = [
    { k: "/Producer", label: "producer" },
    { k: "/Creator", label: "creator" },
    { k: "Photoshop", label: "photoshop" },
    { k: "GIMP", label: "gimp" },
    { k: "ImageMagick", label: "imagemagick" },
    { k: "/JBIG2Decode", label: "jbig2" },
    { k: "Scan", label: "scan" },
  ]
  const hay = text
  for (const p of patterns) {
    if (hay.includes(p.k)) hints.push(p.label)
  }
  return { sizeBytes, metadataHints: hints }
}

export async function verifyDocument(file: File, key: string): Promise<AIVerification> {
  const now = new Date().toISOString()
  const name = file.name.toLowerCase()
  const type = (file.type || "").toLowerCase()
  const isImage = type.startsWith("image/") || /\.(jpg|jpeg|png)$/i.test(name)
  const isPdf = type === "application/pdf" || /\.pdf$/i.test(name)

  if (isImage) {
    try {
      const metrics = await elaMetrics(file)
      let verdict: "real" | "forged" | "suspect" = "real"
      let confidence = 0.7
      if (metrics.width < 200 || metrics.height < 200) { verdict = "suspect"; confidence = 0.45 }
      if (metrics.highPct > 0.18 && metrics.stdDiff > 6) { verdict = "forged"; confidence = 0.82 }
      else if (metrics.highPct > 0.10) { verdict = "suspect"; confidence = 0.6 }
      return {
        verdict,
        confidence,
        checks: { key, ...metrics },
        timestamp: now,
      }
    } catch {
      return { verdict: "suspect", confidence: 0.3, checks: { key, reason: "image_analysis_failed" }, timestamp: now }
    }
  }

  if (isPdf) {
    try {
      const meta = await analyzePdf(file)
      let verdict: "real" | "forged" | "suspect" = "real"
      let confidence = 0.6
      if (meta.sizeBytes < 30 * 1024) { verdict = "suspect"; confidence = 0.45 }
      if (meta.metadataHints.includes("jbig2")) { verdict = "suspect"; confidence = Math.max(confidence, 0.55) }
      if (meta.metadataHints.find(h => ["photoshop", "gimp", "imagemagick"].includes(h))) {
        verdict = "suspect"
        confidence = Math.max(confidence, 0.6)
      }
      return {
        verdict,
        confidence,
        checks: { key, ...meta },
        timestamp: now,
      }
    } catch {
      return { verdict: "suspect", confidence: 0.3, checks: { key, reason: "pdf_analysis_failed" }, timestamp: now }
    }
  }

  return { verdict: "suspect", confidence: 0.3, checks: { key, type: "unknown" }, timestamp: now }
}

const worseVerdict = (a: AIVerification["verdict"], b: AIVerification["verdict"]) => {
  const rank: Record<AIVerification["verdict"], number> = { real: 0, suspect: 1, forged: 2 }
  return rank[a] >= rank[b] ? a : b
}

export function mergeVerifications(client: AIVerification, server?: AIVerification): AIVerification {
  if (!server) return client
  const verdict = worseVerdict(client.verdict, server.verdict)
  const confidence = Math.max(client.confidence || 0, server.confidence || 0)
  const checks = { client: client.checks || {}, server: server.checks || {} }
  return {
    verdict,
    confidence,
    checks,
    timestamp: new Date().toISOString(),
  }
}

export async function verifyDocumentCombined(file: File, key: string): Promise<CombinedVerification> {
  const client = await verifyDocument(file, key)
  let server: AIVerification | undefined
  try {
    const base64 = await readAsDataURL(file)
    const resp = await fetch("/api/ai/verify", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        fileName: file.name,
        mimeType: file.type || "",
        base64Data: base64,
      }),
    })
    if (resp.ok) {
      const json = await resp.json()
      server = {
        verdict: json?.verdict || "suspect",
        confidence: typeof json?.confidence === "number" ? json.confidence : 0.3,
        checks: json?.checks || {},
        timestamp: json?.timestamp || new Date().toISOString(),
      }
    }
  } catch {}
  const combined = mergeVerifications(client, server)
  return { combined, client, server }
}
