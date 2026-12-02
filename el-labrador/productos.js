/*
  Catálogo de Agroinversiones El Labrador C.A.

  Para agregar un producto:
  1. Ponga la foto recortada (sin fondo, en .webp) en img/productos/
  2. Copie uno de los bloques de abajo, péguelo al final de la lista y cambie los datos.
     - categoria: tiene que ser una de estas, escrita igual:
       Fertilizantes, Bioestimulantes y mejoradores, Coadyuvantes, Fungicidas, Insecticidas, Herbicidas
     - marca: si la etiqueta no muestra la marca, déjela vacía: marca: ""
     - datos: dos o tres datos cortos sacados de la etiqueta (salen en la tarjeta).
     - descripcion: qué es el producto, en una o dos frases (sale en la ficha).
     - usos: para qué se usa, de dos a cuatro puntos cortos (sale en la ficha).
  3. Guarde el archivo. La página lo muestra sola, no hace falta tocar el HTML.
  Sin precios ni dosis: para eso está la etiqueta.
*/
var PRODUCTOS = [
  {
    nombre: "Eco-Fol Calcio-Boro",
    categoria: "Fertilizantes",
    tipo: "Fertilizante líquido foliar",
    marca: "Representaciones Ecosistema",
    datos: ["Corrector de carencias de calcio y boro", "Origen químico-orgánico"],
    descripcion: "Fertilizante líquido que se aplica a las hojas y aporta calcio y boro, de origen químico-orgánico. El calcio ayuda a formar tejidos firmes y el boro participa en la floración y el cuajado.",
    usos: ["Corregir carencias de calcio y boro", "Acompañar la floración y el cuajado del fruto", "Aplicación foliar"],
    foto: "img/productos/eco-fol-calcio-boro.webp"
  },
  {
    nombre: "Protifert LMW",
    categoria: "Bioestimulantes y mejoradores",
    tipo: "Bioestimulante y potenciador",
    marca: "Inquiport",
    datos: ["De origen natural", "Fabricado en Italia"],
    descripcion: "Bioestimulante y potenciador de origen natural, fabricado en Italia. Se usa para apoyar a la planta en las etapas de mayor exigencia.",
    usos: ["Apoyar a la planta en momentos de estrés", "Acompañar el crecimiento, la floración y el llenado", "Complemento del plan de fertilización"],
    foto: "img/productos/protifert-lmw.webp"
  },
  {
    nombre: "Carbo-Vit 62",
    categoria: "Fertilizantes",
    tipo: "Abono foliar líquido",
    marca: "",
    datos: ["Con ácido húmico", "Uso agrícola"],
    descripcion: "Abono foliar líquido con ácido húmico, de uso agrícola. Los ácidos húmicos ayudan a que la planta aproveche mejor los nutrientes.",
    usos: ["Nutrición por las hojas", "Ayudar a la planta a aprovechar mejor los nutrientes", "Complemento del plan de fertilización"],
    foto: "img/productos/carbo-vit-62.webp"
  },
  {
    nombre: "Surfax",
    categoria: "Coadyuvantes",
    tipo: "Surfactante y adherente",
    marca: "Agrocasa",
    datos: ["Concentrado soluble no iónico", "Envase de 4 litros"],
    descripcion: "Surfactante y adherente no iónico que se agrega a la mezcla de aspersión. Hace que la gota se extienda mejor sobre la hoja y se quede pegada, para que se pierda menos producto.",
    usos: ["Mejorar el cubrimiento de la aspersión", "Ayudar a que el producto se pegue a la hoja", "Se mezcla con los productos que se aplican por aspersión"],
    foto: "img/productos/surfax.webp"
  },
  {
    nombre: "Kelatóp Magnesio",
    categoria: "Fertilizantes",
    tipo: "Fertilizante multi-quelatado",
    marca: "Agrocasa",
    datos: ["Para fertirrigación y foliar", "Envase de 1 litro"],
    descripcion: "Fertilizante que aporta magnesio en forma quelatada, una forma que la planta absorbe con facilidad. El magnesio es parte de la clorofila: cuando falta, las hojas se ponen amarillas entre las venas.",
    usos: ["Corregir carencias de magnesio", "Aplicación foliar o por fertirrigación"],
    foto: "img/productos/kelatop-magnesio.webp"
  },
  {
    nombre: "AMC Potasio 280 L",
    categoria: "Fertilizantes",
    tipo: "Fertilizante líquido foliar",
    marca: "AMC Chemical",
    datos: ["Corrector de carencias de potasio", "Dos presentaciones"],
    descripcion: "Fertilizante líquido foliar para corregir carencias de potasio. El potasio interviene en el llenado y la calidad de frutos, granos y tubérculos.",
    usos: ["Corregir carencias de potasio", "Acompañar el llenado de frutos y granos", "Aplicación foliar"],
    foto: "img/productos/amc-potasio-dos-presentaciones.webp"
  },
  {
    nombre: "Crescal",
    categoria: "Fertilizantes",
    tipo: "Fertilizante foliar",
    marca: "Bayer",
    datos: ["Macro y microelementos quelatados", "Con vitamina B1"],
    descripcion: "Fertilizante foliar de Bayer con elementos mayores y menores quelatados, más vitamina B1. Es una nutrición completa que se aplica por las hojas.",
    usos: ["Nutrición foliar completa", "Acompañar las etapas de crecimiento", "Complemento del plan de fertilización"],
    foto: "img/productos/crescal.webp"
  },
  {
    nombre: "Ransom",
    categoria: "Insecticidas",
    tipo: "Insecticida, polvo soluble",
    marca: "Agrinova",
    datos: ["A base de acetamiprid"],
    descripcion: "Insecticida en polvo soluble a base de acetamiprid, un ingrediente sistémico que la planta absorbe. El acetamiprid se usa contra insectos chupadores.",
    usos: ["Control de insectos chupadores, como pulgones y mosca blanca", "Se disuelve en agua para aplicarlo por aspersión"],
    foto: "img/productos/ransom.webp"
  },
  {
    nombre: "Llenado de Grano 7-0-10",
    categoria: "Fertilizantes",
    tipo: "Fertilizante líquido foliar",
    marca: "",
    datos: ["Para el llenado de cápsulas, granos, bulbos y tubérculos"],
    descripcion: "Fertilizante líquido foliar de fórmula 7-0-10: aporta nitrógeno y potasio, sin fósforo. Está pensado para la etapa de llenado.",
    usos: ["Llenado de cápsulas, granos, bulbos y tubérculos", "Aplicación foliar"],
    foto: "img/productos/llenado-de-grano.webp"
  },
  {
    nombre: "Evisects",
    categoria: "Insecticidas",
    tipo: "Insecticida agrícola, polvo soluble",
    marca: "Sefloarca",
    datos: ["Sobre de 100 g"],
    descripcion: "Insecticida agrícola en polvo soluble, en sobre de 100 g. Se disuelve en agua para aplicarlo por aspersión.",
    usos: ["Control de plagas de insectos en cultivos", "Pregúntenos para qué plagas y cultivos está indicado"],
    foto: "img/productos/evisects.webp"
  },
  {
    nombre: "Cropzim 500 SC",
    categoria: "Fungicidas",
    tipo: "Fungicida agrícola",
    marca: "Rotam",
    datos: ["Suspensión concentrada", "Envase de 1 litro"],
    descripcion: "Fungicida agrícola en suspensión concentrada, en envase de 1 litro. Se usa para prevenir y controlar enfermedades causadas por hongos.",
    usos: ["Prevenir enfermedades por hongos", "Controlar enfermedades por hongos ya presentes", "Se diluye en agua para aplicarlo por aspersión"],
    foto: "img/productos/cropzim-500-sc.webp"
  },
  {
    nombre: "Agrotin",
    categoria: "Coadyuvantes",
    tipo: "Humectante, adherente y corrector de pH",
    marca: "Bayer",
    datos: ["También antiespumante", "Líquido soluble"],
    descripcion: "Coadyuvante de Bayer que se agrega al agua de la mezcla. Baja el pH del agua, ayuda a que la gota moje y se pegue a la hoja, y evita la espuma en el tanque.",
    usos: ["Corregir el pH del agua de la mezcla", "Mejorar el mojado y la adherencia sobre la hoja", "Evitar la espuma al preparar la mezcla"],
    foto: "img/productos/agrotin.webp"
  },
  {
    nombre: "Derosal",
    categoria: "Fungicidas",
    tipo: "Fungicida (benzimidazol)",
    marca: "Bayer",
    datos: ["Carbendazim", "Suspensión concentrada"],
    descripcion: "Fungicida de Bayer a base de carbendazim, del grupo de los benzimidazoles. Es sistémico: la planta lo absorbe y queda protegida por dentro.",
    usos: ["Prevenir y controlar enfermedades causadas por hongos", "Acción sistémica", "Se diluye en agua para aplicarlo por aspersión"],
    foto: "img/productos/derosal.webp"
  },
  {
    nombre: "Fosfonitro",
    categoria: "Fertilizantes",
    tipo: "Fertilizante foliar líquido",
    marca: "Agrocasa",
    datos: ["Alto en fósforo"],
    descripcion: "Fertilizante foliar líquido alto en fósforo. El fósforo participa en el desarrollo de las raíces y en la floración.",
    usos: ["Aportar fósforo por las hojas", "Acompañar el enraizamiento y la floración"],
    foto: "img/productos/fosfonitro.webp"
  },
  {
    nombre: "Quick-Sol",
    categoria: "Bioestimulantes y mejoradores",
    tipo: "Mejorador de suelos y plantas",
    marca: "Agrinova",
    datos: ["Mejorador, acondicionador y potencializador de suelos y plantas"],
    descripcion: "Mejorador, acondicionador y potencializador de suelos y plantas. Ayuda a que el suelo esté en mejores condiciones y la planta aproveche mejor lo que se le aplica.",
    usos: ["Mejorar y acondicionar el suelo", "Potenciar el aprovechamiento de los nutrientes"],
    foto: "img/productos/quick-sol.webp"
  },
  {
    nombre: "Prodecor Cobre",
    categoria: "Fertilizantes",
    tipo: "Fertilizante foliar líquido",
    marca: "Prodecor",
    datos: ["Para cultivos en desarrollo, floración y llenado del grano"],
    descripcion: "Fertilizante foliar líquido con cobre, un micronutriente que la planta necesita en pequeñas cantidades para crecer sana.",
    usos: ["Cultivos en desarrollo", "Floración", "Llenado del grano"],
    foto: "img/productos/prodecor-cobre.webp"
  },
  {
    nombre: "Amina 720",
    categoria: "Herbicidas",
    tipo: "Herbicida 2,4-D amina",
    marca: "Inquiport",
    datos: ["Concentrado soluble"],
    descripcion: "Herbicida a base de 2,4-D amina, en concentrado soluble. Es selectivo: controla malezas de hoja ancha y respeta las gramíneas cuando se usa según la etiqueta.",
    usos: ["Control de malezas de hoja ancha", "Cuidado con la deriva: puede dañar cultivos de hoja ancha cercanos"],
    foto: "img/productos/amina-720.webp"
  }
];
