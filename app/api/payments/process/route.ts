import { type NextRequest, NextResponse } from "next/server"

export async function POST(request: NextRequest) {
  try {
    const { amount, cardNumber, expiryDate, cvv, method, phoneNumber } = await request.json()

    if (method === "telebirr") {
      if (!amount || !phoneNumber) {
        return NextResponse.json({ error: "Amount and phone number are required" }, { status: 400 })
      }
      await new Promise((resolve) => setTimeout(resolve, 2000))
      const transactionId = `TB-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`
      return NextResponse.json({
        success: true,
        transactionId,
        gateway: "telebirr",
        message: "Telebirr payment initiated successfully",
      })
    } else {
      if (!amount || !cardNumber || !expiryDate || !cvv) {
        return NextResponse.json({ error: "All payment details are required" }, { status: 400 })
      }

      await new Promise((resolve) => setTimeout(resolve, 2000))

      const transactionId = `TXN-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`

      return NextResponse.json({
        success: true,
        transactionId,
        gateway: "card",
        message: "Payment processed successfully",
      })
    }
  } catch (error) {
    return NextResponse.json({ error: "Payment processing failed" }, { status: 500 })
  }
}
