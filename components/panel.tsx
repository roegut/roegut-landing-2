"use client"

import { useCallback, useEffect, useMemo, useState } from "react"
import { CalendarPlus, FolderOpen, MessageCircle, RefreshCw } from "lucide-react"
import { TIPOS, enviarAlBot, fechaLarga, hoyEnLima } from "@/lib/ficha"

type Fila = Record<string, string | null>
type Sesion = Fila & { codigo: string; duracion?: any; fotos?: any }
type Cliente = Fila & { clave: string }

const LLAVE = "roegut-panel"
const ESTADOS: Record<string, string> = { por_confirmar: "Por confirmar", confirmada: "Confirmada", hecha: "Hecha", cancelada: "Cancelada" }
const ETAPAS: Record<string, string> = { nuevo: "Nuevo", contactado: "Contactado", ficha: "Llenó ficha", cotizado: "Cotizado", reservado: "Reservado", cliente: "Cliente", perdido: "Perdido" }

const campo =
  "w-full bg-transparent border border-foreground/25 px-3 py-2.5 text-base outline-none focus-visible:border-foreground focus-visible:ring-1 focus-visible:ring-foreground [color-scheme:dark]"
const rotulo = "block text-sm text-muted-foreground mb-1.5"
const boton = "inline-flex items-center justify-center gap-2 border border-foreground/25 px-4 min-h-11 text-sm hover:border-foreground disabled:opacity-50"
const botonFuerte = "inline-flex items-center justify-center gap-2 bg-primary text-primary-foreground px-4 min-h-11 text-sm font-medium disabled:opacity-50"

const inicio = (s: Sesion) => Date.parse(`${s.fecha}T${s.hora}:00-05:00`)
const fin = (s: Sesion) => inicio(s) + (Number(s.duracion) || 60) * 60000
const wa = (numero: string | null, texto: string) => `https://wa.me/${numero || ""}?text=${encodeURIComponent(texto)}`
const primerNombre = (n: string | null) => String(n || "").trim().split(" ")[0]

async function pedir(k: string, accion: string, datos: object = {}) {
  const f = new FormData()
  f.append("k", k)
  f.append("accion", accion)
  f.append("datos", JSON.stringify(datos))
  return enviarAlBot("roegut-panel", f)
}

export function Panel() {
  const [k, setK] = useState("")
  const [escrita, setEscrita] = useState("")
  const [cargando, setCargando] = useState(true)
  const [error, setError] = useState("")
  const [sesiones, setSesiones] = useState<Sesion[]>([])
  const [clientes, setClientes] = useState<Cliente[]>([])
  const [agenda, setAgenda] = useState("")
  const [vista, setVista] = useState<"sesiones" | "clientes">("sesiones")
  const [abierta, setAbierta] = useState("")

  const cargar = useCallback(async (clave: string) => {
    setCargando(true)
    setError("")
    const r = await pedir(clave, "listar")
    setCargando(false)
    if (!r.ok) {
      setError(r.error || "No se pudo abrir el panel.")
      if (r.codigo === 401) {
        setK("")
        try { localStorage.removeItem(LLAVE) } catch {}
      }
      return
    }
    setK(clave)
    try { localStorage.setItem(LLAVE, clave) } catch {}
    setSesiones(r.sesiones)
    setClientes(r.clientes)
    setAgenda(r.agenda)
  }, [])

  useEffect(() => {
    const q = new URLSearchParams(window.location.search)
    setAbierta(q.get("s") || "")
    if (q.get("v") === "clientes") setVista("clientes")
    let guardada = ""
    try { guardada = localStorage.getItem(LLAVE) || "" } catch {}
    if (guardada) cargar(guardada)
    else setCargando(false)
  }, [cargar])

  if (!k) {
    return (
      <form className="max-w-sm mx-auto py-24" onSubmit={(e) => { e.preventDefault(); if (escrita.trim()) cargar(escrita.trim()) }}>
        <h1 className="font-serif text-4xl tracking-tight">Panel del estudio</h1>
        <label htmlFor="clave" className={`${rotulo} mt-8`}>Tu clave</label>
        <input id="clave" type="password" autoComplete="current-password" className={campo} value={escrita} onChange={(e) => setEscrita(e.target.value)} />
        {error && <p role="alert" className="mt-3 text-red-300 text-sm">{error}</p>}
        <button className={`${botonFuerte} mt-4 w-full`} disabled={cargando}>{cargando ? "Abriendo…" : "Entrar"}</button>
      </form>
    )
  }

  const guardarSesion = async (s: Sesion) => {
    const { codigo, estado, fecha, hora, duracion, lugar, direccion, necesito, ideas, notas, precio } = s
    const r = await pedir(k, "sesion", { codigo, estado, fecha, hora, duracion, lugar, direccion, necesito, ideas, notas, precio })
    if (r.ok) setSesiones((x) => x.map((y) => (y.codigo === codigo ? s : y)))
    return r
  }
  const guardarCliente = async (c: Partial<Cliente>) => {
    const r = await pedir(k, "cliente", c)
    if (r.ok) {
      if (c.clave) setClientes((x) => x.map((y) => (y.clave === c.clave ? ({ ...y, ...c } as Cliente) : y)))
      else cargar(k)
    }
    return r
  }

  return (
    <div>
      <header className="flex flex-wrap items-center gap-3 justify-between">
        <h1 className="font-serif text-3xl md:text-4xl tracking-tight">Panel del estudio</h1>
        <div className="flex gap-2">
          <a className={boton} href={`webcal://${agenda}`}><CalendarPlus className="h-4 w-4" /> Al calendario</a>
          <button className={boton} aria-label="Actualizar" onClick={() => cargar(k)} disabled={cargando}><RefreshCw className={`h-4 w-4 ${cargando ? "animate-spin" : ""}`} /></button>
        </div>
      </header>
      {error && <p role="alert" className="mt-4 text-red-300">{error}</p>}
      <div role="tablist" className="mt-6 grid grid-cols-2 border border-foreground/25">
        {(["sesiones", "clientes"] as const).map((v) => (
          <button key={v} role="tab" aria-selected={vista === v} onClick={() => setVista(v)} className={`min-h-11 text-sm font-medium ${vista === v ? "bg-primary text-primary-foreground" : ""}`}>
            {v === "sesiones" ? `Sesiones (${sesiones.filter((s) => s.estado === "por_confirmar" || s.estado === "confirmada").length})` : `Clientes (${clientes.length})`}
          </button>
        ))}
      </div>
      {vista === "sesiones" ? (
        <>
        <MandarFicha />
        <Sesiones sesiones={sesiones} abierta={abierta} setAbierta={setAbierta} guardar={guardarSesion} alConfirmar={(s) => { const c = clientes.find((x) => x.clave === s.whatsapp); if (c) guardarCliente({ clave: c.clave, etapa: "reservado" }) }} />
        </>
      ) : (
        <Clientes clientes={clientes} guardar={guardarCliente} clave={k} />
      )}
    </div>
  )
}

/** Arma el enlace de la ficha. Con fecha, el cliente no la vuelve a escribir. */
function MandarFicha() {
  const [tipo, setTipo] = useState("")
  const [fecha, setFecha] = useState("")
  const [hora, setHora] = useState("")
  const [aviso, setAviso] = useState("")
  const lista = fecha && hora
  const q = new URLSearchParams({ ...(tipo ? { tipo } : {}), ...(lista ? { fecha, hora } : {}) }).toString()
  const enlace = `https://roegut.com/ficha${q ? `?${q}` : ""}`
  const texto = lista
    ? `Hola, soy Javier, de Roegut Lab. Para tener todo listo en tu sesión del ${fechaLarga(fecha)} a las ${hora}, cuéntame un poco más aquí: ${enlace}\n\nSon unos tres minutos.`
    : `Hola, soy Javier, de Roegut Lab. Para entender bien lo que buscas y prepararte una propuesta, cuéntame de tu sesión aquí: ${enlace}\n\nSon unos tres minutos.`
  const copiar = async () => {
    try { await navigator.clipboard.writeText(texto); setAviso("Copiado") } catch { setAviso("No se pudo copiar. Usa el botón de WhatsApp.") }
  }
  return (
    <section className="border border-foreground/25 p-4 mt-6">
      <h2 className="text-lg font-medium">Mandar ficha</h2>
      <p className="text-sm text-muted-foreground mt-1">Si ya tienen fecha, ponla y el cliente no la escribe de nuevo. Si es alguien nuevo, déjala vacía.</p>
      <div className="mt-4 grid grid-cols-2 sm:grid-cols-3 gap-3">
        <label className="col-span-2 sm:col-span-1"><span className={rotulo}>Tipo de sesión</span>
          <select className={campo} value={tipo} onChange={(e) => { setAviso(""); setTipo(e.target.value) }}>
            <option value="">Que lo elija</option>
            {TIPOS.map((t) => <option key={t.valor}>{t.valor}</option>)}
          </select>
        </label>
        <label><span className={rotulo}>Fecha</span><input type="date" min={hoyEnLima()} className={campo} value={fecha} onChange={(e) => { setAviso(""); setFecha(e.target.value) }} /></label>
        <label><span className={rotulo}>Hora</span><input type="time" className={campo} value={hora} onChange={(e) => { setAviso(""); setHora(e.target.value) }} /></label>
      </div>
      {!!fecha !== !!hora && <p className="mt-3 text-sm text-amber-300">Falta {fecha ? "la hora" : "la fecha"}: sin las dos, se manda la ficha para clientes nuevos.</p>}
      <div className="mt-4 flex flex-wrap gap-2 items-center">
        <a className={botonFuerte} href={`https://wa.me/?text=${encodeURIComponent(texto)}`} target="_blank" rel="noopener noreferrer"><MessageCircle className="h-4 w-4" /> Enviar por WhatsApp</a>
        <button className={boton} onClick={copiar}>Copiar mensaje</button>
        <span role="status" className="text-sm text-muted-foreground">{aviso}</span>
      </div>
    </section>
  )
}

function Sesiones({ sesiones, abierta, setAbierta, guardar, alConfirmar }: { sesiones: Sesion[]; abierta: string; setAbierta: (c: string) => void; guardar: (s: Sesion) => Promise<any>; alConfirmar: (s: Sesion) => void }) {
  const hoy = hoyEnLima()
  // El aviso vive aquí y no en el detalle: al confirmar, la sesión salta de grupo y el detalle se vuelve a montar.
  const [aviso, setAviso] = useState({ codigo: "", texto: "" })
  const grupos = useMemo(() => {
    const orden = [...sesiones].sort((a, b) => inicio(a) - inicio(b))
    const vivas = orden.filter((s) => (s.estado === "por_confirmar" || s.estado === "confirmada") && String(s.fecha) >= hoy)
    return [
      { titulo: "Por confirmar", lista: vivas.filter((s) => s.estado === "por_confirmar") },
      { titulo: "Próximas", lista: vivas.filter((s) => s.estado === "confirmada") },
      { titulo: "Anteriores", lista: orden.filter((s) => !vivas.includes(s)).reverse() },
    ].filter((g) => g.lista.length)
  }, [sesiones, hoy])

  if (!sesiones.length) {
    return <p className="mt-10 text-muted-foreground max-w-prose">Todavía no hay sesiones. Manda <strong className="text-foreground">roegut.com/ficha</strong> a tu próximo cliente y aparecerá aquí.</p>
  }
  return (
    <div className="mt-8 flex flex-col gap-10">
      {grupos.map((g) => (
        <section key={g.titulo}>
          <h2 className="text-lg font-medium mb-2">{g.titulo}</h2>
          <ul className="border-t border-foreground/20">
            {g.lista.map((s) => (
              <li key={s.codigo} className="border-b border-foreground/20">
                <button className="w-full text-left py-4 flex justify-between gap-4" aria-expanded={abierta === s.codigo} onClick={() => setAbierta(abierta === s.codigo ? "" : s.codigo)}>
                  <span>
                    <span className="block text-lg">{s.nombre}</span>
                    <span className="block text-sm text-muted-foreground">{s.tipo} · {fechaLarga(String(s.fecha))}</span>
                  </span>
                  <span className="text-right shrink-0">
                    <span className="block tabular-nums text-lg">{s.hora}</span>
                    {g.titulo === "Anteriores" && <span className="block text-sm text-muted-foreground">{ESTADOS[String(s.estado)]}</span>}
                  </span>
                </button>
                {abierta === s.codigo && <Detalle key={s.codigo} original={s} todas={sesiones} guardar={guardar} alConfirmar={alConfirmar} aviso={aviso.codigo === s.codigo ? aviso.texto : ""} setAviso={(texto) => setAviso({ codigo: s.codigo, texto })} />}
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  )
}

function Detalle({ original, todas, guardar, alConfirmar, aviso, setAviso }: { original: Sesion; todas: Sesion[]; guardar: (s: Sesion) => Promise<any>; alConfirmar: (s: Sesion) => void; aviso: string; setAviso: (t: string) => void }) {
  const [s, setS] = useState(original)
  const [ocupado, setOcupado] = useState(false)
  const poner = (campoNombre: string, v: string) => { setAviso(""); setS((x) => ({ ...x, [campoNombre]: v })) }
  const cruce = todas.find((o) => o.codigo !== s.codigo && o.estado === "confirmada" && inicio(o) < fin(s) && fin(o) > inicio(s))

  const mandar = async (cambios: Partial<Sesion> = {}) => {
    const nueva = { ...s, ...cambios } as Sesion
    setOcupado(true)
    const r = await guardar(nueva)
    setOcupado(false)
    if (r.ok) { setS(nueva); setAviso(cambios.estado === "confirmada" ? "Guardado. Avísale por WhatsApp." : "Guardado"); if (cambios.estado === "confirmada") alConfirmar(nueva) }
    else setAviso(r.error || "No se guardó. Prueba otra vez.")
  }

  const datos: [string, string | null][] = [
    ["Son para", s.motivo], ["Su historia", s.historia], ["Quiere lograr", s.objetivo === s.motivo ? null : s.objetivo], ["Las usará en", s.uso], ["Estilo", s.estilo], ["Lugar", [s.lugar, s.direccion].filter(Boolean).join(" · ")],
    ["Cantidad", s.personas], ["Algo más", s.extra], ["¿Publicar?", s.publicar], ["Correo", s.correo],
  ]
  const enlaces = String(s.enlaces || "").split(/\s+/).filter((x) => /^https?:\/\//.test(x))
  const mensaje = s.estado === "confirmada"
    ? `Hola ${primerNombre(s.nombre)}, soy Javier de Roegut Lab. Tu sesión de ${String(s.tipo).toLowerCase()} quedó confirmada: ${fechaLarga(String(s.fecha))} a las ${s.hora}. Ya vi tus referencias y estoy preparando todo. Cualquier cambio, me avisas por aquí.`
    : `Hola ${primerNombre(s.nombre)}, soy Javier de Roegut Lab. Ya vi tu ficha para ${String(s.tipo).toLowerCase()} el ${fechaLarga(String(s.fecha))} a las ${s.hora}. `

  return (
    <div className="pb-8 grid md:grid-cols-2 gap-8">
      <div>
        <dl className="flex flex-col gap-4">
          {datos.filter(([, v]) => v).map(([t, v]) => (
            <div key={t}><dt className="text-sm text-muted-foreground">{t}</dt><dd className="whitespace-pre-wrap break-words">{v}</dd></div>
          ))}
          {s.enlaces && (
            <div>
              <dt className="text-sm text-muted-foreground">Enlaces</dt>
              <dd className="break-all">{enlaces.length ? enlaces.map((e) => <a key={e} href={e} target="_blank" rel="noopener noreferrer" className="block underline underline-offset-4 py-1">{e}</a>) : s.enlaces}</dd>
            </div>
          )}
        </dl>
        {Number(s.fotos) > 0 && (
          s.carpeta
            ? <a className={`${boton} mt-5`} href={s.carpeta} target="_blank" rel="noopener noreferrer"><FolderOpen className="h-4 w-4" /> Ver {s.fotos} referencias</a>
            : <p className="mt-5 text-sm text-muted-foreground">Mandó {s.fotos} referencias: están en tu Telegram.</p>
        )}
      </div>
      <div className="flex flex-col gap-4">
        <div className="grid grid-cols-2 gap-3">
          <label><span className={rotulo}>Fecha</span><input type="date" className={campo} value={s.fecha || ""} onChange={(e) => poner("fecha", e.target.value)} /></label>
          <label><span className={rotulo}>Hora</span><input type="time" className={campo} value={s.hora || ""} onChange={(e) => poner("hora", e.target.value)} /></label>
          <label><span className={rotulo}>Minutos</span><input type="number" min={15} step={15} className={campo} value={s.duracion ?? ""} onChange={(e) => poner("duracion", e.target.value)} /></label>
          <label><span className={rotulo}>Precio acordado</span><input className={campo} value={s.precio || ""} onChange={(e) => poner("precio", e.target.value)} placeholder="S/" /></label>
        </div>
        {cruce && <p role="alert" className="text-amber-300 text-sm">Se cruza con {cruce.nombre}, {cruce.hora} ({cruce.duracion} min).</p>}
        <label><span className={rotulo}>Qué necesito ese día</span><textarea rows={4} className={campo} value={s.necesito || ""} onChange={(e) => poner("necesito", e.target.value)} placeholder="Fondo negro, beauty dish, extensión…" /></label>
        <label><span className={rotulo}>Mis ideas</span><textarea rows={4} className={campo} value={s.ideas || ""} onChange={(e) => poner("ideas", e.target.value)} /></label>
        <label><span className={rotulo}>Otras observaciones</span><textarea rows={3} className={campo} value={s.notas || ""} onChange={(e) => poner("notas", e.target.value)} /></label>
        <label>
          <span className={rotulo}>Estado</span>
          <select className={campo} value={String(s.estado)} onChange={(e) => poner("estado", e.target.value)}>
            {Object.entries(ESTADOS).map(([v, t]) => <option key={v} value={v}>{t}</option>)}
          </select>
        </label>
        <div className="flex flex-wrap gap-2 items-center">
          {original.estado === "por_confirmar" && <button className={botonFuerte} disabled={ocupado} onClick={() => mandar({ estado: "confirmada" })}>Confirmar sesión</button>}
          <button className={original.estado === "por_confirmar" ? boton : botonFuerte} disabled={ocupado} onClick={() => mandar()}>{ocupado ? "Guardando…" : "Guardar"}</button>
          <a className={boton} href={wa(s.whatsapp, mensaje)} target="_blank" rel="noopener noreferrer"><MessageCircle className="h-4 w-4" /> WhatsApp</a>
          <span role="status" className="text-sm text-muted-foreground">{aviso}</span>
        </div>
      </div>
    </div>
  )
}

const DISTRITOS = ["Barranco", "Miraflores", "Cercado de Lima", "Jesús María", "Pueblo Libre"]

/** Lanza el Radar de n8n. Tarda un par de minutos y avisa por Telegram al terminar. */
function Radar({ clave }: { clave: string }) {
  const [tipo, setTipo] = useState("Gastronómica")
  const [distrito, setDistrito] = useState("Barranco")
  const [aviso, setAviso] = useState("")
  const [ocupado, setOcupado] = useState(false)
  const buscar = async () => {
    setOcupado(true)
    setAviso("")
    const f = new FormData()
    f.append("k", clave)
    f.append("datos", JSON.stringify({ tipo, distrito }))
    const r = await enviarAlBot("roegut-radar", f)
    setOcupado(false)
    setAviso(r.ok ? "Buscando. En unos 2 minutos te aviso por Telegram; luego toca actualizar." : r.error || "No se pudo buscar.")
  }
  return (
    <section className="border border-foreground/25 p-4 mb-6">
      <h2 className="text-lg font-medium">Radar</h2>
      <p className="text-sm text-muted-foreground mt-1">Busca solo de lunes a viernes a las 9 am. También puedes pedirle ahora.</p>
      <div className="mt-4 grid sm:grid-cols-[1fr_1fr_auto] gap-3 items-end">
        <label>
          <span className={rotulo}>Qué buscar</span>
          <select className={campo} value={tipo} onChange={(e) => setTipo(e.target.value)}>
            <option value="Gastronómica">Restaurantes, bares y cafés</option>
            <option value="Producto">Tiendas y marcas</option>
          </select>
        </label>
        <label>
          <span className={rotulo}>Distrito</span>
          <select className={campo} value={distrito} onChange={(e) => setDistrito(e.target.value)}>
            {DISTRITOS.map((d) => <option key={d}>{d}</option>)}
          </select>
        </label>
        <button className={botonFuerte} disabled={ocupado} onClick={buscar}>{ocupado ? "Enviando…" : "Buscar ahora"}</button>
      </div>
      <p role="status" className="text-sm mt-3 empty:hidden">{aviso}</p>
    </section>
  )
}

function Clientes({ clientes, guardar, clave }: { clientes: Cliente[]; guardar: (c: Partial<Cliente>) => Promise<any>; clave: string }) {
  const [filtro, setFiltro] = useState("")
  const [busca, setBusca] = useState("")
  const [abierto, setAbierto] = useState("")
  const [nuevo, setNuevo] = useState(false)
  const etapa = (c: Cliente) => c.etapa || "nuevo"
  const lista = clientes
    .filter((c) => !filtro || etapa(c) === filtro)
    .filter((c) => !busca || [c.nombre, c.distrito, c.interes, c.instagram, c.whatsapp].join(" ").toLowerCase().includes(busca.toLowerCase()))
    .sort((a, b) => String(b.updatedAt).localeCompare(String(a.updatedAt)))

  return (
    <div className="mt-8">
      <Radar clave={clave} />
      <div className="flex gap-2">
        <input aria-label="Buscar cliente" className={campo} value={busca} onChange={(e) => setBusca(e.target.value)} placeholder="Buscar por nombre, distrito…" />
        <button className={`${boton} shrink-0`} onClick={() => setNuevo(!nuevo)}>{nuevo ? "Cerrar" : "Agregar"}</button>
      </div>
      {nuevo && <div className="mt-4"><EditarCliente original={{ etapa: "nuevo", origen: "manual" }} guardar={async (c) => { const r = await guardar(c); if (r.ok) setNuevo(false); return r }} /></div>}
      <div className="mt-4 flex flex-wrap gap-2">
        {["", ...Object.keys(ETAPAS)].map((e) => (
          <button key={e || "todos"} aria-pressed={filtro === e} onClick={() => setFiltro(e)} className={`px-3 min-h-11 text-sm border ${filtro === e ? "bg-primary text-primary-foreground border-primary" : "border-foreground/25"}`}>
            {e ? ETAPAS[e] : "Todos"} {e ? clientes.filter((c) => etapa(c) === e).length : clientes.length}
          </button>
        ))}
      </div>
      {!lista.length && <p className="mt-8 text-muted-foreground">No hay clientes en esta vista.</p>}
      <ul className="mt-6 border-t border-foreground/20">
        {lista.map((c) => (
          <li key={c.clave} className="border-b border-foreground/20">
            <button className="w-full text-left py-4 flex justify-between gap-4" aria-expanded={abierto === c.clave} onClick={() => setAbierto(abierto === c.clave ? "" : c.clave)}>
              <span>
                <span className="block text-lg">{c.nombre || c.clave}</span>
                <span className="block text-sm text-muted-foreground">{[c.interes, c.distrito, c.origen || "web"].filter(Boolean).join(" · ")}</span>
                {c.proximo && <span className="block text-sm mt-1">Sigue: {c.proximo}</span>}
              </span>
              <span className="text-sm shrink-0">{ETAPAS[etapa(c)] || etapa(c)}</span>
            </button>
            {abierto === c.clave && <EditarCliente original={c} guardar={guardar} />}
          </li>
        ))}
      </ul>
    </div>
  )
}

function EditarCliente({ original, guardar }: { original: Partial<Cliente>; guardar: (c: Partial<Cliente>) => Promise<any> }) {
  const [c, setC] = useState<Partial<Cliente>>(original)
  const [aviso, setAviso] = useState("")
  const [ocupado, setOcupado] = useState(false)
  const poner = (n: string, v: string) => { setAviso(""); setC((x) => ({ ...x, [n]: v }) as Partial<Cliente>) }
  const t = (n: string, r: string, p = "") => (
    <label key={n}><span className={rotulo}>{r}</span><input className={campo} value={(c as Fila)[n] || ""} onChange={(e) => poner(n, e.target.value)} placeholder={p} /></label>
  )
  const mandar = async () => {
    setOcupado(true)
    const { clave, nombre, whatsapp, correo, instagram, origen, etapa, interes, distrito, mensaje, notas, proximo } = c
    const r = await guardar({ clave, nombre, whatsapp, correo, instagram, origen, etapa, interes, distrito, mensaje, notas, proximo } as Partial<Cliente>)
    setOcupado(false)
    setAviso(r.ok ? "Guardado" : r.error || "No se guardó. Prueba otra vez.")
  }
  const insta = String(c.instagram || "").replace(/^@/, "").replace(/^https?:\/\/(www\.)?instagram\.com\//, "").split(/[/?]/)[0]
  return (
    <div className="pb-8 flex flex-col gap-4">
      <div className="grid sm:grid-cols-2 gap-3">
        {t("nombre", "Nombre o negocio")}
        <label>
          <span className={rotulo}>Etapa</span>
          <select className={campo} value={c.etapa || "nuevo"} onChange={(e) => poner("etapa", e.target.value)}>
            {Object.entries(ETAPAS).map(([v, x]) => <option key={v} value={v}>{x}</option>)}
          </select>
        </label>
        {t("whatsapp", "WhatsApp")}
        {t("instagram", "Instagram", "@")}
        {t("interes", "Qué le ofrezco")}
        {t("distrito", "Distrito")}
      </div>
      {t("proximo", "Próximo paso", "Ej.: escribirle el lunes con 2 ejemplos")}
      <label><span className={rotulo}>Mensaje para enviarle</span><textarea rows={4} className={campo} value={c.mensaje || ""} onChange={(e) => poner("mensaje", e.target.value)} /></label>
      <label><span className={rotulo}>Notas</span><textarea rows={3} className={campo} value={c.notas || ""} onChange={(e) => poner("notas", e.target.value)} /></label>
      <div className="flex flex-wrap gap-2 items-center">
        <button className={botonFuerte} disabled={ocupado} onClick={mandar}>{ocupado ? "Guardando…" : "Guardar"}</button>
        {c.whatsapp && <a className={boton} href={wa(String(c.whatsapp).replace(/\D/g, ""), c.mensaje || `Hola ${primerNombre(c.nombre || "")}, soy Javier de Roegut Lab. `)} target="_blank" rel="noopener noreferrer"><MessageCircle className="h-4 w-4" /> WhatsApp</a>}
        {insta && <a className={boton} href={`https://instagram.com/${insta}`} target="_blank" rel="noopener noreferrer">Instagram</a>}
        <span role="status" className="text-sm text-muted-foreground">{aviso}</span>
      </div>
    </div>
  )
}
