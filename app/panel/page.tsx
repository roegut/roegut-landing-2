import type { Metadata } from "next"
import { Panel } from "@/components/panel"

// Privado: pide clave y no se indexa. Los datos nunca pasan por esta web.
export const metadata: Metadata = {
  title: "Panel",
  description: "Panel privado del estudio.",
  robots: { index: false, follow: false, googleBot: { index: false, follow: false } },
  alternates: { canonical: "/panel" },
}

export default function Page() {
  return (
    <main className="min-h-screen bg-background text-foreground px-4 md:px-12 py-8 md:py-12">
      <div className="max-w-5xl mx-auto">
        <Panel />
      </div>
    </main>
  )
}
