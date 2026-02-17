"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

export default function SupportPage() {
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

      <h1 className="text-3xl font-bold mb-4">Support</h1>
      <p className="text-gray-700 mb-6">Find help and resources for using the Construction License Management System.</p>

      <div className="grid md:grid-cols-3 gap-6">
        <Link href="/help" className="p-6 border rounded-lg hover:shadow-md">
          <h2 className="text-xl font-semibold">Help Center & Workflow</h2>
          <p className="text-sm text-gray-600 mt-2">Guides and step-by-step workflows for common tasks.</p>
        </Link>

        <Link href="/contact" className="p-6 border rounded-lg hover:shadow-md">
          <h2 className="text-xl font-semibold">Contact JIT Team & Authority</h2>
          <p className="text-sm text-gray-600 mt-2">Get in touch with the Jimma University team and the approving authority.</p>
        </Link>

        <Link href="/faq" className="p-6 border rounded-lg hover:shadow-md">
          <h2 className="text-xl font-semibold">System FAQs</h2>
          <p className="text-sm text-gray-600 mt-2">Frequently asked questions and answers about the system.</p>
        </Link>
      </div>
    </main>
  );
}
