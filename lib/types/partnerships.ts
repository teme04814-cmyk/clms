export type Company = {
  id: number
  name: string
  registration_number: string
  license_number: string
  license_expiry_date: string
  country: string
  status: "Active" | "Suspended" | string
}

export type Partnership = {
  id: string
  main_contractor: number
  partner_company: number
  partnership_type: "Joint Venture" | "Subcontract" | "Foreign-Local" | "Consortium" | string
  ownership_ratio_main: number
  ownership_ratio_partner: number
  start_date: string
  end_date: string
  certificate_number?: string | null
  status: "Pending" | "Awaiting Partner Approval" | "Approved" | "Rejected" | "Active" | "Suspended" | "Expired" | "Correction Requested" | string
  qr_image?: string | null
  created_at: string
  updated_at: string
}

export type PartnershipDocument = {
  id: string
  partnership: string
  document_type: string
  file_path: string
  uploaded_at: string
}

export type PartnershipAuditLog = {
  id: string
  partnership: string
  action: "Created" | "PartnerAccepted" | "PartnerRejected" | "Approved" | "Rejected" | "Suspended" | "Expired" | string
  actor?: number | null
  actor_email?: string | null
  timestamp: string
  notes?: string | null
}
