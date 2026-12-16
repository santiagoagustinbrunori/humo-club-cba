const state = {
  productos: [],
  origenDatos: "local",
  dolarCripto: STORE_CONFIG.dolarFallback,
  marcaActiva: "all",
  disponibilidadActiva: "all",
  perfilActivo: "all",
  busqueda: "",
  orden: "default",
  carrito: cargarCarritoGuardado(),
  enviandoPedido: false,
  quiz: {
    sabor: "frutal",
    duracion: "medio",
    presupuesto: "calidad-precio"
  }
};

const els = {
  productGrid: document.getElementById("productGrid"),
  resultsCount: document.getElementById("resultsCount"),
  resetFiltersBtn: document.getElementById("resetFiltersBtn"),
  rateStatus: document.getElementById("rateStatus"),
  statModels: document.getElementById("statModels"),
  statFlavors: document.getElementById("statFlavors"),
  searchInput: document.getElementById("searchInput"),
  clearSearchBtn: document.getElementById("clearSearchBtn"),
  brandFilters: document.getElementById("brandFilters"),
  availabilityFilters: document.getElementById("availabilityFilters"),
  profileFilters: document.getElementById("profileFilters"),
  sortSelect: document.getElementById("sortSelect"),
  cartBadge: document.getElementById("cartBadge"),
  openCartBtn: document.getElementById("openCartBtn"),
  closeCartBtn: document.getElementById("closeCartBtn"),
  cartOverlay: document.getElementById("cartOverlay"),
  cartDrawer: document.getElementById("cartDrawer"),
  cartItems: document.getElementById("cartItems"),
  cartTotal: document.getElementById("cartTotal"),
  sendWhatsAppBtn: document.getElementById("sendWhatsAppBtn"),
  clearCartBtn: document.getElementById("clearCartBtn"),
  customerName: document.getElementById("customerName"),
  deliveryMethod: document.getElementById("deliveryMethod"),
  paymentMethod: document.getElementById("paymentMethod"),
  customerAddress: document.getElementById("customerAddress"),
  toast: document.getElementById("toast"),
  productModalOverlay: document.getElementById("productModalOverlay"),
  productModal: document.getElementById("productModal"),
  productModalBody: document.getElementById("productModalBody"),
  closeProductModal: document.getElementById("closeProductModal"),
  quizModalOverlay: document.getElementById("quizModalOverlay"),
  quizModal: document.getElementById("quizModal"),
  closeQuizModal: document.getElementById("closeQuizModal"),
  quizFormView: document.getElementById("quizFormView"),
  quizResultsView: document.getElementById("quizResultsView"),
  quizCards: document.getElementById("quizCards"),
  runQuizBtn: document.getElementById("runQuizBtn"),
  retryQuizBtn: document.getElementById("retryQuizBtn"),
  openQuizNav: document.getElementById("openQuizNav"),
  openQuizHero: document.getElementById("openQuizHero"),
  openQuizBand: document.getElementById("openQuizBand"),
  surpriseBtn: document.getElementById("surpriseBtn"),
  faqList: document.getElementById("faqList"),
  contactForm: document.getElementById("contactForm"),
  contactWaLink: document.getElementById("contactWaLink"),
  contactPhoneText: document.getElementById("contactPhoneText"),
  contactIgLink: document.getElementById("contactIgLink"),
  contactIgText: document.getElementById("contactIgText"),
  contactZoneText: document.getElementById("contactZoneText"),
  contactHoursText: document.getElementById("contactHoursText"),
  waFloatBtn: document.getElementById("waFloatBtn")
};

function formatARS(valor) {
  return "$" + Math.round(valor).toLocaleString("es-AR");
}

function formatPuffs(puffs) {
  return puffs >= 1000 ? `${puffs / 1000}K PUFFS` : `${puffs} PUFFS`;
}

function calcularPrecioPublico(costoUSD) {
  const bruto = costoUSD * state.dolarCripto * (1 + STORE_CONFIG.margenGanancia);
  const paso = STORE_CONFIG.redondeo || 1;
  return Math.ceil(bruto / paso) * paso;
}

function saborEsPedible(sabor) {
  if (sabor.estado === "stock") return true;
  if (sabor.estado === "pedido") return STORE_CONFIG.permitirAgregarAPedido !== false;
  return false;
}

function saborEstaDisponible(sabor) {
  return sabor.estado === "stock" || sabor.estado === "pedido";
}

function coincidePerfilSabor(nombreSabor, perfil) {
  if (perfil === "all") return true;
  const s = nombreSabor.toLowerCase();
  if (perfil === "ice") return /(ice|icy|mint|menthol|frost|cool|clear|hulls)/.test(s);
  if (perfil === "berries") return /(grape|berry|berries|razz|blueberry|blackberry|acai|cherry)/.test(s);
  if (perfil === "dulce") return /(bubble|bubaloo|cola|soda|drink|monster|lemon heads|dust|love 66|slushy|punch|lemonade|meta moon|americano)/.test(s);
  if (perfil === "frutal") return /(watermelon|strawberry|mango|peach|pineapple|kiwi|apple|banana|melon|passion|guava|coconut|orange|lemon|lime|dragon|tropical|baja)/.test(s);
  return true;
}

async function fetchConTimeout(url, ms = 5000) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), ms);
  try {
    return await fetch(url, { signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
}

async function obtenerDolarCripto() {
  for (const api of STORE_CONFIG.dolarApis) {
    try {
      const response = await fetchConTimeout(api.url, 5000);
      if (!response.ok) continue;
      const data = await response.json();
      const cotizacion = api.parse(data);
      if (cotizacion && cotizacion > 0) {
        state.dolarCripto = cotizacion;
        actualizarStatusHero(true);
        return;
      }
    } catch (err) {
      console.warn("No se pudo consultar API de dólar:", api.url, err);
    }
  }
  actualizarStatusHero(false);
}

function actualizarStatusHero(dolarEnVivo) {
  const sufijoStock = state.origenDatos === "supabase" ? "Stock en vivo" : "Catálogo vigente";
  els.rateStatus.textContent = dolarEnVivo
    ? `Precios actualizados hoy · ${sufijoStock}`
    : `${sufijoStock} · Córdoba`;
}

function cargarCarritoGuardado() {
  try {
    return JSON.parse(localStorage.getItem("humoclub_cart")) || [];
  } catch {
    return [];
  }
}

function guardarCarrito() {
  try {
    localStorage.setItem("humoclub_cart", JSON.stringify(state.carrito));
  } catch {
    // ignorar en entornos restringidos
  }
}

let toastTimer;
function mostrarToast(mensaje) {
  els.toast.textContent = mensaje;
  els.toast.classList.add("is-visible");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => els.toast.classList.remove("is-visible"), 2600);
}

function renderBrandFilters() {
  const marcas = ["all", ...new Set(state.productos.map((p) => p.marca))];
  els.brandFilters.innerHTML = marcas
    .map((m) => {
      const label = m === "all" ? "Todas" : m;
      const active = state.marcaActiva === m ? "is-active" : "";
      return `<button type="button" class="filter-chip ${active}" data-brand="${m}">${label}</button>`;
    })
    .join("");
}

function renderStats() {
  const saboresActivos = state.productos.reduce(
    (acc, p) => acc + p.sabores.filter(saborEstaDisponible).length,
    0
  );
  els.statModels.textContent = state.productos.length;
  els.statFlavors.textContent = saboresActivos;
}

function resumenEstadoModelo(prod) {
  const enStock = prod.sabores.filter((s) => s.estado === "stock").length;
  const aPedido = prod.sabores.filter((s) => s.estado === "pedido").length;
  if (enStock > 0) {
    return { clase: "stock-pill--stock", texto: `● ${enStock} en stock` };
  }
  if (aPedido > 0) {
    return { clase: "stock-pill--pedido", texto: "○ A pedido hoy" };
  }
  return { clase: "stock-pill--agotado", texto: "Sin stock hoy" };
}

function textoOpcionSabor(s) {
  if (s.estado === "stock") {
    return s.stockPropio === 1
      ? `● ${s.nombre} (Último en stock)`
      : `● ${s.nombre} (En stock)`;
  }
  if (s.estado === "pedido") {
    return `○ ${s.nombre} (A pedido)`;
  }
  return `× ${s.nombre} (Sin stock)`;
}

function renderProductos() {
  const termino = state.busqueda.trim().toLowerCase();
  const hayFiltros =
    state.marcaActiva !== "all" ||
    state.disponibilidadActiva !== "all" ||
    state.perfilActivo !== "all" ||
    termino.length > 0;
  els.resetFiltersBtn.hidden = !hayFiltros;

  let lista = state.productos.filter((prod) => {
    const coincideMarca = state.marcaActiva === "all" || prod.marca === state.marcaActiva;
    if (!coincideMarca) return false;

    if (state.disponibilidadActiva === "stock") {
      if (!prod.sabores.some((s) => s.estado === "stock")) return false;
    } else if (state.disponibilidadActiva === "pedido") {
      if (!prod.sabores.some((s) => s.estado === "pedido")) return false;
    }

    const coincidePerfil =
      state.perfilActivo === "all" ||
      prod.sabores.some((s) => saborEstaDisponible(s) && coincidePerfilSabor(s.nombre, state.perfilActivo));
    if (!coincidePerfil) return false;

    if (!termino) return true;
    const coincideNombre = prod.nombre.toLowerCase().includes(termino);
    const coincideMarcaTxt = prod.marca.toLowerCase().includes(termino);
    const coincideSabor = prod.sabores.some((s) => s.nombre.toLowerCase().includes(termino));
    return coincideNombre || coincideMarcaTxt || coincideSabor;
  });

  if (state.orden === "stock-first") {
    lista.sort((a, b) => {
      const aStock = a.sabores.filter((s) => s.estado === "stock").length;
      const bStock = b.sabores.filter((s) => s.estado === "stock").length;
      return bStock - aStock;
    });
  } else if (state.orden === "new-first") {
    lista.sort((a, b) => Number(Boolean(b.esNuevo)) - Number(Boolean(a.esNuevo)));
  } else if (state.orden === "price-asc") {
    lista.sort((a, b) => a.costoUSD - b.costoUSD);
  } else if (state.orden === "price-desc") {
    lista.sort((a, b) => b.costoUSD - a.costoUSD);
  } else if (state.orden === "puffs-desc") {
    lista.sort((a, b) => b.puffs - a.puffs);
  }

  els.resultsCount.textContent = `${lista.length} ${lista.length === 1 ? "modelo disponible" : "modelos disponibles"}`;

  if (lista.length === 0) {
    els.productGrid.innerHTML = `
      <div class="empty-state">
        <p>No encontramos ningún vape con esos filtros. Probá limpiar la búsqueda o cambiar de disponibilidad.</p>
      </div>
    `;
    return;
  }

  els.productGrid.innerHTML = lista
    .map((prod) => {
      const precio = calcularPrecioPublico(prod.costoUSD);
      const pedibles = prod.sabores.filter(saborEsPedible);
      const sinDisponibilidad = pedibles.length === 0;
      const estadoModelo = resumenEstadoModelo(prod);

      const saboresOrdenados = [...prod.sabores].sort((a, b) => {
        if (state.disponibilidadActiva === "stock") {
          const d = Number(b.estado === "stock") - Number(a.estado === "stock");
          if (d !== 0) return d;
        }
        if (state.perfilActivo !== "all") {
          const pDiff =
            Number(coincidePerfilSabor(b.nombre, state.perfilActivo)) -
            Number(coincidePerfilSabor(a.nombre, state.perfilActivo));
          if (pDiff !== 0) return pDiff;
        }
        const peso = { stock: 0, pedido: 1, agotado: 2 };
        return peso[a.estado] - peso[b.estado];
      });

      const optionsHTML = saboresOrdenados
        .map((s) => {
          const disabled = !saborEsPedible(s) ? "disabled" : "";
          return `<option value="${s.nombre}" ${disabled}>${textoOpcionSabor(s)}</option>`;
        })
        .join("");

      const badgeDer = prod.tag
        ? `<span class="badge badge--promo">${prod.tag}</span>`
        : prod.esNuevo
        ? `<span class="badge badge--new">NUEVO</span>`
        : "";

      return `
        <article class="product-card" data-id="${prod.id}">
          <div class="product-card__media" data-quickview-id="${prod.id}">
            <div class="product-card__badges">
              <span class="badge">${formatPuffs(prod.puffs)}</span>
              ${badgeDer}
            </div>
            <img
              src="${prod.imagen}"
              alt="${prod.nombre}"
              class="product-card__img"
              loading="lazy"
              onerror="this.style.display='none'; this.nextElementSibling.style.display='flex';"
            />
            <div class="product-card__placeholder" style="display:none;">
              <span>${prod.marca.toUpperCase()}</span>
              <strong>${prod.nombre}</strong>
              <span>${formatPuffs(prod.puffs)}</span>
            </div>
            <span class="product-card__quickhint">Ver sabores</span>
          </div>

          <div class="product-card__body">
            <div>
              <p class="product-card__brand">${prod.marca}</p>
              <h3 class="product-card__title">${prod.nombre}</h3>
            </div>

            ${prod.nota ? `<p class="product-card__note">${prod.nota}</p>` : ""}

            <div class="product-card__price-row">
              <p class="product-card__price">${formatARS(precio)}</p>
              <span class="stock-pill ${estadoModelo.clase}">${estadoModelo.texto}</span>
            </div>

            <div class="flavor-group">
              <label class="flavor-group__label" for="flavor-${prod.id}">
                <span>Sabor</span>
                <span>${pedibles.length} ${pedibles.length === 1 ? "disponible" : "disponibles"}</span>
              </label>
              <select id="flavor-${prod.id}" class="flavor-select" ${sinDisponibilidad ? "disabled" : ""}>
                ${optionsHTML}
              </select>
            </div>

            <div class="card-actions">
              <button type="button" class="btn-add" data-add-id="${prod.id}" ${sinDisponibilidad ? "disabled" : ""}>
                ${sinDisponibilidad ? "Sin stock hoy" : "Agregar"}
              </button>
              <button type="button" class="btn-eye" data-quickview-id="${prod.id}" aria-label="Vista rápida de ${prod.nombre}" title="Ver detalle y sabores">
                <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                  <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"></path>
                  <circle cx="12" cy="12" r="3"></circle>
                </svg>
              </button>
            </div>
          </div>
        </article>
      `;
    })
    .join("");
}

function abrirVistaRapida(productId, saborPreseleccionado = null, esSorpresa = false) {
  const prod = state.productos.find((p) => p.id === productId);
  if (!prod) return;

  const precio = calcularPrecioPublico(prod.costoUSD);
  const pedibles = prod.sabores.filter(saborEsPedible);
  let saborElegido = saborPreseleccionado || (pedibles[0] ? pedibles[0].nombre : "");

  const chipsHTML = prod.sabores
    .map((s) => {
      const active = s.nombre === saborElegido ? "is-selected" : "";
      const disabled = !saborEsPedible(s) ? "disabled" : "";
      const extra =
        s.estado === "stock"
          ? s.stockPropio === 1 ? " · Último" : " · Stock"
          : s.estado === "pedido"
          ? " · A pedido"
          : "";
      return `
        <button type="button" class="qv-chip ${active}" data-qv-flavor="${s.nombre}" ${disabled}>
          <span class="qv-chip__dot qv-chip__dot--${s.estado}"></span>
          <span>${s.nombre}${extra}</span>
        </button>
      `;
    })
    .join("");

  els.productModalBody.innerHTML = `
    <div class="qv-grid">
      <div class="qv-media">
        <img src="${prod.imagen}" alt="${prod.nombre}" onerror="this.style.display='none'; this.nextElementSibling.style.display='flex';" />
        <div class="product-card__placeholder" style="display:none;">
          <span>${prod.marca.toUpperCase()}</span>
          <strong>${prod.nombre}</strong>
          <span>${formatPuffs(prod.puffs)}</span>
        </div>
      </div>

      <div class="qv-info">
        ${esSorpresa ? `<span class="qv-surprise-tag">🎲 ELECCIÓN ALEATORIA PARA VOS</span>` : ""}
        <div>
          <p class="product-card__brand">${prod.marca} · ${formatPuffs(prod.puffs)}</p>
          <h2 class="qv-title">${prod.nombre}</h2>
        </div>
        <p class="qv-price">${formatARS(precio)}</p>
        ${prod.nota ? `<p class="product-card__note">${prod.nota}</p>` : ""}

        <div>
          <p class="filter-block__label" style="margin-bottom:8px;">Elegí tu sabor (${pedibles.length} disponibles)</p>
          <div class="qv-flavors" id="qvFlavors">${chipsHTML}</div>
        </div>

        <button type="button" class="btn-primary btn-full" id="qvAddBtn" ${pedibles.length === 0 ? "disabled" : ""}>
          ${pedibles.length === 0 ? "Sin stock hoy" : "Agregar al pedido"}
        </button>
      </div>
    </div>
  `;

  const qvFlavors = document.getElementById("qvFlavors");
  qvFlavors.addEventListener("click", (e) => {
    const chip = e.target.closest(".qv-chip");
    if (!chip || chip.disabled) return;
    qvFlavors.querySelectorAll(".qv-chip").forEach((c) => c.classList.remove("is-selected"));
    chip.classList.add("is-selected");
    saborElegido = chip.dataset.qvFlavor;
  });

  document.getElementById("qvAddBtn").addEventListener("click", () => {
    if (!saborElegido) return;
    agregarAlCarrito(prod.id, saborElegido);
    cerrarVistaRapida();
  });

  els.productModalOverlay.classList.add("is-open");
  els.productModal.setAttribute("aria-hidden", "false");
  document.body.style.overflow = "hidden";
}

function cerrarVistaRapida() {
  els.productModalOverlay.classList.remove("is-open");
  els.productModal.setAttribute("aria-hidden", "true");
  document.body.style.overflow = "";
}

function elegirSorpresa() {
  const disponibles = state.productos.filter((p) => p.sabores.some(saborEsPedible));
  if (disponibles.length === 0) {
    mostrarToast("No hay sabores disponibles en este momento");
    return;
  }
  const prod = disponibles[Math.floor(Math.random() * disponibles.length)];
  const saboresDisp = prod.sabores.filter(saborEsPedible);
  const sabor = saboresDisp[Math.floor(Math.random() * saboresDisp.length)].nombre;
  abrirVistaRapida(prod.id, sabor, true);
}

function toggleQuiz(abrir) {
  els.quizModalOverlay.classList.toggle("is-open", abrir);
  els.quizModal.setAttribute("aria-hidden", String(!abrir));
  document.body.style.overflow = abrir ? "hidden" : "";
  if (abrir) {
    els.quizFormView.hidden = false;
    els.quizResultsView.hidden = true;
  }
}

function calcularRecomendaciones() {
  const { sabor, duracion, presupuesto } = state.quiz;

  const puntuados = state.productos
    .filter((p) => p.sabores.some(saborEsPedible))
    .map((p) => {
      let puntos = 0;
      const saboresDisp = p.sabores.filter(saborEsPedible);
      const saboresMatch = saboresDisp.filter((s) => coincidePerfilSabor(s.nombre, sabor));

      if (saboresMatch.length > 0) puntos += 40 + Math.min(saboresMatch.length * 2, 10);
      if (saboresDisp.some((s) => s.estado === "stock")) puntos += 8;

      if (duracion === "compacto" && p.puffs <= 20000) puntos += 30;
      if (duracion === "medio" && p.puffs >= 25000 && p.puffs <= 40000) puntos += 30;
      if (duracion === "xl" && p.puffs >= 45000) puntos += 30;

      if (presupuesto === "economico" && p.costoUSD <= 10.5) puntos += 25;
      if (presupuesto === "calidad-precio" && p.costoUSD > 10 && p.costoUSD <= 13.5) puntos += 25;
      if (presupuesto === "premium" && p.costoUSD >= 13.5) puntos += 25;

      const elegido = saboresMatch[0] || saboresDisp[0];
      return { prod: p, puntos, saborSugerido: elegido.nombre, estadoSabor: elegido.estado };
    })
    .sort((a, b) => b.puntos - a.puntos)
    .slice(0, 3);

  els.quizCards.innerHTML = puntuados
    .map(({ prod, saborSugerido, estadoSabor }, i) => {
      const precio = calcularPrecioPublico(prod.costoUSD);
      const etiqueta = estadoSabor === "stock" ? "En stock" : "A pedido";
      return `
        <div class="quiz-card">
          <div class="quiz-card__info">
            <span class="contact-card__tag">#${i + 1} RECOMENDADO · ${formatPuffs(prod.puffs)} · ${etiqueta}</span>
            <strong>${prod.nombre}</strong>
            <span class="quiz-card__meta">Sabor sugerido: ${saborSugerido}</span>
          </div>
          <div class="quiz-card__right">
            <span class="quiz-card__price">${formatARS(precio)}</span>
            <button type="button" class="quiz-card__btn" data-quiz-add="${prod.id}" data-quiz-flavor="${saborSugerido}">
              + Agregar
            </button>
          </div>
        </div>
      `;
    })
    .join("");

  els.quizFormView.hidden = true;
  els.quizResultsView.hidden = false;
}

function obtenerLimiteCantidad(saborObj) {
  if (!saborObj) return 0;
  if (saborObj.estado === "stock") {
    return saborObj.disponibleProveedor ? 10 : saborObj.stockPropio;
  }
  if (saborObj.estado === "pedido" && STORE_CONFIG.permitirAgregarAPedido !== false) {
    return 10;
  }
  return 0;
}

function agregarAlCarrito(productId, saborNombre) {
  const prod = state.productos.find((p) => p.id === productId);
  if (!prod) return;

  const saborObj = prod.sabores.find((s) => s.nombre === saborNombre);
  const maxCant = obtenerLimiteCantidad(saborObj);
  if (!saborObj || maxCant <= 0) {
    mostrarToast("Ese sabor no está disponible hoy");
    return;
  }

  const existente = state.carrito.find(
    (item) => item.id === productId && item.sabor === saborNombre
  );

  if (existente) {
    if (existente.cantidad >= maxCant) {
      mostrarToast(`Cantidad máxima alcanzada (${maxCant})`);
      return;
    }
    existente.cantidad += 1;
  } else {
    state.carrito.push({
      id: prod.id,
      nombre: prod.nombre,
      sabor: saborNombre,
      cantidad: 1
    });
  }

  guardarCarrito();
  renderCarrito();
  els.cartBadge.classList.remove("is-pop");
  void els.cartBadge.offsetWidth;
  els.cartBadge.classList.add("is-pop");
  setTimeout(() => els.cartBadge.classList.remove("is-pop"), 260);

  const sufijo = saborObj.estado === "pedido" ? " · A pedido" : "";
  mostrarToast(`Agregado: ${prod.nombre} (${saborNombre}${sufijo})`);
}

function cambiarCantidad(index, delta) {
  const item = state.carrito[index];
  if (!item) return;

  const prod = state.productos.find((p) => p.id === item.id);
  const saborObj = prod?.sabores.find((s) => s.nombre === item.sabor);
  const maxCant = saborObj ? obtenerLimiteCantidad(saborObj) : 10;

  const nuevaCantidad = item.cantidad + delta;
  if (nuevaCantidad <= 0) {
    state.carrito.splice(index, 1);
  } else if (nuevaCantidad > maxCant) {
    mostrarToast(`Máximo disponible: ${maxCant}`);
    return;
  } else {
    item.cantidad = nuevaCantidad;
  }

  guardarCarrito();
  renderCarrito();
}

function eliminarItem(index) {
  state.carrito.splice(index, 1);
  guardarCarrito();
  renderCarrito();
}

function renderCarrito() {
  const totalUnidades = state.carrito.reduce((acc, item) => acc + item.cantidad, 0);
  els.cartBadge.textContent = totalUnidades;

  if (state.carrito.length === 0) {
    els.cartItems.innerHTML = `
      <div class="cart-empty">
        Tu pedido está vacío.<br />Elegí un vape del catálogo para empezar.
      </div>
    `;
    els.cartTotal.textContent = "$0";
    els.sendWhatsAppBtn.disabled = true;
    return;
  }

  let totalARS = 0;

  els.cartItems.innerHTML = state.carrito
    .map((item, idx) => {
      const prod = state.productos.find((p) => p.id === item.id);
      if (!prod) return "";
      const saborObj = prod.sabores.find((s) => s.nombre === item.sabor);
      const precioUnitario = calcularPrecioPublico(prod.costoUSD);
      const subtotal = precioUnitario * item.cantidad;
      totalARS += subtotal;

      const pillEstado = !saborObj || saborObj.estado === "agotado"
        ? `<span class="stock-pill stock-pill--agotado">Sin stock</span>`
        : saborObj.estado === "stock"
        ? `<span class="stock-pill stock-pill--stock">En stock</span>`
        : `<span class="stock-pill stock-pill--pedido">A pedido</span>`;

      return `
        <div class="cart-item">
          <div class="cart-item__top">
            <div>
              <div class="cart-item__name">${item.nombre}</div>
              <div class="cart-item__flavor">
                <span>Sabor: ${item.sabor}</span>
                ${pillEstado}
              </div>
            </div>
            <button type="button" class="cart-item__remove" data-remove-idx="${idx}" aria-label="Eliminar">&times;</button>
          </div>
          <div class="cart-item__bottom">
            <div class="qty-control">
              <button type="button" data-qty-idx="${idx}" data-delta="-1" aria-label="Restar">−</button>
              <span>${item.cantidad}</span>
              <button type="button" data-qty-idx="${idx}" data-delta="1" aria-label="Sumar">+</button>
            </div>
            <span class="cart-item__subtotal">${formatARS(subtotal)}</span>
          </div>
        </div>
      `;
    })
    .join("");

  els.cartTotal.textContent = formatARS(totalARS);
  els.sendWhatsAppBtn.disabled = state.enviandoPedido;
}

function toggleCarrito(abrir) {
  els.cartDrawer.classList.toggle("is-open", abrir);
  els.cartOverlay.classList.toggle("is-open", abrir);
  els.cartDrawer.setAttribute("aria-hidden", String(!abrir));
  document.body.style.overflow = abrir ? "hidden" : "";
}

// Registra el pedido como PENDIENTE en Supabase y abre WhatsApp con el # de pedido
async function enviarPedidoWhatsApp() {
  if (state.carrito.length === 0 || state.enviandoPedido) return;

  state.enviandoPedido = true;
  els.sendWhatsAppBtn.disabled = true;
  els.sendWhatsAppBtn.textContent = "Registrando pedido...";

  // Abrir pestaña sincrónicamente para evitar bloqueo de popups en navegador/móvil
  const waWindow = window.open("", "_blank");

  let totalARS = 0;
  let tieneAPedido = false;
  const itemsPayload = [];
  const lineasProductos = [];

  for (const item of state.carrito) {
    const prod = state.productos.find((p) => p.id === item.id);
    if (!prod) continue;
    const saborObj = prod.sabores.find((s) => s.nombre === item.sabor);
    const precioUnitario = calcularPrecioPublico(prod.costoUSD);
    const subtotal = precioUnitario * item.cantidad;
    totalARS += subtotal;

    const esAPedido = saborObj?.estado !== "stock";
    if (esAPedido) tieneAPedido = true;

    itemsPayload.push({
      producto_id: prod.id,
      producto_nombre: prod.nombre,
      sabor_id: saborObj?.id ?? null,
      sabor_nombre: item.sabor,
      cantidad: item.cantidad,
      precio_unitario_ars: Math.round(precioUnitario),
      subtotal_ars: Math.round(subtotal),
      tipo_stock: esAPedido ? "pedido" : "stock"
    });

    const tagEstado = esAPedido ? " [A pedido]" : " [En stock]";
    lineasProductos.push(
      `• ${item.cantidad}x ${item.nombre} — *${item.sabor}*${tagEstado} (${formatARS(subtotal)})`
    );
  }

  const nombre = els.customerName.value.trim();
  const entrega = els.deliveryMethod.value;
  const pago = els.paymentMethod.value;
  const horarioNota = els.customerAddress.value.trim();

  // Intentar registrar el pedido como PENDIENTE en Supabase
  let pedidoId = null;
  const sb = getSupabaseClient();
  if (sb && itemsPayload.length > 0) {
    try {
      const { data, error } = await sb.rpc("crear_pedido_publico", {
        p_cliente_nombre: nombre,
        p_entrega: entrega,
        p_pago: pago,
        p_horario_nota: horarioNota,
        p_total_ars: Math.round(totalARS),
        p_dolar_cotizacion: state.dolarCripto,
        p_items: itemsPayload
      });
      if (!error && data) {
        pedidoId = data;
      } else if (error) {
        console.warn("No se pudo registrar el pedido en Supabase:", error.message);
      }
    } catch (err) {
      console.warn("Error registrando pedido en Supabase:", err);
    }
  }

  const encabezado = pedidoId
    ? `Hola *${STORE_CONFIG.nombreTienda}*! Quiero hacer el siguiente pedido *(Pedido #${pedidoId})*:`
    : `Hola *${STORE_CONFIG.nombreTienda}*! Quiero hacer el siguiente pedido:`;

  const mensaje = [
    encabezado,
    "",
    ...lineasProductos,
    "",
    `*Total estimado:* ${formatARS(totalARS)}`,
    nombre ? `*Nombre:* ${nombre}` : null,
    `*Entrega:* ${entrega}`,
    horarioNota ? `*Horario estimado:* ${horarioNota}` : null,
    `*Medio de pago:* ${pago}`,
    "",
    tieneAPedido
      ? "¿Me confirmás disponibilidad de los sabores a pedido y horario para coordinar?"
      : "¿Me confirmás stock y disponibilidad horaria?"
  ]
    .filter((l) => l !== null)
    .join("\n");

  const url = `https://wa.me/${STORE_CONFIG.whatsapp}?text=${encodeURIComponent(mensaje)}`;

  if (waWindow && !waWindow.closed) {
    waWindow.location.href = url;
  } else {
    window.location.href = url;
  }

  if (pedidoId) {
    mostrarToast(`Pedido #${pedidoId} registrado · Abriendo WhatsApp`);
  }

  state.enviandoPedido = false;
  els.sendWhatsAppBtn.textContent = "Enviar pedido por WhatsApp";
  els.sendWhatsAppBtn.disabled = state.carrito.length === 0;
}

function initContactInfo() {
  const waDirect = `https://wa.me/${STORE_CONFIG.whatsapp}?text=${encodeURIComponent(
    `Hola ${STORE_CONFIG.nombreTienda}! Tengo una consulta sobre el catálogo.`
  )}`;
  els.contactWaLink.href = waDirect;
  els.waFloatBtn.href = waDirect;
  els.contactPhoneText.textContent = STORE_CONFIG.telefonoVisible;
  els.contactIgLink.href = STORE_CONFIG.instagramUrl;
  els.contactIgText.textContent = STORE_CONFIG.instagramUsuario;
  els.contactZoneText.textContent = STORE_CONFIG.zonaEntrega;
  els.contactHoursText.textContent = STORE_CONFIG.horarios;
}

function initRevealObserver() {
  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add("is-visible");
          observer.unobserve(entry.target);
        }
      });
    },
    { threshold: 0.12 }
  );
  document.querySelectorAll(".reveal").forEach((el) => observer.observe(el));
}

function initEvents() {
  els.searchInput.addEventListener("input", (e) => {
    state.busqueda = e.target.value;
    els.clearSearchBtn.hidden = state.busqueda.length === 0;
    renderProductos();
  });

  els.clearSearchBtn.addEventListener("click", () => {
    state.busqueda = "";
    els.searchInput.value = "";
    els.clearSearchBtn.hidden = true;
    renderProductos();
  });

  els.brandFilters.addEventListener("click", (e) => {
    const btn = e.target.closest(".filter-chip");
    if (!btn) return;
    els.brandFilters.querySelectorAll(".filter-chip").forEach((b) => b.classList.remove("is-active"));
    btn.classList.add("is-active");
    state.marcaActiva = btn.dataset.brand;
    renderProductos();
  });

  els.availabilityFilters.addEventListener("click", (e) => {
    const btn = e.target.closest(".profile-chip");
    if (!btn) return;
    els.availabilityFilters.querySelectorAll(".profile-chip").forEach((b) => b.classList.remove("is-active"));
    btn.classList.add("is-active");
    state.disponibilidadActiva = btn.dataset.avail;
    renderProductos();
  });

  els.profileFilters.addEventListener("click", (e) => {
    const btn = e.target.closest(".profile-chip");
    if (!btn) return;
    els.profileFilters.querySelectorAll(".profile-chip").forEach((b) => b.classList.remove("is-active"));
    btn.classList.add("is-active");
    state.perfilActivo = btn.dataset.profile;
    renderProductos();
  });

  els.resetFiltersBtn.addEventListener("click", () => {
    state.marcaActiva = "all";
    state.disponibilidadActiva = "all";
    state.perfilActivo = "all";
    state.busqueda = "";
    els.searchInput.value = "";
    els.clearSearchBtn.hidden = true;
    renderBrandFilters();
    els.availabilityFilters.querySelectorAll(".profile-chip").forEach((b) => {
      b.classList.toggle("is-active", b.dataset.avail === "all");
    });
    els.profileFilters.querySelectorAll(".profile-chip").forEach((b) => {
      b.classList.toggle("is-active", b.dataset.profile === "all");
    });
    renderProductos();
  });

  els.sortSelect.addEventListener("change", (e) => {
    state.orden = e.target.value;
    renderProductos();
  });

  els.productGrid.addEventListener("click", (e) => {
    const addBtn = e.target.closest("[data-add-id]");
    if (addBtn) {
      const id = addBtn.dataset.addId;
      const select = document.getElementById(`flavor-${id}`);
      if (select) agregarAlCarrito(id, select.value);
      return;
    }

    const qvTrigger = e.target.closest("[data-quickview-id]");
    if (qvTrigger) abrirVistaRapida(qvTrigger.dataset.quickviewId);
  });

  els.productGrid.addEventListener("mousemove", (e) => {
    const card = e.target.closest(".product-card");
    if (!card) return;
    const rect = card.getBoundingClientRect();
    card.style.setProperty("--mx", `${e.clientX - rect.left}px`);
    card.style.setProperty("--my", `${e.clientY - rect.top}px`);
  });

  els.closeProductModal.addEventListener("click", cerrarVistaRapida);
  els.productModalOverlay.addEventListener("click", (e) => {
    if (e.target === els.productModalOverlay) cerrarVistaRapida();
  });

  els.surpriseBtn.addEventListener("click", elegirSorpresa);

  [els.openQuizNav, els.openQuizHero, els.openQuizBand].forEach((btn) =>
    btn.addEventListener("click", () => toggleQuiz(true))
  );
  els.closeQuizModal.addEventListener("click", () => toggleQuiz(false));
  els.quizModalOverlay.addEventListener("click", (e) => {
    if (e.target === els.quizModalOverlay) toggleQuiz(false);
  });

  els.quizFormView.addEventListener("click", (e) => {
    const opt = e.target.closest(".quiz-opt");
    if (!opt) return;
    const group = opt.closest("[data-quiz-group]");
    const key = group.dataset.quizGroup;
    group.querySelectorAll(".quiz-opt").forEach((o) => o.classList.remove("is-selected"));
    opt.classList.add("is-selected");
    state.quiz[key] = opt.dataset.value;
  });

  els.runQuizBtn.addEventListener("click", calcularRecomendaciones);
  els.retryQuizBtn.addEventListener("click", () => {
    els.quizFormView.hidden = false;
    els.quizResultsView.hidden = true;
  });

  els.quizCards.addEventListener("click", (e) => {
    const btn = e.target.closest("[data-quiz-add]");
    if (!btn) return;
    agregarAlCarrito(btn.dataset.quizAdd, btn.dataset.quizFlavor);
    toggleQuiz(false);
  });

  els.faqList.addEventListener("click", (e) => {
    const qBtn = e.target.closest(".faq-item__q");
    if (!qBtn) return;
    const item = qBtn.closest(".faq-item");
    const answer = item.querySelector(".faq-item__a");
    const isOpen = item.classList.contains("is-open");

    els.faqList.querySelectorAll(".faq-item.is-open").forEach((openItem) => {
      openItem.classList.remove("is-open");
      openItem.querySelector(".faq-item__q").setAttribute("aria-expanded", "false");
      openItem.querySelector(".faq-item__a").style.maxHeight = null;
    });

    if (!isOpen) {
      item.classList.add("is-open");
      qBtn.setAttribute("aria-expanded", "true");
      answer.style.maxHeight = answer.scrollHeight + "px";
    }
  });

  els.contactForm.addEventListener("submit", (e) => {
    e.preventDefault();
    const nombre = document.getElementById("contactName").value.trim();
    const motivo = document.getElementById("contactTopic").value.trim();
    const mensaje = document.getElementById("contactMessage").value.trim();

    const texto = [
      `Hola *${STORE_CONFIG.nombreTienda}*! Soy ${nombre}.`,
      motivo ? `*Motivo:* ${motivo}` : null,
      "",
      mensaje
    ]
      .filter(Boolean)
      .join("\n");

    window.open(
      `https://wa.me/${STORE_CONFIG.whatsapp}?text=${encodeURIComponent(texto)}`,
      "_blank",
      "noopener,noreferrer"
    );
    els.contactForm.reset();
  });

  els.cartItems.addEventListener("click", (e) => {
    const qtyBtn = e.target.closest("[data-qty-idx]");
    if (qtyBtn) {
      cambiarCantidad(Number(qtyBtn.dataset.qtyIdx), Number(qtyBtn.dataset.delta));
      return;
    }
    const removeBtn = e.target.closest("[data-remove-idx]");
    if (removeBtn) eliminarItem(Number(removeBtn.dataset.removeIdx));
  });

  els.openCartBtn.addEventListener("click", () => toggleCarrito(true));
  els.closeCartBtn.addEventListener("click", () => toggleCarrito(false));
  els.cartOverlay.addEventListener("click", () => toggleCarrito(false));

  els.clearCartBtn.addEventListener("click", () => {
    state.carrito = [];
    guardarCarrito();
    renderCarrito();
  });

  els.sendWhatsAppBtn.addEventListener("click", enviarPedidoWhatsApp);

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      toggleCarrito(false);
      cerrarVistaRapida();
      toggleQuiz(false);
    }
  });
}

async function init() {
  initContactInfo();
  initRevealObserver();
  initEvents();

  const resultado = await getCatalogo();
  state.productos = resultado.productos;
  state.origenDatos = resultado.origen;

  renderBrandFilters();
  renderStats();
  renderProductos();
  renderCarrito();

  await obtenerDolarCripto();
  renderProductos();
  renderCarrito();
}

init();
