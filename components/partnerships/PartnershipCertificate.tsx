"use client"

import React from "react"

type Props = {
  partnershipId: string
  companyLeft: { name: string; licenseNo: string }
  companyRight: { name: string; licenseNo: string }
  partnershipType: string
  ownershipMain: number
  ownershipPartner: number
  validUntil: string
  authorizedFor: string[]
  approverName: string
  issuedDate: string
  qrImageUrl?: string
}

export default function PartnershipCertificate({
  partnershipId,
  companyLeft,
  companyRight,
  partnershipType,
  ownershipMain,
  ownershipPartner,
  validUntil,
  authorizedFor,
  approverName,
  issuedDate,
  qrImageUrl,
}: Props) {
  return (
    <div className="min-h-screen w-full bg-gray-100 flex items-center justify-center p-4">
      <button
        onClick={() => typeof window !== "undefined" && window.print()}
        className="fixed top-4 right-4 px-4 py-2 rounded-md bg-blue-600 text-white shadow hover:bg-blue-700"
      >
        Print
      </button>

      <div className="w-full max-w-[1123px] bg-white shadow-xl">
        <div className="border-[10px] border-[#c9a24d]">
          <div className="border-[6px] border-[#0f2a44] m-4">
            <div className="p-6 md:p-10">
              <div className="flex items-center justify-between mb-6">
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 bg-[#0f2a44] rounded-md" />
                  <div>
                    <div className="text-xl font-bold text-[#0f2a44]">CLMS</div>
                    <div className="text-xs text-gray-600">Construction License Management System</div>
                  </div>
                </div>
                <div className="w-14 h-14 rounded-full bg-[#0f2a44]" />
              </div>

              <div className="text-center mb-3">
                <div className="text-2xl md:text-3xl font-serif font-bold text-[#9a6f28] tracking-wide">
                  CONSTRUCTION PARTNERSHIP LICENSE
                </div>
              </div>
              <div className="mx-auto w-fit mb-6">
                <div className="px-6 py-2 rounded-full text-white font-semibold bg-gradient-to-r from-[#0f2a44] to-[#133b60]">
                  CERTIFICATE OF PARTNERSHIP
                </div>
              </div>

              <div className="text-center text-sm text-gray-700 mb-6">
                This certifies that the following partnership is legally registered and approved:
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 items-center gap-4 mb-4">
                <div className="text-center">
                  <div className="text-[#0f2a44] font-extrabold">{companyLeft.name}</div>
                  <div className="text-xs text-gray-600">License No. {companyLeft.licenseNo}</div>
                </div>
                <div className="flex items-center justify-center">
                  <svg className="w-12 h-12 text-[#c9a24d]" viewBox="0 0 24 24" fill="none" stroke="currentColor">
                    <path d="M12 12l3-3 3 3-3 3-3-3z" strokeWidth="1.5" />
                    <path d="M2 12h6l4 4 4-4h6" strokeWidth="1.5" />
                  </svg>
                </div>
                <div className="text-center">
                  <div className="text-[#0f2a44] font-extrabold">{companyRight.name}</div>
                  <div className="text-xs text-gray-600">License No. {companyRight.licenseNo}</div>
                </div>
              </div>

              <div className="mx-auto w-fit mb-6">
                <div className="px-4 py-2 rounded-full text-white font-semibold bg-gradient-to-r from-[#c9a24d] to-[#b78c2b]">
                  {`${partnershipType} (${ownershipMain}% / ${ownershipPartner}%)`}
                </div>
              </div>

              <div className="space-y-2 text-sm mb-6">
                <div className="flex items-center">
                  <div className="w-48 text-gray-600">Partnership ID:</div>
                  <div className="font-semibold">{partnershipId}</div>
                </div>
                <div className="flex items-center">
                  <div className="w-48 text-gray-600">Valid Until:</div>
                  <div className="font-semibold">{validUntil}</div>
                </div>
                <div>
                  <div className="text-gray-600">Authorized for:</div>
                  <div className="text-gray-800">
                    {authorizedFor.join(", ")}
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-3 items-center gap-4 mb-8">
                <div className="flex flex-col items-center">
                  <div className="w-28 h-28 border-2 border-[#0f2a44] rounded-md flex items-center justify-center">
                    {qrImageUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={qrImageUrl} alt="QR" className="w-24 h-24" />
                    ) : (
                      <div className="text-xs text-gray-500">QR</div>
                    )}
                  </div>
                  <div className="mt-2 text-[10px] font-semibold text-[#0f2a44]">SCAN TO VERIFY</div>
                </div>

                <div className="flex items-center justify-center">
                  <div className="relative w-28 h-28 rounded-full bg-red-600 shadow-inner">
                    <div className="absolute inset-0 rounded-full ring-4 ring-red-300" />
                    <div className="absolute inset-2 rounded-full bg-gradient-to-br from-red-500 to-red-700" />
                    <div className="absolute inset-0 flex items-center justify-center text-white font-bold tracking-wide">
                      APPROVED
                    </div>
                  </div>
                </div>

                <div className="text-sm">
                  <div>Approved by: <span className="font-semibold">{approverName}</span></div>
                  <div className="text-gray-600">Licensing Officer</div>
                  <div className="text-gray-600">Issued Date: {issuedDate}</div>
                </div>
              </div>

              <div className="text-center">
                <div className="px-6 py-2 rounded-full text-white font-semibold bg-[#0f2a44]">
                  VALID & ACTIVE UNDER CLMS REGULATIONS
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
