"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

export default function PartnershipPage() {
  const router = useRouter();
  const [bg, setBg] = useState<string | null>(null);

  useEffect(() => {
    try {
      const prev = sessionStorage.getItem("app:prev-bg");
      if (prev) setBg(prev);
    } catch {
      /* ignore */
    }
  }, []);

  return (
    <main className="container mx-auto px-4 py-12" style={{ background: bg ?? "transparent" }}>
      <button
        onClick={() => router.back()}
        className="mb-6 inline-flex items-center gap-2 px-3 py-1.5 rounded bg-gray-100 text-sm"
      >
        ← Back
      </button>

      <h1 className="text-3xl font-bold mb-4">Joint Venture Partnerships</h1>

      <section className="prose text-gray-700">
        <p>
          The Construction License Management System supports registration and management of Joint Venture
          Partnerships (JVs) between local and international contractors. This page outlines the requirements,
          process, and documentation needed to register a JV and apply for joint licenses.
        </p>

        <h2>When to form a Joint Venture</h2>
        <p>
          Form a JV when multiple firms combine resources or expertise to bid on large projects or meet
          qualification thresholds that a single firm cannot. JVs allow shared liabilities and pooled technical
          capacity.
        </p>

        <h2>Required Documents</h2>
        <ul>
          <li>JV agreement or memorandum of understanding</li>
          <li>Company registration documents of each partner</li>
          <li>Tax clearances and power of attorney (if applicable)</li>
          <li>Details of lead partner, technical staff, and equipment allocation</li>
        </ul>

        <h2>How to Apply</h2>
        <ol>
          <li>Create an organizational profile for the JV and designate a lead contact.</li>
          <li>Upload the JV agreement and partner documents to the application form.</li>
          <li>Submit the JV application and track status from the dashboard.</li>
        </ol>

        <p>
          For assistance registering a JV, use the <a href="/contact">Contact</a> page to reach the support team.
        </p>
      </section>
    </main>
  );
}
