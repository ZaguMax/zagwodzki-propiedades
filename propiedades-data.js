/* ==========================================================
   DATOS DE LAS PROPIEDADES
   Para agregar una propiedad: copiá un bloque, cambiá el id
   (que no se repita) y completá los datos.

   media: lista de fotos y videos que aparecen en la galería.
     { tipo: "imagen",  src: "ruta o URL" }
     { tipo: "video",   src: "ruta o URL de un .mp4" }
     { tipo: "youtube", id:  "ID del video de YouTube" }
   Los campos opcionales se pueden borrar: si no están, no se muestran.
   ========================================================== */

const U = "https://images.unsplash.com/";
const q = "?auto=format&fit=crop&w=1170&q=80";

const PROPIEDADES = [
    {
        id: 1,
        operacion: "Venta",
        tipo: "Casa",
        titulo: "Casa Moderna en Zona Residencial",
        precio: 350000,
        moneda: "USD",
        direccion: "Av. Principal #123",
        zona: "Ciudad",
        lat: -34.6646,
        lng: -58.7281,
        dormitorios: 4,
        banos: 3,
        ambientes: 6,
        supTotal: 240,
        supCubierta: 180,
        cochera: 2,
        antiguedad: "5 años",
        descripcion: "Amplia casa moderna en zona residencial, con living comedor integrado, cocina equipada, quincho y jardín. Muy luminosa y lista para habitar.",
        caracteristicas: ["Pileta", "Parrilla / Quincho", "Jardín", "Cochera doble", "Aire acondicionado", "Gas natural", "Cloacas", "Seguridad 24 hs"],
        media: [
            { tipo: "imagen", src: U + "photo-1568605114967-8130f3a36994" + q },
            { tipo: "video", src: "https://www.w3schools.com/html/mov_bbb.mp4" },
            { tipo: "imagen", src: U + "photo-1600596542815-ffad4c1539a9" + q },
            { tipo: "imagen", src: U + "photo-1600607687939-ce8a6c25118c" + q }
        ]
    },
    {
        id: 2,
        operacion: "Venta",
        tipo: "Casa",
        titulo: "Espectacular Casa Campestre",
        precio: 475000,
        moneda: "USD",
        direccion: "Sector Las Lomas",
        zona: "Ciudad",
        lat: -34.6700,
        lng: -58.7350,
        dormitorios: 5,
        banos: 4,
        ambientes: 8,
        supTotal: 1200,
        supCubierta: 380,
        cochera: 3,
        antiguedad: "10 años",
        descripcion: "Casa campestre sobre un gran terreno, con galería, pileta y amplio parque. Ideal para familias que buscan tranquilidad.",
        caracteristicas: ["Pileta", "Parque", "Galería", "Parrilla", "Gas envasado", "Agua de pozo"],
        media: [
            { tipo: "imagen", src: U + "photo-1512917774080-9991f1c4c750" + q },
            { tipo: "imagen", src: U + "photo-1600585154340-be6161a56a0c" + q },
            { tipo: "imagen", src: U + "photo-1600566753190-17f0baa2a6c3" + q }
        ]
    },
    {
        id: 3,
        operacion: "Venta",
        tipo: "Departamento",
        titulo: "Apartamento de Lujo con Vista al Mar",
        precio: 280000,
        moneda: "USD",
        direccion: "Torre Marina",
        zona: "Zona Costera",
        lat: -34.6600,
        lng: -58.7200,
        dormitorios: 3,
        banos: 2,
        ambientes: 4,
        supTotal: 120,
        supCubierta: 110,
        cochera: 1,
        antiguedad: "A estrenar",
        expensas: 150000,
        descripcion: "Departamento de categoría con vista abierta, balcón corrido y amenities completos.",
        caracteristicas: ["Balcón", "SUM", "Gimnasio", "Pileta", "Seguridad 24 hs", "Cochera cubierta"],
        media: [
            { tipo: "imagen", src: U + "photo-1574362848149-11496d93a7c7?auto=format&fit=crop&w=784&q=80" },
            { tipo: "imagen", src: U + "photo-1522708323590-d24dbb6b0267" + q }
        ]
    },
    {
        id: 4,
        operacion: "Alquiler",
        tipo: "Casa",
        titulo: "Casa Familiar con Jardín",
        precio: 1200,
        moneda: "USD",
        periodo: "/ mes",
        direccion: "Barrio Parque",
        zona: "Ciudad",
        lat: -34.6680,
        lng: -58.7300,
        dormitorios: 3,
        banos: 2,
        ambientes: 5,
        supTotal: 400,
        supCubierta: 180,
        cochera: 1,
        antiguedad: "15 años",
        descripcion: "Casa familiar con jardín y parrilla, en barrio tranquilo y cerca de comercios y colegios.",
        caracteristicas: ["Jardín", "Parrilla", "Gas natural", "Cloacas"],
        media: [
            { tipo: "imagen", src: U + "photo-1564013799919-ab600027ffc6" + q },
            { tipo: "imagen", src: U + "photo-1600210492486-724fe5c67fb0" + q }
        ]
    },
    {
        id: 5,
        operacion: "Alquiler",
        tipo: "Casa",
        titulo: "Casa de Diseño con Pileta",
        precio: 1800,
        moneda: "USD",
        periodo: "/ mes",
        direccion: "Zona Norte",
        zona: "Ciudad",
        lat: -34.6620,
        lng: -58.7330,
        dormitorios: 4,
        banos: 3,
        ambientes: 6,
        supTotal: 500,
        supCubierta: 260,
        cochera: 2,
        antiguedad: "3 años",
        descripcion: "Casa de diseño contemporáneo con pileta, quincho y espacios amplios y luminosos.",
        caracteristicas: ["Pileta", "Quincho", "Aire acondicionado", "Alarma"],
        media: [
            { tipo: "imagen", src: U + "photo-1600585154340-be6161a56a0c" + q },
            { tipo: "imagen", src: U + "photo-1600607687939-ce8a6c25118c" + q }
        ]
    },
    {
        id: 6,
        operacion: "Alquiler",
        tipo: "Departamento",
        titulo: "Departamento Céntrico Luminoso",
        precio: 650,
        moneda: "USD",
        periodo: "/ mes",
        direccion: "Centro",
        zona: "Ciudad",
        lat: -34.6650,
        lng: -58.7270,
        dormitorios: 1,
        banos: 1,
        ambientes: 2,
        supTotal: 65,
        supCubierta: 60,
        antiguedad: "8 años",
        expensas: 90000,
        descripcion: "Departamento luminoso en pleno centro, a pasos de transporte y comercios.",
        caracteristicas: ["Balcón", "Luminoso", "Ascensor"],
        media: [
            { tipo: "imagen", src: U + "photo-1522708323590-d24dbb6b0267" + q }
        ]
    }
];
