if (typeof pdfjsLib !== "undefined") {
  pdfjsLib.GlobalWorkerOptions.workerSrc =
    "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js";
}

const sb = getSupabaseClient();

const adminState = {
  productos: [],
  pedidos: [],
  descuentos: [],
  filtroEstadoPedido: "pendiente",
  dolarCripto: STORE_CONFIG.dolarFallback,
  busqueda: "",
  categoria: "all",
  marca: "all",
  filtroTipoStock: "all", // 'all' | 'stock_propio' | 'a_pedido'
  abiertos: new Set(),
  pdfAnalisis: null,
  // Estado de pestaña Ofertas Relámpago
  flashBusqueda: "",
  flashCategoria: "vapes",
  flashFiltroEstado: "all",
  flashSeleccionados: new Set(),
  flashDraftPrecios: {} // { [prodId]: number } para preservar precios editados antes de guardar
};

const el = {
  setupBanner: document.getElementById("setupBanner"),
  loginView: document.getElementById("loginView"),
  appView: document.getElementById("appView"),
  loginForm: document.getElementById("loginForm"),
  loginEmail: document.getElementById("loginEmail"),
  loginPassword: document.getElementById("loginPassword"),
  loginError: document.getElementById("loginError"),
  loginBtn: document.getElementById("loginBtn"),
  logoutBtn: document.getElementById("logoutBtn"),
  adminUserEmail: document.getElementById("adminUserEmail"),
  adminDolarBadge: document.getElementById("adminDolarBadge"),
  kpiPendingOrders: document.getElementById("kpiPendingOrders"),
  kpiStock: document.getElementById("kpiStock"),
  kpiPedido: document.getElementById("kpiPedido"),
  kpiConfirmedSales: document.getElementById("kpiConfirmedSales"),
  tabPendingBadge: document.getElementById("tabPendingBadge"),
  tabFlashBadge: document.getElementById("tabFlashBadge"),
  // Pedidos
  orderStatusFilters: document.getElementById("orderStatusFilters"),
  refreshOrdersBtn: document.getElementById("refreshOrdersBtn"),
  ordersList: document.getElementById("ordersList"),
  // Catálogo & Stock
  adminStockTypeFilters: document.getElementById("adminStockTypeFilters"),
  countAllType: document.getElementById("countAllType"),
  countStockPropio: document.getElementById("countStockPropio"),
  countAPedido: document.getElementById("countAPedido"),
  adminSearch: document.getElementById("adminSearch"),
  adminCategoryFilter: document.getElementById("adminCategoryFilter"),
  adminBrandFilter: document.getElementById("adminBrandFilter"),
  refreshBtn: document.getElementById("refreshBtn"),
  adminProductList: document.getElementById("adminProductList"),
  // Ofertas Relámpago
  flashAdminStatusBanner: document.getElementById("flashAdminStatusBanner"),
  flashAdminStatusText: document.getElementById("flashAdminStatusText"),
  enableAllFlashBtn: document.getElementById("enableAllFlashBtn"),
  disableAllFlashBtn: document.getElementById("disableAllFlashBtn"),
  flashSelectAllVisible: document.getElementById("flashSelectAllVisible"),
  flashSelectedCount: document.getElementById("flashSelectedCount"),
  flashBulkPct: document.getElementById("flashBulkPct"),
  calcBulkFlashPricesBtn: document.getElementById("calcBulkFlashPricesBtn"),
  activateSelectedFlashBtn: document.getElementById("activateSelectedFlashBtn"),
  deactivateSelectedFlashBtn: document.getElementById("deactivateSelectedFlashBtn"),
  flashSearch: document.getElementById("flashSearch"),
  flashCategoryFilter: document.getElementById("flashCategoryFilter"),
  flashStateFilter: document.getElementById("flashStateFilter"),
  flashProductsList: document.getElementById("flashProductsList"),
  // Descuentos
  discountForm: document.getElementById("discountForm"),
  discountFormTitle: document.getElementById("discountFormTitle"),
  cancelEditDiscountBtn: document.getElementById("cancelEditDiscountBtn"),
  dcEditId: document.getElementById("dcEditId"),
  dcCodigo: document.getElementById("dcCodigo"),
  dcDescripcion: document.getElementById("dcDescripcion"),
  dcTipo: document.getElementById("dcTipo"),
  dcValorLabel: document.getElementById("dcValorLabel"),
  dcValor: document.getElementById("dcValor"),
  dcSoloVapes: document.getElementById("dcSoloVapes"),
  dcActivo: document.getElementById("dcActivo"),
  dcSubmitBtn: document.getElementById("dcSubmitBtn"),
  refreshDiscountsBtn: document.getElementById("refreshDiscountsBtn"),
  discountsList: document.getElementById("discountsList"),
  // PDF
  pdfDropzone: document.getElementById("pdfDropzone"),
  pdfFileInput: document.getElementById("pdfFileInput"),
  pdfProgress: document.getElementById("pdfProgress"),
  pdfErrorBox: document.getElementById("pdfErrorBox"),
  pdfPreview: document.getElementById("pdfPreview"),
  pdfSummaryText: document.getElementById("pdfSummaryText"),
  pdfDiffList: document.getElementById("pdfDiffList"),
  optDisableMissing: document.getElementById("optDisableMissing"),
  optDisableMissingModels: document.getElementById("optDisableMissingModels"),
  optUpdatePrices: document.getElementById("optUpdatePrices"),
  cancelPdfBtn: document.getElementById("cancelPdfBtn"),
  applyPdfBtn: document.getElementById("applyPdfBtn"),
  // Nuevo producto
  newProductForm: document.getElementById("newProductForm"),
  npCategoria: document.getElementById("npCategoria"),
  npTipoDisponibilidad: document.getElementById("npTipoDisponibilidad"),
  npPuffsGroup: document.getElementById("npPuffsGroup"),
  npPuffs: document.getElementById("npPuffs"),
  npSaboresLabel: document.getElementById("npSaboresLabel"),
  npSabores: document.getElementById("npSabores"),
  npSubmitBtn: document.getElementById("npSubmitBtn"),
  toast: document.getElementById("adminToast")
};

let toastTimer;
function toast(msg) {
  el.toast.textContent = msg;
  el.toast.classList.add("is-visible");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.toast.classList.remove("is-visible"), 3200);
}

function formatARS(valor) {
  return "$" + Math.round(valor || 0).toLocaleString("es-AR");
}

function formatFecha(iso) {
  if (!iso) return "";
  try {
    return new Date(iso).toLocaleString("es-AR", {
      day: "2-digit",
      month: "2-digit",
      hour: "2-digit",
      minute: "2-digit"
    });
  } catch {
    return iso;
  }
}

function escapeHTML(str) {
  return String(str || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function labelCategoria(cat) {
  if (cat === "cargadores") return "Cargadores";
  if (cat === "airpods") return "AirPods";
  return "Vapes";
}

function calcularPrecioPublicoAdmin(prod) {
  if (prod.precio_ars_fijo && Number(prod.precio_ars_fijo) > 0) {
    return Math.round(Number(prod.precio_ars_fijo));
  }
  const bruto = Number(prod.costo_usd || 0) * adminState.dolarCripto * (1 + STORE_CONFIG.margenGanancia);
  const paso = STORE_CONFIG.redondeo || 1;
  return Math.ceil(bruto / paso) * paso;
}

function tieneOfertaActivaAdmin(prod) {
  return Boolean(prod.oferta_relampago_activa) && Number(prod.precio_oferta_ars || 0) > 0;
}

// Un modelo solo cuenta como STOCK PROPIO si está clasificado así Y tiene al menos 1 sabor con stock_propio > 0
function esModeloConStockPropio(prod) {
  if (!prod) return false;
  const tieneUnidades = (prod.sabores || []).some((s) => Number(s.stock_propio) > 0);
  return prod.tipo_disponibilidad === "stock_propio" && tieneUnidades;
}

// Sincroniza productos.tipo_disponibilidad con el stock propio real de sus sabores
async function sincronizarTipoDisponibilidad(prod) {
  if (!prod || !sb) return null;
  const tieneUnidades = (prod.sabores || []).some((s) => Number(s.stock_propio) > 0);
  const esperado = tieneUnidades ? "stock_propio" : "a_pedido";
  if (prod.tipo_disponibilidad === esperado) return null;

  const { error } = await sb
    .from("productos")
    .update({ tipo_disponibilidad: esperado })
    .eq("id", prod.id);

  if (error) {
    console.warn("No se pudo sincronizar tipo_disponibilidad:", error.message);
    return null;
  }

  prod.tipo_disponibilidad = esperado;
  return esperado;
}

function normalizarTexto(str) {
  return String(str || "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9/\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

// Búsqueda inteligente multi-palabra en admin (permite buscar modelo + sabor juntos)
function coincideBusquedaAdmin(prod, queryRaw) {
  const q = normalizarTexto(queryRaw)
    .replace(/\belf bar\b/g, "elfbar")
    .replace(/\bblack sheep\b/g, "blacksheep")
    .replace(/\blife pod\b/g, "lifepod");
  const tokens = q ? q.split(" ").filter(Boolean) : [];
  if (tokens.length === 0) return true;

  const puffsStr =
    prod.puffs >= 1000
      ? `${prod.puffs / 1000}k ${prod.puffs}`
      : prod.puffs > 0
      ? String(prod.puffs)
      : "";
  const baseProd = normalizarTexto(`${prod.nombre} ${prod.marca} ${labelCategoria(prod.categoria)} ${puffsStr}`)
    .replace(/\belf bar\b/g, "elfbar")
    .replace(/\bblack sheep\b/g, "blacksheep")
    .replace(/\blife pod\b/g, "lifepod");
  const baseCompact = baseProd.replace(/\s+/g, "");

  const pendientes = tokens.filter((t) => !baseProd.includes(t) && !baseCompact.includes(t));
  if (pendientes.length === 0) return true;

  return (prod.sabores || []).some((s) => {
    const sNorm = normalizarTexto(s.nombre);
    const sCompact = sNorm.replace(/\s+/g, "");
    return pendientes.every((t) => sNorm.includes(t) || sCompact.includes(t));
  });
}

function compactarParaPDF(str) {
  return String(str || "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9/]/g, "")
    .replace(/stawberry/g, "strawberry")
    .replace(/watermelonj/g, "watermelon")
    .replace(/slushjy/g, "slushy")
    .replace(/bublegum/g, "bubblegum")
    .replace(/buble/g, "bubble")
    .replace(/bubalo+/g, "bubaloo")
    .replace(/hawai+/g, "hawaii")
    .replace(/huls/g, "hulls")
    .replace(/hullss/g, "hulls");
}

function slugify(str) {
  return normalizarTexto(str).replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
}

async function cargarDolar() {
  for (const api of STORE_CONFIG.dolarApis) {
    try {
      const res = await fetch(api.url);
      if (!res.ok) continue;
      const data = await res.json();
      const val = api.parse(data);
      if (val && val > 0) {
        adminState.dolarCripto = val;
        el.adminDolarBadge.textContent = `USD Cripto: ${formatARS(val)}`;
        return;
      }
    } catch {
      // probar siguiente API
    }
  }
  el.adminDolarBadge.textContent = `USD Ref: ${formatARS(adminState.dolarCripto)}`;
}

// =========================================================
// AUTENTICACIÓN
// =========================================================
async function verificarSesion() {
  if (!sb) {
    el.setupBanner.hidden = false;
    el.loginBtn.disabled = true;
    return;
  }

  const { data } = await sb.auth.getSession();
  if (data?.session) {
    mostrarApp(data.session.user);
  } else {
    el.loginView.hidden = false;
    el.appView.hidden = true;
  }
}

async function mostrarApp(user) {
  el.loginView.hidden = true;
  el.appView.hidden = false;
  el.adminUserEmail.textContent = user.email || "Administrador";
  await cargarDolar();
  await Promise.all([cargarProductosAdmin(), cargarPedidosAdmin(), cargarDescuentosAdmin()]);
  renderKPIs();
}

el.loginForm.addEventListener("submit", async (e) => {
  e.preventDefault();
  if (!sb) return;
  el.loginError.hidden = true;
  el.loginBtn.disabled = true;
  el.loginBtn.textContent = "Ingresando...";

  const { data, error } = await sb.auth.signInWithPassword({
    email: el.loginEmail.value.trim(),
    password: el.loginPassword.value
  });

  el.loginBtn.disabled = false;
  el.loginBtn.textContent = "Ingresar al panel";

  if (error) {
    el.loginError.textContent = "Email o contraseña incorrectos.";
    el.loginError.hidden = false;
    return;
  }

  mostrarApp(data.user);
});

el.logoutBtn.addEventListener("click", async () => {
  if (!sb) return;
  await sb.auth.signOut();
  el.appView.hidden = true;
  el.loginView.hidden = false;
});

// =========================================================
// KPIS GLOBALES + BADGES DE PESTAÑAS
// =========================================================
function renderKPIs() {
  let stock = 0;
  let pedido = 0;
  let ofertasActivas = 0;

  for (const p of adminState.productos) {
    if (tieneOfertaActivaAdmin(p) && p.activo) ofertasActivas++;
    for (const s of p.sabores) {
      if (s.stock_propio > 0) stock++;
      else if (s.disponible_proveedor) pedido++;
    }
  }

  const pendientes = adminState.pedidos.filter((o) => o.estado === "pendiente").length;
  const totalConfirmado = adminState.pedidos
    .filter((o) => o.estado === "confirmado")
    .reduce((acc, o) => acc + Number(o.total_ars || 0), 0);

  el.kpiPendingOrders.textContent = pendientes;
  el.kpiStock.textContent = stock;
  el.kpiPedido.textContent = pedido;
  el.kpiConfirmedSales.textContent = formatARS(totalConfirmado);

  el.tabPendingBadge.textContent = pendientes;
  el.tabPendingBadge.hidden = pendientes === 0;

  el.tabFlashBadge.textContent = ofertasActivas;
  el.tabFlashBadge.hidden = ofertasActivas === 0;
}

// =========================================================
// TAB 1: PEDIDOS PENDIENTES E HISTORIAL
// =========================================================
async function cargarPedidosAdmin() {
  const { data, error } = await sb
    .from("pedidos")
    .select("*, pedido_items ( * )")
    .order("created_at", { ascending: false })
    .limit(100);

  if (error) {
    if (error.message.includes("relation") || error.message.includes("does not exist")) {
      el.ordersList.innerHTML = `
        <div class="empty-box">
          Todavía no ejecutaste el SQL de pedidos en Supabase.<br />
          Corré los scripts SQL y tocá "Actualizar pedidos".
        </div>
      `;
    } else {
      toast("Error cargando pedidos: " + error.message);
    }
    return;
  }

  adminState.pedidos = data || [];
  renderKPIs();
  renderPedidos();
}

function obtenerStockActualDeItem(item) {
  for (const p of adminState.productos) {
    if (item.producto_id && p.id !== item.producto_id) continue;
    const match = p.sabores.find(
      (s) =>
        (item.sabor_id && Number(s.id) === Number(item.sabor_id)) ||
        s.nombre === item.sabor_nombre
    );
    if (match) return match.stock_propio;
  }
  return null;
}

function pillEstadoPedidoHTML(estado) {
  if (estado === "pendiente") return `<span class="pill pill--pedido">Pendiente</span>`;
  if (estado === "confirmado") return `<span class="pill pill--stock">Confirmado</span>`;
  return `<span class="pill pill--danger">Cancelado</span>`;
}

function renderPedidos() {
  const filtro = adminState.filtroEstadoPedido;
  const lista =
    filtro === "all"
      ? adminState.pedidos
      : adminState.pedidos.filter((o) => o.estado === filtro);

  if (lista.length === 0) {
    const labelMap = {
      pendiente: "No hay pedidos pendientes en este momento.",
      confirmado: "Todavía no confirmaste ninguna venta.",
      cancelado: "No hay pedidos cancelados.",
      all: "Todavía no llegó ningún pedido desde la web."
    };
    el.ordersList.innerHTML = `<div class="empty-box">${labelMap[filtro] || "Sin pedidos."}</div>`;
    return;
  }

  el.ordersList.innerHTML = lista
    .map((order) => {
      const items = order.pedido_items || [];
      const itemsHTML = items
        .map((it) => {
          const stockActual = obtenerStockActualDeItem(it);
          const stockHint =
            order.estado === "pendiente" && stockActual !== null
              ? `<span class="order-item__stock-hint">(Tenés ${stockActual} en stock)</span>`
              : "";
          const pillTipo =
            it.tipo_stock === "pedido"
              ? `<span class="pill pill--pedido">A pedido</span>`
              : `<span class="pill pill--stock">Stock</span>`;
          const pillOferta = it.es_oferta_relampago
            ? `<span class="pill pill--flash">⚡ OFERTA</span>`
            : "";

          return `
            <div class="order-item">
              <div class="order-item__left">
                <span class="order-item__qty">${it.cantidad}x</span>
                <span><strong>${escapeHTML(it.producto_nombre)}</strong> — ${escapeHTML(it.sabor_nombre)}</span>
                ${pillTipo}
                ${pillOferta}
                ${stockHint}
              </div>
              <span class="order-item__sub">${formatARS(it.subtotal_ars)}</span>
            </div>
          `;
        })
        .join("");

      const tieneCupon = order.codigo_descuento && Number(order.descuento_ars) > 0;

      const accionesHTML =
        order.estado === "pendiente"
          ? `
            <div class="order-card__btns">
              <button type="button" class="btn btn--ok btn--sm" data-confirm-order="${order.id}">
                ✓ Confirmar venta y descontar stock
              </button>
              <button type="button" class="btn btn--danger btn--sm" data-cancel-order="${order.id}">
                ✕ Cancelar
              </button>
            </div>
          `
          : `
            <div class="order-card__btns">
              <span class="muted">
                ${order.estado === "confirmado" && order.confirmed_at ? `Confirmado el ${formatFecha(order.confirmed_at)}` : "Pedido cancelado"}
              </span>
              <button type="button" class="btn btn--ghost btn--sm" data-delete-order="${order.id}">
                Eliminar del historial
              </button>
            </div>
          `;

      return `
        <article class="order-card order-card--${order.estado}">
          <div class="order-card__head">
            <div>
              <div class="order-card__id">
                <span>Pedido #${order.id}</span>
                ${pillEstadoPedidoHTML(order.estado)}
                ${tieneCupon ? `<span class="pill pill--stock">🏷️ ${escapeHTML(order.codigo_descuento)} (-${formatARS(order.descuento_ars)})</span>` : ""}
              </div>
              <div class="order-card__date">Recibido: ${formatFecha(order.created_at)}</div>
            </div>
            <div class="order-card__total">
              ${tieneCupon ? `<div class="muted" style="font-size:0.75rem;text-decoration:line-through;">${formatARS(order.subtotal_ars)}</div>` : ""}
              ${formatARS(order.total_ars)}
            </div>
          </div>

          <div class="order-meta">
            <span class="meta-tag"><span>Cliente:</span> ${escapeHTML(order.cliente_nombre || "Sin nombre")}</span>
            ${order.entrega ? `<span class="meta-tag"><span>Entrega:</span> ${escapeHTML(order.entrega)}</span>` : ""}
            ${order.pago ? `<span class="meta-tag"><span>Pago:</span> ${escapeHTML(order.pago)}</span>` : ""}
            ${order.horario_nota ? `<span class="meta-tag"><span>Horario:</span> ${escapeHTML(order.horario_nota)}</span>` : ""}
          </div>

          <div class="order-items">${itemsHTML}</div>

          <div class="order-card__actions">
            ${accionesHTML}
          </div>
        </article>
      `;
    })
    .join("");
}

el.orderStatusFilters.addEventListener("click", (e) => {
  const btn = e.target.closest("[data-order-status]");
  if (!btn) return;
  el.orderStatusFilters.querySelectorAll(".chip").forEach((c) => c.classList.remove("is-active"));
  btn.classList.add("is-active");
  adminState.filtroEstadoPedido = btn.dataset.orderStatus;
  renderPedidos();
});

el.refreshOrdersBtn.addEventListener("click", async () => {
  await Promise.all([cargarProductosAdmin(), cargarPedidosAdmin()]);
  toast("Pedidos actualizados");
});

el.ordersList.addEventListener("click", async (e) => {
  const confirmBtn = e.target.closest("[data-confirm-order]");
  if (confirmBtn) {
    const orderId = Number(confirmBtn.dataset.confirmOrder);
    if (!confirm(`¿Confirmar la venta del Pedido #${orderId} y descontar las unidades de tu stock propio?`)) return;

    confirmBtn.disabled = true;
    confirmBtn.textContent = "Confirmando...";

    const { data, error } = await sb.rpc("confirmar_pedido", { p_pedido_id: orderId });
    if (error) {
      toast("Error al confirmar: " + error.message);
      confirmBtn.disabled = false;
      confirmBtn.textContent = "✓ Confirmar venta y descontar stock";
      return;
    }

    await Promise.all([cargarProductosAdmin(), cargarPedidosAdmin()]);

    // Respaldo del lado cliente: si algún modelo quedó con 0 stock propio tras el pedido, pasarlo a 'a_pedido'
    let pasadosCliente = 0;
    for (const p of adminState.productos) {
      const tieneUnidades = p.sabores.some((s) => Number(s.stock_propio) > 0);
      if (p.tipo_disponibilidad === "stock_propio" && !tieneUnidades) {
        const res = await sincronizarTipoDisponibilidad(p);
        if (res === "a_pedido") pasadosCliente++;
      }
    }
    if (pasadosCliente > 0) {
      renderContadoresTipoStock();
      renderListaProductos();
      renderPanelOfertas();
    }

    const desc = data?.unidades_descontadas ?? 0;
    const aped = data?.unidades_a_pedido_o_sin_stock ?? 0;
    const pasados = Math.max(Number(data?.productos_pasados_a_pedido ?? 0), pasadosCliente);
    const extraSinStock = pasados > 0 ? ` · ${pasados} modelo(s) pasaron a A Pedido` : "";
    toast(
      aped > 0
        ? `Pedido #${orderId} confirmado · Descontadas: ${desc} (${aped} eran a pedido)${extraSinStock}`
        : `Pedido #${orderId} confirmado · Se descontaron ${desc} unidad(es)${extraSinStock}`
    );
    return;
  }

  const cancelBtn = e.target.closest("[data-cancel-order]");
  if (cancelBtn) {
    const orderId = Number(cancelBtn.dataset.cancelOrder);
    if (!confirm(`¿Cancelar el Pedido #${orderId}? (No se descontará stock)`)) return;

    const { error } = await sb.from("pedidos").update({ estado: "cancelado" }).eq("id", orderId);
    if (error) return toast("Error al cancelar: " + error.message);

    await cargarPedidosAdmin();
    toast(`Pedido #${orderId} cancelado`);
    return;
  }

  const delBtn = e.target.closest("[data-delete-order]");
  if (delBtn) {
    const orderId = Number(delBtn.dataset.deleteOrder);
    if (!confirm(`¿Eliminar definitivamente el Pedido #${orderId} del historial?`)) return;

    const { error } = await sb.from("pedidos").delete().eq("id", orderId);
    if (error) return toast("Error eliminando: " + error.message);

    await cargarPedidosAdmin();
    toast(`Pedido #${orderId} eliminado`);
  }
});

// =========================================================
// TAB 2: CATÁLOGO Y STOCK (CON FILTRO STOCK PROPIO vs A PEDIDO)
// =========================================================
async function cargarProductosAdmin() {
  const { data, error } = await sb
    .from("productos")
    .select("*, sabores ( id, nombre, stock_propio, disponible_proveedor )")
    .order("orden", { ascending: true })
    .order("nombre", { ascending: true });

  if (error) {
    toast("Error cargando base de datos: " + error.message);
    return;
  }

  adminState.productos = (data || []).map((p) => {
    const sabores = (p.sabores || []).sort((a, b) => a.nombre.localeCompare(b.nombre, "es"));
    const tieneUnidades = sabores.some((s) => Number(s.stock_propio) > 0);
    const tipoDisp =
      p.tipo_disponibilidad === "a_pedido"
        ? "a_pedido"
        : p.tipo_disponibilidad === "stock_propio"
        ? (tieneUnidades ? "stock_propio" : "a_pedido")
        : (tieneUnidades ? "stock_propio" : "a_pedido");
    return {
      ...p,
      categoria: p.categoria || "vapes",
      tipo_disponibilidad: tipoDisp,
      oferta_relampago_activa: Boolean(p.oferta_relampago_activa),
      precio_oferta_ars: p.precio_oferta_ars ? Number(p.precio_oferta_ars) : null,
      sabores
    };
  });

  poblarFiltroMarcas();
  renderKPIs();
  renderContadoresTipoStock();
  renderListaProductos();
  renderPanelOfertas();
}

function poblarFiltroMarcas() {
  const marcas = [...new Set(adminState.productos.map((p) => p.marca))];
  const actual = adminState.marca;
  el.adminBrandFilter.innerHTML =
    `<option value="all">Todas las marcas</option>` +
    marcas.map((m) => `<option value="${escapeHTML(m)}" ${m === actual ? "selected" : ""}>${escapeHTML(m)}</option>`).join("");
}

function renderContadoresTipoStock() {
  const enCategoria =
    adminState.categoria === "all"
      ? adminState.productos
      : adminState.productos.filter((p) => p.categoria === adminState.categoria);

  const total = enCategoria.length;
  const propios = enCategoria.filter((p) => esModeloConStockPropio(p)).length;
  const aPedido = total - propios;

  el.countAllType.textContent = total;
  el.countStockPropio.textContent = propios;
  el.countAPedido.textContent = aPedido;
}

function pillEstadoHTML(s) {
  if (s.stock_propio > 0) return `<span class="pill pill--stock">En stock (${s.stock_propio})</span>`;
  if (s.disponible_proveedor) return `<span class="pill pill--pedido">A pedido</span>`;
  return `<span class="pill pill--agotado">Sin stock</span>`;
}

function renderListaProductos() {
  const q = normalizarTexto(adminState.busqueda);

  const filtrados = adminState.productos.filter((p) => {
    if (adminState.categoria !== "all" && p.categoria !== adminState.categoria) return false;
    if (adminState.marca !== "all" && p.marca !== adminState.marca) return false;
    if (adminState.filtroTipoStock === "stock_propio" && !esModeloConStockPropio(p)) return false;
    if (adminState.filtroTipoStock === "a_pedido" && esModeloConStockPropio(p)) return false;
    if (!q) return true;
    return coincideBusquedaAdmin(p, adminState.busqueda);
  });

  if (filtrados.length === 0) {
    el.adminProductList.innerHTML = `<div class="empty-box">No hay productos en esta vista con los filtros actuales.</div>`;
    return;
  }

  el.adminProductList.innerHTML = filtrados
    .map((p) => {
      const abierto = adminState.abiertos.has(p.id) || q.length > 0;
      const enStock = p.sabores.filter((s) => s.stock_propio > 0).length;
      const enProv = p.sabores.filter((s) => s.disponible_proveedor).length;
      const precioARS = formatARS(calcularPrecioPublicoAdmin(p));
      const usaPrecioFijo = p.precio_ars_fijo && Number(p.precio_ars_fijo) > 0;
      const enOferta = tieneOfertaActivaAdmin(p);
      const esStockPropio = esModeloConStockPropio(p);

      const filasSabores = p.sabores
        .map((s) => {
          return `
            <div class="flavor-row" data-sabor-id="${s.id}" data-prod-id="${escapeHTML(p.id)}">
              <div class="flavor-row__info">
                <span class="flavor-row__name">${escapeHTML(s.nombre)}</span>
                ${pillEstadoHTML(s)}
              </div>

              <div class="stepper" title="Tu stock propio en mano">
                <button type="button" data-stock-delta="-1" aria-label="Restar stock">−</button>
                <span>${s.stock_propio}</span>
                <button type="button" data-stock-delta="1" aria-label="Sumar stock">+</button>
              </div>

              <label class="switch-wrap" title="¿Disponible hoy en proveedor / a pedido?">
                <input type="checkbox" data-toggle-prov ${s.disponible_proveedor ? "checked" : ""} />
                <span>Proveedor</span>
              </label>

              <button type="button" class="del-btn" data-del-sabor title="Eliminar opción">&times;</button>
            </div>
          `;
        })
        .join("");

      const detallePuffs =
        p.categoria === "vapes" && p.puffs > 0
          ? ` · ${p.puffs >= 1000 ? `${p.puffs / 1000}K` : `${p.puffs} puffs`}`
          : "";

      return `
        <article class="model-card" data-model-id="${escapeHTML(p.id)}">
          <div class="model-card__head" data-toggle-model="${escapeHTML(p.id)}">
            <div class="model-card__title-wrap">
              <img src="${escapeHTML(p.imagen || "")}" alt="" class="model-card__thumb" onerror="this.style.visibility='hidden'" />
              <div>
                <div class="model-card__name">
                  ${escapeHTML(p.nombre)}
                  <span class="cat-badge">${escapeHTML(labelCategoria(p.categoria))}</span>
                  ${enOferta ? `<span class="pill pill--flash">⚡ OFERTA ${formatARS(p.precio_oferta_ars)}</span>` : ""}
                  ${p.activo ? "" : "<span class='pill pill--danger'>OCULTO</span>"}
                </div>
                <div class="model-card__meta">
                  ${escapeHTML(p.marca)}${detallePuffs} · Público: <strong>${precioARS}</strong> ${usaPrecioFijo ? "(fijo ARS)" : "(USD +30%)"} · Sabores en mano: ${enStock} · Prov: ${enProv}/${p.sabores.length}
                </div>
              </div>
            </div>

            <div class="model-card__controls" onclick="event.stopPropagation()">
              <!-- Selector rápido Stock Propio / A Pedido (independiente del PDF) -->
              <div class="disp-toggle" title="Clasificación manual del modelo (no se modifica al subir el PDF)">
                <button type="button" class="disp-toggle__btn ${esStockPropio ? "is-stock" : ""}" data-set-disp="${escapeHTML(p.id)}" data-disp-val="stock_propio">
                  ⚡ Stock Propio
                </button>
                <button type="button" class="disp-toggle__btn ${!esStockPropio ? "is-pedido" : ""}" data-set-disp="${escapeHTML(p.id)}" data-disp-val="a_pedido">
                  📦 A Pedido
                </button>
              </div>

              ${
                p.categoria === "vapes"
                  ? `<div class="price-editor">
                      <span>USD</span>
                      <input type="number" step="0.01" min="0" value="${Number(p.costo_usd || 0).toFixed(2)}" data-cost-input="${escapeHTML(p.id)}" />
                      <button type="button" class="btn btn--ghost btn--sm" data-save-cost="${escapeHTML(p.id)}">Guardar</button>
                    </div>`
                  : `<div class="price-editor">
                      <span>$ ARS</span>
                      <input type="number" step="100" min="0" value="${usaPrecioFijo ? Number(p.precio_ars_fijo) : calcularPrecioPublicoAdmin(p)}" data-ars-input="${escapeHTML(p.id)}" />
                      <button type="button" class="btn btn--ghost btn--sm" data-save-ars="${escapeHTML(p.id)}">Guardar</button>
                    </div>`
              }
              <button type="button" class="btn btn--ghost btn--sm" data-toggle-model="${escapeHTML(p.id)}">
                ${abierto ? "▲ Ocultar" : "▼ Editar / Stock"}
              </button>
            </div>
          </div>

          <div class="model-card__body" ${abierto ? "" : "hidden"}>
            <div class="product-edit-bar ${p.categoria === "vapes" ? "product-edit-bar--vape" : ""}">
              <label class="field-label">
                <span>Nombre del modelo</span>
                <input type="text" class="input" value="${escapeHTML(p.nombre || "")}" data-name-input="${escapeHTML(p.id)}" />
              </label>
              ${
                p.categoria === "vapes"
                  ? `<label class="field-label">
                      <span>Puffs</span>
                      <input type="number" class="input" step="500" min="0" value="${Number(p.puffs || 0)}" data-puffs-input="${escapeHTML(p.id)}" />
                    </label>`
                  : ""
              }
              <label class="field-label">
                <span>Foto (ruta local img/productos/... o URL https://...)</span>
                <input type="text" class="input" value="${escapeHTML(p.imagen || "")}" data-img-input="${escapeHTML(p.id)}" />
              </label>
              <label class="field-label">
                <span>${p.categoria === "vapes" ? "Precio fijo ARS (0 = usar USD)" : "Costo USD referencia"}</span>
                <input type="number" step="${p.categoria === "vapes" ? "100" : "0.01"}" min="0" value="${p.categoria === "vapes" ? (p.precio_ars_fijo || 0) : Number(p.costo_usd || 0).toFixed(2)}" data-alt-price-input="${escapeHTML(p.id)}" />
              </label>
              <button type="button" class="btn btn--ghost btn--sm" data-save-meta="${escapeHTML(p.id)}">Guardar datos</button>
            </div>

            <div class="model-quick-bar">
              <div class="add-flavor-row">
                <input type="text" class="input" placeholder="Agregar nueva opción/sabor a ${escapeHTML(p.nombre)}..." data-new-flavor-input="${escapeHTML(p.id)}" />
                <button type="button" class="btn btn--primary btn--sm" data-add-flavor="${escapeHTML(p.id)}">+ Agregar</button>
              </div>
              <div style="display:flex; gap:6px; flex-wrap:wrap;">
                <button type="button" class="btn btn--ghost btn--sm" data-bulk-prov="${escapeHTML(p.id)}" data-val="true">Todos prov. ON</button>
                <button type="button" class="btn btn--ghost btn--sm" data-bulk-prov="${escapeHTML(p.id)}" data-val="false">Todos prov. OFF</button>
                <button type="button" class="btn btn--ghost btn--sm" data-toggle-active="${escapeHTML(p.id)}">
                  ${p.activo ? "Ocultar modelo" : "Mostrar modelo"}
                </button>
                <button type="button" class="btn btn--danger btn--sm" data-delete-model="${escapeHTML(p.id)}">
                  🗑 Eliminar modelo
                </button>
              </div>
            </div>
            ${filasSabores || `<p class="muted">Sin variantes cargadas todavía.</p>`}
          </div>
        </article>
      `;
    })
    .join("");
}

// Filtro Stock Propio / A Pedido / Todos en Catálogo
el.adminStockTypeFilters.addEventListener("click", (e) => {
  const btn = e.target.closest("[data-stock-type]");
  if (!btn) return;
  el.adminStockTypeFilters.querySelectorAll(".chip").forEach((c) => c.classList.remove("is-active"));
  btn.classList.add("is-active");
  adminState.filtroTipoStock = btn.dataset.stockType;
  renderListaProductos();
});

el.adminProductList.addEventListener("click", async (e) => {
  // Cambiar clasificación Stock Propio vs A Pedido en 1 clic
  const dispBtn = e.target.closest("[data-set-disp]");
  if (dispBtn) {
    const prodId = dispBtn.dataset.setDisp;
    const nuevoTipo = dispBtn.dataset.dispVal;
    const prod = adminState.productos.find((p) => p.id === prodId);
    if (!prod) return;

    const tieneUnidades = prod.sabores.some((s) => Number(s.stock_propio) > 0);
    if (nuevoTipo === "stock_propio" && !tieneUnidades) {
      adminState.abiertos.add(prodId);
      renderListaProductos();
      toast(`Para pasar "${prod.nombre}" a Stock Propio, sumá al menos 1 unidad (+) en un sabor.`);
      return;
    }

    if (prod.tipo_disponibilidad === nuevoTipo) return;

    const { error } = await sb
      .from("productos")
      .update({ tipo_disponibilidad: nuevoTipo })
      .eq("id", prodId);

    if (error) {
      return toast(
        error.message.includes("column")
          ? "Ejecutá primero supabase_v3_ofertas_stock.sql en Supabase"
          : "Error guardando clasificación: " + error.message
      );
    }

    prod.tipo_disponibilidad = nuevoTipo;
    renderContadoresTipoStock();
    renderListaProductos();
    renderPanelOfertas();
    toast(
      nuevoTipo === "stock_propio"
        ? `${prod.nombre} marcado como STOCK PROPIO`
        : `${prod.nombre} marcado como A PEDIDO`
    );
    return;
  }

  const toggleModel = e.target.closest("[data-toggle-model]");
  if (toggleModel) {
    const id = toggleModel.dataset.toggleModel;
    if (adminState.abiertos.has(id)) adminState.abiertos.delete(id);
    else adminState.abiertos.add(id);
    renderListaProductos();
    return;
  }

  const saveCostBtn = e.target.closest("[data-save-cost]");
  if (saveCostBtn) {
    const prodId = saveCostBtn.dataset.saveCost;
    const input = el.adminProductList.querySelector(`[data-cost-input="${prodId}"]`);
    const nuevoCosto = Number(input.value);
    if (isNaN(nuevoCosto) || nuevoCosto <= 0) return toast("Ingresá un costo USD válido");
    const { error } = await sb.from("productos").update({ costo_usd: nuevoCosto }).eq("id", prodId);
    if (error) return toast("Error guardando precio: " + error.message);
    const prod = adminState.productos.find((p) => p.id === prodId);
    if (prod) prod.costo_usd = nuevoCosto;
    toast("Costo USD actualizado");
    renderListaProductos();
    renderPanelOfertas();
    return;
  }

  const saveArsBtn = e.target.closest("[data-save-ars]");
  if (saveArsBtn) {
    const prodId = saveArsBtn.dataset.saveArs;
    const input = el.adminProductList.querySelector(`[data-ars-input="${prodId}"]`);
    const nuevoArs = Math.round(Number(input.value));
    if (isNaN(nuevoArs) || nuevoArs <= 0) return toast("Ingresá un precio en $ ARS válido");
    const { error } = await sb.from("productos").update({ precio_ars_fijo: nuevoArs }).eq("id", prodId);
    if (error) return toast("Error guardando precio ARS: " + error.message);
    const prod = adminState.productos.find((p) => p.id === prodId);
    if (prod) prod.precio_ars_fijo = nuevoArs;
    toast(`Precio actualizado a ${formatARS(nuevoArs)}`);
    renderListaProductos();
    renderPanelOfertas();
    return;
  }

  const saveMetaBtn = e.target.closest("[data-save-meta]");
  if (saveMetaBtn) {
    const prodId = saveMetaBtn.dataset.saveMeta;
    const prod = adminState.productos.find((p) => p.id === prodId);
    if (!prod) return;

    const nameInput = el.adminProductList.querySelector(`[data-name-input="${prodId}"]`);
    const puffsInput = el.adminProductList.querySelector(`[data-puffs-input="${prodId}"]`);
    const imgInput = el.adminProductList.querySelector(`[data-img-input="${prodId}"]`);
    const altInput = el.adminProductList.querySelector(`[data-alt-price-input="${prodId}"]`);

    const nuevoNombre = nameInput ? nameInput.value.trim() : prod.nombre;
    if (!nuevoNombre) return toast("El nombre del modelo no puede quedar vacío");

    const nuevaImg = imgInput ? imgInput.value.trim() : (prod.imagen || "");
    const altVal = altInput ? Number(altInput.value) : 0;

    const payload = {
      nombre: nuevoNombre,
      imagen: nuevaImg || null
    };

    if (prod.categoria === "vapes") {
      if (puffsInput) {
        const nuevosPuffs = Math.round(Number(puffsInput.value));
        if (isNaN(nuevosPuffs) || nuevosPuffs < 0) {
          return toast("Ingresá una cantidad de puffs válida (0 o mayor)");
        }
        payload.puffs = nuevosPuffs;
      }
      payload.precio_ars_fijo = altVal > 0 ? Math.round(altVal) : null;
    } else if (!isNaN(altVal) && altVal >= 0) {
      payload.costo_usd = altVal;
    }

    const { error } = await sb.from("productos").update(payload).eq("id", prodId);
    if (error) return toast("Error guardando datos: " + error.message);
    Object.assign(prod, payload);
    toast(
      prod.categoria === "vapes" && payload.puffs !== undefined
        ? `Datos actualizados (${prod.nombre} · ${payload.puffs >= 1000 ? `${payload.puffs / 1000}K` : payload.puffs} puffs)`
        : "Datos del producto actualizados"
    );
    renderListaProductos();
    renderPanelOfertas();
    return;
  }

  // Eliminar modelo completo de Supabase (borra sus sabores por CASCADE; conserva historial de pedidos)
  const delModelBtn = e.target.closest("[data-delete-model]");
  if (delModelBtn) {
    const prodId = delModelBtn.dataset.deleteModel;
    const prod = adminState.productos.find((p) => p.id === prodId);
    if (!prod) return;

    const cantSabores = (prod.sabores || []).length;
    const ok = confirm(
      `¿Eliminar definitivamente "${prod.nombre}" y sus ${cantSabores} sabor(es)/variante(s)?\n\nEsta acción no se puede deshacer (el historial de pedidos ya hechos se conserva).`
    );
    if (!ok) return;

    delModelBtn.disabled = true;
    delModelBtn.textContent = "Eliminando...";

    const { error } = await sb.from("productos").delete().eq("id", prodId);
    if (error) {
      delModelBtn.disabled = false;
      delModelBtn.textContent = "🗑 Eliminar modelo";
      return toast("Error eliminando modelo: " + error.message);
    }

    adminState.productos = adminState.productos.filter((p) => p.id !== prodId);
    adminState.abiertos.delete(prodId);
    adminState.flashSeleccionados.delete(prodId);
    delete adminState.flashDraftPrecios[prodId];

    poblarFiltroMarcas();
    renderKPIs();
    renderContadoresTipoStock();
    renderListaProductos();
    renderPanelOfertas();
    toast(`Modelo "${prod.nombre}" eliminado del catálogo`);
    return;
  }

  const toggleActBtn = e.target.closest("[data-toggle-active]");
  if (toggleActBtn) {
    const prodId = toggleActBtn.dataset.toggleActive;
    const prod = adminState.productos.find((p) => p.id === prodId);
    if (!prod) return;
    const nuevoEstado = !prod.activo;
    const { error } = await sb.from("productos").update({ activo: nuevoEstado }).eq("id", prodId);
    if (error) return toast("Error: " + error.message);
    prod.activo = nuevoEstado;
    toast(nuevoEstado ? "Producto visible en la tienda" : "Producto ocultado de la tienda");
    renderKPIs();
    renderListaProductos();
    renderPanelOfertas();
    return;
  }

  const bulkBtn = e.target.closest("[data-bulk-prov]");
  if (bulkBtn) {
    const prodId = bulkBtn.dataset.bulkProv;
    const val = bulkBtn.dataset.val === "true";
    const { error } = await sb.from("sabores").update({ disponible_proveedor: val }).eq("producto_id", prodId);
    if (error) return toast("Error: " + error.message);
    const prod = adminState.productos.find((p) => p.id === prodId);
    if (prod) prod.sabores.forEach((s) => (s.disponible_proveedor = val));
    toast(val ? "Todos activados en proveedor" : "Todos apagados en proveedor");
    renderKPIs();
    renderListaProductos();
    return;
  }

  const addFlavorBtn = e.target.closest("[data-add-flavor]");
  if (addFlavorBtn) {
    const prodId = addFlavorBtn.dataset.addFlavor;
    const input = el.adminProductList.querySelector(`[data-new-flavor-input="${prodId}"]`);
    const nombre = input.value.trim();
    if (!nombre) return;
    const { data, error } = await sb
      .from("sabores")
      .insert({ producto_id: prodId, nombre, stock_propio: 0, disponible_proveedor: true })
      .select()
      .single();
    if (error) return toast("No se pudo agregar (¿ya existe?): " + error.message);
    const prod = adminState.productos.find((p) => p.id === prodId);
    if (prod) {
      prod.sabores.push(data);
      prod.sabores.sort((a, b) => a.nombre.localeCompare(b.nombre, "es"));
    }
    toast(`Opción "${nombre}" agregada`);
    renderKPIs();
    renderListaProductos();
    return;
  }

  const deltaBtn = e.target.closest("[data-stock-delta]");
  if (deltaBtn) {
    const row = deltaBtn.closest(".flavor-row");
    const saborId = Number(row.dataset.saborId);
    const prodId = row.dataset.prodId;
    const delta = Number(deltaBtn.dataset.stockDelta);
    const prod = adminState.productos.find((p) => p.id === prodId);
    const sabor = prod?.sabores.find((s) => s.id === saborId);
    if (!sabor) return;

    const nuevoStock = Math.max(0, sabor.stock_propio + delta);
    if (nuevoStock === sabor.stock_propio) return;

    const { error } = await sb.from("sabores").update({ stock_propio: nuevoStock }).eq("id", saborId);
    if (error) return toast("Error actualizando stock: " + error.message);
    sabor.stock_propio = nuevoStock;

    const cambioTipo = await sincronizarTipoDisponibilidad(prod);
    renderKPIs();
    renderContadoresTipoStock();
    renderListaProductos();
    renderPanelOfertas();
    renderPedidos();

    if (cambioTipo === "a_pedido") {
      toast(`"${prod.nombre}" se quedó sin stock propio y pasó a A Pedido`);
    } else if (cambioTipo === "stock_propio") {
      toast(`"${prod.nombre}" pasó a Stock Propio`);
    }
    return;
  }

  const delBtn = e.target.closest("[data-del-sabor]");
  if (delBtn) {
    const row = delBtn.closest(".flavor-row");
    const saborId = Number(row.dataset.saborId);
    const prodId = row.dataset.prodId;
    const prod = adminState.productos.find((p) => p.id === prodId);
    const sabor = prod?.sabores.find((s) => s.id === saborId);
    if (!sabor) return;
    if (!confirm(`¿Eliminar "${sabor.nombre}" de ${prod.nombre}?`)) return;

    const { error } = await sb.from("sabores").delete().eq("id", saborId);
    if (error) return toast("Error eliminando: " + error.message);
    prod.sabores = prod.sabores.filter((s) => s.id !== saborId);

    const cambioTipo = await sincronizarTipoDisponibilidad(prod);
    toast(
      cambioTipo === "a_pedido"
        ? `Opción eliminada · "${prod.nombre}" pasó a A Pedido`
        : "Opción eliminada"
    );
    renderKPIs();
    renderContadoresTipoStock();
    renderListaProductos();
    renderPanelOfertas();
  }
});

el.adminProductList.addEventListener("change", async (e) => {
  const chk = e.target.closest("[data-toggle-prov]");
  if (!chk) return;
  const row = chk.closest(".flavor-row");
  const saborId = Number(row.dataset.saborId);
  const prodId = row.dataset.prodId;
  const val = chk.checked;

  const { error } = await sb.from("sabores").update({ disponible_proveedor: val }).eq("id", saborId);
  if (error) {
    chk.checked = !val;
    return toast("Error guardando cambio: " + error.message);
  }
  const prod = adminState.productos.find((p) => p.id === prodId);
  const sabor = prod?.sabores.find((s) => s.id === saborId);
  if (sabor) sabor.disponible_proveedor = val;
  renderKPIs();
  renderListaProductos();
});

el.adminSearch.addEventListener("input", (e) => {
  adminState.busqueda = e.target.value;
  renderListaProductos();
});
el.adminCategoryFilter.addEventListener("change", (e) => {
  adminState.categoria = e.target.value;
  renderContadoresTipoStock();
  renderListaProductos();
});
el.adminBrandFilter.addEventListener("change", (e) => {
  adminState.marca = e.target.value;
  renderListaProductos();
});
el.refreshBtn.addEventListener("click", async () => {
  await cargarProductosAdmin();
  toast("Catálogo sincronizado");
});

// =========================================================
// TAB 2B: GESTIÓN RÁPIDA DE OFERTAS RELÁMPAGO
// =========================================================
function obtenerProductosFiltradosOfertas() {
  const q = normalizarTexto(adminState.flashBusqueda);
  return adminState.productos.filter((p) => {
    if (adminState.flashCategoria !== "all" && p.categoria !== adminState.flashCategoria) return false;
    const activa = tieneOfertaActivaAdmin(p);
    if (adminState.flashFiltroEstado === "active" && !activa) return false;
    if (adminState.flashFiltroEstado === "inactive" && activa) return false;
    if (adminState.flashFiltroEstado === "stock_propio" && !esModeloConStockPropio(p)) return false;
    if (adminState.flashFiltroEstado === "a_pedido" && esModeloConStockPropio(p)) return false;
    if (!q) return true;
    return coincideBusquedaAdmin(p, adminState.flashBusqueda);
  });
}

function sugerirPrecioOferta(prod, pct) {
  const regular = calcularPrecioPublicoAdmin(prod);
  const pctNum = Math.min(90, Math.max(1, Number(pct) || 15));
  const raw = regular * (1 - pctNum / 100);
  // Redondeo prolijo al $500 hacia abajo (mínimo $500)
  return Math.max(500, Math.floor(raw / 500) * 500);
}

function renderPanelOfertas() {
  const activasGlobal = adminState.productos.filter((p) => tieneOfertaActivaAdmin(p) && p.activo);
  const hayActivas = activasGlobal.length > 0;

  el.flashAdminStatusBanner.classList.toggle("is-live", hayActivas);
  el.flashAdminStatusText.innerHTML = hayActivas
    ? `<strong>${activasGlobal.length} ${activasGlobal.length === 1 ? "oferta activa" : "ofertas activas"}</strong> · El pop-up <strong>⚡ OFERTA RELÁMPAGO ⚡</strong> está <strong>VISIBLE</strong> al entrar a la tienda.`
    : `No hay ninguna oferta relámpago activa · El pop-up está <strong>OCULTO</strong> y la tienda funciona normal.`;
  el.disableAllFlashBtn.disabled = !hayActivas;

  const lista = obtenerProductosFiltradosOfertas();
  // Sincronizar contador de seleccionados
  const idsVisibles = new Set(lista.map((p) => p.id));
  const seleccionadosVisibles = [...adminState.flashSeleccionados].filter((id) => idsVisibles.has(id));
  el.flashSelectedCount.textContent = adminState.flashSeleccionados.size;
  el.flashSelectAllVisible.checked = lista.length > 0 && seleccionadosVisibles.length === lista.length;

  if (lista.length === 0) {
    el.flashProductsList.innerHTML = `<div class="empty-box">No hay productos que coincidan con este filtro.</div>`;
    return;
  }

  el.flashProductsList.innerHTML = lista
    .map((p) => {
      const regular = calcularPrecioPublicoAdmin(p);
      const activa = tieneOfertaActivaAdmin(p);
      const draftVal =
        adminState.flashDraftPrecios[p.id] !== undefined
          ? adminState.flashDraftPrecios[p.id]
          : p.precio_oferta_ars || "";
      const numVal = Number(draftVal || 0);
      const pct = numVal > 0 && regular > numVal ? Math.round(((regular - numVal) / regular) * 100) : 0;
      const checked = adminState.flashSeleccionados.has(p.id) ? "checked" : "";
      const dispPill = esModeloConStockPropio(p)
        ? `<span class="pill pill--stock">Stock Propio</span>`
        : `<span class="pill pill--pedido">A Pedido</span>`;

      return `
        <div class="flash-row ${activa ? "flash-row--active" : ""}" data-flash-prod="${escapeHTML(p.id)}">
          <input type="checkbox" class="flash-row__check" data-flash-check="${escapeHTML(p.id)}" ${checked} aria-label="Seleccionar ${escapeHTML(p.nombre)}" />

          <div class="flash-row__info">
            <img src="${escapeHTML(p.imagen || "")}" alt="" class="model-card__thumb" onerror="this.style.visibility='hidden'" />
            <div>
              <div style="display:flex; align-items:center; gap:6px; flex-wrap:wrap;">
                <strong>${escapeHTML(p.nombre)}</strong>
                ${dispPill}
                ${activa ? `<span class="pill pill--flash">⚡ EN OFERTA</span>` : ""}
              </div>
              <div class="model-card__meta">${escapeHTML(p.marca)} · ${escapeHTML(labelCategoria(p.categoria))}</div>
            </div>
          </div>

          <div class="flash-row__prices">
            <span class="flash-row__regular">Normal: <strong>${formatARS(regular)}</strong></span>
            <div class="flash-row__input-wrap">
              <span class="muted">$</span>
              <input
                type="number"
                class="input"
                min="100"
                step="100"
                placeholder="${sugerirPrecioOferta(p, el.flashBulkPct.value)}"
                value="${draftVal}"
                data-flash-price-input="${escapeHTML(p.id)}"
              />
            </div>
            <span class="flash-row__pct" data-flash-pct="${escapeHTML(p.id)}">${pct > 0 ? `-${pct}%` : ""}</span>
          </div>

          <div class="flash-row__actions">
            <button type="button" class="toggle-pill ${activa ? "is-on" : ""}" data-flash-toggle="${escapeHTML(p.id)}">
              ${activa ? "⚡ ACTIVA" : "OFF"}
            </button>
            <button type="button" class="btn btn--ghost btn--sm" data-flash-save="${escapeHTML(p.id)}" title="Guardar precio de oferta">
              Guardar
            </button>
            ${
              activa || p.precio_oferta_ars
                ? `<button type="button" class="del-btn" data-flash-clear="${escapeHTML(p.id)}" title="Eliminar oferta">&times;</button>`
                : ""
            }
          </div>
        </div>
      `;
    })
    .join("");
}

async function guardarOfertaProducto(prodId, activar, precioForzado = null) {
  const prod = adminState.productos.find((p) => p.id === prodId);
  if (!prod) return false;

  const inputEl = el.flashProductsList.querySelector(`[data-flash-price-input="${prodId}"]`);
  const precioRaw =
    precioForzado !== null
      ? precioForzado
      : inputEl && inputEl.value.trim() !== ""
      ? Number(inputEl.value)
      : adminState.flashDraftPrecios[prodId] || prod.precio_oferta_ars;

  let precioFinal = Number(precioRaw || 0);

  if (activar && (isNaN(precioFinal) || precioFinal <= 0)) {
    // Si activa sin escribir precio, sugerir con el % de la barra superior y pedir confirmación visual
    precioFinal = sugerirPrecioOferta(prod, el.flashBulkPct.value);
  }

  if (activar && precioFinal <= 0) {
    toast("Ingresá un precio de oferta válido en $ ARS");
    return false;
  }

  const payload = {
    oferta_relampago_activa: Boolean(activar),
    precio_oferta_ars: precioFinal > 0 ? Math.round(precioFinal) : null,
    oferta_updated_at: new Date().toISOString()
  };

  const { error } = await sb.from("productos").update(payload).eq("id", prodId);
  if (error) {
    toast(
      error.message.includes("column")
        ? "Ejecutá primero supabase_v3_ofertas_stock.sql en Supabase"
        : "Error guardando oferta: " + error.message
    );
    return false;
  }

  prod.oferta_relampago_activa = payload.oferta_relampago_activa;
  prod.precio_oferta_ars = payload.precio_oferta_ars;
  delete adminState.flashDraftPrecios[prodId];
  return true;
}

el.flashSearch.addEventListener("input", (e) => {
  adminState.flashBusqueda = e.target.value;
  renderPanelOfertas();
});
el.flashCategoryFilter.addEventListener("change", (e) => {
  adminState.flashCategoria = e.target.value;
  renderPanelOfertas();
});
el.flashStateFilter.addEventListener("change", (e) => {
  adminState.flashFiltroEstado = e.target.value;
  renderPanelOfertas();
});

el.flashSelectAllVisible.addEventListener("change", (e) => {
  const lista = obtenerProductosFiltradosOfertas();
  if (e.target.checked) {
    lista.forEach((p) => adminState.flashSeleccionados.add(p.id));
  } else {
    lista.forEach((p) => adminState.flashSeleccionados.delete(p.id));
  }
  renderPanelOfertas();
});

el.calcBulkFlashPricesBtn.addEventListener("click", () => {
  if (adminState.flashSeleccionados.size === 0) {
    return toast("Tildá al menos un producto primero");
  }
  const pct = Number(el.flashBulkPct.value);
  if (isNaN(pct) || pct < 1 || pct > 90) {
    return toast("Ingresá un porcentaje entre 1% y 90%");
  }
  for (const id of adminState.flashSeleccionados) {
    const prod = adminState.productos.find((p) => p.id === id);
    if (prod) {
      adminState.flashDraftPrecios[id] = sugerirPrecioOferta(prod, pct);
    }
  }
  renderPanelOfertas();
  toast(`Precios calculados (-${pct}%) para ${adminState.flashSeleccionados.size} producto(s). Tocá "Activar seleccionadas" para publicar.`);
});

el.activateSelectedFlashBtn.addEventListener("click", async () => {
  const ids = [...adminState.flashSeleccionados];
  if (ids.length === 0) return toast("Seleccioná al menos un producto para activar");

  el.activateSelectedFlashBtn.disabled = true;
  el.activateSelectedFlashBtn.textContent = "Activando...";

  let exitos = 0;
  for (const id of ids) {
    const ok = await guardarOfertaProducto(id, true);
    if (ok) exitos++;
  }

  el.activateSelectedFlashBtn.disabled = false;
  el.activateSelectedFlashBtn.textContent = "⚡ Activar seleccionadas";
  adminState.flashSeleccionados.clear();
  renderKPIs();
  renderListaProductos();
  renderPanelOfertas();
  toast(`⚡ ${exitos} oferta(s) relámpago activada(s) en la tienda`);
});

el.deactivateSelectedFlashBtn.addEventListener("click", async () => {
  const ids = [...adminState.flashSeleccionados];
  if (ids.length === 0) return toast("Seleccioná al menos un producto");

  const { error } = await sb
    .from("productos")
    .update({ oferta_relampago_activa: false, oferta_updated_at: new Date().toISOString() })
    .in("id", ids);

  if (error) return toast("Error desactivando: " + error.message);

  for (const id of ids) {
    const prod = adminState.productos.find((p) => p.id === id);
    if (prod) prod.oferta_relampago_activa = false;
  }
  adminState.flashSeleccionados.clear();
  renderKPIs();
  renderListaProductos();
  renderPanelOfertas();
  toast(`${ids.length} oferta(s) desactivada(s)`);
});

el.enableAllFlashBtn.addEventListener("click", async () => {
  const conPrecioPreparado = adminState.productos.filter(
    (p) =>
      p.activo &&
      !tieneOfertaActivaAdmin(p) &&
      (Number(p.precio_oferta_ars || 0) > 0 || Number(adminState.flashDraftPrecios[p.id] || 0) > 0)
  );

  let objetivos = conPrecioPreparado;
  const pct = Math.min(90, Math.max(1, Number(el.flashBulkPct.value) || 15));

  if (objetivos.length > 0) {
    if (!confirm(`¿Activar las ${objetivos.length} ofertas que ya tienen precio promocional cargado?`)) return;
  } else {
    const visiblesInactivos = obtenerProductosFiltradosOfertas().filter(
      (p) => p.activo && !tieneOfertaActivaAdmin(p)
    );
    if (visiblesInactivos.length === 0) {
      return toast("Todos los productos visibles ya están en oferta activa");
    }
    if (
      !confirm(
        `¿Activar oferta relámpago con -${pct}% OFF en los ${visiblesInactivos.length} productos visibles?`
      )
    ) {
      return;
    }
    objetivos = visiblesInactivos;
  }

  el.enableAllFlashBtn.disabled = true;
  el.enableAllFlashBtn.textContent = "Activando...";

  let exitos = 0;
  for (const p of objetivos) {
    const precio =
      Number(adminState.flashDraftPrecios[p.id] || 0) > 0
        ? Number(adminState.flashDraftPrecios[p.id])
        : Number(p.precio_oferta_ars || 0) > 0
        ? Number(p.precio_oferta_ars)
        : sugerirPrecioOferta(p, pct);
    const ok = await guardarOfertaProducto(p.id, true, precio);
    if (ok) exitos++;
  }

  el.enableAllFlashBtn.disabled = false;
  el.enableAllFlashBtn.textContent = "⚡ Activar todas";
  renderKPIs();
  renderListaProductos();
  renderPanelOfertas();
  toast(`⚡ ${exitos} oferta(s) relámpago activada(s)`);
});

el.disableAllFlashBtn.addEventListener("click", async () => {
  if (!confirm("¿Desactivar TODAS las ofertas relámpago activas? El pop-up dejará de aparecer en la tienda.")) return;

  const { error } = await sb
    .from("productos")
    .update({ oferta_relampago_activa: false, oferta_updated_at: new Date().toISOString() })
    .eq("oferta_relampago_activa", true);

  if (error) return toast("Error apagando ofertas: " + error.message);

  adminState.productos.forEach((p) => (p.oferta_relampago_activa = false));
  renderKPIs();
  renderListaProductos();
  renderPanelOfertas();
  toast("Todas las ofertas relámpago fueron desactivadas");
});

el.flashProductsList.addEventListener("input", (e) => {
  const inp = e.target.closest("[data-flash-price-input]");
  if (!inp) return;
  const prodId = inp.dataset.flashPriceInput;
  const val = Number(inp.value || 0);
  adminState.flashDraftPrecios[prodId] = inp.value;

  const prod = adminState.productos.find((p) => p.id === prodId);
  const pctEl = el.flashProductsList.querySelector(`[data-flash-pct="${prodId}"]`);
  if (prod && pctEl) {
    const regular = calcularPrecioPublicoAdmin(prod);
    const pct = val > 0 && regular > val ? Math.round(((regular - val) / regular) * 100) : 0;
    pctEl.textContent = pct > 0 ? `-${pct}%` : "";
  }
});

el.flashProductsList.addEventListener("change", (e) => {
  const chk = e.target.closest("[data-flash-check]");
  if (!chk) return;
  const prodId = chk.dataset.flashCheck;
  if (chk.checked) adminState.flashSeleccionados.add(prodId);
  else adminState.flashSeleccionados.delete(prodId);
  el.flashSelectedCount.textContent = adminState.flashSeleccionados.size;
});

el.flashProductsList.addEventListener("click", async (e) => {
  const toggleBtn = e.target.closest("[data-flash-toggle]");
  if (toggleBtn) {
    const prodId = toggleBtn.dataset.flashToggle;
    const prod = adminState.productos.find((p) => p.id === prodId);
    if (!prod) return;
    const nuevoEstado = !tieneOfertaActivaAdmin(prod);
    const ok = await guardarOfertaProducto(prodId, nuevoEstado);
    if (ok) {
      renderKPIs();
      renderListaProductos();
      renderPanelOfertas();
      toast(
        nuevoEstado
          ? `⚡ Oferta activada: ${prod.nombre} a ${formatARS(prod.precio_oferta_ars)}`
          : `Oferta desactivada: ${prod.nombre}`
      );
    }
    return;
  }

  const saveBtn = e.target.closest("[data-flash-save]");
  if (saveBtn) {
    const prodId = saveBtn.dataset.flashSave;
    const prod = adminState.productos.find((p) => p.id === prodId);
    if (!prod) return;
    const inputEl = el.flashProductsList.querySelector(`[data-flash-price-input="${prodId}"]`);
    const precio = Number(inputEl?.value || 0);
    if (isNaN(precio) || precio <= 0) return toast("Escribí un precio de oferta en $ ARS");

    const ok = await guardarOfertaProducto(prodId, prod.oferta_relampago_activa, precio);
    if (ok) {
      renderKPIs();
      renderListaProductos();
      renderPanelOfertas();
      toast(`Precio de oferta guardado: ${formatARS(precio)}`);
    }
    return;
  }

  const clearBtn = e.target.closest("[data-flash-clear]");
  if (clearBtn) {
    const prodId = clearBtn.dataset.flashClear;
    const prod = adminState.productos.find((p) => p.id === prodId);
    if (!prod) return;

    const { error } = await sb
      .from("productos")
      .update({
        oferta_relampago_activa: false,
        precio_oferta_ars: null,
        oferta_updated_at: new Date().toISOString()
      })
      .eq("id", prodId);

    if (error) return toast("Error eliminando oferta: " + error.message);

    prod.oferta_relampago_activa = false;
    prod.precio_oferta_ars = null;
    delete adminState.flashDraftPrecios[prodId];
    renderKPIs();
    renderListaProductos();
    renderPanelOfertas();
    toast(`Oferta eliminada de ${prod.nombre}`);
  }
});

// =========================================================
// TAB 3: CÓDIGOS DE DESCUENTO (CREAR, EDITAR, ACTIVAR, DESACTIVAR)
// =========================================================
async function cargarDescuentosAdmin() {
  const { data, error } = await sb
    .from("codigos_descuento")
    .select("*")
    .order("created_at", { ascending: false });

  if (error) {
    if (error.message.includes("relation") || error.message.includes("does not exist")) {
      el.discountsList.innerHTML = `
        <div class="empty-box">
          Ejecutá <code>supabase_v2_actualizacion.sql</code> en el SQL Editor de Supabase para habilitar los códigos de descuento.
        </div>
      `;
    } else {
      toast("Error cargando descuentos: " + error.message);
    }
    return;
  }

  adminState.descuentos = data || [];
  renderDescuentos();
}

function describirReglaDescuento(d) {
  const alcance = d.solo_vapes ? "Solo Vapes" : "Toda la tienda";
  if (d.tipo === "porcentaje") return `${Number(d.valor)}% OFF · ${alcance}`;
  if (d.tipo === "monto_unidad") return `${formatARS(d.valor)} / unidad · ${alcance}`;
  return `${formatARS(d.valor)} fijo total · ${alcance}`;
}

function renderDescuentos() {
  if (adminState.descuentos.length === 0) {
    el.discountsList.innerHTML = `<div class="empty-box">Todavía no creaste ningún código de descuento.</div>`;
    return;
  }

  el.discountsList.innerHTML = adminState.descuentos
    .map((d) => {
      const estadoPill = d.activo
        ? `<span class="pill pill--stock">Activo</span>`
        : `<span class="pill pill--agotado">Desactivado</span>`;

      return `
        <div class="discount-card ${d.activo ? "" : "discount-card--inactive"}">
          <div class="discount-card__top">
            <div>
              <div style="display:flex; align-items:center; gap:8px; flex-wrap:wrap;">
                <span class="discount-code">${escapeHTML(d.codigo)}</span>
                ${estadoPill}
              </div>
              <div class="muted" style="margin-top:4px;">
                <strong>${escapeHTML(describirReglaDescuento(d))}</strong>
                ${d.descripcion ? ` — ${escapeHTML(d.descripcion)}` : ""}
              </div>
            </div>
          </div>
          <div class="discount-card__actions">
            <button type="button" class="btn btn--ghost btn--sm" data-edit-dc="${d.id}">Editar</button>
            <button type="button" class="btn btn--ghost btn--sm" data-toggle-dc="${d.id}">
              ${d.activo ? "Desactivar" : "Activar"}
            </button>
            <button type="button" class="btn btn--danger btn--sm" data-del-dc="${d.id}">Eliminar</button>
          </div>
        </div>
      `;
    })
    .join("");
}

function resetFormularioDescuento() {
  el.discountForm.reset();
  el.dcEditId.value = "";
  el.dcSoloVapes.checked = true;
  el.dcActivo.checked = true;
  el.discountFormTitle.textContent = "Crear código de descuento";
  el.dcSubmitBtn.textContent = "Crear código";
  el.cancelEditDiscountBtn.hidden = true;
  actualizarLabelValorDescuento();
}

function actualizarLabelValorDescuento() {
  const tipo = el.dcTipo.value;
  if (tipo === "porcentaje") {
    el.dcValorLabel.textContent = "Porcentaje de descuento (%) *";
    el.dcValor.placeholder = "Ej: 15";
  } else if (tipo === "monto_unidad") {
    el.dcValorLabel.textContent = "Descuento por unidad ($ ARS) *";
    el.dcValor.placeholder = "Ej: 3000";
  } else {
    el.dcValorLabel.textContent = "Descuento fijo total ($ ARS) *";
    el.dcValor.placeholder = "Ej: 5000";
  }
}

el.dcTipo.addEventListener("change", actualizarLabelValorDescuento);
el.cancelEditDiscountBtn.addEventListener("click", resetFormularioDescuento);
el.refreshDiscountsBtn.addEventListener("click", async () => {
  await cargarDescuentosAdmin();
  toast("Códigos actualizados");
});

el.discountForm.addEventListener("submit", async (e) => {
  e.preventDefault();
  if (!sb) return;

  const codigo = el.dcCodigo.value.trim().toUpperCase().replace(/\s+/g, "");
  const descripcion = el.dcDescripcion.value.trim();
  const tipo = el.dcTipo.value;
  const valor = Number(el.dcValor.value);
  const solo_vapes = el.dcSoloVapes.checked;
  const activo = el.dcActivo.checked;
  const editId = el.dcEditId.value ? Number(el.dcEditId.value) : null;

  if (!codigo || codigo.length < 2) return toast("El código debe tener al menos 2 caracteres");
  if (isNaN(valor) || valor <= 0) return toast("Ingresá un valor mayor a 0");
  if (tipo === "porcentaje" && valor > 95) return toast("El porcentaje no puede superar 95%");

  el.dcSubmitBtn.disabled = true;

  try {
    const payload = {
      codigo,
      descripcion: descripcion || null,
      tipo,
      valor,
      solo_vapes,
      activo,
      updated_at: new Date().toISOString()
    };

    if (editId) {
      const { error } = await sb.from("codigos_descuento").update(payload).eq("id", editId);
      if (error) throw error;
      toast(`Código ${codigo} actualizado`);
    } else {
      const { error } = await sb.from("codigos_descuento").insert(payload);
      if (error) throw error;
      toast(`Código ${codigo} creado`);
    }

    resetFormularioDescuento();
    await cargarDescuentosAdmin();
  } catch (err) {
    toast("Error guardando código: " + err.message);
  } finally {
    el.dcSubmitBtn.disabled = false;
  }
});

el.discountsList.addEventListener("click", async (e) => {
  const editBtn = e.target.closest("[data-edit-dc]");
  if (editBtn) {
    const id = Number(editBtn.dataset.editDc);
    const d = adminState.descuentos.find((x) => x.id === id);
    if (!d) return;

    el.dcEditId.value = String(d.id);
    el.dcCodigo.value = d.codigo;
    el.dcDescripcion.value = d.descripcion || "";
    el.dcTipo.value = d.tipo;
    el.dcValor.value = d.valor;
    el.dcSoloVapes.checked = Boolean(d.solo_vapes);
    el.dcActivo.checked = Boolean(d.activo);
    el.discountFormTitle.textContent = `Editando código: ${d.codigo}`;
    el.dcSubmitBtn.textContent = "Guardar cambios";
    el.cancelEditDiscountBtn.hidden = false;
    actualizarLabelValorDescuento();
    el.dcCodigo.focus();
    return;
  }

  const toggleBtn = e.target.closest("[data-toggle-dc]");
  if (toggleBtn) {
    const id = Number(toggleBtn.dataset.toggleDc);
    const d = adminState.descuentos.find((x) => x.id === id);
    if (!d) return;
    const nuevoEstado = !d.activo;
    const { error } = await sb
      .from("codigos_descuento")
      .update({ activo: nuevoEstado, updated_at: new Date().toISOString() })
      .eq("id", id);
    if (error) return toast("Error: " + error.message);
    d.activo = nuevoEstado;
    renderDescuentos();
    toast(nuevoEstado ? `Código ${d.codigo} activado` : `Código ${d.codigo} desactivado`);
    return;
  }

  const delBtn = e.target.closest("[data-del-dc]");
  if (delBtn) {
    const id = Number(delBtn.dataset.delDc);
    const d = adminState.descuentos.find((x) => x.id === id);
    if (!d) return;
    if (!confirm(`¿Eliminar el código "${d.codigo}"?`)) return;
    const { error } = await sb.from("codigos_descuento").delete().eq("id", id);
    if (error) return toast("Error eliminando: " + error.message);
    if (Number(el.dcEditId.value) === id) resetFormularioDescuento();
    await cargarDescuentosAdmin();
    toast(`Código ${d.codigo} eliminado`);
  }
});

// =========================================================
// TAB 4: IMPORTADOR DE PDF DEL PROVEEDOR
// GARANTÍA: NUNCA modifica tipo_disponibilidad, stock_propio,
// oferta_relampago_activa ni precio_oferta_ars.
// =========================================================
const MODEL_ALIASES_COMPACT = {
  "elfbar-40k-sweet-king": ["sweetking"],
  "elfbar-50k": ["elfbar50k"],
  "elfbar-40k-trio": ["40ktrio"],
  "elfbar-45k": ["elfbar45k"],
  "elfbar-eb-create-40k-pro": ["ebcreate", "40kpro"],
  "elfbar-15k": ["elfbar15k", "bc15k"],
  "elfbar-te6000": ["te6000"],
  "elfbar-rabbeats-50k": ["rabbeats", "rc50000"],
  "elfbar-30k-te": ["30kte", "te30k"],
  "flavor-beast-ice-50k": ["flavorbeast"],
  "ignite-v400-sweet": ["v400sweet"],
  "ignite-v400-ice": ["v400ice"],
  "ignite-v400-mix": ["v400mix"],
  "ignite-v500": ["ignitev500", "v500"],
  "ignite-v300": ["ignitev300", "v300"],
  "dinner-galaxy-60k": ["dinnergalaxy", "galaxy60k"],
  "dinner-20k": ["dinner20k", "dinnerladyluma"],
  "luffbar-40k": ["luffbar"],
  "life-pod-40k": ["lifepod40000", "lifepod40k", "lifepod"],
  "blacksheep-25k": ["blacksheep25k"],
  "blacksheep-15k": ["blacksheep15k"]
};

function identificarVapeEnPagina(streamCompact, vapes) {
  for (const prod of vapes) {
    const aliases = MODEL_ALIASES_COMPACT[prod.id] || [];
    if (aliases.some((a) => streamCompact.includes(a))) return prod;
  }
  for (const prod of vapes) {
    const compNombre = compactarParaPDF(prod.nombre);
    if (compNombre && streamCompact.includes(compNombre)) return prod;
  }
  return null;
}

async function abrirDocumentoPDF(buffer) {
  if (typeof pdfjsLib === "undefined") {
    throw new Error("La librería PDF.js no pudo cargarse. Revisá tu conexión a internet.");
  }
  try {
    return await pdfjsLib.getDocument({ data: buffer.slice(0) }).promise;
  } catch (workerErr) {
    console.warn("Reintentando lectura de PDF sin worker:", workerErr);
    return await pdfjsLib.getDocument({ data: buffer.slice(0), disableWorker: true }).promise;
  }
}

async function extraerPaginasPDF(file) {
  const buffer = await file.arrayBuffer();
  const pdf = await abrirDocumentoPDF(buffer);
  const paginas = [];
  let totalCaracteres = 0;

  for (let i = 1; i <= pdf.numPages; i++) {
    const page = await pdf.getPage(i);
    const content = await page.getTextContent();
    const rawItems = (content.items || []).filter((it) => it.str && it.str.trim());

    const streamRaw = rawItems.map((it) => it.str).join("");
    totalCaracteres += streamRaw.replace(/\s+/g, "").length;
    const streamCompact = compactarParaPDF(streamRaw);

    const sortedItems = rawItems
      .map((it) => ({
        str: it.str,
        x: Array.isArray(it.transform) ? it.transform[4] : 0,
        y: Array.isArray(it.transform) ? it.transform[5] : 0
      }))
      .sort((a, b) => {
        if (Math.abs(b.y - a.y) > 4) return b.y - a.y;
        return a.x - b.x;
      });

    const gruposY = [];
    for (const item of sortedItems) {
      const last = gruposY[gruposY.length - 1];
      if (!last || Math.abs(last.y - item.y) > 4) {
        gruposY.push({ y: item.y, items: [item] });
      } else {
        last.items.push(item);
      }
    }

    const lineCompacts = new Set();
    let price5 = null;

    for (const grp of gruposY) {
      grp.items.sort((a, b) => a.x - b.x);
      const rawLine = grp.items.map((it) => it.str).join("");
      const sinEspacios = rawLine.replace(/\s+/g, "").toLowerCase();

      const mPrice = sinEspacios.match(/^5unidades=\$?(\d+(?:[.,]\d+)?)$/);
      if (mPrice) {
        const parsed = parseFloat(mPrice[1].replace(",", "."));
        if (!isNaN(parsed) && parsed > 0) price5 = parsed;
      }

      const comp = compactarParaPDF(rawLine);
      const compSinCantidad = comp.replace(/^\d+/, "");
      if (comp) {
        lineCompacts.add(comp);
        lineCompacts.add(comp.replace(/\//g, ""));
      }
      if (compSinCantidad) {
        lineCompacts.add(compSinCantidad);
        lineCompacts.add(compSinCantidad.replace(/\//g, ""));
      }
    }

    paginas.push({
      numero: i,
      streamCompact,
      lineCompacts,
      price5
    });
  }

  return { paginas, totalCaracteres };
}

function mostrarErrorPDF(mensaje) {
  el.pdfProgress.hidden = true;
  el.pdfPreview.hidden = true;
  el.pdfErrorBox.hidden = false;
  el.pdfErrorBox.innerHTML = mensaje;
  adminState.pdfAnalisis = null;
}

async function analizarPDFProveedor(file) {
  el.pdfErrorBox.hidden = true;
  el.pdfPreview.hidden = true;

  if (!file || (file.type && file.type !== "application/pdf" && !file.name.toLowerCase().endsWith(".pdf"))) {
    mostrarErrorPDF("<strong>Archivo inválido:</strong> seleccioná un archivo con extensión <code>.pdf</code>. No se modificó ningún dato.");
    return;
  }

  const vapes = adminState.productos.filter((p) => p.categoria === "vapes");
  if (vapes.length === 0) {
    mostrarErrorPDF("<strong>No hay vapes cargados</strong> en la base de datos para comparar.");
    return;
  }

  el.pdfProgress.hidden = false;
  el.pdfProgress.textContent = `Analizando "${file.name}"...`;

  try {
    const { paginas, totalCaracteres } = await extraerPaginasPDF(file);

    if (paginas.length === 0 || totalCaracteres < 30) {
      mostrarErrorPDF(
        "<strong>Lectura bloqueada (PDF vacío o sin texto):</strong> este archivo no contiene texto legible (puede estar vacío o escaneado como imagen). " +
        "<strong>No se modificó ni borró ningún sabor</strong> de tu catálogo."
      );
      return;
    }

    const encontradosPorProd = new Map();
    let totalSaboresDetectados = 0;

    for (const pag of paginas) {
      if (pag.streamCompact.includes("catalogomayorista") && pag.price5 === null) continue;

      const prod = identificarVapeEnPagina(pag.streamCompact, vapes);
      if (!prod) continue;

      const saboresActivosHoy = new Set();
      for (const s of prod.sabores) {
        const clave = compactarParaPDF(s.nombre);
        if (!clave) continue;
        if (pag.lineCompacts.has(clave) || pag.lineCompacts.has(clave.replace(/\//g, ""))) {
          saboresActivosHoy.add(s.id);
        }
      }

      totalSaboresDetectados += saboresActivosHoy.size;

      encontradosPorProd.set(prod.id, {
        prod,
        pagina: pag.numero,
        precio5: pag.price5,
        saboresActivosHoy
      });
    }

    if (encontradosPorProd.size === 0 || totalSaboresDetectados === 0) {
      mostrarErrorPDF(
        `<strong>Lectura bloqueada por seguridad:</strong> se leyeron ${paginas.length} páginas de "${escapeHTML(file.name)}", ` +
        `pero se reconocieron <strong>${encontradosPorProd.size} modelos</strong> y <strong>${totalSaboresDetectados} sabores</strong>. ` +
        `Para proteger tu tienda, <strong>se bloqueó la actualización y no se modificó ningún sabor existente.</strong>`
      );
      return;
    }

    const cambiosPorModelo = [];
    let totalActivar = 0;
    let totalApagarEnDetectados = 0;
    let totalApagarEnAusentes = 0;
    let totalPreciosCambiados = 0;

    for (const prod of vapes) {
      const match = encontradosPorProd.get(prod.id);
      const activar = [];
      const apagar = [];

      for (const s of prod.sabores) {
        const vinoEnPDF = match ? match.saboresActivosHoy.has(s.id) : false;
        if (vinoEnPDF && !s.disponible_proveedor) {
          activar.push(s);
          totalActivar++;
        } else if (!vinoEnPDF && s.disponible_proveedor) {
          apagar.push(s);
          if (match) totalApagarEnDetectados++;
          else totalApagarEnAusentes++;
        }
      }

      const precioCambio =
        match && match.precio5 !== null && Math.abs(match.precio5 - Number(prod.costo_usd)) > 0.001
          ? { anterior: Number(prod.costo_usd), nuevo: match.precio5 }
          : null;
      if (precioCambio) totalPreciosCambiados++;

      cambiosPorModelo.push({
        prod,
        encontradoEnPDF: Boolean(match),
        pagina: match?.pagina || null,
        saboresDetectadosEnModelo: match ? match.saboresActivosHoy.size : 0,
        activar,
        apagar,
        precioCambio
      });
    }

    adminState.pdfAnalisis = {
      valido: true,
      nombreArchivo: file.name,
      totalPaginas: paginas.length,
      modelosReconocidos: encontradosPorProd.size,
      totalVapesCatalogo: vapes.length,
      totalSaboresDetectados,
      totalActivar,
      totalApagarEnDetectados,
      totalApagarEnAusentes,
      totalPreciosCambiados,
      cambiosPorModelo
    };

    renderPreviewPDF();
    el.pdfProgress.hidden = true;
    el.pdfPreview.hidden = false;
  } catch (err) {
    console.error("Error procesando PDF:", err);
    mostrarErrorPDF(
      `<strong>Error leyendo el PDF:</strong> ${escapeHTML(err.message || "Error inesperado")}. ` +
      `<strong>No se realizó ningún cambio</strong> en tus sabores.`
    );
  }
}

function renderPreviewPDF() {
  const info = adminState.pdfAnalisis;
  if (!info || !info.valido) return;

  const apagarFaltantes = el.optDisableMissing.checked;
  const apagarAusentes = el.optDisableMissingModels.checked;
  const totalApagarEfectivo =
    (apagarFaltantes ? info.totalApagarEnDetectados : 0) +
    (apagarAusentes ? info.totalApagarEnAusentes : 0);

  el.pdfSummaryText.innerHTML =
    `Lectura validada: <strong>${info.totalPaginas} páginas</strong> · ` +
    `<strong>${info.modelosReconocidos}/${info.totalVapesCatalogo} modelos de vape</strong> reconocidos · ` +
    `<strong>${info.totalSaboresDetectados} sabores</strong> detectados en el PDF. ` +
    `Cambios a aplicar: <strong>+${info.totalActivar} a activar</strong> · ` +
    `<strong>−${totalApagarEfectivo} a apagar en proveedor</strong>` +
    (info.totalPreciosCambiados > 0
      ? ` · Precios USD distintos: <strong>${info.totalPreciosCambiados}</strong>`
      : "");

  const relevantes = info.cambiosPorModelo.filter(
    (c) => c.activar.length > 0 || c.apagar.length > 0 || c.precioCambio || !c.encontradoEnPDF
  );

  if (relevantes.length === 0) {
    el.pdfDiffList.innerHTML = `
      <div class="diff-card">
        <strong>¡Catálogo sincronizado al 100%!</strong> Todos los ${info.totalSaboresDetectados} sabores leídos del PDF coinciden con tu base de datos actual. No hay cambios pendientes.
      </div>
    `;
    el.applyPdfBtn.disabled = true;
    el.applyPdfBtn.textContent = "Sin cambios por aplicar";
    return;
  }

  el.applyPdfBtn.disabled = false;
  el.applyPdfBtn.textContent = "Aplicar cambios en Supabase";

  el.pdfDiffList.innerHTML = relevantes
    .map((c) => {
      const tagsActivar = c.activar.map((s) => `<span class="diff-tag diff-tag--on">+ ${escapeHTML(s.nombre)}</span>`).join("");
      const mostrarApagar = c.encontradoEnPDF ? apagarFaltantes : apagarAusentes;
      const tagsApagar = mostrarApagar
        ? c.apagar.map((s) => `<span class="diff-tag diff-tag--off">− ${escapeHTML(s.nombre)}</span>`).join("")
        : c.apagar.length > 0
        ? `<span class="muted">(${c.apagar.length} sabores protegidos sin cambios)</span>`
        : "";
      const badgePrecio = c.precioCambio
        ? `<span class="diff-tag diff-tag--new">USD ${c.precioCambio.anterior.toFixed(2)} → ${c.precioCambio.nuevo.toFixed(2)}</span>`
        : "";
      const estadoPag = c.encontradoEnPDF
        ? `<span class="muted">Pág. ${c.pagina} · ${c.saboresDetectadosEnModelo} sabores leídos</span>`
        : `<span class="diff-tag diff-tag--new">Ausente en este PDF${apagarAusentes ? " (se apagará)" : " (protegido)"}</span>`;

      return `
        <div class="diff-card">
          <div class="diff-card__head">
            <strong>${escapeHTML(c.prod.nombre)}</strong>
            <div style="display:flex; gap:6px; align-items:center; flex-wrap:wrap;">
              ${badgePrecio}
              ${estadoPag}
            </div>
          </div>
          <div class="diff-tags">
            ${tagsActivar}
            ${tagsApagar}
          </div>
        </div>
      `;
    })
    .join("");
}

async function aplicarCambiosPDF() {
  const info = adminState.pdfAnalisis;
  if (!info || !info.valido || info.modelosReconocidos === 0 || info.totalSaboresDetectados === 0 || !sb) {
    toast("Operación bloqueada: el PDF no pasó la validación de lectura.");
    return;
  }

  const apagarFaltantes = el.optDisableMissing.checked;
  const apagarAusentes = el.optDisableMissingModels.checked;
  const actualizarPrecios = el.optUpdatePrices.checked;

  el.applyPdfBtn.disabled = true;
  el.applyPdfBtn.textContent = "Guardando en Supabase...";

  try {
    const idsActivar = [];
    const idsApagar = [];
    const preciosActualizar = [];

    for (const c of info.cambiosPorModelo) {
      c.activar.forEach((s) => idsActivar.push(s.id));
      if (c.encontradoEnPDF && apagarFaltantes) {
        c.apagar.forEach((s) => idsApagar.push(s.id));
      } else if (!c.encontradoEnPDF && apagarAusentes) {
        c.apagar.forEach((s) => idsApagar.push(s.id));
      }
      if (actualizarPrecios && c.precioCambio) {
        preciosActualizar.push({ id: c.prod.id, costo_usd: c.precioCambio.nuevo });
      }
    }

    // SOLO toca disponible_proveedor en sabores (y opcionalmente costo_usd).
    // NUNCA modifica tipo_disponibilidad, stock_propio ni ofertas relámpago.
    if (idsActivar.length > 0) {
      const { error } = await sb.from("sabores").update({ disponible_proveedor: true }).in("id", idsActivar);
      if (error) throw error;
    }

    if (idsApagar.length > 0) {
      const { error } = await sb.from("sabores").update({ disponible_proveedor: false }).in("id", idsApagar);
      if (error) throw error;
    }

    for (const p of preciosActualizar) {
      const { error } = await sb.from("productos").update({ costo_usd: p.costo_usd }).eq("id", p.id);
      if (error) throw error;
    }

    await cargarProductosAdmin();
    el.pdfPreview.hidden = true;
    el.pdfFileInput.value = "";
    adminState.pdfAnalisis = null;
    toast(`¡Listo! +${idsActivar.length} activados, −${idsApagar.length} apagados en proveedor`);
  } catch (err) {
    toast("Error aplicando cambios: " + err.message);
  } finally {
    el.applyPdfBtn.disabled = false;
    el.applyPdfBtn.textContent = "Aplicar cambios en Supabase";
  }
}

el.optDisableMissing.addEventListener("change", renderPreviewPDF);
el.optDisableMissingModels.addEventListener("change", renderPreviewPDF);
el.pdfFileInput.addEventListener("change", (e) => {
  if (e.target.files[0]) analizarPDFProveedor(e.target.files[0]);
});
el.pdfDropzone.addEventListener("dragover", (e) => {
  e.preventDefault();
  el.pdfDropzone.classList.add("is-dragover");
});
el.pdfDropzone.addEventListener("dragleave", () => {
  el.pdfDropzone.classList.remove("is-dragover");
});
el.pdfDropzone.addEventListener("drop", (e) => {
  e.preventDefault();
  el.pdfDropzone.classList.remove("is-dragover");
  const file = e.dataTransfer.files[0];
  if (file) analizarPDFProveedor(file);
});
el.cancelPdfBtn.addEventListener("click", () => {
  el.pdfPreview.hidden = true;
  el.pdfErrorBox.hidden = true;
  el.pdfFileInput.value = "";
  adminState.pdfAnalisis = null;
});
el.applyPdfBtn.addEventListener("click", aplicarCambiosPDF);

// =========================================================
// TAB 5: CREAR NUEVO PRODUCTO (VAPES / CARGADORES / AIRPODS)
// =========================================================
function adaptarFormularioNuevoProducto() {
  const cat = el.npCategoria.value;
  if (cat === "vapes") {
    el.npPuffsGroup.hidden = false;
    el.npSaboresLabel.textContent = "Sabores iniciales (uno por línea) *";
    el.npSabores.placeholder = "Watermelon Ice\nStrawberry Kiwi\nMiami Mint";
    if (el.npSabores.value.includes("Cable: USB-C") || el.npSabores.value.trim() === "Estándar (USB-C)") {
      el.npSabores.value = "";
    }
  } else if (cat === "cargadores") {
    el.npPuffsGroup.hidden = true;
    el.npPuffs.value = 0;
    el.npSaboresLabel.textContent = "Combinaciones Cable + Base (pre-cargadas automáticamente) *";
    const combos = [];
    for (const c of CHARGER_CABLES) {
      for (const pl of CHARGER_PLUGS) {
        combos.push(buildChargerVariantName(c, pl));
      }
    }
    el.npSabores.value = combos.join("\n");
  } else {
    el.npPuffsGroup.hidden = true;
    el.npPuffs.value = 0;
    el.npSaboresLabel.textContent = "Ediciones / Variantes (uno por línea) *";
    el.npSabores.placeholder = "Estándar (USB-C)";
    if (!el.npSabores.value.trim() || el.npSabores.value.includes("Cable: USB-C")) {
      el.npSabores.value = "Estándar (USB-C)";
    }
  }
}

el.npCategoria.addEventListener("change", adaptarFormularioNuevoProducto);

el.newProductForm.addEventListener("submit", async (e) => {
  e.preventDefault();
  if (!sb) return;

  const categoria = el.npCategoria.value;
  const tipoDisponibilidad = el.npTipoDisponibilidad.value || "a_pedido";
  const nombre = document.getElementById("npNombre").value.trim();
  const marca = document.getElementById("npMarca").value.trim();
  const puffs = categoria === "vapes" ? Number(el.npPuffs.value || 0) : 0;
  const costoUSD = Number(document.getElementById("npCosto").value || 0);
  const precioArsRaw = Number(document.getElementById("npPrecioArs").value || 0);
  const precioArsFijo = precioArsRaw > 0 ? Math.round(precioArsRaw) : null;

  if (costoUSD <= 0 && !precioArsFijo) {
    toast("Ingresá un Costo USD o un Precio fijo en $ ARS");
    return;
  }

  const id = slugify(nombre);
  const imagen = document.getElementById("npImagen").value.trim() || `img/productos/${id}.png`;
  const tag = document.getElementById("npTag").value.trim() || null;
  const nota = document.getElementById("npNota").value.trim() || null;
  const esNuevo = document.getElementById("npEsNuevo").checked;
  const saboresLineas = el.npSabores.value
    .split("\n")
    .map((l) => l.trim())
    .filter(Boolean);

  if (!id || saboresLineas.length === 0) {
    toast("Completá el nombre y al menos una variante/sabor");
    return;
  }

  el.npSubmitBtn.disabled = true;
  el.npSubmitBtn.textContent = "Guardando...";

  try {
    const { error: errProd } = await sb.from("productos").insert({
      id,
      nombre,
      marca,
      categoria,
      tipo_disponibilidad: tipoDisponibilidad,
      puffs,
      costo_usd: costoUSD,
      precio_ars_fijo: precioArsFijo,
      oferta_relampago_activa: false,
      precio_oferta_ars: null,
      imagen,
      tag,
      nota,
      es_nuevo: esNuevo,
      activo: true,
      orden: adminState.productos.length + 1
    });
    if (errProd) throw errProd;

    const filasSabores = [...new Set(saboresLineas)].map((s) => ({
      producto_id: id,
      nombre: s,
      stock_propio: 0,
      disponible_proveedor: true
    }));

    const { error: errSab } = await sb.from("sabores").insert(filasSabores);
    if (errSab) throw errSab;

    el.newProductForm.reset();
    adaptarFormularioNuevoProducto();
    await cargarProductosAdmin();
    toast(`Producto "${nombre}" guardado con ${filasSabores.length} variante(s)`);
  } catch (err) {
    toast("Error guardando producto: " + err.message);
  } finally {
    el.npSubmitBtn.disabled = false;
    el.npSubmitBtn.textContent = "Guardar producto en Supabase";
  }
});

// Navegación de pestañas
document.querySelectorAll(".tab").forEach((tabBtn) => {
  tabBtn.addEventListener("click", () => {
    const target = tabBtn.dataset.tab;
    document.querySelectorAll(".tab").forEach((b) => b.classList.toggle("is-active", b === tabBtn));
    document.querySelectorAll(".tab-panel").forEach((panel) => {
      panel.hidden = panel.id !== `tab-${target}`;
    });
  });
});

actualizarLabelValorDescuento();
adaptarFormularioNuevoProducto();
verificarSesion();
