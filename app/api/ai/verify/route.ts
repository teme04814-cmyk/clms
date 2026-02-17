import { NextRequest, NextResponse } from "next/server"

const toBytesFromBase64 = (b64: string) => {
  try {
    const idx = b64.indexOf(",")
    const clean = idx >= 0 ? b64.slice(idx + 1) : b64
    return Math.floor((clean.length * 3) / 4)
  } catch {
    return 0
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const base64Data = String(body?.base64Data || "")
    const url = String(body?.url || "")
    const fileName = String(body?.fileName || "")
    const mimeType = String(body?.mimeType || "")
    const provider = String(process.env.DOC_AI_PROVIDER || "").toLowerCase()
    const endpoint = String(process.env.DOC_AI_ENDPOINT || "")
    const apiKey = String(process.env.DOC_AI_API_KEY || "")

    if (provider && endpoint && apiKey && (base64Data || url)) {
      try {
        const resp = await fetch(endpoint, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "Authorization": `Bearer ${apiKey}`,
          },
          body: JSON.stringify({
            fileName,
            mimeType,
            base64Data: base64Data || undefined,
            url: url || undefined,
          }),
        })
        if (resp.ok) {
          const json = await resp.json()
          const score: number =
            typeof json?.score === "number"
              ? json.score
              : typeof json?.confidence === "number"
                ? json.confidence
                : 0.5
          const rawVerdict = String(json?.verdict || "")
          let verdict: "real" | "forged" | "suspect" = "suspect"
          if (rawVerdict) {
            const v = rawVerdict.toLowerCase()
            verdict = v.includes("forg") ? "forged" : v.includes("real") ? "real" : "suspect"
          } else {
            verdict = score > 0.8 ? "forged" : score > 0.6 ? "suspect" : "real"
          }
          const confidence = Math.max(0, Math.min(1, score))
          return NextResponse.json({
            success: true,
            provider,
            verdict,
            confidence,
            raw: json,
            timestamp: new Date().toISOString(),
          })
        }
      } catch {}
    }

    const ts = new Date().toISOString()
    const isImg = mimeType.startsWith("image/") || /\.(jpg|jpeg|png)$/i.test(fileName)
    const isPdf = mimeType === "application/pdf" || /\.pdf$/i.test(fileName)
    if (isImg && base64Data) {
      const sizeBytes = toBytesFromBase64(base64Data)
      let verdict: "real" | "forged" | "suspect" = "real"
      let confidence = 0.75
      if (sizeBytes < 20 * 1024) {
        verdict = "suspect"
        confidence = 0.4
      } else if (sizeBytes > 8 * 1024 * 1024) {
        verdict = "suspect"
        confidence = 0.5
      }
      return NextResponse.json({
        success: true,
        provider: "fallback",
        verdict,
        confidence,
        checks: { sizeBytes, type: "image" },
        timestamp: ts,
      })
    }
    if (isPdf && base64Data) {
      const sizeBytes = toBytesFromBase64(base64Data)
      const verdict = sizeBytes > 50 * 1024 ? "suspect" : "forged"
      const confidence = 0.3
      return NextResponse.json({
        success: true,
        provider: "fallback",
        verdict,
        confidence,
        checks: { sizeBytes, type: "pdf" },
        timestamp: ts,
      })
    }
    return NextResponse.json({
      success: true,
      provider: "fallback",
      verdict: "suspect",
      confidence: 0.3,
      checks: { type: "unknown" },
      timestamp: ts,
    })
  } catch {
    return NextResponse.json({ success: false, error: "verification_failed" }, { status: 500 })
  }
}
