"use client"

import { useEffect, useRef, useState } from "react"
import Link from "next/link"
import { AnimatePresence, motion, useReducedMotion } from "framer-motion"
import { ArrowLeft, AtSign, Check, ChevronDown, ImagePlus, MessageCircle, Phone, User, X } from "lucide-react"
import { TIPOS, enviarAlBot, fechaLarga, hoyEnLima } from "@/lib/ficha"
import { MOTIVOS, SOLO_REDES } from "@/lib/ficha-historias"
import { buildWhatsAppLink } from "@/lib/whatsapp"

const MAX_FOTOS = 6
const BORRADOR = "roegut-ficha-2"
const USOS = ["Instagram / TikTok", "LinkedIn", "Página web", "Carta o delivery", "Tienda online", "Impresión", "Prensa / casting", "Personal o regalo"]
const ESTILOS = ["Naturales", "Elegantes", "Con carácter", "Íntimas", "Divertidas", "Oscuras", "Luminosas", "Con mucho color", "Blanco y negro", "Experimentales"]
const LUGARES = ["En tu estudio", "En mi local o casa", "En exteriores", "En mi evento"]
const PUBLICAR = ["Sí, puedes publicarlas", "Pregúntame antes", "Prefiero que no"]
const HORAS = Array.from({ length: 23 }, (_, i) => `${String(9 + Math.floor(i / 2)).padStart(2, "0")}:${i % 2 ? "30" : "00"}`)

const VACIA = {
  nombre: "", whatsapp: "", correo: "", tipo: "", motivo: "", historia: "", lugar: "", direccion: "", fecha: "", hora: "",
  personas: "", usos: [] as string[], estilos: [] as string[], evitar: "", enlaces: "", extra: "", publicar: "Pregúntame antes", acordada: false, acepta: false,
}
type Datos = typeof VACIA
type Foto = { archivo: Blob; vista: string }
type Paso = "nombre" | "tipo" | "motivo" | "historia" | "usos" | "referencias" | "estilo" | "fecha" | "lugar" | "contacto" | "final"

const TODOS: Paso[] = ["nombre", "tipo", "motivo", "historia", "usos", "referencias", "estilo", "fecha", "lugar", "contacto", "final"]

const campo =
  "w-full rounded-2xl bg-black/20 border border-white/35 px-5 py-4 text-lg placeholder:text-white/50 outline-none transition-colors focus-visible:border-white focus-visible:ring-1 focus-visible:ring-white"
const rotulo = "block text-sm font-medium mb-2"
const boton = "inline-flex items-center justify-center gap-2 rounded-2xl border px-6 min-h-14 text-base font-semibold tracking-tight outline-none transition-colors focus-visible:ring-2 focus-visible:ring-white"

/** La tarjeta de vidrio: el desenfoque recoge el color de las luces de atrás. */
function Vidrio({ children }: { children: React.ReactNode }) {
  return (
    <div className="rounded-[2rem] border border-white/25 bg-black/35 backdrop-blur-[36px] backdrop-brightness-[2] backdrop-saturate-125 px-6 py-8 sm:px-12 sm:py-12">
      {children}
    </div>
  )
}

/** Un campo con su ícono a la derecha. */
function ConIcono({ icono: Icono, children }: { icono: typeof User; children: React.ReactNode }) {
  return (
    <div className="relative">
      {children}
      <Icono aria-hidden="true" strokeWidth={1.5} className="pointer-events-none absolute right-5 top-1/2 h-6 w-6 -translate-y-1/2" />
    </div>
  )
}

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
      className={`flex items-center justify-between gap-3 text-left rounded-2xl border px-5 py-3 min-h-12 outline-none transition-colors focus-visible:ring-2 focus-visible:ring-white ${
        activa ? "bg-white/20 border-white" : "bg-black/20 border-white/30 hover:border-white/70"
      }`}
    >
      <span>{children}</span>
      {activa && <Check aria-hidden="true" className="h-5 w-5 shrink-0" />}
    </button>
  )
}

export function FichaForm() {
  const [d, setD] = useState<Datos>(VACIA)
  const [paso, setPaso] = useState<Paso>("nombre")
  const [adelante, setAdelante] = useState(true)
  const [fotos, setFotos] = useState<Foto[]>([])
  const [hoy, setHoy] = useState("")
  const [enviando, setEnviando] = useState(false)
  const [cargando, setCargando] = useState(false)
  const [error, setError] = useState("")
  const [codigo, setCodigo] = useState("")
  // Lo que ya venía en el enlace que mandó Javier: esas preguntas no se repiten.
  const [cita, setCita] = useState({ tipo: false, fecha: false })
  const trampa = useRef<HTMLInputElement>(null)
  const titulo = useRef<HTMLHeadingElement>(null)
  const listo = useRef(false)
  const movido = useRef(false)
  const quieto = useReducedMotion()

  const motivo = MOTIVOS.find((m) => m.valor === d.motivo)
  const soloRedes = d.motivo === SOLO_REDES
  const nombreCorto = d.nombre.trim().split(" ")[0]

  // Quien solo quiere fotos para redes no ve ni la historia ni la pregunta de dónde las usará.
  // Quien ya tiene cita no vuelve a decir la fecha ni el tipo de sesión.
  const pasosPara = (m: string) =>
    TODOS.filter((p) => !(m === SOLO_REDES && (p === "historia" || p === "usos")) && !(p === "tipo" && cita.tipo) && !(p === "fecha" && cita.fecha))
  const pasos = pasosPara(d.motivo)
  const indice = Math.max(0, pasos.indexOf(paso))
  const avance = Math.round((indice / pasos.length) * 100)

  // El borrador se queda en el teléfono del cliente por si cierra la página.
  // El bot puede mandar el tipo ya elegido: /ficha?tipo=Retrato
  // Para quien ya tiene cita: /ficha?fecha=2027-01-08&hora=15:00&tipo=Retrato, o /ficha?cita=1 sin más datos.
  // El panel arma ese enlace. Nunca lleva el nombre ni el teléfono del cliente.
  useEffect(() => {
    setHoy(hoyEnLima())
    let previo: { d?: Partial<Datos>; paso?: Paso } = {}
    try {
      previo = JSON.parse(localStorage.getItem(BORRADOR) || "{}")
    } catch {}
    const q = new URLSearchParams(window.location.search)
    const tipo = TIPOS.find((t) => t.valor.toLowerCase() === q.get("tipo")?.toLowerCase())?.valor
    const fecha = q.get("fecha") || ""
    const hora = q.get("hora") || ""
    const conFecha = /^\d{4}-\d{2}-\d{2}$/.test(fecha) && !isNaN(Date.parse(fecha)) && fecha >= hoyEnLima() && /^([01]\d|2[0-3]):[0-5]\d$/.test(hora)
    const acordada = conFecha || q.has("cita") || (previo.d?.acordada ?? false)
    const salta = { tipo: conFecha && !!tipo, fecha: conFecha }
    setCita(salta)
    setD((x) => ({ ...x, ...previo.d, acepta: false, acordada, ...(tipo ? { tipo } : {}), ...(conFecha ? { fecha, hora } : {}) }))
    if (previo.paso && TODOS.includes(previo.paso) && !(previo.paso === "tipo" && salta.tipo) && !(previo.paso === "fecha" && salta.fecha)) setPaso(previo.paso)
    listo.current = true
  }, [])

  useEffect(() => {
    if (!listo.current || codigo) return
    try {
      localStorage.setItem(BORRADOR, JSON.stringify({ d, paso }))
    } catch {}
  }, [d, paso, codigo])

  const poner = <K extends keyof Datos>(k: K, v: Datos[K]) => {
    setError("")
    setD((x) => ({ ...x, [k]: v }))
  }

  const mover = (p: Paso, haciaAdelante: boolean) => {
    setError("")
    setAdelante(haciaAdelante)
    movido.current = true
    setPaso(p)
    window.scrollTo({ top: 0 })
  }

  const falta = (p: Paso): string => {
    if (p === "nombre" && d.nombre.trim().length < 2) return "Dime cómo te llamas."
    if (p === "tipo" && !d.tipo) return "Elige una opción para seguir."
    if (p === "motivo" && !d.motivo) return "Elige la que más se parezca a lo tuyo."
    if (p === "historia" && d.historia.trim().length < 15) return "Cuéntame un poquito más, aunque sea una o dos frases."
    if (p === "fecha" && (!d.fecha || d.fecha < hoy)) return "Elige una fecha desde hoy en adelante."
    if (p === "fecha" && !d.hora) return "Elige una hora."
    if (p === "lugar" && !d.lugar) return "Elige dónde las hacemos."
    if (p === "contacto" && d.whatsapp.replace(/\D/g, "").length < 9) return "Revisa tu número de WhatsApp."
    if (p === "final" && !d.acepta) return "Falta aceptar el uso de tus datos."
    return ""
  }

  const seguir = () => {
    if (cargando) return
    const f = falta(paso)
    if (f) return setError(f)
    if (paso === "final") return enviar()
    mover(pasos[indice + 1], true)
  }

  // En las preguntas de una sola respuesta, tocar ya es responder.
  const elegir = (k: "tipo" | "motivo", v: string) => {
    poner(k, v)
    const lista = k === "motivo" ? pasosPara(v) : pasos
    setTimeout(() => mover(lista[lista.indexOf(k) + 1], true), quieto ? 0 : 220)
  }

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

  const enviar = async () => {
    if (enviando) return
    // Si volvió atrás y cambió algo, puede haber quedado un paso anterior sin responder.
    const roto = pasos.find((p) => falta(p))
    if (roto) {
      const texto = falta(roto)
      mover(roto, false)
      return setError(texto)
    }
    setError("")
    setEnviando(true)
    const { usos, estilos, evitar, ...resto } = d
    const cuerpo = new FormData()
    cuerpo.append(
      "datos",
      JSON.stringify({
        ...resto,
        historia: soloRedes ? "" : d.historia,
        objetivo: d.motivo,
        estilo: [estilos.join(", "), evitar.trim() && `Evitar: ${evitar.trim()}`].filter(Boolean).join(". "),
        uso: soloRedes ? "Redes sociales" : usos.join(", "),
      }),
    )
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

  const cuando = d.fecha && d.hora ? `${fechaLarga(d.fecha)} a las ${d.hora}` : ""

  if (codigo) {
    return (
      <div className="mx-auto flex min-h-dvh max-w-xl flex-col justify-center px-4 py-10">
        <Vidrio>
          <h1 className="text-4xl sm:text-5xl font-semibold tracking-[-0.04em] text-balance">
            {d.acordada ? `Listo, ${nombreCorto}. Nos vemos pronto.` : soloRedes ? `Listo, ${nombreCorto}. Ya tengo todo.` : `Gracias por contármelo, ${nombreCorto}.`}
          </h1>
          <p className="mt-6 text-lg">
            {d.acordada ? "Tu sesión de" : "Pediste"} <strong>{d.tipo}</strong> {d.acordada ? "es el" : "para el"} <strong>{fechaLarga(d.fecha)}</strong> a las <strong>{d.hora}</strong>.
          </p>
          <p className="mt-4 text-white/75">
            {d.acordada
              ? `${soloRedes ? "Voy a revisar tu ficha" : "Voy a leer tu historia con calma"} para llegar con ideas y todo preparado. Si algo cambia, escríbeme por WhatsApp.`
              : `${soloRedes ? "Voy a revisar tu ficha" : "Voy a leer tu historia con calma"} y te escribo por WhatsApp con ideas y la propuesta. La fecha queda reservada cuando te la confirme.`}
          </p>
          <p className="mt-4 text-sm text-white/75">Tu código: {codigo}</p>
          <div className="mt-8 flex flex-col gap-3">
            <a href={buildWhatsAppLink(`Hola Roegut Lab, soy ${d.nombre.trim()}. Acabo de llenar mi ficha (${codigo}).`)} className={`${boton} bg-white text-black border-white`}>
              <MessageCircle className="h-5 w-5" /> Escribir por WhatsApp
            </a>
            <Link href="/" className={`${boton} border-white/40 hover:border-white`}>
              Ver el portafolio
            </Link>
          </div>
        </Vidrio>
      </div>
    )
  }

  // Lo que dice Javier en cada pantalla: primero responde a lo anterior, después pregunta.
  const textos: Record<Paso, { reaccion?: string; pregunta: string; ayuda?: string }> = {
    nombre: { reaccion: d.acordada ? "Hola, soy Javier, de Roegut Lab. Ya tenemos tu sesión en agenda. Cuéntame un poco más para tener todo listo ese día; son unos tres minutos." : "Hola, soy Javier, el fotógrafo de Roegut Lab. Quiero conocerte un poco antes de tu sesión; son unos tres minutos.", pregunta: "¿Cómo te llamas?" },
    tipo: { reaccion: `Mucho gusto${nombreCorto ? `, ${nombreCorto}` : ""}.`, pregunta: "¿Qué tipo de fotos estás buscando?" },
    motivo: { reaccion: cita.tipo ? `Mucho gusto${nombreCorto ? `, ${nombreCorto}` : ""}. Antes de pensar en luces y fondos, quiero entender tu idea.` : "Perfecto. Antes de pensar en luces y fondos, quiero entender tu idea.", pregunta: "Estas fotos son para…" },
    historia: { reaccion: motivo?.reaccion, pregunta: motivo?.historia?.pregunta || "Cuéntame tu historia", ayuda: motivo?.historia?.ayuda },
    usos: { reaccion: "Gracias por contármelo. Ya me voy haciendo una idea.", pregunta: "¿Dónde las vas a usar?", ayuda: "Marca todas las que quieras." },
    referencias: { reaccion: soloRedes ? "Perfecto, directo al punto." : "Anotado. Ahora vamos a lo visual.", pregunta: "¿Tienes fotos que te gusten?", ayuda: `Por la luz, la pose, el color o la actitud. Hasta ${MAX_FOTOS}.` },
    estilo: { reaccion: fotos.length || d.enlaces.trim() ? "Gracias, las voy a revisar con calma." : "No hay problema, llevo ideas yo.", pregunta: "¿Cómo quieres que se sientan?", ayuda: "Toca las que vayan contigo." },
    fecha: d.acordada
      ? { reaccion: "Ya tengo clara la dirección.", pregunta: "¿Para cuándo quedamos?", ayuda: "Pon el día y la hora que ya acordamos." }
      : { reaccion: "Ya tengo clara la dirección. Veamos la agenda.", pregunta: "¿Cuándo te gustaría hacerlas?", ayuda: "Es tu fecha ideal. Yo te la confirmo por WhatsApp." },
    lugar: { reaccion: cita.fecha ? "Ya tengo clara la dirección." : "Tomo nota de la fecha.", pregunta: "¿Dónde las hacemos?" },
    contacto: d.acordada
      ? { reaccion: "Muy bien, ya casi terminamos.", pregunta: "¿Cuál es tu WhatsApp?", ayuda: "El mismo por el que hablamos, para tener todo junto." }
      : { reaccion: "Muy bien, ya casi terminamos.", pregunta: "¿A qué número te escribo?" },
    final: { reaccion: `Gracias${nombreCorto ? `, ${nombreCorto}` : ""}. Con esto puedo preparar tu sesión.`, pregunta: "¿Algo más que deba saber?" },
  }

  const opcional = paso === "usos" || paso === "referencias" || paso === "estilo"
  const vacio =
    (paso === "usos" && !d.usos.length) ||
    (paso === "referencias" && !fotos.length && !d.enlaces.trim()) ||
    (paso === "estilo" && !d.estilos.length && !d.evitar.trim())
  const t = textos[paso]

  return (
    <form
      noValidate
      onSubmit={(e) => {
        e.preventDefault()
        seguir()
      }}
      className="mx-auto flex min-h-dvh max-w-xl flex-col px-4 pt-3 pb-[max(1.5rem,env(safe-area-inset-bottom))]"
    >
      <div className="px-2">
        <div className="flex items-center justify-between min-h-11">
          {indice > 0 ? (
            <button type="button" onClick={() => mover(pasos[indice - 1], false)} className="inline-flex items-center gap-2 min-h-11 pr-4">
              <ArrowLeft className="h-5 w-5" /> Atrás
            </button>
          ) : (
            <Link href="/" className="inline-flex items-center min-h-11 pr-4">Roegut Lab</Link>
          )}
          <span className="tabular-nums">{avance}%</span>
        </div>
        <div role="progressbar" aria-label="Avance de tu ficha" aria-valuemin={0} aria-valuemax={100} aria-valuenow={avance} className="mt-1 h-1 rounded-full bg-white/20 overflow-hidden">
          <motion.div className="h-full w-full rounded-full bg-white origin-left" initial={false} animate={{ scaleX: Math.max(avance, 2) / 100 }} transition={{ duration: quieto ? 0 : 0.45, ease: [0.22, 1, 0.36, 1] }} />
        </div>
      </div>

      <div className="my-auto py-6">
        <Vidrio>
        <div className="-mx-1 px-1 overflow-x-clip">
        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={paso}
            initial={quieto ? false : { opacity: 0, x: adelante ? 24 : -24 }}
            animate={{ opacity: 1, x: 0 }}
            exit={quieto ? undefined : { opacity: 0, x: adelante ? -24 : 24 }}
            transition={{ duration: 0.2, ease: "easeOut" }}
            onAnimationStart={() => {
              // El lector de pantalla anuncia la pregunta nueva, sin abrir el teclado del celular.
              if (movido.current) titulo.current?.focus({ preventScroll: true })
            }}
          >
            {t.reaccion && <p className="mb-6 text-white/85">{t.reaccion}</p>}
            <h1 ref={titulo} tabIndex={-1} id="pregunta" className="text-[2.1rem] leading-[1.08] sm:text-5xl font-semibold tracking-[-0.04em] text-balance outline-none">
              {t.pregunta}
            </h1>
            {t.ayuda && <p className="mt-3 text-white/75">{t.ayuda}</p>}

            <div className="mt-8">
              {paso === "nombre" && (
                <ConIcono icono={User}>
                  <input aria-labelledby="pregunta" autoComplete="name" maxLength={80} className={`${campo} pr-14`} value={d.nombre} onChange={(e) => poner("nombre", e.target.value)} placeholder="Tu nombre" />
                </ConIcono>
              )}

              {paso === "tipo" && (
                <div role="radiogroup" aria-labelledby="pregunta" className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {TIPOS.map((x) => (
                    <Opcion key={x.valor} activa={d.tipo === x.valor} onClick={() => elegir("tipo", x.valor)}>
                      <span className="block font-medium text-base">{x.valor}</span>
                      <span className="block text-sm opacity-70">{x.detalle}</span>
                    </Opcion>
                  ))}
                </div>
              )}

              {paso === "motivo" && (
                <div role="radiogroup" aria-labelledby="pregunta" className="grid gap-2">
                  {MOTIVOS.map((x) => (
                    <Opcion key={x.valor} activa={d.motivo === x.valor} onClick={() => elegir("motivo", x.valor)}>
                      <span className="block font-medium text-lg">{x.valor}</span>
                      <span className="block text-sm opacity-70">{x.detalle}</span>
                    </Opcion>
                  ))}
                </div>
              )}

              {paso === "historia" && (
                <textarea aria-labelledby="pregunta" rows={6} maxLength={2000} className={campo} value={d.historia} onChange={(e) => poner("historia", e.target.value)} placeholder={motivo?.historia?.ejemplo} />
              )}

              {paso === "usos" && (
                <div role="group" aria-labelledby="pregunta" className="flex flex-wrap gap-2">
                  {USOS.map((u) => (
                    <Opcion key={u} tipo="checkbox" activa={d.usos.includes(u)} onClick={() => poner("usos", d.usos.includes(u) ? d.usos.filter((x) => x !== u) : [...d.usos, u])}>
                      {u}
                    </Opcion>
                  ))}
                </div>
              )}

              {paso === "referencias" && (
                <div className="flex flex-col gap-6">
                  <div className="grid grid-cols-3 gap-2">
                    {fotos.map((f, i) => (
                      <div key={f.vista} className="relative aspect-square">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src={f.vista} alt={`Referencia ${i + 1}`} className="h-full w-full rounded-2xl object-cover" />
                        <button
                          type="button"
                          aria-label={`Quitar referencia ${i + 1}`}
                          onClick={() => {
                            URL.revokeObjectURL(f.vista)
                            setFotos((x) => x.filter((y) => y !== f))
                          }}
                          className="absolute top-1 right-1 h-9 w-9 grid place-items-center rounded-full bg-black/75"
                        >
                          <X className="h-4 w-4" />
                        </button>
                      </div>
                    ))}
                    {fotos.length < MAX_FOTOS && (
                      <label className={`${fotos.length ? "aspect-square" : "col-span-3 py-12"} rounded-2xl border border-dashed border-white/45 bg-black/20 grid place-items-center text-center cursor-pointer hover:border-white focus-within:border-white`}>
                        <span className="flex flex-col items-center gap-2 p-2">
                          <ImagePlus className="h-6 w-6" />
                          {cargando ? "Preparando…" : "Subir fotos"}
                        </span>
                        <input
                          type="file"
                          accept="image/jpeg,image/png,image/webp"
                          multiple
                          disabled={cargando}
                          className="sr-only"
                          onChange={(e) => {
                            agregarFotos(e.target.files)
                            e.target.value = ""
                          }}
                        />
                      </label>
                    )}
                  </div>
                  <div>
                    <label htmlFor="enlaces" className={rotulo}>O pega enlaces (Pinterest, Instagram, tu web)</label>
                    <textarea id="enlaces" rows={2} maxLength={1000} className={campo} value={d.enlaces} onChange={(e) => poner("enlaces", e.target.value)} />
                  </div>
                </div>
              )}

              {paso === "estilo" && (
                <div className="flex flex-col gap-6">
                  <div role="group" aria-labelledby="pregunta" className="flex flex-wrap gap-2">
                    {ESTILOS.map((u) => (
                      <Opcion key={u} tipo="checkbox" activa={d.estilos.includes(u)} onClick={() => poner("estilos", d.estilos.includes(u) ? d.estilos.filter((x) => x !== u) : [...d.estilos, u])}>
                        {u}
                      </Opcion>
                    ))}
                  </div>
                  <div>
                    <label htmlFor="evitar" className={rotulo}>¿Algo que prefieras evitar? (opcional)</label>
                    <input id="evitar" maxLength={300} className={campo} value={d.evitar} onChange={(e) => poner("evitar", e.target.value)} placeholder="Ej.: posar sonriendo" />
                  </div>
                </div>
              )}

              {paso === "fecha" && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                  <div>
                    <label htmlFor="fecha" className={rotulo}>Fecha</label>
                    <input id="fecha" type="date" min={hoy} className={`${campo} [color-scheme:dark] min-h-14 appearance-none`} value={d.fecha} onChange={(e) => poner("fecha", e.target.value)} />
                  </div>
                  <div>
                    <label htmlFor="hora" className={rotulo}>Hora</label>
                    <ConIcono icono={ChevronDown}>
                    <select id="hora" className={`${campo} appearance-none pr-14 [color-scheme:dark] min-h-14`} value={d.hora} onChange={(e) => poner("hora", e.target.value)}>
                      <option value="">Elige una hora</option>
                      {HORAS.map((h) => <option key={h}>{h}</option>)}
                    </select>
                    </ConIcono>
                  </div>
                  <label className="sm:col-span-2 flex gap-3 items-center min-h-11 cursor-pointer">
                    <input type="checkbox" className="h-6 w-6 shrink-0 accent-white" checked={d.acordada} onChange={(e) => poner("acordada", e.target.checked)} />
                    Ya quedé en esta fecha con Javier
                  </label>
                </div>
              )}

              {paso === "lugar" && (
                <div className="flex flex-col gap-6">
                  <div role="radiogroup" aria-labelledby="pregunta" className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {LUGARES.map((l) => <Opcion key={l} activa={d.lugar === l} onClick={() => poner("lugar", l)}>{l}</Opcion>)}
                  </div>
                  {d.lugar && d.lugar !== "En tu estudio" && (
                    <div>
                      <label htmlFor="direccion" className={rotulo}>Dirección o distrito</label>
                      <input id="direccion" maxLength={200} className={campo} value={d.direccion} onChange={(e) => poner("direccion", e.target.value)} />
                    </div>
                  )}
                  <div>
                    <label htmlFor="personas" className={rotulo}>¿Cuántas personas, platos o productos?</label>
                    <input id="personas" maxLength={60} className={campo} value={d.personas} onChange={(e) => poner("personas", e.target.value)} placeholder="Ej.: solo yo, 8 platos" />
                  </div>
                </div>
              )}

              {paso === "contacto" && (
                <div className="flex flex-col gap-5">
                  <div>
                    <label htmlFor="whatsapp" className={rotulo}>WhatsApp</label>
                    <ConIcono icono={Phone}><input id="whatsapp" type="tel" inputMode="tel" autoComplete="tel" maxLength={30} className={`${campo} pr-14`} value={d.whatsapp} onChange={(e) => poner("whatsapp", e.target.value)} placeholder="999 999 999" /></ConIcono>
                  </div>
                  <div>
                    <label htmlFor="correo" className={rotulo}>Correo (opcional)</label>
                    <ConIcono icono={AtSign}><input id="correo" type="email" autoComplete="email" maxLength={120} className={`${campo} pr-14`} value={d.correo} onChange={(e) => poner("correo", e.target.value)} /></ConIcono>
                  </div>
                </div>
              )}

              {paso === "final" && (
                <div className="flex flex-col gap-7">
                  <div>
                    <textarea aria-labelledby="pregunta" rows={3} maxLength={1000} className={campo} value={d.extra} onChange={(e) => poner("extra", e.target.value)} placeholder="Vestuario, maquillaje, fecha de entrega… Si no hay nada, déjalo vacío" />
                  </div>
                  <div>
                    <span className={rotulo}>¿Puedo mostrar tus fotos en mi portafolio y redes?</span>
                    <div role="radiogroup" aria-label="Permiso para publicar" className="grid grid-cols-1 gap-2">
                      {PUBLICAR.map((p) => <Opcion key={p} activa={d.publicar === p} onClick={() => poner("publicar", p)}>{p}</Opcion>)}
                    </div>
                  </div>
                  <label className="flex gap-3 items-start cursor-pointer">
                    <input type="checkbox" className="mt-0.5 h-6 w-6 shrink-0 accent-white" checked={d.acepta} onChange={(e) => poner("acepta", e.target.checked)} />
                    <span className="text-sm">Acepto que Roegut Lab guarde estos datos y fotos para preparar mi sesión y contactarme. Puedo pedir que los borren cuando quiera.</span>
                  </label>
                  <p className="text-sm text-white/75">{d.acordada ? `Tu sesión: ${cuando}. Si algo cambió, escríbeme por WhatsApp.` : "Enviarla no te compromete a pagar nada. Te confirmo la fecha y el precio por WhatsApp."}</p>
                </div>
              )}
            </div>
          </motion.div>
        </AnimatePresence>
        </div>

        {error && <p role="alert" className="mt-6 text-red-200">{error}</p>}
        <button
          type="submit"
          hidden={(paso === "tipo" && !d.tipo) || (paso === "motivo" && !d.motivo)}
          disabled={enviando || cargando}
          className={`${boton} mt-8 w-full disabled:opacity-60 [&[hidden]]:hidden ${(opcional && vacio) || falta(paso) ? "border-white/40 hover:border-white" : "bg-white text-black border-white"}`}
        >
          {paso === "final" ? (enviando ? "Enviando…" : "Enviar mi ficha") : cargando ? "Preparando fotos…" : opcional && vacio ? "Saltar" : "Continuar"}
        </button>
        {paso === "nombre" && cita.fecha && <p className="mt-5 text-sm text-white/75">Tu sesión: {cuando}</p>}
        </Vidrio>
      </div>

      {/* Trampa para robots: una persona nunca la ve ni la llena. */}
      <div aria-hidden="true" className="absolute -left-[9999px]">
        <label>No llenar<input ref={trampa} tabIndex={-1} autoComplete="off" name="web" /></label>
      </div>
    </form>
  )
}
