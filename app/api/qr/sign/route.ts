import { NextRequest, NextResponse } from "next/server"
import jwt from "jsonwebtoken"

export async function POST(req: NextRequest) {
  try {
    const payload = await req.json()
    const secret = process.env.QR_SIGN_SECRET
    if (!secret) {
      return NextResponse.json({ error: "Missing QR_SIGN_SECRET" }, { status: 500 })
    }
    const token = jwt.sign(payload, secret, { algorithm: "HS256" })
    return NextResponse.json({ token })
  } catch (e: any) {
    return NextResponse.json({ error: e?.message || "Sign error" }, { status: 400 })
  }
}
