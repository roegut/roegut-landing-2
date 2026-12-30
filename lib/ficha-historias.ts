/**
 * La parte más importante de la ficha: para qué son las fotos.
 *
 * Las opciones completan la frase «Estas fotos son para…»: todas empiezan con
 * un verbo y caben en una línea. Si agregas una, que siga la misma forma.
 *
 * Según lo que elija el cliente, la siguiente pantalla le hace una pregunta
 * distinta. Es la única que se responde escribiendo largo; todo lo demás se
 * toca, para no cansar. Quien solo quiere fotos para sus redes se salta la historia: no
 * hay que hacerle inventar una.
 */
export type Motivo = {
  valor: string
  detalle: string
  /** Lo que responde Javier apenas el cliente elige esta opción. */
  reaccion: string
  /** Sin `historia`, la pantalla de la historia no aparece. */
  historia?: { pregunta: string; ayuda: string; ejemplo: string }
}

export const SOLO_REDES = "Renovar mis redes"

export const MOTIVOS: Motivo[] = [
  {
    valor: "Contar un proyecto",
    detalle: "Arte, performance o una obra en proceso",
    reaccion: "Qué bueno. Para contarlo bien en fotos, primero quiero conocerlo.",
    historia: {
      pregunta: "Cuéntame del proyecto",
      ayuda: "De qué trata, cómo nació y qué te gustaría lograr con las fotos. Con unas líneas me basta.",
      ejemplo: "Ej.: es una performance sobre la memoria que presento en marzo con dos bailarinas…",
    },
  },
  {
    valor: "Mostrar mi marca o local",
    detalle: "Un restaurante, una tienda o un emprendimiento",
    reaccion: "Buenísimo. Un negocio se fotografía mejor cuando uno entiende de dónde viene.",
    historia: {
      pregunta: "Cuéntame de tu negocio",
      ayuda: "Qué haces, qué te hace distinto y qué buscas con las fotos. Con unas líneas me basta.",
      ejemplo: "Ej.: abrí una cafetería en Barranco con mi hermano y todo lo hacemos en casa…",
    },
  },
  {
    valor: "Impulsar mi carrera",
    detalle: "Actuación, música o vida profesional",
    reaccion: "Me interesa. Aquí la foto tiene que decir quién eres antes que tú.",
    historia: {
      pregunta: "Cuéntame en qué andas",
      ayuda: "En qué momento estás y qué puerta quieres abrir con las fotos. Con unas líneas me basta.",
      ejemplo: "Ej.: soy actor, estreno mi primera obra en marzo y quiero que me vean distinto…",
    },
  },
  {
    valor: "Guardar un momento",
    detalle: "Una celebración, un cambio o un recuerdo",
    reaccion: "Gracias por pensar en mí para algo así.",
    historia: {
      pregunta: "Cuéntame de ese momento",
      ayuda: "Qué estás viviendo o celebrando, y con quién. Solo lo que quieras compartir.",
      ejemplo: "Ej.: mi abuela cumple 80 y nunca nos hemos hecho una foto todos juntos…",
    },
  },
  {
    valor: SOLO_REDES,
    detalle: "Fotos nuevas, sin más",
    reaccion: "Perfecto, directo al punto.",
  },
]
