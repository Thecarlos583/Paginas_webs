/* Configuración del panel: Salón de Fiestas D'Galance (build 85-20261216-1610) */
window.SEGUIMIENTO_CONFIG = {
 "id": "dgalance",
 "negocio": "Salón de Fiestas D'Galance",
 "nombreCorto": "D'Galance",
 "monograma": "DG",
 "zona": "Propatria, Caracas",
 "vistaPrevia": true,
 "aviso": "Vista previa con datos de ejemplo",
 "whatsappEjemplo": "580000000000",
 "colores": {
  "fondo": "#0C0B09",
  "superficie": "#16140F",
  "elevada": "#201D16",
  "acento": "#D4AF37",
  "acentoProfundo": "#A67C27",
  "texto": "#F3EBD8",
  "textoSuave": "#B7AE99",
  "tenue": "#5E584D"
 },
 "letras": {
  "titulos": "Playfair Display",
  "texto": "Figtree",
  "google": "family=Playfair+Display:ital,wght@0,500;0,600;0,700;1,500&family=Figtree:wght@400;500;600;700"
 },
 "diasEntreSeguimientos": 3,
 "tiposEvento": [
  {
   "id": "quince",
   "nombre": "15 años",
   "enMensaje": "fiesta de 15 años",
   "peso": 40,
   "plural": "los 15 años",
   "confirmaEjemplo": 0.55
  },
  {
   "id": "matrimonio",
   "nombre": "Matrimonio",
   "enMensaje": "matrimonio",
   "peso": 25,
   "plural": "los matrimonios",
   "confirmaEjemplo": 2.8
  },
  {
   "id": "cumple",
   "nombre": "Cumpleaños",
   "enMensaje": "cumpleaños",
   "peso": 15,
   "plural": "los cumpleaños",
   "confirmaEjemplo": 0.9
  },
  {
   "id": "bautizo",
   "nombre": "Bautizo",
   "enMensaje": "bautizo",
   "peso": 8,
   "plural": "los bautizos",
   "confirmaEjemplo": 1.1
  },
  {
   "id": "corporativo",
   "nombre": "Corporativo",
   "enMensaje": "evento corporativo",
   "peso": 7,
   "plural": "los eventos corporativos",
   "confirmaEjemplo": 1.0
  },
  {
   "id": "otro",
   "nombre": "Otro",
   "enMensaje": "evento",
   "peso": 5,
   "plural": "los otros eventos",
   "confirmaEjemplo": 0.7
  }
 ],
 "origenes": [
  {
   "id": "whatsapp",
   "nombre": "WhatsApp",
   "peso": 49,
   "por": "por WhatsApp",
   "confirmaEjemplo": 1.0
  },
  {
   "id": "llamada",
   "nombre": "Llamada",
   "peso": 18,
   "por": "por llamada",
   "confirmaEjemplo": 1.15
  },
  {
   "id": "instagram",
   "nombre": "Instagram",
   "peso": 21,
   "por": "por Instagram",
   "confirmaEjemplo": 0.6
  },
  {
   "id": "referido",
   "nombre": "Referido",
   "peso": 12,
   "por": "por referido",
   "confirmaEjemplo": 2.1
  }
 ],
 "estados": [
  {
   "id": "nuevo",
   "nombre": "Nuevo",
   "abierto": true,
   "toca": "Responderle y preguntar fecha e invitados"
  },
  {
   "id": "contestado",
   "nombre": "Contestado",
   "abierto": true,
   "toca": "Ofrecerle una cotización"
  },
  {
   "id": "cotizado",
   "nombre": "Cotizado",
   "abierto": true,
   "toca": "Preguntar qué le pareció la cotización"
  },
  {
   "id": "seguimiento",
   "nombre": "En seguimiento",
   "abierto": true,
   "toca": "Saber si ya decidió"
  },
  {
   "id": "confirmado",
   "nombre": "Confirmado",
   "abierto": false,
   "toca": "Afinar los detalles del evento"
  },
  {
   "id": "nosiguio",
   "nombre": "No siguió",
   "abierto": false,
   "toca": "Preguntar si todavía busca salón"
  }
 ],
 "mensajesSeguimiento": {
  "nuevo": "{saludo}, {nombre}. Le escribe {negocio}. Recibimos su mensaje sobre su {evento}. ¿Para qué fecha lo tiene pensado y cuántos invitados serían, más o menos?",
  "contestado": "{saludo}, {nombre}. ¿Pudo revisar la información que le enviamos? Si gusta, le preparo una cotización para su {evento}, sin compromiso.",
  "cotizado": "{saludo}, {nombre}. ¿Qué le pareció la cotización para su {evento}? Con gusto la ajustamos a lo que tiene pensado.",
  "seguimiento": "{saludo}, {nombre}. Paso por aquí para saber si ya decidieron lo de su {evento}. Cualquier duda, estoy a la orden.",
  "confirmado": "{saludo}, {nombre}. Le escribimos para ir afinando los detalles de su {evento}. ¿Tiene un momento esta semana?",
  "nosiguio": "{saludo}, {nombre}. ¿Todavía está buscando salón para su {evento}? Si le sirve, le enviamos opciones nuevas."
 },
 "mensajesRapidos": [
  {
   "titulo": "Precios de referencia",
   "ejemplo": true,
   "texto": "Con mucho gusto. El alquiler del salón para un evento de 5 horas va desde $450, y los paquetes con decoración y comida desde $1.200. El precio final depende del número de invitados y de lo que desee incluir. ¿Para qué fecha y cuántas personas lo tiene pensado?"
  },
  {
   "titulo": "Paquete 15 años",
   "ejemplo": true,
   "texto": "Nuestro paquete de 15 años incluye el salón por 6 horas, decoración con los colores que usted elija, mesa principal, sonido e iluminación, torta y pasapalos para 100 invitados. Desde $1.800. ¿Le envío fotos de una decoración reciente?"
  },
  {
   "titulo": "Paquete matrimonio",
   "ejemplo": true,
   "texto": "Para matrimonios tenemos un paquete con el salón por 7 horas, mesa de novios, decoración floral, brindis, sonido, iluminación y cena para 100 invitados. Desde $2.400. Si me dice la fecha, le confirmo qué incluye para ese día."
  },
  {
   "titulo": "Qué incluye el alquiler",
   "ejemplo": false,
   "texto": "El alquiler incluye mesas, sillas, mantelería, aire acondicionado, baños, personal de limpieza y montaje. La decoración, la comida y el sonido se pueden sumar por aparte o en paquete."
  },
  {
   "titulo": "Visita al salón",
   "ejemplo": false,
   "texto": "Con gusto le mostramos el salón para que lo vea en persona. ¿Qué día de la semana le queda mejor para pasar? Le confirmo la hora por aquí."
  },
  {
   "titulo": "Cómo llegar",
   "ejemplo": false,
   "texto": "Estamos en Propatria, Caracas. Le envío la ubicación exacta por aquí para que llegue sin problema."
  },
  {
   "titulo": "Formas de pago",
   "ejemplo": true,
   "texto": "Aceptamos pago móvil, Zelle y efectivo en divisas. Para apartar la fecha se abona el 50 % y el resto una semana antes del evento."
  }
 ],
 "resultadosLlamada": [
  "Pidió información",
  "Pidió cotización",
  "Quedó en pensarlo",
  "Agendó visita al salón",
  "Confirmó su evento",
  "No contestó"
 ],
 "ejemplo": {
  "ritmoMes": 114,
  "mesesAnteriores": [
   108,
   117,
   101,
   112
  ],
  "nombres": [
   "María",
   "Luis",
   "Ana",
   "José",
   "Carmen",
   "Pedro",
   "Rosa",
   "Daniela",
   "Andrés",
   "Gabriela",
   "Miguel",
   "Laura",
   "Rafael",
   "Valentina",
   "Jorge",
   "Patricia",
   "Manuel",
   "Andrea",
   "Juan",
   "Sofía",
   "Elena",
   "Ricardo",
   "Isabel",
   "Fernando",
   "Paola",
   "Alejandro",
   "Mariana",
   "Héctor",
   "Lucía",
   "Ramón",
   "Teresa",
   "Antonio"
  ],
  "apellidos": [
   "González",
   "Rodríguez",
   "Pérez",
   "Hernández",
   "García",
   "Martínez",
   "López",
   "Sánchez",
   "Ramírez",
   "Torres",
   "Rojas",
   "Díaz",
   "Mendoza",
   "Silva",
   "Castillo",
   "Morales",
   "Medina",
   "Romero",
   "Suárez",
   "Vargas",
   "Rivas",
   "Blanco",
   "Contreras",
   "Acosta"
  ],
  "notas": {
   "quince": [
    "Quiere decoración en rosado y dorado.",
    "Pregunta si el paquete incluye el vals y la entrada.",
    "Son unos 100 invitados.",
    "La mamá prefiere evento nocturno.",
    "Quiere ver fotos de una fiesta de 15 reciente."
   ],
   "matrimonio": [
    "Boda civil y fiesta el mismo día.",
    "Unos 90 invitados.",
    "Pregunta por la mesa de dulces.",
    "Comparan con otro salón; deciden esta semana.",
    "Quiere brindis y cena servida."
   ],
   "cumple": [
    "Cumpleaños 50 de su esposo.",
    "Fiesta infantil, unos 40 niños.",
    "Quiere solo el alquiler del salón.",
    "Pregunta si puede llevar su propia torta."
   ],
   "bautizo": [
    "Bautizo en la mañana y almuerzo después.",
    "Unos 50 invitados.",
    "Quiere decoración sencilla en blanco."
   ],
   "corporativo": [
    "Cena de fin de año de una empresa.",
    "Necesita sonido y proyector.",
    "Pide factura a nombre de la empresa."
   ],
   "otro": [
    "Graduación de bachillerato.",
    "Baby shower para unas 40 personas.",
    "Aniversario de bodas de sus padres."
   ]
  },
  "notaReferido": "Viene recomendada por una clienta anterior.",
  "notasLlamada": [
   "Pidió que le escriban por WhatsApp.",
   "Llamar de nuevo el viernes.",
   "Preguntó si hay estacionamiento.",
   "Quiere pasar a ver el salón el sábado.",
   "Le enviamos los paquetes por WhatsApp.",
   "Estaba manejando, que la llamen en la tarde."
  ],
  "nota": "confirmaEjemplo solo mueve los datos de ejemplo; con contactos reales no se usa."
 },
 "build": "85-20261216-1610"
};
