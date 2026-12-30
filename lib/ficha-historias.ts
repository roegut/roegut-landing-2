/**
 * La parte más importante de la ficha: para qué son las fotos.
 *
 * Las opciones completan la frase «Estas fotos son para…»: todas empiezan con
 * un verbo y caben en una línea. Si agregas una, que siga la misma forma.
 *
 * Según lo que elija el cliente, la siguiente pantalla le hace una pregunta
 * distinta. Quien solo quiere fotos para sus redes se salta la historia: no
 * hay que hacerle inventar una.
 */
export type Motivo = {
  valor: string
  detalle: string
  /** Lo que responde Javier apenas el cliente elige esta opción. */
  reaccion: string
  /** Sin `historia`, la pantalla de la historia no aparece. */
  historia?: { pregunta: string; ayuda: string; ejemplo: string }
  logro: { pregunta: string; ayuda: string; ejemplo: string }
}

export const SOLO_REDES = "Renovar mis redes"

export const MOTIVOS: Motivo[] = [
  {
    valor: "Contar un proyecto",
    detalle: "Arte, performance o una obra en proceso",
    reaccion: "Qué bueno. Para contarlo bien en fotos, primero quiero conocerlo.",
    historia: {
      pregunta: "Cuéntame del proyecto",
      ayuda: "De qué trata, quiénes participan y cómo nació la idea. Mientras más me cuentes, mejor.",
      ejemplo: "Ej.: es una performance sobre la memoria que presento en marzo con dos bailarinas…",
    },
    logro: {
      pregunta: "¿Qué quieres que pase cuando la gente vea las fotos?",
      ayuda: "Que entiendan la obra, que llegue a una exposición o que alguien te abra una puerta.",
      ejemplo: "Ej.: mandarla a una convocatoria y que se entienda la idea sin verla en vivo",
    },
  },
  {
    valor: "Mostrar mi marca o local",
    detalle: "Un restaurante, una tienda o un emprendimiento",
    reaccion: "Buenísimo. Un negocio se fotografía mejor cuando uno entiende de dónde viene.",
    historia: {
      pregunta: "Cuéntame de tu negocio",
      ayuda: "Qué haces, por qué empezaste y qué te hace distinto a los demás.",
      ejemplo: "Ej.: abrí una cafetería en Barranco con mi hermano y todo lo hacemos en casa…",
    },
    logro: {
      pregunta: "¿Qué quieres que pase con estas fotos?",
      ayuda: "Piensa en el cliente o la oportunidad que buscas.",
      ejemplo: "Ej.: que quien vea la carta en Instagram se anime a venir",
    },
  },
  {
    valor: "Impulsar mi carrera",
    detalle: "Actuación, música o vida profesional",
    reaccion: "Me interesa. Aquí la foto tiene que decir quién eres antes que tú.",
    historia: {
      pregunta: "Cuéntame en qué andas",
      ayuda: "Tu proyecto, el momento en el que estás y hacia dónde vas.",
      ejemplo: "Ej.: soy actor, estreno mi primera obra en marzo y quiero que me vean distinto…",
    },
    logro: {
      pregunta: "¿Qué puerta quieres abrir con estas fotos?",
      ayuda: "Un papel, una nota de prensa, un mejor trabajo, un público nuevo.",
      ejemplo: "Ej.: que me llamen para papeles dramáticos",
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
    logro: {
      pregunta: "¿Qué te gustaría sentir al verlas en diez años?",
      ayuda: "Eso me dice más que cualquier pose.",
      ejemplo: "Ej.: que se note lo mucho que nos reímos",
    },
  },
  {
    valor: SOLO_REDES,
    detalle: "Fotos nuevas, sin más",
    reaccion: "Perfecto, directo al punto.",
    logro: {
      pregunta: "¿Cómo te gustaría verte?",
      ayuda: "Con una frase me basta. También puedes saltarla.",
      ejemplo: "Ej.: natural, pero con buena luz",
    },
  },
]
