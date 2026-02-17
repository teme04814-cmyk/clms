import { motion } from "framer-motion"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Category } from "@/hooks/usePaymentFlow"

type Props = {
  categories: Category[]
  onSelect: (id: Category["id"]) => void
  IconForCategory: (iconName: string) => any
}

export default function CategoryGrid({ categories, onSelect, IconForCategory }: Props) {
  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.98 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ duration: 0.2 }}
      className="grid grid-cols-2 md:grid-cols-5 gap-4"
    >
      {categories.map((c) => {
        const Icon = IconForCategory(c.icon)
        return (
          <Card key={c.id} className="shadow-xl hover:shadow-2xl transition-shadow">
            <CardContent className="p-4">
              <div className="flex flex-col items-center text-center gap-2">
                <div className="h-10 w-10 rounded-lg bg-blue-600 text-white flex items-center justify-center">
                  <Icon className="h-6 w-6" />
                </div>
                <div className="text-sm font-medium">{c.label}</div>
                <div className="text-xs text-slate-500">ETB {c.price}</div>
                <Button className="mt-2 active:scale-95" onClick={() => onSelect(c.id)}>
                  Select
                </Button>
              </div>
            </CardContent>
          </Card>
        )
      })}
    </motion.div>
  )
}
