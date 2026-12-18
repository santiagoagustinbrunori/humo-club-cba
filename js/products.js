// Constantes de opciones de Cargadores iPhone (compartidas entre tienda y admin)
const CHARGER_CABLES = [
  "USB-C (iPhone 15 en adelante)",
  "Lightning (iPhone 14 y anteriores)"
];

const CHARGER_PLUGS = [
  "Pata argentina (normal)",
  "Pata circular europea"
];

function buildChargerVariantName(cable, plug) {
  return `Cable: ${cable} | Base: ${plug}`;
}

// Respaldo local (se usa solo si todavía no pegaste tus credenciales de Supabase en js/config.js)
const LOCAL_PRODUCTS = [
{
    id: "elfbar-40k-sweet-king",
    nombre: "Elfbar 40k Sweet King",
    marca: "Elfbar",
    puffs: 40000,
    costoUSD: 12.50,
    imagen: "img/productos/elfbar-40k-sweet-king.png",
    sabores: [
      { nombre: "Lemon Heads", stockPropio: 0, disponibleProveedor: true }
    ]
  },
  {
    id: "elfbar-50k",
    nombre: "Elfbar 50k",
    marca: "Elfbar",
    puffs: 50000,
    costoUSD: 12.50,
    esNuevo: true,
    imagen: "img/productos/elfbar-50k.png",
    sabores: [
      { nombre: "Grape", stockPropio: 0, disponibleProveedor: true },
      { nombre: "Strawberry", stockPropio: 0, disponibleProveedor: true },
      { nombre: "Sour Strawberry Dragonfruit", stockPropio: 0, disponibleProveedor: true },
      { nombre: "Cool Mint", stockPropio: 0, disponibleProveedor: true },
      { nombre: "Watermelon", stockPropio: 0, disponibleProveedor: true },
      { nombre: "Mango Peach Watermelon", stockPropio: 0, disponibleProveedor: true },
      { nombre: "Kiwi Passion", stockPropio: 0, disponibleProveedor: true },
      { nombre: "Blue Razz", stockPropio: 0, disponibleProveedor: true },
      { nombre: "Grape Raspberry", stockPropio: 0, disponibleProveedor: true },
      { nombre: "Green Apple", stockPropio: 0, disponibleProveedor: true }
    ]
  },
  {
    id: "elfbar-40k-trio",
    nombre: "Elfbar 40k Trio",
    marca: "Elfbar",
    puffs: 40000,
    costoUSD: 13.20,
    imagen: "img/productos/elfbar-40k-trio.png",
    sabores: [
      { nombre: "Black Mint", stockPropio: 0, disponibleProveedor: true },
      { nombre: "Watermelon Ice", stockPropio: 0, disponibleProveedor: true },
      { nombre: "Cool Menthol", stockPropio: 0, disponibleProveedor: true },
      { nombre: "Pineapple Lime", stockPropio: 0, disponibleProveedor: true }
    ]
  },
  {
    id: "elfbar-45k",
    nombre: "Elfbar 45k",
    marca: "Elfbar",
    puffs: 45000,
    costoUSD: 14.90,
    imagen: "img/productos/elfbar-45k.png",
    sabores: [
      { nombre: "Tropical Baja", stockPropio: 0, disponibleProveedor: true }
    ]
  },
  {
    id: "elfbar-eb-create-40k-pro",
    nombre: "Elfbar EB Create 40k Pro",
    marca: "Elfbar",
    puffs: 40000,
    costoUSD: 10.50,
    imagen: "img/productos/elfbar-eb-create-40k-pro.png",
    sabores: [
      { nombre: "Aurora Berries", stockPropio: 0, disponibleProveedor: true },
      { nombre: "Triple Berry", stockPropio: 0, disponibleProveedor: true },
      { nombre: "Golden Berry", stockPropio: 0, disponibleProveedor: true },
      { nombre: "Blue Razz", stockPropio: 0, disponibleProveedor: true },
      { nombre: "Grape Twist", stockPropio: 0, disponibleProveedor: true },
      { nombre: "Blackberry Grape", stockPropio: 0, disponibleProveedor: true },
      { nombre: "Winter Mint", stockPropio: 0, disponibleProveedor: true },
      { nombre: "Toasted Pineapple", stockPropio: 0, disponibleProveedor: true }
    ]
  },
  {
    id: "elfbar-15k",
    nombre: "Elfbar 15k",
    marca: "Elfbar",
    puffs: 15000,
    costoUSD: 8.90,
    imagen: "img/productos/elfbar-15k.png",
    sabores: [
      { nombre: "Strawberry Ice", stockPropio: 0, disponibleProveedor: true },
      { nombre: "Watermelon Ice", stockPropio: 0, disponibleProveedor: true },
      { nombre: "Kiwi Passion Fruit Guava", stockPropio: 0, disponibleProveedor: true },
      { nombre: "Strawberry Kiwi", stockPropio: 0, disponibleProveedor: true },
      { nombre: "Bubaloo Grape", stockPropio: 0, disponibleProveedor: true },
      { nombre: "Passion Fruit Guava Orange", stockPropio: 0, disponibleProveedor: true },
      { nombre: "Pineapple Ice", stockPropio: 0, disponibleProveedor: true },
      { nombre: "Tropical Lemonade", stockPropio: 0, disponibleProveedor: true },
      { nombre: "Miami Mint", stockPropio: 0, disponibleProveedor: true },
      { nombre: "Green Apple", stockPropio: 0, disponibleProveedor: true },
      { nombre: "Icy Mint", stockPropio: 0, disponibleProveedor: true },
      { nombre: "Americano", stockPropio: 0, disponibleProveedor: true }
    ]
  },
  {
    id: "elfbar-te6000",
    nombre: "Elfbar TE6000",
    marca: "Elfbar",
    puffs: 6000,
    costoUSD: 3.50,
    tag: "PROMO",
    nota: "Lote promocional (vencidos de fecha, funcionan igual y tienen garant\u00eda).",
    imagen: "img/productos/elfbar-te6000.png",
    sabores: [
      { nombre: "Clear", stockPropio: 0, disponibleProveedor: true },
      { nombre: "Blue Razz", stockPropio: 0, disponibleProveedor: true },
      { nombre: "Watermelon Ice", stockPropio: 0, disponibleProveedor: true },
      { nombre: "Strawberry Ice", stockPropio: 0, disponibleProveedor: true },
      { nombre: "Apple Peach", stockPropio: 0, disponibleProveedor: true },
      { nombre: "Grape", stockPropio: 0, disponibleProveedor: true },
      { nombre: "Key West", stockPropio: 0, disponibleProveedor: true },
      { nombre: "Ice Mint", stockPropio: 0, disponibleProveedor: true },
      { nombre: "Hawaii Punch", stockPropio: 0, disponibleProveedor: true }
    ]
  },
  {
    id: "elfbar-rabbeats-50k",
    nombre: "Elfbar RabBeats 50k",
    marca: "Elfbar",
    puffs: 50000,
    costoUSD: 12.00,
    imagen: "img/productos/elfbar-rabbeats-50k.png",
    sabores: [
      { nombre: "Strawberry Kiwi Ice", stockPropio: 0, disponibleProveedor: true }
    ]
  },
  {
    id: "elfbar-30k-te",
    nombre: "Elfbar 30k TE",
    marca: "Elfbar",
    puffs: 30000,
    costoUSD: 12.00,
    imagen: "img/productos/elfbar-30k-te.png",
    sabores: [
      { nombre: "Green Apple Ice", stockPropio: 0, disponibleProveedor: true },
      { nombre: "Acai Banana Ice", stockPropio: 0, disponibleProveedor: true }
    ]
  },
  {
    id: "flavor-beast-ice-50k",
    nombre: "Flavor Beast Ice 50k",
    marca: "Flavor Beast",
    puffs: 50000,
    costoUSD: 11.00,
    imagen: "img/productos/flavor-beast-ice-50k.png",
    sabores: [
      { nombre: "Cherry Cola", stockPropio: 0, disponibleProveedor: true },
      { nombre: "Miami Mint", stockPropio: 0, disponibleProveedor: true }
    ]
  },
  {
    id: "ignite-v400-sweet",
    nombre: "Ignite V400 Sweet",
    marca: "Ignite",
    puffs: 40000,
    costoUSD: 14.50,
    imagen: "img/productos/ignite-v400-sweet.png",
    sabores: [
      { nombre: "Strawberry Apple Watermelon", stockPropio: 0, disponibleProveedor: true },
      { nombre: "Banana Cherry", stockPropio: 0, disponibleProveedor: true },
      { nombre: "Green Apple", stockPropio: 0, disponibleProveedor: true },
      { nombre: "Strawberry Banana", stockPropio: 0, disponibleProveedor: true },
      { nombre: "Cool Menthol", stockPropio: 0, disponibleProveedor: true },
      { nombre: "Strawberry Watermelon", stockPropio: 0, disponibleProveedor: true },
      { nombre: "Grape", stockPropio: 0, disponibleProveedor: true },
      { nombre: "Watermelon", stockPropio: 0, disponibleProveedor: true }
    ]
  },
  {
    id: "ignite-v400-ice",
    nombre: "Ignite V400 Ice",
    marca: "Ignite",
    puffs: 40000,
    costoUSD: 14.50,
    imagen: "img/productos/ignite-v400-ice.png",
    sabores: [
      { nombre: "Sakura Grape", stockPropio: 0, disponibleProveedor: true },
      { nombre: "Strawberry Kiwi", stockPropio: 0, disponibleProveedor: true },
      { nombre: "Blue Razz Lemon", stockPropio: 0, disponibleProveedor: true },
      { nombre: "Watermelon", stockPropio: 0, disponibleProveedor: true },
      { nombre: "Strawberry", stockPropio: 0, disponibleProveedor: true }
    ]
  },
  {
    id: "ignite-v400-mix",
    nombre: "Ignite V400 Mix",
    marca: "Ignite",
    puffs: 40000,
    costoUSD: 15.00,
    imagen: "img/productos/ignite-v400-mix.png",
    sabores: [
      { nombre: "Strawberry Grape Kiwi / Watermelon Ice", stockPropio: 0, disponibleProveedor: true },
      { nombre: "Watermelon / Grape", stockPropio: 0, disponibleProveedor: true },
      { nombre: "Pineapple Passion Fruit / Sour Kiwi", stockPropio: 0, disponibleProveedor: true },
      { nombre: "Kiwi Guava Passion / Strawberry", stockPropio: 0, disponibleProveedor: true },
      { nombre: "Blueberry / Strawberry", stockPropio: 0, disponibleProveedor: true },
      { nombre: "Banana Cherry / Grape", stockPropio: 0, disponibleProveedor: true },
      { nombre: "Mango Ice / Passion Fruit Guava", stockPropio: 0, disponibleProveedor: true },
      { nombre: "Pineapple / Coconut", stockPropio: 0, disponibleProveedor: true },
      { nombre: "Strawberry Kiwi / Grape Kiwi", stockPropio: 0, disponibleProveedor: true }
    ]
  },
  {
    id: "ignite-v500",
    nombre: "Ignite V500",
    marca: "Ignite",
    puffs: 50000,
    costoUSD: 15.80,
    imagen: "img/productos/ignite-v500.png",
    sabores: [
      { nombre: "Grape", stockPropio: 0, disponibleProveedor: true },
      { nombre: "Pineapple Mango", stockPropio: 0, disponibleProveedor: true },
      { nombre: "Strawberry", stockPropio: 0, disponibleProveedor: true },
      { nombre: "Watermelon", stockPropio: 0, disponibleProveedor: true },
      { nombre: "Green Apple Peach Kiwi", stockPropio: 0, disponibleProveedor: true },
      { nombre: "Strawberry Apple Watermelon", stockPropio: 0, disponibleProveedor: true },
      { nombre: "Strawberry Kiwi", stockPropio: 0, disponibleProveedor: true },
      { nombre: "Strawberry Banana", stockPropio: 0, disponibleProveedor: true },
      { nombre: "Watermelon Mix", stockPropio: 0, disponibleProveedor: true }
    ]
  },
  {
    id: "ignite-v300",
    nombre: "Ignite V300",
    marca: "Ignite",
    puffs: 30000,
    costoUSD: 13.80,
    imagen: "img/productos/ignite-v300.png",
    sabores: [
      { nombre: "Dragon Fruit Watermelon", stockPropio: 0, disponibleProveedor: true },
      { nombre: "Aloe Grape", stockPropio: 0, disponibleProveedor: true },
      { nombre: "Pineapple Kiwi Dragonfruit", stockPropio: 0, disponibleProveedor: true },
      { nombre: "Blueberry Strawberry Coconut", stockPropio: 0, disponibleProveedor: true },
      { nombre: "Peach Mango", stockPropio: 0, disponibleProveedor: true },
      { nombre: "Strawberry Kiwi", stockPropio: 0, disponibleProveedor: true },
      { nombre: "Banana Ice", stockPropio: 0, disponibleProveedor: true },
      { nombre: "Strawberry Banana", stockPropio: 0, disponibleProveedor: true },
      { nombre: "Blueberry", stockPropio: 0, disponibleProveedor: true },
      { nombre: "Green Apple", stockPropio: 0, disponibleProveedor: true },
      { nombre: "Menthol", stockPropio: 0, disponibleProveedor: true },
      { nombre: "Pineapple", stockPropio: 0, disponibleProveedor: true }
    ]
  },
  {
    id: "dinner-galaxy-60k",
    nombre: "Dinner Lady Galaxy 60k",
    marca: "Dinner Lady",
    puffs: 60000,
    costoUSD: 11.50,
    esNuevo: true,
    imagen: "img/productos/dinner-galaxy-60k.png",
    sabores: [
      { nombre: "Sour Apple Ice", stockPropio: 0, disponibleProveedor: true },
      { nombre: "Berry Cherry Lime", stockPropio: 0, disponibleProveedor: true },
      { nombre: "Ultimate Lemon", stockPropio: 0, disponibleProveedor: true },
      { nombre: "Fab Blackberry", stockPropio: 0, disponibleProveedor: true },
      { nombre: "Sour Pink Dust", stockPropio: 0, disponibleProveedor: true },
      { nombre: "Sour Mango Pineapple", stockPropio: 0, disponibleProveedor: true }
    ]
  },
  {
    id: "dinner-20k",
    nombre: "Dinner Lady Luma 20k",
    marca: "Dinner Lady",
    puffs: 20000,
    costoUSD: 9.90,
    esNuevo: true,
    imagen: "img/productos/dinner-20k.png",
    sabores: [
      { nombre: "Blue Mint", stockPropio: 0, disponibleProveedor: true },
      { nombre: "Banana Ice", stockPropio: 0, disponibleProveedor: true },
      { nombre: "Orange Mint Ice", stockPropio: 0, disponibleProveedor: true },
      { nombre: "Peach Mango Watermelon", stockPropio: 0, disponibleProveedor: true },
      { nombre: "Mango", stockPropio: 0, disponibleProveedor: true },
      { nombre: "Pineapple Ice", stockPropio: 0, disponibleProveedor: true },
      { nombre: "Sour Strawberry", stockPropio: 0, disponibleProveedor: true },
      { nombre: "Watermelon", stockPropio: 0, disponibleProveedor: true },
      { nombre: "Cola Ice", stockPropio: 0, disponibleProveedor: true },
      { nombre: "Icy Melon", stockPropio: 0, disponibleProveedor: true },
      { nombre: "Cherry Ice", stockPropio: 0, disponibleProveedor: true },
      { nombre: "Strawberry", stockPropio: 0, disponibleProveedor: true }
    ]
  },
  {
    id: "luffbar-40k",
    nombre: "Luffbar 40k",
    marca: "Luffbar",
    puffs: 40000,
    costoUSD: 11.00,
    esNuevo: true,
    imagen: "img/productos/luffbar-40k.png",
    sabores: [
      { nombre: "Peach Berry", stockPropio: 0, disponibleProveedor: true },
      { nombre: "Meta Moon", stockPropio: 0, disponibleProveedor: true },
      { nombre: "Strawberry Burst", stockPropio: 0, disponibleProveedor: true },
      { nombre: "Watermelon", stockPropio: 0, disponibleProveedor: true },
      { nombre: "Banana Cherry", stockPropio: 0, disponibleProveedor: true },
      { nombre: "Strawberry Mango", stockPropio: 0, disponibleProveedor: true },
      { nombre: "Miami Mint", stockPropio: 0, disponibleProveedor: true },
      { nombre: "Strawberry Kiwi", stockPropio: 0, disponibleProveedor: true },
      { nombre: "Passion Fruit Sour", stockPropio: 0, disponibleProveedor: true },
      { nombre: "Mango Slushy", stockPropio: 0, disponibleProveedor: true },
      { nombre: "Grape Slushy", stockPropio: 0, disponibleProveedor: true },
      { nombre: "Green Apple Watermelon", stockPropio: 0, disponibleProveedor: true }
    ]
  },
  {
    id: "life-pod-40k",
    nombre: "Life Pod 40k",
    marca: "Life Pod",
    puffs: 40000,
    costoUSD: 13.20,
    esNuevo: true,
    imagen: "img/productos/life-pod-40k.png",
    sabores: [
      { nombre: "Watermelon Lemon", stockPropio: 0, disponibleProveedor: true },
      { nombre: "Cherry Watermelon", stockPropio: 0, disponibleProveedor: true },
      { nombre: "Cherry Hulls", stockPropio: 0, disponibleProveedor: true },
      { nombre: "Love 66", stockPropio: 0, disponibleProveedor: true },
      { nombre: "Miami Mint", stockPropio: 0, disponibleProveedor: true },
      { nombre: "Watermelon Bubblegum", stockPropio: 0, disponibleProveedor: true },
      { nombre: "Spearmint", stockPropio: 0, disponibleProveedor: true },
      { nombre: "Strawberry Bubblegum", stockPropio: 0, disponibleProveedor: true },
      { nombre: "Banana Bubblegum", stockPropio: 0, disponibleProveedor: true },
      { nombre: "Grape", stockPropio: 0, disponibleProveedor: true },
      { nombre: "Mango Melon", stockPropio: 0, disponibleProveedor: true },
      { nombre: "Blueberry Hulls", stockPropio: 0, disponibleProveedor: true },
      { nombre: "Coconut Watermelon", stockPropio: 0, disponibleProveedor: true },
      { nombre: "Monster Drink", stockPropio: 0, disponibleProveedor: true },
      { nombre: "Triple Berry Hulls", stockPropio: 0, disponibleProveedor: true }
    ]
  },
  {
    id: "blacksheep-25k",
    nombre: "Blacksheep 25k",
    marca: "Blacksheep",
    puffs: 25000,
    costoUSD: 8.00,
    imagen: "img/productos/blacksheep-25k.png",
    sabores: [
      { nombre: "Blueberry Bubble", stockPropio: 0, disponibleProveedor: true },
      { nombre: "Strawberry Bubble", stockPropio: 0, disponibleProveedor: true },
      { nombre: "Sour Green Apple", stockPropio: 0, disponibleProveedor: true },
      { nombre: "Grape", stockPropio: 0, disponibleProveedor: true },
      { nombre: "Passion Fruit", stockPropio: 0, disponibleProveedor: true },
      { nombre: "Strawberry Kiwi", stockPropio: 0, disponibleProveedor: true },
      { nombre: "Cola Lime", stockPropio: 0, disponibleProveedor: true },
      { nombre: "Mint One", stockPropio: 0, disponibleProveedor: true }
    ]
  },
  {
    id: "blacksheep-15k",
    nombre: "Blacksheep 15k",
    marca: "Blacksheep",
    puffs: 15000,
    costoUSD: 8.00,
    imagen: "img/productos/blacksheep-15k.png",
    sabores: [
      { nombre: "Watermelon Splash", stockPropio: 0, disponibleProveedor: true },
      { nombre: "Menthol", stockPropio: 0, disponibleProveedor: true },
      { nombre: "Watermelon Strawberry", stockPropio: 0, disponibleProveedor: true },
      { nombre: "Miami Mint", stockPropio: 0, disponibleProveedor: true },
      { nombre: "Watermelon", stockPropio: 0, disponibleProveedor: true }
    ]
  },
  {
    id: "cargador-iphone-20w",
    nombre: "Cargador iPhone 20W (Base + Cable)",
    marca: "Apple",
    categoria: "cargadores",
    puffs: 0,
    costoUSD: 10.00,
    precioArsFijo: 20000,
    esNuevo: true,
    tag: "NUEVO",
    nota: "Incluye base de carga rápida 20W + cable a elección. Elegí tipo de cable y enchufe.",
    imagen: "img/productos/cargador-iphone-20w.png",
    sabores: [
      { nombre: "Cable: USB-C (iPhone 15 en adelante) | Base: Pata argentina (normal)", stockPropio: 0, disponibleProveedor: true },
      { nombre: "Cable: USB-C (iPhone 15 en adelante) | Base: Pata circular europea", stockPropio: 0, disponibleProveedor: true },
      { nombre: "Cable: Lightning (iPhone 14 y anteriores) | Base: Pata argentina (normal)", stockPropio: 0, disponibleProveedor: true },
      { nombre: "Cable: Lightning (iPhone 14 y anteriores) | Base: Pata circular europea", stockPropio: 0, disponibleProveedor: true }
    ]
  },
  {
    id: "airpods-pro-2",
    nombre: "AirPods Pro (2da Gen)",
    marca: "Apple",
    categoria: "airpods",
    puffs: 0,
    costoUSD: 25.00,
    precioArsFijo: 45000,
    esNuevo: true,
    tag: "NUEVO",
    nota: "Cancelación activa de ruido, estuche de carga USB-C y almohadillas de silicona.",
    imagen: "img/productos/airpods-pro-2.png",
    sabores: [
      { nombre: "Estándar (USB-C)", stockPropio: 0, disponibleProveedor: true }
    ]
  },
  {
    id: "airpods-4",
    nombre: "AirPods 4",
    marca: "Apple",
    categoria: "airpods",
    puffs: 0,
    costoUSD: 20.00,
    precioArsFijo: 38000,
    esNuevo: true,
    tag: "NUEVO",
    nota: "Diseño renovado, sonido espacial y estuche compacto USB-C.",
    imagen: "img/productos/airpods-4.png",
    sabores: [
      { nombre: "Estándar (USB-C)", stockPropio: 0, disponibleProveedor: true }
    ]
  }
];

function calcularEstadoSabor(stockPropio, disponibleProveedor) {
  if (Number(stockPropio) > 0) return "stock";
  if (Boolean(disponibleProveedor)) return "pedido";
  return "agotado";
}

function esOfertaRelampagoActiva(prod) {
  if (!prod) return false;
  const activa = Boolean(prod.ofertaRelampagoActiva ?? prod.oferta_relampago_activa);
  const precio = Number(prod.precioOfertaArs ?? prod.precio_oferta_ars ?? 0);
  return activa && precio > 0;
}

function normalizarProducto(prod) {
  const saboresNormalizados = (prod.sabores || [])
    .map((s) => {
      const stockPropio = Number(s.stock_propio ?? s.stockPropio ?? 0);
      const disponibleProveedor = Boolean(s.disponible_proveedor ?? s.disponibleProveedor ?? false);
      return {
        id: s.id ?? null,
        nombre: s.nombre,
        stockPropio,
        disponibleProveedor,
        estado: calcularEstadoSabor(stockPropio, disponibleProveedor)
      };
    })
    .sort((a, b) => {
      const peso = { stock: 0, pedido: 1, agotado: 2 };
      if (peso[a.estado] !== peso[b.estado]) return peso[a.estado] - peso[b.estado];
      return a.nombre.localeCompare(b.nombre, "es");
    });

  const categoria = prod.categoria || "vapes";
  const precioArsFijoRaw = prod.precio_ars_fijo ?? prod.precioArsFijo ?? null;
  const precioArsFijo =
    precioArsFijoRaw !== null && Number(precioArsFijoRaw) > 0 ? Number(precioArsFijoRaw) : null;

  const precioOfertaRaw = prod.precio_oferta_ars ?? prod.precioOfertaArs ?? null;
  const precioOfertaArs =
    precioOfertaRaw !== null && Number(precioOfertaRaw) > 0 ? Math.round(Number(precioOfertaRaw)) : null;
  const ofertaRelampagoActiva =
    Boolean(prod.oferta_relampago_activa ?? prod.ofertaRelampagoActiva) && precioOfertaArs !== null;

  const tipoDispRaw = prod.tipo_disponibilidad ?? prod.tipoDisponibilidad ?? null;
  const tipoDisponibilidad =
    tipoDispRaw === "stock_propio" || tipoDispRaw === "a_pedido"
      ? tipoDispRaw
      : saboresNormalizados.some((s) => s.stockPropio > 0)
      ? "stock_propio"
      : "a_pedido";

  return {
    id: prod.id,
    nombre: prod.nombre,
    marca: prod.marca,
    categoria,
    tipoDisponibilidad,
    puffs: Number(prod.puffs || 0),
    costoUSD: Number(prod.costo_usd ?? prod.costoUSD ?? 0),
    precioArsFijo,
    ofertaRelampagoActiva,
    precioOfertaArs,
    imagen: prod.imagen || "",
    tag: prod.tag || null,
    nota: prod.nota || null,
    esNuevo: Boolean(prod.es_nuevo ?? prod.esNuevo),
    activo: prod.activo !== false,
    sabores: saboresNormalizados
  };
}

/**
 * Trae el catálogo en vivo desde Supabase (tablas productos + sabores).
 * Soporta productos con migración v3, v2 o v1 de forma retrocompatible.
 */
async function getCatalogo() {
  const sb = getSupabaseClient();
  if (!sb) {
    return {
      productos: LOCAL_PRODUCTS.map(normalizarProducto),
      origen: "local"
    };
  }

  const queries = [
    "id, nombre, marca, categoria, tipo_disponibilidad, puffs, costo_usd, precio_ars_fijo, oferta_relampago_activa, precio_oferta_ars, imagen, tag, nota, es_nuevo, activo, orden, sabores ( id, nombre, stock_propio, disponible_proveedor )",
    "id, nombre, marca, categoria, puffs, costo_usd, precio_ars_fijo, imagen, tag, nota, es_nuevo, activo, orden, sabores ( id, nombre, stock_propio, disponible_proveedor )",
    "id, nombre, marca, puffs, costo_usd, imagen, tag, nota, es_nuevo, activo, orden, sabores ( id, nombre, stock_propio, disponible_proveedor )"
  ];

  try {
    let data = null;
    let lastError = null;

    for (const selectFields of queries) {
      const res = await sb
        .from("productos")
        .select(selectFields)
        .eq("activo", true)
        .order("orden", { ascending: true })
        .order("nombre", { ascending: true });

      if (!res.error) {
        data = res.data;
        lastError = null;
        break;
      }
      lastError = res.error;
      if (!(res.error.message || "").includes("column")) {
        break;
      }
    }

    if (lastError) throw lastError;
    if (!data || data.length === 0) {
      return {
        productos: [],
        origen: "supabase"
      };
    }

    return {
      productos: data.map(normalizarProducto),
      origen: "supabase"
    };
  } catch (err) {
    console.warn("Error consultando Supabase, usando respaldo local:", err);
    return {
      productos: LOCAL_PRODUCTS.map(normalizarProducto),
      origen: "local-fallback"
    };
  }
}
