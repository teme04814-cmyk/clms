import { motion } from "framer-motion"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"

type Props = {
  categoryLabel: string
  amountETB: number
  phoneNumber: string
  termsAccepted: boolean
  onPhoneChange: (v: string) => void
  onToggleTerms: (v: boolean) => void
  onPay: () => Promise<void> | void
}

export default function SimplePayment({
  categoryLabel,
  amountETB,
  phoneNumber,
  termsAccepted,
  onPhoneChange,
  onToggleTerms,
  onPay
}: Props) {
  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.98 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ duration: 0.2 }}
    >
      <Card className="shadow-xl">
        <CardHeader>
          <CardTitle className="text-base">Payment</CardTitle>
          <CardDescription>Telebirr payment for {categoryLabel}</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center justify-between border rounded-lg p-3">
            <div>
              <p className="text-xs text-slate-600">Amount Due</p>
              <p className="text-blue-700 font-semibold">ETB {amountETB}</p>
            </div>
            <div className="text-xs text-slate-600">Payment Type: Telebirr</div>
          </div>

          <div className="space-y-2">
            <label className="flex items-center gap-2">
              <span className="inline-flex items-center justify-center h-4 w-4 rounded-full border border-blue-600">
                <span className="h-2 w-2 rounded-full bg-blue-600" />
              </span>
              <span className="text-sm">Telebirr</span>
            </label>
            <Input
              value={phoneNumber}
              onChange={(e) => onPhoneChange(e.target.value)}
              placeholder="Telebirr Phone (e.g. 09XXXXXXX)"
            />
          </div>

          <label className="flex items-start gap-2 text-xs text-slate-700">
            <input
              type="checkbox"
              checked={termsAccepted}
              onChange={(e) => onToggleTerms(e.target.checked)}
            />
            <span>I agree to the terms and authorize the payment of ETB {amountETB}</span>
          </label>

          <div className="flex gap-2">
            <Button
              className="flex-1 active:scale-95"
              disabled={!termsAccepted}
              onClick={() => onPay()}
            >
              Pay with Telebirr (ETB {amountETB})
            </Button>
          </div>
        </CardContent>
      </Card>
    </motion.div>
  )
}
