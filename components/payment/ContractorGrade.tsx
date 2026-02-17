import { motion } from "framer-motion"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Grade } from "@/hooks/usePaymentFlow"

type Props = {
  grades: Grade[]
  selectedGradeId: number
  onSelectGrade: (id: number) => void
  onContinue: () => void
}

export default function ContractorGrade({ grades, selectedGradeId, onSelectGrade, onContinue }: Props) {
  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.98 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ duration: 0.2 }}
    >
      <Card className="shadow-xl">
        <CardHeader>
          <CardTitle className="text-base">Select Contractor Grade</CardTitle>
          <CardDescription>Choose your grade to continue</CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          {grades.map((g) => {
            const checked = g.id === selectedGradeId
            return (
              <label
                key={g.id}
                className={`flex items-center justify-between border rounded-lg p-4 cursor-pointer transition-colors ${checked ? "border-blue-600 bg-blue-50" : "border-slate-200 bg-white"}`}
              >
                <div className="flex items-center gap-3">
                  <input
                    type="radio"
                    name="contractor_grade"
                    checked={checked}
                    onChange={() => onSelectGrade(g.id)}
                  />
                  <div className="text-sm">
                    <span className="font-medium">{g.label}</span>
                    <span className="ml-3 text-blue-700 font-semibold">ETB {g.price}</span>
                  </div>
                </div>
                <div className="text-xs text-slate-500">Telebirr payment</div>
              </label>
            )
          })}

          <div className="flex justify-end">
            <Button className="active:scale-95" onClick={onContinue}>Continue</Button>
          </div>
        </CardContent>
      </Card>
    </motion.div>
  )
}
