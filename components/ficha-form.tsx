"use client"

import { useEffect, useRef, useState } from "react"
import Link from "next/link"
import { AnimatePresence, motion, useReducedMotion } from "framer-motion"
import { ArrowLeft, ImagePlus, MessageCircle, X } from "lucide-react"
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
  personas: "", usos: [] as string[], estilos: [] as string[], evitar: "", enlaces: "", extra: "", publicar: "Pregúntame antes", acepta: false,
}
type Datos = typeof VACIA
type Foto = { archivo: Blob; vista: string }
type Paso = "nombre" | "tipo" | "motivo" | "historia" | "usos" | "referencias" | "estilo" | "fecha" | "lugar" | "contacto" | "final"

const TODOS: Paso[] = ["nombre", "tipo", "motivo", "historia", "usos", "referencias", "estilo", "fecha", "lugar", "contacto", "final"]

const campo =
  "w-full bg-transparent border border-foreground/30 px-4 py-3.5 text-lg placeholder:text-muted-foreground/70 outline-none focus-visible:border-foreground focus-visible:ring-1 focus-visible:ring-foreground"
const rotulo = "block text-sm font-medium mb-2"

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
      className={`text-left border px-4 py-3 min-h-12 transition-colors ${
        activa ? "bg-primary text-primary-foreground border-primary" : "border-foreground/30 hover:border-foreground/70"
      }`}
    >
      {children}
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
  const trampa = useRef<HTMLInputElement>(null)
  const titulo = useRef<HTMLHeadingElement>(null)
  const listo = useRef(false)
  const movido = useRef(false)
  const quieto = useReducedMotion()

  const motivo = MOTIVOS.find((m) => m.valor === d.motivo)
  const soloRedes = d.motivo === SOLO_REDES
  const nombreCorto = d.nombre.trim().split(" ")[0]

  // Quien solo quiere fotos para redes no ve ni la historia ni la pregunta de dónde las usará.
  const pasos = TODOS.filter((p) => !(soloRedes && (p === "historia" || p === "usos")))
  const indice = Math.max(0, pasos.indexOf(paso))
  const avance = Math.round((indice / pasos.length) * 100)

  // El borrador se queda en el teléfono del cliente por si cierra la página.
  // El bot puede mandar el tipo ya elegido: /ficha?tipo=Retrato
  useEffect(() => {
    setHoy(hoyEnLima())
    let previo: { d?: Partial<Datos>; paso?: Paso } = {}
    try {
      previo = JSON.parse(localStorage.getItem(BORRADOR) || "{}")
    } catch {}
    const pedido = new URLSearchParams(window.location.search).get("tipo")?.toLowerCase()
    const tipo = TIPOS.find((t) => t.valor.toLowerCase() === pedido)?.valor
    setD((x) => ({ ...x, ...previo.d, acepta: false, ...(tipo ? { tipo } : {}) }))
    if (previo.paso && TODOS.includes(previo.paso)) setPaso(previo.paso)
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
    const lista = k === "motivo" ? TODOS.filter((p) => !(v === SOLO_REDES && (p === "historia" || p === "usos"))) : pasos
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

  if (codigo) {
    return (
      <div className="py-16">
        <h1 className="font-serif text-4xl md:text-5xl tracking-tight text-balance">
          {soloRedes ? `Listo, ${nombreCorto}. Ya tengo todo.` : `Gracias por contármelo, ${nombreCorto}.`}
        </h1>
        <p className="mt-6 text-lg">
          Pediste <strong>{d.tipo}</strong> para el <strong>{fechaLarga(d.fecha)}</strong> a las <strong>{d.hora}</strong>.
        </p>
        <p className="mt-4 text-muted-foreground max-w-prose">
          {soloRedes ? "Voy a revisar tu ficha" : "Voy a leer tu historia con calma"} y te escribo por WhatsApp con ideas y la propuesta. La fecha queda reservada cuando te la confirme.
        </p>
        <p className="mt-4 text-sm text-muted-foreground">Tu código: {codigo}</p>
        <div className="mt-8 flex flex-wrap gap-3">
          <a
            href={buildWhatsAppLink(`Hola Roegut Lab, soy ${d.nombre.trim()}. Acabo de llenar mi ficha (${codigo}).`)}
            className="inline-flex items-center gap-2 bg-primary text-primary-foreground px-5 py-3 text-sm font-medium"
          >
            <MessageCircle className="h-4 w-4" /> Escribir por WhatsApp
          </a>
          <Link href="/" className="inline-flex items-center border border-foreground/30 px-5 py-3 text-sm">
            Ver el portafolio
          </Link>
        </div>
      </div>
    )
  }

  // Lo que dice Javier en cada pantalla: primero responde a lo anterior, después pregunta.
  const textos: Record<Paso, { reaccion?: string; pregunta: string; ayuda?: string }> = {
    nombre: { reaccion: "Hola, soy Javier, el fotógrafo de Roegut Lab. Quiero conocerte un poco antes de tu sesión; son unos tres minutos.", pregunta: "¿Cómo te llamas?" },
    tipo: { reaccion: `Mucho gusto${nombreCorto ? `, ${nombreCorto}` : ""}.`, pregunta: "¿Qué tipo de fotos estás buscando?" },
    motivo: { reaccion: "Perfecto. Antes de pensar en luces y fondos, quiero entender tu idea.", pregunta: "Estas fotos son para…" },
    historia: { reaccion: motivo?.reaccion, pregunta: motivo?.historia?.pregunta || "Cuéntame tu historia", ayuda: motivo?.historia?.ayuda },
    usos: { reaccion: "Gracias por contármelo. Ya me voy haciendo una idea.", pregunta: "¿Dónde las vas a usar?", ayuda: "Marca todas las que quieras." },
    referencias: { reaccion: soloRedes ? "Perfecto, directo al punto." : "Anotado. Ahora vamos a lo visual.", pregunta: "¿Tienes fotos que te gusten?", ayuda: `Por la luz, la pose, el color o la actitud. Hasta ${MAX_FOTOS}.` },
    estilo: { reaccion: fotos.length || d.enlaces.trim() ? "Gracias, las voy a revisar con calma." : "No hay problema, llevo ideas yo.", pregunta: "¿Cómo quieres que se sientan?", ayuda: "Toca las que vayan contigo." },
    fecha: { reaccion: "Ya tengo clara la dirección. Veamos la agenda.", pregunta: "¿Cuándo te gustaría hacerlas?", ayuda: "Es tu fecha ideal. Yo te la confirmo por WhatsApp." },
    lugar: { reaccion: "Tomo nota de la fecha.", pregunta: "¿Dónde las hacemos?" },
    contacto: { reaccion: "Muy bien, ya casi terminamos.", pregunta: "¿A qué número te escribo?" },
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
      className="min-h-[calc(100dvh-5rem)] flex flex-col"
    >
      <div className="sticky top-0 z-10 bg-background pt-2 pb-4">
        <div className="flex items-center justify-between min-h-11">
          {indice > 0 ? (
            <button type="button" onClick={() => mover(pasos[indice - 1], false)} className="inline-flex items-center gap-2 text-sm min-h-11 pr-4">
              <ArrowLeft className="h-4 w-4" /> Atrás
            </button>
          ) : (
            <Link href="/" className="inline-flex items-center gap-2 text-sm min-h-11 pr-4">
              <ArrowLeft className="h-4 w-4" /> Roegut Lab
            </Link>
          )}
          <span className="text-sm tabular-nums font-medium">{avance}%</span>
        </div>
        <div role="progressbar" aria-label="Avance de tu ficha" aria-valuemin={0} aria-valuemax={100} aria-valuenow={avance} className="h-1.5 bg-foreground/15 overflow-hidden">
          <motion.div className="h-full w-full bg-foreground origin-left" initial={false} animate={{ scaleX: Math.max(avance, 2) / 100 }} transition={{ duration: quieto ? 0 : 0.45, ease: [0.22, 1, 0.36, 1] }} />
        </div>
      </div>

      <div className="flex-1 pt-8 md:pt-14 overflow-x-clip">
        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={paso}
            initial={quieto ? false : { opacity: 0, x: adelante ? 32 : -32 }}
            animate={{ opacity: 1, x: 0 }}
            exit={quieto ? undefined : { opacity: 0, x: adelante ? -32 : 32 }}
            transition={{ duration: 0.2, ease: "easeOut" }}
            onAnimationStart={() => {
              // El lector de pantalla anuncia la pregunta nueva, sin abrir el teclado del celular.
              if (movido.current) titulo.current?.focus({ preventScroll: true })
            }}
          >
            {t.reaccion && <p className="mb-5 text-lg text-foreground/80 max-w-prose">{t.reaccion}</p>}
            <h1 ref={titulo} tabIndex={-1} id="pregunta" className="font-serif text-3xl md:text-5xl tracking-tight text-balance outline-none">
              {t.pregunta}
            </h1>
            {t.ayuda && <p className="mt-3 text-muted-foreground max-w-prose">{t.ayuda}</p>}

            <div className="mt-8">
              {paso === "nombre" && (
                <input aria-labelledby="pregunta" autoComplete="name" maxLength={80} className={campo} value={d.nombre} onChange={(e) => poner("nombre", e.target.value)} placeholder="Tu nombre" />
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
                        <img src={f.vista} alt={`Referencia ${i + 1}`} className="h-full w-full object-cover" />
                        <button
                          type="button"
                          aria-label={`Quitar referencia ${i + 1}`}
                          onClick={() => {
                            URL.revokeObjectURL(f.vista)
                            setFotos((x) => x.filter((y) => y !== f))
                          }}
                          className="absolute top-1 right-1 h-9 w-9 grid place-items-center bg-background/85"
                        >
                          <X className="h-4 w-4" />
                        </button>
                      </div>
                    ))}
                    {fotos.length < MAX_FOTOS && (
                      <label className={`${fotos.length ? "aspect-square" : "col-span-3 py-12"} border border-dashed border-foreground/40 grid place-items-center text-center cursor-pointer hover:border-foreground focus-within:border-foreground`}>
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
                    <select id="hora" className={`${campo} [color-scheme:dark] min-h-14`} value={d.hora} onChange={(e) => poner("hora", e.target.value)}>
                      <option value="">Elige una hora</option>
                      {HORAS.map((h) => <option key={h}>{h}</option>)}
                    </select>
                  </div>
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
                    <input id="personas" maxLength={60} className={campo} value={d.personas} onChange={(e) => poner("personas", e.target.value)} placeholder="Ej.: solo yo, 8 platos, 60 invitados" />
                  </div>
                </div>
              )}

              {paso === "contacto" && (
                <div className="flex flex-col gap-5">
                  <div>
                    <label htmlFor="whatsapp" className={rotulo}>WhatsApp</label>
                    <input id="whatsapp" type="tel" inputMode="tel" autoComplete="tel" maxLength={30} className={campo} value={d.whatsapp} onChange={(e) => poner("whatsapp", e.target.value)} placeholder="999 999 999" />
                  </div>
                  <div>
                    <label htmlFor="correo" className={rotulo}>Correo (opcional)</label>
                    <input id="correo" type="email" autoComplete="email" maxLength={120} className={campo} value={d.correo} onChange={(e) => poner("correo", e.target.value)} />
                  </div>
                </div>
              )}

              {paso === "final" && (
                <div className="flex flex-col gap-7">
                  <div>
                    <textarea aria-labelledby="pregunta" rows={2} maxLength={1000} className={campo} value={d.extra} onChange={(e) => poner("extra", e.target.value)} placeholder="Vestuario, maquillaje, fecha de entrega… Si no hay nada, déjalo vacío" />
                  </div>
                  <div>
                    <span className={rotulo}>¿Puedo mostrar tus fotos en mi portafolio y redes?</span>
                    <div role="radiogroup" aria-label="Permiso para publicar" className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                      {PUBLICAR.map((p) => <Opcion key={p} activa={d.publicar === p} onClick={() => poner("publicar", p)}>{p}</Opcion>)}
                    </div>
                  </div>
                  <label className="flex gap-3 items-start cursor-pointer">
                    <input type="checkbox" className="mt-0.5 h-6 w-6 shrink-0 accent-white" checked={d.acepta} onChange={(e) => poner("acepta", e.target.checked)} />
                    <span className="text-sm">Acepto que Roegut Lab guarde estos datos y fotos para preparar mi sesión y contactarme. Puedo pedir que los borren cuando quiera.</span>
                  </label>
                  <p className="text-sm text-muted-foreground">Enviarla no te compromete a pagar nada. Te confirmo la fecha y el precio por WhatsApp.</p>
                </div>
              )}
            </div>
          </motion.div>
        </AnimatePresence>
      </div>

      {/* Trampa para robots: una persona nunca la ve ni la llena. */}
      <div aria-hidden="true" className="absolute -left-[9999px]">
        <label>No llenar<input ref={trampa} tabIndex={-1} autoComplete="off" name="web" /></label>
      </div>

      <div className="sticky bottom-0 bg-background pt-4 pb-[max(1rem,env(safe-area-inset-bottom))] mt-8">
        {error && <p role="alert" className="mb-3 border-l-2 border-red-400 pl-3 text-red-300">{error}</p>}
        <button type="submit" hidden={(paso === "tipo" && !d.tipo) || (paso === "motivo" && !d.motivo)} disabled={enviando || cargando} className="w-full sm:w-auto sm:min-w-56 bg-primary text-primary-foreground px-8 py-4 text-base font-medium disabled:opacity-60">
          {paso === "final" ? (enviando ? "Enviando…" : "Enviar mi ficha") : cargando ? "Preparando fotos…" : opcional && vacio ? "Saltar" : "Continuar"}
        </button>
      </div>
    </form>
  )
}
