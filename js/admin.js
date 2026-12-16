if (typeof pdfjsLib !== "undefined") {
  pdfjsLib.GlobalWorkerOptions.workerSrc =
    "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js";
}

const sb = getSupabaseClient();

const adminState = {
  productos: [],
  pedidos: [],
  filtroEstadoPedido: "pendiente",
  dolarCripto: STORE_CONFIG.dolarFallback,
  busqueda: "",
  marca: "all",
  abiertos: new Set(),
  pdfAnalisis: null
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
  orderStatusFilters: document.getElementById("orderStatusFilters"),
  refreshOrdersBtn: document.getElementById("refreshOrdersBtn"),
  ordersList: document.getElementById("ordersList"),
  adminSearch: document.getElementById("adminSearch"),
  adminBrandFilter: document.getElementById("adminBrandFilter"),
  refreshBtn: document.getElementById("refreshBtn"),
  adminProductList: document.getElementById("adminProductList"),
  pdfDropzone: document.getElementById("pdfDropzone"),
  pdfFileInput: document.getElementById("pdfFileInput"),
  pdfProgress: document.getElementById("pdfProgress"),
  pdfPreview: document.getElementById("pdfPreview"),
  pdfSummaryText: document.getElementById("pdfSummaryText"),
  pdfDiffList: document.getElementById("pdfDiffList"),
  optDisableMissing: document.getElementById("optDisableMissing"),
  optUpdatePrices: document.getElementById("optUpdatePrices"),
  cancelPdfBtn: document.getElementById("cancelPdfBtn"),
  applyPdfBtn: document.getElementById("applyPdfBtn"),
  newProductForm: document.getElementById("newProductForm"),
  npSubmitBtn: document.getElementById("npSubmitBtn"),
  toast: document.getElementById("adminToast")
};

let toastTimer;
function toast(msg) {
  el.toast.textContent = msg;
  el.toast.classList.add("is-visible");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.toast.classList.remove("is-visible"), 3000);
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

function calcularPrecioPublico(costoUSD) {
  const bruto = Number(costoUSD) * adminState.dolarCripto * (1 + STORE_CONFIG.margenGanancia);
  const paso = STORE_CONFIG.redondeo || 1;
  return Math.ceil(bruto / paso) * paso;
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

function normalizarSaborParaMatch(str) {
  return normalizarTexto(str)
    .replace(/\bbuble\b/g, "bubble")
    .replace(/\bbublegum\b/g, "bubblegum")
    .replace(/\bbubalo\b/g, "bubaloo")
    .replace(/\bstawberry\b/g, "strawberry")
    .replace(/\bwatermelonj\b/g, "watermelon")
    .replace(/\bslushjy\b/g, "slushy")
    .replace(/\bhuls\b/g, "hulls")
    .replace(/\bhawai\b/g, "hawaii")
    .replace(/\s*\/\s*/g, " / ");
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
  await Promise.all([cargarProductosAdmin(), cargarPedidosAdmin()]);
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
// KPIS GLOBALES
// =========================================================
function renderKPIs() {
  let stock = 0;
  let pedido = 0;

  for (const p of adminState.productos) {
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
          Todavía no ejecutaste <code>supabase_pedidos.sql</code> en el SQL Editor de Supabase.<br />
          Corré ese script y tocá "Actualizar pedidos".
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

          return `
            <div class="order-item">
              <div class="order-item__left">
                <span class="order-item__qty">${it.cantidad}x</span>
                <span><strong>${escapeHTML(it.producto_nombre)}</strong> — ${escapeHTML(it.sabor_nombre)}</span>
                ${pillTipo}
                ${stockHint}
              </div>
              <span class="order-item__sub">${formatARS(it.subtotal_ars)}</span>
            </div>
          `;
        })
        .join("");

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
              </div>
              <div class="order-card__date">Recibido: ${formatFecha(order.created_at)}</div>
            </div>
            <div class="order-card__total">${formatARS(order.total_ars)}</div>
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
  // Confirmar venta y descontar stock vía RPC atómica
  const confirmBtn = e.target.closest("[data-confirm-order]");
  if (confirmBtn) {
    const orderId = Number(confirmBtn.dataset.confirmOrder);
    if (!confirm(`¿Confirmar la venta del Pedido #${orderId} y descontar las unidades de tu stock propio?`)) {
      return;
    }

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
    const desc = data?.unidades_descontadas ?? 0;
    const aped = data?.unidades_a_pedido_o_sin_stock ?? 0;
    toast(
      aped > 0
        ? `Pedido #${orderId} confirmado · Descontadas: ${desc} (${aped} eran a pedido)`
        : `Pedido #${orderId} confirmado · Se descontaron ${desc} unidad(es)`
    );
    return;
  }

  // Cancelar pedido (no toca stock)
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

  // Eliminar del historial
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
// TAB 2: STOCK Y SABORES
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

  adminState.productos = (data || []).map((p) => ({
    ...p,
    sabores: (p.sabores || []).sort((a, b) => a.nombre.localeCompare(b.nombre, "es"))
  }));

  poblarFiltroMarcas();
  renderKPIs();
  renderListaProductos();
}

function poblarFiltroMarcas() {
  const marcas = [...new Set(adminState.productos.map((p) => p.marca))];
  const actual = adminState.marca;
  el.adminBrandFilter.innerHTML =
    `<option value="all">Todas las marcas</option>` +
    marcas.map((m) => `<option value="${m}" ${m === actual ? "selected" : ""}>${m}</option>`).join("");
}

function pillEstadoHTML(s) {
  if (s.stock_propio > 0) return `<span class="pill pill--stock">En stock (${s.stock_propio})</span>`;
  if (s.disponible_proveedor) return `<span class="pill pill--pedido">A pedido</span>`;
  return `<span class="pill pill--agotado">Sin stock</span>`;
}

function renderListaProductos() {
  const q = normalizarTexto(adminState.busqueda);

  const filtrados = adminState.productos.filter((p) => {
    if (adminState.marca !== "all" && p.marca !== adminState.marca) return false;
    if (!q) return true;
    return (
      normalizarTexto(p.nombre).includes(q) ||
      normalizarTexto(p.marca).includes(q) ||
      p.sabores.some((s) => normalizarTexto(s.nombre).includes(q))
    );
  });

  if (filtrados.length === 0) {
    el.adminProductList.innerHTML = `<p class="muted">No hay modelos que coincidan con la búsqueda.</p>`;
    return;
  }

  el.adminProductList.innerHTML = filtrados
    .map((p) => {
      const abierto = adminState.abiertos.has(p.id) || q.length > 0;
      const enStock = p.sabores.filter((s) => s.stock_propio > 0).length;
      const enProv = p.sabores.filter((s) => s.disponible_proveedor).length;
      const precioARS = formatARS(calcularPrecioPublico(p.costo_usd));

      const filasSabores = p.sabores
        .map((s) => {
          return `
            <div class="flavor-row" data-sabor-id="${s.id}" data-prod-id="${p.id}">
              <div class="flavor-row__info">
                <span class="flavor-row__name">${escapeHTML(s.nombre)}</span>
                ${pillEstadoHTML(s)}
              </div>

              <div class="stepper" title="Tu stock propio en mano">
                <button type="button" data-stock-delta="-1" aria-label="Restar stock">−</button>
                <span>${s.stock_propio}</span>
                <button type="button" data-stock-delta="1" aria-label="Sumar stock">+</button>
              </div>

              <label class="switch-wrap" title="¿Disponible hoy en la lista del proveedor?">
                <input type="checkbox" data-toggle-prov ${s.disponible_proveedor ? "checked" : ""} />
                <span>Proveedor</span>
              </label>

              <button type="button" class="del-btn" data-del-sabor title="Eliminar sabor">&times;</button>
            </div>
          `;
        })
        .join("");

      return `
        <article class="model-card" data-model-id="${p.id}">
          <div class="model-card__head" data-toggle-model="${p.id}">
            <div class="model-card__title-wrap">
              <img src="${p.imagen || ""}" alt="" class="model-card__thumb" onerror="this.style.visibility='hidden'" />
              <div>
                <div class="model-card__name">${escapeHTML(p.nombre)} ${p.activo ? "" : "(OCULTO)"}</div>
                <div class="model-card__meta">
                  ${escapeHTML(p.marca)} · ${p.puffs / 1000}K · Público: <strong>${precioARS}</strong> · Stock propio: ${enStock} · Proveedor: ${enProv}/${p.sabores.length}
                </div>
              </div>
            </div>

            <div class="model-card__controls" onclick="event.stopPropagation()">
              <div class="price-editor">
                <span>USD</span>
                <input type="number" step="0.01" min="0" value="${Number(p.costo_usd).toFixed(2)}" data-cost-input="${p.id}" />
                <button type="button" class="btn btn--ghost btn--sm" data-save-cost="${p.id}">Guardar</button>
              </div>
              <button type="button" class="btn btn--ghost btn--sm" data-toggle-model="${p.id}">
                ${abierto ? "▲ Ocultar" : "▼ Sabores"}
              </button>
            </div>
          </div>

          <div class="model-card__body" ${abierto ? "" : "hidden"}>
            <div class="model-quick-bar">
              <div class="add-flavor-row">
                <input type="text" class="input" placeholder="Agregar nuevo sabor a ${escapeHTML(p.nombre)}..." data-new-flavor-input="${p.id}" />
                <button type="button" class="btn btn--primary btn--sm" data-add-flavor="${p.id}">+ Agregar</button>
              </div>
              <div style="display:flex; gap:6px; flex-wrap:wrap;">
                <button type="button" class="btn btn--ghost btn--sm" data-bulk-prov="${p.id}" data-val="true">Todos prov. ON</button>
                <button type="button" class="btn btn--ghost btn--sm" data-bulk-prov="${p.id}" data-val="false">Todos prov. OFF</button>
                <button type="button" class="btn btn--ghost btn--sm" data-toggle-active="${p.id}">
                  ${p.activo ? "Ocultar modelo" : "Mostrar modelo"}
                </button>
              </div>
            </div>
            ${filasSabores || `<p class="muted">Sin sabores cargados todavía.</p>`}
          </div>
        </article>
      `;
    })
    .join("");
}

el.adminProductList.addEventListener("click", async (e) => {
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
    toast(nuevoEstado ? "Modelo visible en la tienda" : "Modelo ocultado de la tienda");
    renderKPIs();
    renderListaProductos();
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
    toast(`Sabor "${nombre}" agregado`);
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
    renderKPIs();
    renderListaProductos();
    renderPedidos();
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
    if (!confirm(`¿Eliminar el sabor "${sabor.nombre}" de ${prod.nombre}?`)) return;

    const { error } = await sb.from("sabores").delete().eq("id", saborId);
    if (error) return toast("Error eliminando: " + error.message);
    prod.sabores = prod.sabores.filter((s) => s.id !== saborId);
    toast("Sabor eliminado");
    renderKPIs();
    renderListaProductos();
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
el.adminBrandFilter.addEventListener("change", (e) => {
  adminState.marca = e.target.value;
  renderListaProductos();
});
el.refreshBtn.addEventListener("click", async () => {
  await cargarProductosAdmin();
  toast("Catálogo sincronizado");
});

// =========================================================
// TAB 3: IMPORTADOR DE PDF DEL PROVEEDOR
// =========================================================
const MODEL_ALIASES = {
  "elfbar-40k-sweet-king": ["sweet king"],
  "elfbar-50k": ["elfbar 50k"],
  "elfbar-40k-trio": ["40k trio"],
  "elfbar-45k": ["elfbar 45k"],
  "elfbar-eb-create-40k-pro": ["eb create", "40k pro"],
  "elfbar-15k": ["elfbar 15k", "bc15k"],
  "elfbar-te6000": ["te6000"],
  "elfbar-rabbeats-50k": ["rabbeats", "rc50000"],
  "elfbar-30k-te": ["30k te", "te30k"],
  "flavor-beast-ice-50k": ["flavor beast"],
  "ignite-v400-sweet": ["v400 sweet"],
  "ignite-v400-ice": ["v400 ice"],
  "ignite-v400-mix": ["v400 mix"],
  "ignite-v500": ["ignite v500", "v500"],
  "ignite-v300": ["ignite v300", "v300"],
  "dinner-galaxy-60k": ["dinner galaxy", "galaxy 60k"],
  "dinner-20k": ["dinner 20k", "dinner lady luma"],
  "luffbar-40k": ["luffbar"],
  "life-pod-40k": ["life pod 40000", "life pod 40k", "life pod"],
  "blacksheep-25k": ["blacksheep 25k", "black sheep 25k"],
  "blacksheep-15k": ["blacksheep 15k", "black sheep 15k"]
};

function identificarProductoEnPagina(textoNorm) {
  for (const prod of adminState.productos) {
    const aliases = MODEL_ALIASES[prod.id] || [];
    if (aliases.some((a) => textoNorm.includes(a))) return prod;
  }
  for (const prod of adminState.productos) {
    if (textoNorm.includes(normalizarTexto(prod.nombre))) return prod;
  }
  return null;
}

function extraerPrecio5Unidades(textoOriginal) {
  const match = textoOriginal.match(/5\s*unidades\s*=\s*\$?\s*(\d+(?:[.,]\d+)?)/i);
  if (!match) return null;
  const num = parseFloat(match[1].replace(",", "."));
  return isNaN(num) ? null : num;
}

async function extraerPaginasPDF(file) {
  const buffer = await file.arrayBuffer();
  const pdf = await pdfjsLib.getDocument({ data: buffer }).promise;
  const paginas = [];

  for (let i = 1; i <= pdf.numPages; i++) {
    const page = await pdf.getPage(i);
    const content = await page.getTextContent();
    const textoPlano = content.items
      .filter((it) => it.str && it.str.trim())
      .map((it) => it.str.trim())
      .join("\n");

    paginas.push({
      numero: i,
      texto: textoPlano,
      norm: normalizarSaborParaMatch(textoPlano)
    });
  }
  return paginas;
}

async function analizarPDFProveedor(file) {
  if (!file || file.type !== "application/pdf") {
    toast("Seleccioná un archivo PDF válido");
    return;
  }

  el.pdfPreview.hidden = true;
  el.pdfProgress.hidden = false;
  el.pdfProgress.textContent = `Leyendo "${file.name}"...`;

  try {
    const paginas = await extraerPaginasPDF(file);
    const encontradosPorProd = new Map();

    for (const pag of paginas) {
      if (pag.norm.includes("catalogo mayorista") && !pag.norm.includes("5 unidades")) continue;

      const prod = identificarProductoEnPagina(pag.norm);
      if (!prod) continue;

      const precio5 = extraerPrecio5Unidades(pag.texto);
      const saboresActivosHoy = new Set();

      for (const s of prod.sabores) {
        const claveSabor = normalizarSaborParaMatch(s.nombre);
        const sinBarra = claveSabor.replace(/\s*\/\s*/g, " ");
        const normSinBarra = pag.norm.replace(/\s*\/\s*/g, " ");
        if (pag.norm.includes(claveSabor) || normSinBarra.includes(sinBarra)) {
          saboresActivosHoy.add(s.id);
        }
      }

      encontradosPorProd.set(prod.id, {
        prod,
        pagina: pag.numero,
        precio5,
        saboresActivosHoy
      });
    }

    const cambiosPorModelo = [];
    let totalActivar = 0;
    let totalApagar = 0;
    let totalPreciosCambiados = 0;

    for (const prod of adminState.productos) {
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
          totalApagar++;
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
        activar,
        apagar,
        precioCambio
      });
    }

    adminState.pdfAnalisis = {
      nombreArchivo: file.name,
      totalPaginas: paginas.length,
      modelosReconocidos: encontradosPorProd.size,
      totalActivar,
      totalApagar,
      totalPreciosCambiados,
      cambiosPorModelo
    };

    renderPreviewPDF();
    el.pdfProgress.hidden = true;
    el.pdfPreview.hidden = false;
  } catch (err) {
    console.error(err);
    el.pdfProgress.textContent = "No se pudo leer el PDF: " + err.message;
  }
}

function renderPreviewPDF() {
  const info = adminState.pdfAnalisis;
  if (!info) return;

  el.pdfSummaryText.innerHTML =
    `Leídas <strong>${info.totalPaginas} páginas</strong> (${info.modelosReconocidos} modelos reconocidos). ` +
    `A activar en proveedor: <strong>+${info.totalActivar}</strong> · ` +
    `No vinieron hoy: <strong>-${info.totalApagar}</strong>` +
    (info.totalPreciosCambiados > 0
      ? ` · Precios USD distintos: <strong>${info.totalPreciosCambiados}</strong>`
      : "");

  const relevantes = info.cambiosPorModelo.filter(
    (c) => c.activar.length > 0 || c.apagar.length > 0 || c.precioCambio || !c.encontradoEnPDF
  );

  if (relevantes.length === 0) {
    el.pdfDiffList.innerHTML = `<div class="diff-card">¡Tu base de datos ya está 100% igual a este PDF! No hay cambios pendientes.</div>`;
    return;
  }

  el.pdfDiffList.innerHTML = relevantes
    .map((c) => {
      const tagsActivar = c.activar.map((s) => `<span class="diff-tag diff-tag--on">+ ${escapeHTML(s.nombre)}</span>`).join("");
      const tagsApagar = c.apagar.map((s) => `<span class="diff-tag diff-tag--off">− ${escapeHTML(s.nombre)}</span>`).join("");
      const badgePrecio = c.precioCambio
        ? `<span class="diff-tag diff-tag--new">USD ${c.precioCambio.anterior.toFixed(2)} → ${c.precioCambio.nuevo.toFixed(2)}</span>`
        : "";
      const estadoPag = c.encontradoEnPDF
        ? `<span class="muted">Pág. ${c.pagina}</span>`
        : `<span class="diff-tag diff-tag--off">Modelo ausente en el PDF</span>`;

      return `
        <div class="diff-card">
          <div class="diff-card__head">
            <strong>${escapeHTML(c.prod.nombre)}</strong>
            <div style="display:flex; gap:6px; align-items:center;">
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
  if (!info || !sb) return;

  const apagarFaltantes = el.optDisableMissing.checked;
  const actualizarPrecios = el.optUpdatePrices.checked;

  el.applyPdfBtn.disabled = true;
  el.applyPdfBtn.textContent = "Guardando en Supabase...";

  try {
    const idsActivar = [];
    const idsApagar = [];
    const preciosActualizar = [];

    for (const c of info.cambiosPorModelo) {
      c.activar.forEach((s) => idsActivar.push(s.id));
      if (apagarFaltantes) c.apagar.forEach((s) => idsApagar.push(s.id));
      if (actualizarPrecios && c.precioCambio) {
        preciosActualizar.push({ id: c.prod.id, costo_usd: c.precioCambio.nuevo });
      }
    }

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
    toast(`¡Listo! +${idsActivar.length} activados, -${idsApagar.length} apagados`);
  } catch (err) {
    toast("Error aplicando cambios: " + err.message);
  } finally {
    el.applyPdfBtn.disabled = false;
    el.applyPdfBtn.textContent = "Aplicar cambios en Supabase";
  }
}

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
  el.pdfFileInput.value = "";
  adminState.pdfAnalisis = null;
});
el.applyPdfBtn.addEventListener("click", aplicarCambiosPDF);

// =========================================================
// TAB 4: CREAR NUEVO MODELO
// =========================================================
el.newProductForm.addEventListener("submit", async (e) => {
  e.preventDefault();
  if (!sb) return;

  const nombre = document.getElementById("npNombre").value.trim();
  const marca = document.getElementById("npMarca").value.trim();
  const puffs = Number(document.getElementById("npPuffs").value);
  const costoUSD = Number(document.getElementById("npCosto").value);
  const id = slugify(nombre);
  const imagen = document.getElementById("npImagen").value.trim() || `img/productos/${id}.png`;
  const tag = document.getElementById("npTag").value.trim() || null;
  const nota = document.getElementById("npNota").value.trim() || null;
  const esNuevo = document.getElementById("npEsNuevo").checked;
  const saboresLineas = document
    .getElementById("npSabores")
    .value.split("\n")
    .map((l) => l.trim())
    .filter(Boolean);

  if (!id || saboresLineas.length === 0) {
    toast("Completá el nombre y al menos un sabor");
    return;
  }

  el.npSubmitBtn.disabled = true;
  el.npSubmitBtn.textContent = "Guardando...";

  try {
    const { error: errProd } = await sb.from("productos").insert({
      id,
      nombre,
      marca,
      puffs,
      costo_usd: costoUSD,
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
    await cargarProductosAdmin();
    toast(`Modelo "${nombre}" guardado con ${filasSabores.length} sabores`);
  } catch (err) {
    toast("Error guardando modelo: " + err.message);
  } finally {
    el.npSubmitBtn.disabled = false;
    el.npSubmitBtn.textContent = "Guardar modelo en Supabase";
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

verificarSesion();
