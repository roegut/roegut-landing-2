import type { Metadata } from "next"
import { FichaForm } from "@/components/ficha-form"

export const metadata: Metadata = {
  title: "Ficha de sesión",
  description:
    "Cuéntame qué quieres lograr con tus fotos y sube tus referencias. Con eso preparo tu sesión en Roegut Lab.",
  alternates: { canonical: "/ficha" },
}

export default function Page() {
  return (
    <main className="relative isolate min-h-dvh text-foreground">
      {/* Las luces van a media intensidad y con un velo encima: acompañan, no compiten con la pregunta. */}
      <div aria-hidden="true" className="fixed inset-x-0 top-0 -z-10 h-lvh bg-black">
        <div className="absolute inset-0 bg-[url(/images/ficha-luces.webp)] bg-cover bg-center opacity-70" />
        <div className="absolute inset-0 bg-black/25" />
      </div>
      <FichaForm />
    </main>
  )
}
