import type { Metadata } from "next"
import { FichaForm } from "@/components/ficha-form"

export const metadata: Metadata = {
  title: "Ficha de sesión",
  description:
    "Cuéntame qué quieres lograr con tus fotos, sube tus referencias y elige una fecha. Con eso preparo tu sesión en Roegut Lab.",
  alternates: { canonical: "/ficha" },
}

export default function Page() {
  return (
    <main className="min-h-screen bg-background text-foreground px-4 md:px-12 py-10 md:py-16">
      <div className="max-w-2xl mx-auto">
        <FichaForm />
      </div>
    </main>
  )
}
