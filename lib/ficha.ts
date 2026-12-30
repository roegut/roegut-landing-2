/**
 * Lo que comparten la ficha del cliente (/ficha) y el panel (/panel).
 * Los datos no viven en esta web: los guarda n8n en la Mac del estudio.
 */
export const BOT_URL = "https://bot.roegut.com/webhook"

// Tienen que coincidir con la lista TIPOS del nodo «Revisar ficha» en n8n.
export const TIPOS = [
  { valor: "Retrato", detalle: "Artistas, actores, músicos o solo tú" },
  { valor: "Marca personal", detalle: "LinkedIn, web, redes y prensa" },
  { valor: "Gastronómica", detalle: "Carta, delivery o redes" },
  { valor: "Producto", detalle: "Tienda online y catálogo" },
  { valor: "Mascotas", detalle: "Con su tiempo y su ritmo" },
  { valor: "Familiar", detalle: "En estudio o en casa" },
  { valor: "Exteriores", detalle: "En la locación que imaginas" },
  { valor: "Pop Up para evento", detalle: "Llevo el estudio e imprimo ahí mismo" },
] as const

/** "2027-01-08" -> "viernes, 8 de enero". Se lee en UTC para que no cambie de día. */
export function fechaLarga(fecha: string) {
  const d = new Date(`${fecha}T12:00:00Z`)
  if (isNaN(d.getTime())) return fecha
  return new Intl.DateTimeFormat("es-PE", {
    weekday: "long",
    day: "numeric",
    month: "long",
    timeZone: "UTC",
  }).format(d)
}

/** La fecha de hoy en Lima, sin importar dónde esté el teléfono. */
export function hoyEnLima() {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "America/Lima" }).format(new Date())
}

/** Manda un formulario a n8n. Va como FormData para no disparar preflight de CORS. */
export async function enviarAlBot(ruta: string, cuerpo: FormData) {
  const control = new AbortController()
  const reloj = setTimeout(() => control.abort(), 60000)
  try {
    const r = await fetch(`${BOT_URL}/${ruta}`, { method: "POST", body: cuerpo, signal: control.signal })
    return await r.json()
  } catch {
    return { ok: false, codigo: 0, error: "No hubo conexión con el estudio. Prueba otra vez en un momento." }
  } finally {
    clearTimeout(reloj)
  }
}
