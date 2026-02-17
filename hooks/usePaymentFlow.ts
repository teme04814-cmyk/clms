import { useState, useMemo, useCallback } from "react"
import type { ComponentType } from "react"
import {
  HardHat,
  Briefcase,
  Ship,
  Handshake,
  Car,
} from "lucide-react"

export type Step = "select" | "pay" | "contractor"
export type ContractorSubStep = "grade" | "payment" | "success"

export type CategoryId = "contractor" | "professional" | "import-export" | "partnership" | "vehicle"
export interface Category {
  id: CategoryId
  label: string
  icon: string
  price: number
}

export interface Grade {
  id: number
  label: string
  price: number
}

const iconMap: Record<string, ComponentType<any>> = {
  HardHat,
  Briefcase,
  Ship,
  Handshake,
  Car,
}

export const CATEGORIES: Category[] = [
  { id: "contractor", label: "Contractor", icon: "HardHat", price: 500 },
  { id: "professional", label: "Professional", icon: "Briefcase", price: 900 },
  { id: "import-export", label: "Import/Export", icon: "Ship", price: 1200 },
  { id: "partnership", label: "Partnership", icon: "Handshake", price: 600 },
  { id: "vehicle", label: "Vehicle", icon: "Car", price: 700 },
]

export const GRADES: Grade[] = [
  { id: 1, label: "Grade 1", price: 500 },
  { id: 2, label: "Grade 2", price: 900 },
  { id: 3, label: "Grade 3", price: 1200 },
]

export function usePaymentFlow() {
  const [step, setStep] = useState<Step>("select")
  const [contractorSubStep, setContractorSubStep] = useState<ContractorSubStep>("grade")
  const [selectedCategory, setSelectedCategory] = useState<CategoryId | null>(null)
  const [selectedGradeId, setSelectedGradeId] = useState<number>(1)
  const [phoneNumber, setPhoneNumber] = useState<string>("09XAXXXX")
  const [termsAccepted, setTermsAccepted] = useState<boolean>(true)

  const selectedCategoryObj = useMemo(() => {
    return CATEGORIES.find(c => c.id === selectedCategory) || null
  }, [selectedCategory])

  const selectedGradeObj = useMemo(() => {
    return GRADES.find(g => g.id === selectedGradeId) || GRADES[0]
  }, [selectedGradeId])

  const amountETB = useMemo(() => {
    if (selectedCategory === "contractor") {
      return selectedGradeObj.price
    }
    return selectedCategoryObj?.price ?? 0
  }, [selectedCategory, selectedGradeObj, selectedCategoryObj])

  const IconForCategory = useCallback((iconName: string) => {
    const IconComp = iconMap[iconName] || HardHat
    return IconComp
  }, [])

  const selectCategory = useCallback((id: CategoryId) => {
    setSelectedCategory(id)
    if (id === "contractor") {
      setStep("contractor")
      setContractorSubStep("grade")
    } else {
      setStep("pay")
    }
  }, [])

  const proceedFromGrade = useCallback(() => {
    setContractorSubStep("payment")
  }, [])

  const onPaymentSuccess = useCallback(() => {
    if (selectedCategory === "contractor") {
      setContractorSubStep("success")
    } else {
      // non-contractor simple payment: reset to select after brief success
      setStep("select")
      setSelectedCategory(null)
    }
  }, [selectedCategory])

  const resetFlow = useCallback(() => {
    setStep("select")
    setContractorSubStep("grade")
    setSelectedCategory(null)
    setSelectedGradeId(1)
    setPhoneNumber("09XAXXXX")
    setTermsAccepted(true)
  }, [])

  return {
    // state
    step,
    contractorSubStep,
    selectedCategory,
    selectedGradeId,
    phoneNumber,
    termsAccepted,
    // data
    categories: CATEGORIES,
    grades: GRADES,
    selectedCategoryObj,
    selectedGradeObj,
    amountETB,
    IconForCategory,
    // setters
    setSelectedGradeId,
    setPhoneNumber,
    setTermsAccepted,
    // actions
    selectCategory,
    proceedFromGrade,
    onPaymentSuccess,
    resetFlow,
  }
}
