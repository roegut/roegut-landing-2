"use client"

import { useEffect, useRef, useState } from "react"
import Link from "next/link"
import { ImagePlus, MessageCircle, X } from "lucide-react"
import { TIPOS, enviarAlBot, fechaLarga, hoyEnLima } from "@/lib/ficha"
import { buildWhatsAppLink } from "@/lib/whatsapp"

const MAX_FOTOS = 6
const BORRADOR = "roegut-ficha"
const USOS = ["Instagram / TikTok", "LinkedIn", "Página web", "Carta o delivery", "Tienda online", "Impresión", "Prensa / casting", "Personal o regalo"]
const LUGARES = ["En tu estudio", "En mi local o casa", "En exteriores", "En mi evento"]
const PUBLICAR = ["Sí, puedes publicarlas", "Pregúntame antes", "Prefiero que no"]
const HORAS = Array.from({ length: 23 }, (_, i) => `${String(9 + Math.floor(i / 2)).padStart(2, "0")}:${i % 2 ? "30" : "00"}`)

const VACIA = {
  nombre: "", whatsapp: "", correo: "", tipo: "", lugar: "En tu estudio", direccion: "", fecha: "", hora: "",
  personas: "", objetivo: "", usos: [] as string[], estilo: "", enlaces: "", extra: "", publicar: "Pregúntame antes", acepta: false,
}
type Datos = typeof VACIA
type Foto = { archivo: Blob; vista: string }

const campo =
  "w-full bg-transparent border border-foreground/25 px-3 py-3 text-base placeholder:text-muted-foreground/70 outline-none focus-visible:border-foreground focus-visible:ring-1 focus-visible:ring-foreground"
const rotulo = "block text-sm font-medium mb-2"
const ayuda = "text-sm text-muted-foreground mb-2"

/** Achica la foto en el teléfono: una referencia no necesita 12 MB. */
async function achicar(archivo: File): Promise<Foto> {
  const url = URL.createObjectURL(archivo)
  try {
    const img = new Image()
    img.src = url
    await img.decode()
    const escala = Math.min(1, 1600 / Math.max(img.naturalWidth, img.naturalHeight))
    const lienzo = document.createElement("canvas")
    lienzo.width = Math.round(img.naturalWidth * escala)
    lienzo.height = Math.round(img.naturalHeight * escala)
    const ctx = lienzo.getContext("2d")!
    ctx.fillStyle = "#fff"
    ctx.fillRect(0, 0, lienzo.width, lienzo.height)
    ctx.drawImage(img, 0, 0, lienzo.width, lienzo.height)
    const blob = await new Promise<Blob | null>((listo) => lienzo.toBlob(listo, "image/jpeg", 0.82))
    if (!blob) throw new Error("sin imagen")
    return { archivo: blob, vista: URL.createObjectURL(blob) }
  } finally {
    URL.revokeObjectURL(url)
  }
}

function Opcion({ activa, onClick, children, tipo = "radio" }: { activa: boolean; onClick: () => void; children: React.ReactNode; tipo?: "radio" | "checkbox" }) {
  return (
    <button
      type="button"
      role={tipo}
      aria-checked={activa}
      onClick={onClick}
      className={`text-left border px-3 py-3 min-h-11 text-sm transition-colors ${
        activa ? "bg-primary text-primary-foreground border-primary" : "border-foreground/25 hover:border-foreground/60"
      }`}
    >
      {children}
    </button>
  )
}

function Bloque({ titulo, children }: { titulo: string; children: React.ReactNode }) {
  return (
    <section className="border-t border-foreground/20 pt-8 mt-10 flex flex-col gap-7">
      <h2 className="font-serif text-2xl md:text-3xl tracking-tight">{titulo}</h2>
      {children}
    </section>
  )
}

export function FichaForm() {
  const [d, setD] = useState<Datos>(VACIA)
  const [fotos, setFotos] = useState<Foto[]>([])
  const [hoy, setHoy] = useState("")
  const [enviando, setEnviando] = useState(false)
  const [cargando, setCargando] = useState(false)
  const [error, setError] = useState("")
  const [codigo, setCodigo] = useState("")
  const trampa = useRef<HTMLInputElement>(null)
  const listo = useRef(false)

  // El borrador se queda en el teléfono del cliente por si cierra la página.
  // El bot puede mandar el tipo ya elegido: /ficha?tipo=Retrato
  useEffect(() => {
    setHoy(hoyEnLima())
    let previo: Partial<Datos> = {}
    try {
      previo = JSON.parse(localStorage.getItem(BORRADOR) || "{}")
    } catch {}
    const pedido = new URLSearchParams(window.location.search).get("tipo")?.toLowerCase()
    const tipo = TIPOS.find((t) => t.valor.toLowerCase() === pedido)?.valor
    setD((x) => ({ ...x, ...previo, acepta: false, ...(tipo ? { tipo } : {}) }))
    listo.current = true
  }, [])

  useEffect(() => {
    if (!listo.current || codigo) return
    try {
      localStorage.setItem(BORRADOR, JSON.stringify(d))
    } catch {}
  }, [d, codigo])

  const poner = <K extends keyof Datos>(k: K, v: Datos[K]) => setD((x) => ({ ...x, [k]: v }))

  const agregarFotos = async (lista: FileList | null) => {
    if (!lista?.length) return
    setError("")
    setCargando(true)
    const libres = MAX_FOTOS - fotos.length
    const nuevas: Foto[] = []
    let fallaron = 0
    for (const f of Array.from(lista).slice(0, libres)) {
      try {
        nuevas.push(await achicar(f))
      } catch {
        fallaron++
      }
    }
    setFotos((x) => [...x, ...nuevas].slice(0, MAX_FOTOS))
    setCargando(false)
    if (fallaron) setError("Alguna foto no se pudo leer. Prueba con JPG o PNG, o pega el enlace.")
    else if (lista.length > libres) setError(`Máximo ${MAX_FOTOS} fotos. El resto puedes pegarlo como enlace.`)
  }

  const enviar = async (e: React.FormEvent) => {
    e.preventDefault()
    if (enviando || cargando) return
    const falta =
      (!d.tipo && "Elige un tipo de sesión.") ||
      (d.objetivo.trim().length < 5 && "Cuéntame qué quieres lograr con las fotos.") ||
      (!d.fecha && "Elige una fecha.") ||
      (!d.hora && "Elige una hora.") ||
      (d.nombre.trim().length < 2 && "Falta tu nombre.") ||
      (d.whatsapp.replace(/\D/g, "").length < 9 && "Revisa tu número de WhatsApp.") ||
      (!d.acepta && "Falta aceptar el uso de tus datos.")
    if (falta) return setError(falta)
    setError("")
    setEnviando(true)
    const { usos, ...resto } = d
    const cuerpo = new FormData()
    cuerpo.append("datos", JSON.stringify({ ...resto, uso: usos.join(", ") }))
    cuerpo.append("web", trampa.current?.value || "")
    fotos.forEach((f, i) => cuerpo.append(`foto${i}`, f.archivo, `referencia-${i + 1}.jpg`))
    const r = await enviarAlBot("roegut-ficha", cuerpo)
    setEnviando(false)
    if (!r.ok) return setError(r.error || "No se pudo enviar. Prueba otra vez.")
    try {
      localStorage.removeItem(BORRADOR)
    } catch {}
    setCodigo(r.codigo)
    window.scrollTo({ top: 0 })
  }

  if (codigo) {
    return (
      <div className="py-10">
        <h1 className="font-serif text-4xl md:text-5xl tracking-tight">Ya tengo tu ficha, {d.nombre.trim().split(" ")[0]}.</h1>
        <p className="mt-6 text-lg">
          Pediste <strong>{d.tipo}</strong> para el <strong>{fechaLarga(d.fecha)}</strong> a las <strong>{d.hora}</strong>.
        </p>
        <p className="mt-4 text-muted-foreground max-w-prose">
          La fecha queda reservada cuando te la confirme por WhatsApp. Voy a revisar tus referencias y te escribo con la propuesta.
        </p>
        <p className="mt-4 text-sm text-muted-foreground">Tu código: {codigo}</p>
        <div className="mt-8 flex flex-wrap gap-3">
          <a
            href={buildWhatsAppLink(`Hola Roegut Lab, soy ${d.nombre.trim()}. Acabo de llenar mi ficha (${codigo}).`)}
            className="inline-flex items-center gap-2 bg-primary text-primary-foreground px-5 py-3 text-sm font-medium"
          >
            <MessageCircle className="h-4 w-4" /> Escribir por WhatsApp
          </a>
          <Link href="/" className="inline-flex items-center border border-foreground/25 px-5 py-3 text-sm">
            Ver el portafolio
          </Link>
        </div>
      </div>
    )
  }

  const fuera = d.lugar !== "En tu estudio"

  return (
    <form onSubmit={enviar} noValidate>
      <Link href="/" className="text-sm text-muted-foreground hover:text-foreground">
        ← Roegut Lab
      </Link>
      <h1 className="mt-6 font-serif text-4xl md:text-5xl tracking-tight text-balance">Cuéntame tu sesión</h1>
      <p className="mt-4 text-muted-foreground max-w-prose">
        Con esto preparo la luz, el fondo y las ideas antes de verte. Toma unos tres minutos.
      </p>

      <Bloque titulo="Qué necesitas">
        <div role="radiogroup" aria-label="Tipo de sesión" className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          {TIPOS.map((t) => (
            <Opcion key={t.valor} activa={d.tipo === t.valor} onClick={() => poner("tipo", t.valor)}>
              <span className="block font-medium text-base">{t.valor}</span>
              <span className="block opacity-70">{t.detalle}</span>
            </Opcion>
          ))}
        </div>
        <div>
          <label htmlFor="objetivo" className={rotulo}>¿Qué quieres lograr con estas fotos?</label>
          <textarea id="objetivo" rows={4} maxLength={1500} className={campo} value={d.objetivo} onChange={(e) => poner("objetivo", e.target.value)} placeholder="Ej.: estoy lanzando mi marca y quiero verme cercana, pero seria" />
        </div>
        <div>
          <span className={rotulo}>¿Dónde las vas a usar?</span>
          <div role="group" aria-label="Dónde las vas a usar" className="flex flex-wrap gap-2">
            {USOS.map((u) => (
              <Opcion key={u} tipo="checkbox" activa={d.usos.includes(u)} onClick={() => poner("usos", d.usos.includes(u) ? d.usos.filter((x) => x !== u) : [...d.usos, u])}>
                {u}
              </Opcion>
            ))}
          </div>
        </div>
      </Bloque>

      <Bloque titulo="Tus referencias">
        <div>
          <span className={rotulo}>Fotos que te gustan (hasta {MAX_FOTOS})</span>
          <p className={ayuda}>Por la luz, la pose, el color o la actitud. No tienen que ser iguales entre sí.</p>
          <div className="grid grid-cols-3 gap-2">
            {fotos.map((f, i) => (
              <div key={f.vista} className="relative aspect-square">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={f.vista} alt={`Referencia ${i + 1}`} className="h-full w-full object-cover" />
                <button
                  type="button"
                  aria-label={`Quitar referencia ${i + 1}`}
                  onClick={() => { URL.revokeObjectURL(f.vista); setFotos((x) => x.filter((y) => y !== f)) }}
                  className="absolute top-1 right-1 h-9 w-9 grid place-items-center bg-background/85"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            ))}
            {fotos.length < MAX_FOTOS && (
              <label className="aspect-square border border-dashed border-foreground/40 grid place-items-center text-center text-sm cursor-pointer hover:border-foreground focus-within:border-foreground">
                <span className="flex flex-col items-center gap-2 p-2">
                  <ImagePlus className="h-6 w-6" />
                  {cargando ? "Preparando…" : "Subir fotos"}
                </span>
                <input type="file" accept="image/jpeg,image/png,image/webp" multiple disabled={cargando} className="sr-only" onChange={(e) => { agregarFotos(e.target.files); e.target.value = "" }} />
              </label>
            )}
          </div>
        </div>
        <div>
          <label htmlFor="enlaces" className={rotulo}>Enlaces (Pinterest, Instagram, tu web)</label>
          <textarea id="enlaces" rows={2} maxLength={1000} className={campo} value={d.enlaces} onChange={(e) => poner("enlaces", e.target.value)} placeholder="Pega uno o varios" />
        </div>
        <div>
          <label htmlFor="estilo" className={rotulo}>¿Cómo quieres que se sientan? ¿Qué evitarías?</label>
          <textarea id="estilo" rows={3} maxLength={800} className={campo} value={d.estilo} onChange={(e) => poner("estilo", e.target.value)} placeholder="Ej.: oscuras y elegantes. No me gusta posar sonriendo" />
        </div>
      </Bloque>

      <Bloque titulo="Cuándo y dónde">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
          <div>
            <label htmlFor="fecha" className={rotulo}>Fecha ideal</label>
            <input id="fecha" type="date" min={hoy} className={`${campo} [color-scheme:dark] min-h-[50px] appearance-none`} value={d.fecha} onChange={(e) => poner("fecha", e.target.value)} />
          </div>
          <div>
            <label htmlFor="hora" className={rotulo}>Hora</label>
            <select id="hora" className={`${campo} [color-scheme:dark] min-h-[50px]`} value={d.hora} onChange={(e) => poner("hora", e.target.value)}>
              <option value="">Elige una hora</option>
              {HORAS.map((h) => <option key={h}>{h}</option>)}
            </select>
          </div>
        </div>
        <div role="radiogroup" aria-label="Lugar" className="grid grid-cols-2 gap-2">
          {LUGARES.map((l) => <Opcion key={l} activa={d.lugar === l} onClick={() => poner("lugar", l)}>{l}</Opcion>)}
        </div>
        {fuera && (
          <div>
            <label htmlFor="direccion" className={rotulo}>Dirección o distrito</label>
            <input id="direccion" maxLength={200} className={campo} value={d.direccion} onChange={(e) => poner("direccion", e.target.value)} />
          </div>
        )}
        <div>
          <label htmlFor="personas" className={rotulo}>¿Cuántas personas, platos o productos?</label>
          <input id="personas" maxLength={60} className={campo} value={d.personas} onChange={(e) => poner("personas", e.target.value)} placeholder="Ej.: solo yo, 8 platos, 60 invitados" />
        </div>
        <div>
          <label htmlFor="extra" className={rotulo}>¿Algo más que deba saber?</label>
          <textarea id="extra" rows={2} maxLength={1000} className={campo} value={d.extra} onChange={(e) => poner("extra", e.target.value)} placeholder="Vestuario, maquillaje, fecha de entrega…" />
        </div>
      </Bloque>

      <Bloque titulo="Tus datos">
        <div>
          <label htmlFor="nombre" className={rotulo}>Nombre</label>
          <input id="nombre" autoComplete="name" maxLength={80} className={campo} value={d.nombre} onChange={(e) => poner("nombre", e.target.value)} />
        </div>
        <div>
          <label htmlFor="whatsapp" className={rotulo}>WhatsApp</label>
          <input id="whatsapp" type="tel" inputMode="tel" autoComplete="tel" maxLength={30} className={campo} value={d.whatsapp} onChange={(e) => poner("whatsapp", e.target.value)} placeholder="999 999 999" />
        </div>
        <div>
          <label htmlFor="correo" className={rotulo}>Correo (opcional)</label>
          <input id="correo" type="email" autoComplete="email" maxLength={120} className={campo} value={d.correo} onChange={(e) => poner("correo", e.target.value)} />
        </div>
        <div>
          <span className={rotulo}>¿Puedo mostrar tus fotos en mi portafolio y redes?</span>
          <div role="radiogroup" aria-label="Permiso para publicar" className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            {PUBLICAR.map((p) => <Opcion key={p} activa={d.publicar === p} onClick={() => poner("publicar", p)}>{p}</Opcion>)}
          </div>
        </div>
        {/* Trampa para robots: una persona nunca la ve ni la llena. */}
        <div aria-hidden="true" className="absolute -left-[9999px]">
          <label>No llenar<input ref={trampa} tabIndex={-1} autoComplete="off" name="web" /></label>
        </div>
        <label className="flex gap-3 text-sm items-start cursor-pointer">
          <input type="checkbox" className="mt-0.5 h-5 w-5 shrink-0 accent-white" checked={d.acepta} onChange={(e) => poner("acepta", e.target.checked)} />
          <span>Acepto que Roegut Lab guarde estos datos y fotos para preparar mi sesión y contactarme. Puedo pedir que los borren cuando quiera.</span>
        </label>
      </Bloque>

      <div className="mt-10">
        {error && <p role="alert" className="mb-4 border-l-2 border-red-400 pl-3 text-red-300">{error}</p>}
        <button type="submit" disabled={enviando || cargando} className="w-full sm:w-auto bg-primary text-primary-foreground px-8 py-4 text-base font-medium disabled:opacity-60">
          {enviando ? "Enviando…" : "Enviar mi ficha"}
        </button>
        <p className="mt-3 text-sm text-muted-foreground">Enviarla no te compromete a pagar nada. Te confirmo la fecha y el precio por WhatsApp.</p>
      </div>
    </form>
  )
}
