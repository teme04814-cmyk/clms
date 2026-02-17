import { motion } from "framer-motion"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { Button } from "@/components/ui/button"

type Props = {
  gradeLabel: string
  amountETB: number
  onViewDetails: () => void
  onBackDashboard: () => void
}

export default function PaymentSuccess({
  gradeLabel,
  amountETB,
  onViewDetails,
  onBackDashboard,
}: Props) {
  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.98 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ duration: 0.2 }}
    >
      <Card className="shadow-xl">
        <CardHeader>
          <CardTitle className="text-base">Payment Success</CardTitle>
          <CardDescription>Your Telebirr payment was successful</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="border rounded-lg p-4 bg-emerald-50 text-emerald-700">
            <p className="text-sm font-semibold">Completed</p>
            <p className="text-xs">Grade: {gradeLabel} · Amount: ETB {amountETB}</p>
          </div>
          <div className="flex gap-2">
            <Button variant="outline" className="active:scale-95" onClick={onViewDetails}>
              View Payment Details
            </Button>
            <Button className="active:scale-95" onClick={onBackDashboard}>
              Back to Dashboard
            </Button>
          </div>
        </CardContent>
      </Card>
    </motion.div>
  )
}
