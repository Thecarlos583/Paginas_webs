// Países para las secciones que se ordenan por país (seccion.por_pais en wrangler.jsonc).
export const PAISES = "Afganistán;Albania;Alemania;Andorra;Angola;Antigua y Barbuda;Arabia Saudita;Argelia;Argentina;Armenia;Aruba;Australia;Austria;Azerbaiyán;Bahamas;Bangladés;Barbados;Baréin;Bélgica;Belice;Benín;Bielorrusia;Birmania;Bolivia;Bonaire;Bosnia y Herzegovina;Botsuana;Brasil;Brunéi;Bulgaria;Burkina Faso;Burundi;Bután;Cabo Verde;Camboya;Camerún;Canadá;Catar;Chad;Chile;China;Chipre;Colombia;Comoras;Corea del Norte;Corea del Sur;Costa de Marfil;Costa Rica;Croacia;Cuba;Curazao;Dinamarca;Dominica;Ecuador;Egipto;El Salvador;Emiratos Árabes Unidos;Eritrea;Eslovaquia;Eslovenia;España;Estados Unidos;Estonia;Etiopía;Filipinas;Finlandia;Fiyi;Francia;Gabón;Gambia;Georgia;Ghana;Granada;Grecia;Guatemala;Guinea;Guinea-Bisáu;Guinea Ecuatorial;Guyana;Haití;Honduras;Hungría;India;Indonesia;Irak;Irán;Irlanda;Islandia;Islas Marshall;Islas Salomón;Israel;Italia;Jamaica;Japón;Jordania;Kazajistán;Kenia;Kirguistán;Kiribati;Kuwait;Laos;Lesoto;Letonia;Líbano;Liberia;Libia;Liechtenstein;Lituania;Luxemburgo;Macedonia del Norte;Madagascar;Malasia;Malaui;Maldivas;Malí;Malta;Marruecos;Mauricio;Mauritania;México;Micronesia;Moldavia;Mónaco;Mongolia;Montenegro;Mozambique;Namibia;Nauru;Nepal;Nicaragua;Níger;Nigeria;Noruega;Nueva Zelanda;Omán;Países Bajos;Pakistán;Palaos;Palestina;Panamá;Papúa Nueva Guinea;Paraguay;Perú;Polonia;Portugal;Puerto Rico;Reino Unido;República Centroafricana;República Checa;República del Congo;República Democrática del Congo;República Dominicana;Ruanda;Rumania;Rusia;Samoa;San Cristóbal y Nieves;San Marino;San Vicente y las Granadinas;Santa Lucía;Santo Tomé y Príncipe;Senegal;Serbia;Seychelles;Sierra Leona;Singapur;Siria;Somalia;Sri Lanka;Suazilandia;Sudáfrica;Sudán;Sudán del Sur;Suecia;Suiza;Surinam;Tailandia;Taiwán;Tanzania;Tayikistán;Timor Oriental;Togo;Tonga;Trinidad y Tobago;Túnez;Turkmenistán;Turquía;Tuvalu;Ucrania;Uganda;Uruguay;Uzbekistán;Vanuatu;Vaticano;Venezuela;Vietnam;Yemen;Yibuti;Zambia;Zimbabue".split(";");

const llano = (s) => String(s || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();

/** El país guardado; en artículos anteriores, el que aparezca en el título (no se reescribe nada en KV). */
export function paisDe(a) {
  if (a.pais) return a.pais;
  const t = " " + llano(a.titulo) + " ";
  return PAISES.filter((p) => t.includes(" " + llano(p) + " ")).sort((x, y) => y.length - x.length)[0] || "";
}

/** ¿El título ya es el nombre del país? Entonces no se repite encima. */
export const mismoTexto = (a, b) => llano(a) === llano(b);

/** Orden alfabético por país; dentro del mismo país, lo más nuevo primero. Sin país, al final. */
export function porPais(lista) {
  return lista.map((a) => ({ ...a, pais: paisDe(a) }))
    .sort((a, b) => (!a.pais - !b.pais) || a.pais.localeCompare(b.pais, "es") || b.fecha - a.fecha);
}
