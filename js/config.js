const STORE_CONFIG = {
  nombreTienda: "Humo Club CBA",
  whatsapp: "5493515554390",
  telefonoVisible: "+54 9 351 555-4390",
  instagramUsuario: "@humoclub.cba",
  instagramUrl: "https://instagram.com/humoclub.cba",
  zonaEntrega: "Zona Norte · Córdoba y Área Metropolitana",
  horarios: "Todos los días (sin horario fijo) · Consultanos disponibilidad antes de retirar o enviar.",

  // =========================================================
  // CONEXIÓN A SUPABASE (Pegá acá tus datos del proyecto)
  // En Supabase: Project Settings -> API (o Data API)
  // =========================================================
  supabaseUrl: "https://wkhpxfmgmbdsdpgmicqs.supabase.co",
  supabaseAnonKey: "sb_publishable_QFgzwRkF_QnRUEnvbAG7sw_6skGQtzp",

  // ¿Permitir que el cliente sume al carrito sabores "A pedido" (disponibles en proveedor)?
  // Si lo ponés en false, solo se pueden agregar al carrito los que tienen stock propio > 0.
  permitirAgregarAPedido: true,

  // Fórmula comercial: Costo USD * Dólar Cripto * (1 + margenGanancia)
  margenGanancia: 0.30,
  redondeo: 1000,
  dolarFallback: 1500,

  dolarApis: [
    {
      url: "https://dolarapi.com/v1/dolares/cripto",
      parse: (data) => Number(data.venta || data.compra)
    },
    {
      url: "https://criptoya.com/api/usdt/ars/1",
      parse: (data) => Number(data.totalAsk || data.ask)
    }
  ]
};
