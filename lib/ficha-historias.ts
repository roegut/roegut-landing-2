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
    valor: "Apoyar una causa",
    detalle: "Una ONG, un colectivo o un proyecto social",
    reaccion: "Qué bueno. Un proyecto así merece contarse bien, y para eso necesito conocerlo.",
    historia: {
      pregunta: "Cuéntame de su causa",
      ayuda: "Quiénes son, a quiénes acompañan y cómo empezó todo. Mientras más me cuentes, mejor puedo contarlo en fotos.",
      ejemplo: "Ej.: somos ocho amigas que trabajamos con una ONG llevando talleres de arte a niños de Carabayllo…",
    },
    logro: {
      pregunta: "¿Qué quieres que pase cuando la gente vea las fotos?",
      ayuda: "Que donen, que se sumen, que los conozcan, que alguien les abra una puerta.",
      ejemplo: "Ej.: que más voluntarios se animen a inscribirse este verano",
    },
  },
  {
    valor: "Mostrar mi marca",
    detalle: "Un negocio, un producto o un emprendimiento",
    reaccion: "Buenísimo. Una marca se fotografía mejor cuando uno entiende de dónde viene.",
    historia: {
      pregunta: "Cuéntame de tu marca",
      ayuda: "Qué haces, por qué empezaste y qué te hace distinto a los demás.",
      ejemplo: "Ej.: hago cerámica con mi mamá desde la pandemia y ahora queremos entrar a tiendas…",
    },
    logro: {
      pregunta: "¿Qué quieres que pase con estas fotos?",
      ayuda: "Piensa en el cliente o la oportunidad que buscas.",
      ejemplo: "Ej.: que una tienda de diseño nos tome en serio cuando mandemos el catálogo",
    },
  },
  {
    valor: "Impulsar mi carrera",
    detalle: "Actuación, música, arte o vida profesional",
    reaccion: "Me interesa. Aquí la foto tiene que decir quién eres antes que tú.",
    historia: {
      pregunta: "Cuéntame en qué andas",
      ayuda: "Tu proyecto, el momento en el que estás y hacia dónde vas.",
      ejemplo: "Ej.: soy actor, estreno mi primera obra en marzo y quiero que me vean distinto…",
    },
    logro: {
      pregunta: "¿Qué puerta quieres abrir con estas fotos?",
      ayuda: "Un papel, una nota de prensa, una galería, un público nuevo.",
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
