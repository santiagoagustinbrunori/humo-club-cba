const FLASH_POPUP_SESSION_KEY = "humoclub_flash_popup_seen_v3";

const state = {
  productos: [],
  origenDatos: "local",
  dolarCripto: STORE_CONFIG.dolarFallback,
  categoriaActiva: "all",
  marcaActiva: "all",
  disponibilidadActiva: "all",
  perfilActivo: "all",
  busqueda: "",
  matchesBusqueda: new Map(),
  orden: "default",
  carrito: cargarCarritoGuardado(),
  cuponAplicado: cargarCuponGuardado(),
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
  categoryTabs: document.getElementById("categoryTabs"),
  flashCategoryTab: document.getElementById("flashCategoryTab"),
  flashActiveBanner: document.getElementById("flashActiveBanner"),
  flashBannerText: document.getElementById("flashBannerText"),
  flashBannerBtn: document.getElementById("flashBannerBtn"),
  flashSaleModalOverlay: document.getElementById("flashSaleModalOverlay"),
  flashSaleModal: document.getElementById("flashSaleModal"),
  closeFlashModal: document.getElementById("closeFlashModal"),
  flashModalDesc: document.getElementById("flashModalDesc"),
  flashModalPreview: document.getElementById("flashModalPreview"),
  flashModalViewBtn: document.getElementById("flashModalViewBtn"),
  flashModalLaterBtn: document.getElementById("flashModalLaterBtn"),
  searchInput: document.getElementById("searchInput"),
  clearSearchBtn: document.getElementById("clearSearchBtn"),
  brandFilterBlock: document.getElementById("brandFilterBlock"),
  brandFilters: document.getElementById("brandFilters"),
  availabilityFilters: document.getElementById("availabilityFilters"),
  profileFilterBlock: document.getElementById("profileFilterBlock"),
  profileFilters: document.getElementById("profileFilters"),
  sortSelect: document.getElementById("sortSelect"),
  cartBadge: document.getElementById("cartBadge"),
  openCartBtn: document.getElementById("openCartBtn"),
  closeCartBtn: document.getElementById("closeCartBtn"),
  cartOverlay: document.getElementById("cartOverlay"),
  cartDrawer: document.getElementById("cartDrawer"),
  cartItems: document.getElementById("cartItems"),
  cartSubtotalRow: document.getElementById("cartSubtotalRow"),
  cartSubtotal: document.getElementById("cartSubtotal"),
  cartDiscountRow: document.getElementById("cartDiscountRow"),
  cartDiscountLabel: document.getElementById("cartDiscountLabel"),
  cartDiscountValue: document.getElementById("cartDiscountValue"),
  cartTotal: document.getElementById("cartTotal"),
  couponInputRow: document.getElementById("couponInputRow"),
  couponInput: document.getElementById("couponInput"),
  applyCouponBtn: document.getElementById("applyCouponBtn"),
  couponAppliedBox: document.getElementById("couponAppliedBox"),
  couponAppliedCode: document.getElementById("couponAppliedCode"),
  couponAppliedDesc: document.getElementById("couponAppliedDesc"),
  removeCouponBtn: document.getElementById("removeCouponBtn"),
  couponFeedback: document.getElementById("couponFeedback"),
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

function escapeHTML(str) {
  return String(str || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function formatARS(valor) {
  return "$" + Math.round(valor || 0).toLocaleString("es-AR");
}

function formatBadgeIzquierdo(prod) {
  if (prod.categoria === "cargadores") return "BASE + CABLE";
  if (prod.categoria === "airpods") return "AUDIO";
  if (prod.puffs >= 1000) return `${prod.puffs / 1000}K PUFFS`;
  if (prod.puffs > 0) return `${prod.puffs} PUFFS`;
  return prod.marca.toUpperCase();
}

function labelCategoria(cat) {
  if (cat === "cargadores") return "Cargadores iPhone";
  if (cat === "airpods") return "AirPods";
  if (cat === "ofertas") return "Ofertas Relámpago";
  return "Vapes";
}

function calcularPrecioRegular(prod) {
  if (typeof prod === "number") {
    const bruto = prod * state.dolarCripto * (1 + STORE_CONFIG.margenGanancia);
    const paso = STORE_CONFIG.redondeo || 1;
    return Math.ceil(bruto / paso) * paso;
  }
  if (prod.precioArsFijo && Number(prod.precioArsFijo) > 0) {
    return Math.round(Number(prod.precioArsFijo));
  }
  const bruto = Number(prod.costoUSD || 0) * state.dolarCripto * (1 + STORE_CONFIG.margenGanancia);
  const paso = STORE_CONFIG.redondeo || 1;
  return Math.ceil(bruto / paso) * paso;
}

function calcularPrecioPublico(prod) {
  if (typeof prod === "object" && esOfertaRelampagoActiva(prod)) {
    return Math.round(Number(prod.precioOfertaArs));
  }
  return calcularPrecioRegular(prod);
}

function calcularPorcentajeOferta(prod) {
  if (!esOfertaRelampagoActiva(prod)) return 0;
  const regular = calcularPrecioRegular(prod);
  const promo = Math.round(Number(prod.precioOfertaArs));
  if (regular <= 0 || promo >= regular) return 0;
  return Math.round(((regular - promo) / regular) * 100);
}

function obtenerProductosEnOferta() {
  return state.productos.filter((p) => esOfertaRelampagoActiva(p));
}

function saborEsPedible(sabor) {
  if (!sabor) return false;
  if (sabor.estado === "stock") return true;
  if (sabor.estado === "pedido") return STORE_CONFIG.permitirAgregarAPedido !== false;
  return false;
}

function saborEstaDisponible(sabor) {
  return Boolean(sabor) && (sabor.estado === "stock" || sabor.estado === "pedido");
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

// =========================================================
// BUSCADOR INTELIGENTE (modelo + sabor + sinónimos + typos)
// =========================================================
const SINONIMOS_BUSQUEDA = {
  sandia: ["watermelon"],
  frutilla: ["strawberry"],
  frutillas: ["strawberry"],
  uva: ["grape"],
  uvas: ["grape"],
  menta: ["mint", "menthol", "spearmint"],
  manzana: ["apple"],
  durazno: ["peach"],
  anana: ["pineapple"],
  pina: ["pineapple"],
  cereza: ["cherry"],
  arandano: ["blueberry"],
  arandanos: ["blueberry"],
  frambuesa: ["raspberry"],
  limon: ["lemon", "lime"],
  naranja: ["orange"],
  coco: ["coconut"],
  chicle: ["bubble", "bubblegum", "bubaloo"],
  hielo: ["ice", "icy", "cool", "frost"],
  frio: ["ice", "icy", "cool", "frost"],
  gaseosa: ["cola", "soda"],
  usbc: ["usb", "c"],
  tipoc: ["usb", "c"]
};

function normalizarTextoBusqueda(str) {
  return String(str || "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function normalizarFrasesBusqueda(str) {
  return normalizarTextoBusqueda(str)
    .replace(/\belf bar\b/g, "elfbar")
    .replace(/\bblack sheep\b/g, "blacksheep")
    .replace(/\blife pod\b/g, "lifepod")
    .replace(/\btipo c\b/g, "usbc")
    .replace(/\busb c\b/g, "usbc");
}

function distanciaLevenshtein(a, b) {
  if (a === b) return 0;
  if (!a.length) return b.length;
  if (!b.length) return a.length;
  if (Math.abs(a.length - b.length) > 2) return 3;

  const prev = new Array(b.length + 1);
  const curr = new Array(b.length + 1);
  for (let j = 0; j <= b.length; j++) prev[j] = j;

  for (let i = 1; i <= a.length; i++) {
    curr[0] = i;
    let minRow = curr[0];
    for (let j = 1; j <= b.length; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      curr[j] = Math.min(prev[j] + 1, curr[j - 1] + 1, prev[j - 1] + cost);
      if (curr[j] < minRow) minRow = curr[j];
    }
    if (minRow > 2) return 3;
    for (let j = 0; j <= b.length; j++) prev[j] = curr[j];
  }
  return prev[b.length];
}

function expandirTokenBusqueda(tok) {
  const cands = [tok];
  if (SINONIMOS_BUSQUEDA[tok]) {
    cands.push(...SINONIMOS_BUSQUEDA[tok]);
  }
  const mK = tok.match(/^(\d+)k$/);
  if (mK) {
    cands.push(String(Number(mK[1]) * 1000));
  }
  const mNum = tok.match(/^(\d{4,5})$/);
  if (mNum && Number(mNum[1]) % 1000 === 0) {
    cands.push(`${Number(mNum[1]) / 1000}k`);
  }
  return [...new Set(cands)];
}

function puntuarTokenEnTexto(tok, words, compact) {
  let best = 0;
  const candidatos = expandirTokenBusqueda(tok);

  for (const cand of candidatos) {
    const tieneDigito = /\d/.test(cand);
    for (const w of words) {
      if (w === cand) {
        best = Math.max(best, 10);
      } else if (cand.length >= 2 && w.startsWith(cand)) {
        best = Math.max(best, 8);
      } else if (cand.length >= 3 && w.includes(cand)) {
        best = Math.max(best, 6);
      } else if (!tieneDigito && cand.length >= 4) {
        const maxDist = cand.length <= 6 ? 1 : 2;
        if (distanciaLevenshtein(cand, w) <= maxDist) {
          best = Math.max(best, 4);
        }
      }
    }
    if (best < 6 && cand.length >= 3 && compact.includes(cand)) {
      best = Math.max(best, 6);
    }
  }
  return best;
}

function evaluarBusquedaProducto(prod, queryRaw) {
  const qNorm = normalizarFrasesBusqueda(queryRaw);
  const tokens = qNorm ? qNorm.split(" ").filter(Boolean) : [];
  if (tokens.length === 0) {
    return {
      matched: true,
      score: 0,
      flavorScores: {},
      flavorMatchCount: 0,
      bestFlavor: null,
      bestPedibleFlavor: null
    };
  }

  const puffsStr =
    prod.puffs >= 1000
      ? `${prod.puffs / 1000}k ${prod.puffs}`
      : prod.puffs > 0
      ? String(prod.puffs)
      : "";
  const prodText = normalizarFrasesBusqueda(
    `${prod.nombre} ${prod.marca} ${labelCategoria(prod.categoria)} ${puffsStr} ${prod.tag || ""}`
  );
  const prodWords = prodText.split(" ").filter(Boolean);
  const prodCompact = prodText.replace(/\s+/g, "");

  let prodScore = 0;
  const tokensPendientes = [];
  for (const tok of tokens) {
    const sc = puntuarTokenEnTexto(tok, prodWords, prodCompact);
    if (sc > 0) {
      prodScore += sc;
    } else {
      tokensPendientes.push(tok);
    }
  }

  const flavorScores = {};
  for (const s of prod.sabores) {
    const sText = normalizarFrasesBusqueda(s.nombre);
    const sWords = sText.split(" ").filter(Boolean);
    const sCompact = sText.replace(/\s+/g, "");

    if (tokensPendientes.length > 0) {
      let todosOk = true;
      let fScore = 0;
      let wordsHit = 0;
      for (const tok of tokensPendientes) {
        const sc = puntuarTokenEnTexto(tok, sWords, sCompact);
        if (sc === 0) {
          todosOk = false;
          break;
        }
        fScore += sc * 1.5;
        wordsHit++;
      }
      if (todosOk) {
        for (const tok of tokens) {
          if (!tokensPendientes.includes(tok)) {
            const extra = puntuarTokenEnTexto(tok, sWords, sCompact);
            if (extra > 0) {
              fScore += extra * 0.5;
              wordsHit++;
            }
          }
        }
        // Bonus de precisión: premia sabores más exactos (ej: "Strawberry Watermelon" sobre "Strawberry Apple Watermelon")
        const ratio = sWords.length > 0 ? Math.min(1, wordsHit / sWords.length) : 0;
        flavorScores[s.nombre] = fScore + ratio * 2;
      }
    } else {
      let fScore = 0;
      for (const tok of tokens) {
        fScore += puntuarTokenEnTexto(tok, sWords, sCompact);
      }
      if (fScore > 0) {
        flavorScores[s.nombre] = fScore;
      }
    }
  }

  const matchedFlavorNames = Object.keys(flavorScores);
  if (tokensPendientes.length > 0 && matchedFlavorNames.length === 0) {
    return {
      matched: false,
      score: 0,
      flavorScores: {},
      flavorMatchCount: 0,
      bestFlavor: null,
      bestPedibleFlavor: null
    };
  }

  // Elegir mejor sabor coincidente (y mejor sabor pedible coincidente)
  let bestFlavor = null;
  let bestFlavorScore = 0;
  let bestPedibleFlavor = null;
  let bestPedibleScore = -1;

  for (const s of prod.sabores) {
    const fSc = flavorScores[s.nombre];
    if (!fSc) continue;
    const bonusEstado = s.estado === "stock" ? 1.5 : s.estado === "pedido" ? 0.5 : 0;
    const rankSc = fSc + bonusEstado;
    if (rankSc > bestFlavorScore) {
      bestFlavorScore = rankSc;
      bestFlavor = s.nombre;
    }
    if (saborEsPedible(s) && rankSc > bestPedibleScore) {
      bestPedibleScore = rankSc;
      bestPedibleFlavor = s.nombre;
    }
  }

  const nameNorm = normalizarFrasesBusqueda(prod.nombre);
  const nameWords = nameNorm.split(" ").filter(Boolean);
  const nameCompact = nameNorm.replace(/\s+/g, "");
  const nameHits = tokens.filter((t) => puntuarTokenEnTexto(t, nameWords, nameCompact) >= 8).length;
  const totalScore = prodScore + bestFlavorScore + nameHits * 4;

  return {
    matched: true,
    score: totalScore,
    flavorScores,
    flavorMatchCount: matchedFlavorNames.length,
    bestFlavor,
    bestPedibleFlavor
  };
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

// =========================================================
// OFERTAS RELÁMPAGO: POP-UP ROJO + BANNER + TAB DEDICADA
// =========================================================
function marcarPopupOfertasVisto() {
  try {
    sessionStorage.setItem(FLASH_POPUP_SESSION_KEY, "1");
  } catch {
    // ignorar si sessionStorage está restringido
  }
}

function yaSeVioPopupOfertasEnSesion() {
  try {
    return sessionStorage.getItem(FLASH_POPUP_SESSION_KEY) === "1";
  } catch {
    return false;
  }
}

function limpiarPopupOfertasVisto() {
  try {
    sessionStorage.removeItem(FLASH_POPUP_SESSION_KEY);
  } catch {
    // ignorar
  }
}

function renderPopupOfertasPreview(ofertas) {
  const visibles = ofertas.slice(0, 4);
  const restantes = ofertas.length - visibles.length;

  els.flashModalDesc.textContent =
    ofertas.length === 1
      ? "Tenemos 1 producto en oferta relámpago hoy. ¡Aprovechá el precio promocional!"
      : `Tenemos ${ofertas.length} productos en oferta relámpago hoy. ¡Aprovechá los precios promocionales!`;

  els.flashModalPreview.innerHTML =
    visibles
      .map((prod) => {
        const regular = calcularPrecioRegular(prod);
        const promo = calcularPrecioPublico(prod);
        const pct = calcularPorcentajeOferta(prod);
        return `
          <div class="flash-preview-item">
            <div>
              <div class="flash-preview-item__name">${escapeHTML(prod.nombre)}</div>
              <div class="flash-preview-item__meta">${escapeHTML(prod.marca)}${pct > 0 ? ` · ${pct}% OFF` : ""}</div>
            </div>
            <div class="flash-preview-item__prices">
              ${regular > promo ? `<span class="flash-preview-item__old">${formatARS(regular)}</span>` : ""}
              <span class="flash-preview-item__new">${formatARS(promo)}</span>
            </div>
          </div>
        `;
      })
      .join("") +
    (restantes > 0
      ? `<p class="flash-preview-more">+ ${restantes} ${restantes === 1 ? "producto más en oferta" : "productos más en oferta"}</p>`
      : "");
}

function abrirPopupOfertaRelampago() {
  const ofertas = obtenerProductosEnOferta();
  if (ofertas.length === 0) return;

  renderPopupOfertasPreview(ofertas);
  els.flashSaleModalOverlay.classList.add("is-open");
  els.flashSaleModal.setAttribute("aria-hidden", "false");
  document.body.style.overflow = "hidden";
}

function cerrarPopupOfertaRelampago() {
  marcarPopupOfertasVisto();
  els.flashSaleModalOverlay.classList.remove("is-open");
  els.flashSaleModal.setAttribute("aria-hidden", "true");
  document.body.style.overflow = "";
}

function irASeccionOfertas() {
  cerrarPopupOfertaRelampago();
  state.categoriaActiva = "ofertas";
  state.marcaActiva = "all";
  state.disponibilidadActiva = "all";
  state.perfilActivo = "all";
  state.busqueda = "";
  els.searchInput.value = "";
  els.clearSearchBtn.hidden = true;

  els.categoryTabs.querySelectorAll(".cat-tab").forEach((t) => {
    t.classList.toggle("is-active", t.dataset.category === "ofertas");
  });
  els.availabilityFilters.querySelectorAll(".profile-chip").forEach((b) => {
    b.classList.toggle("is-active", b.dataset.avail === "all");
  });
  els.profileFilters.querySelectorAll(".profile-chip").forEach((b) => {
    b.classList.toggle("is-active", b.dataset.profile === "all");
  });

  renderBrandFilters();
  renderProductos();

  const catalogoEl = document.getElementById("catalogo");
  if (catalogoEl) {
    catalogoEl.scrollIntoView({ behavior: "smooth", block: "start" });
  }
}

function actualizarUIOfertas(intentarAbrirPopup = false) {
  const ofertas = obtenerProductosEnOferta();

  if (ofertas.length === 0) {
    els.flashCategoryTab.hidden = true;
    els.flashActiveBanner.hidden = true;
    limpiarPopupOfertasVisto();
    if (els.flashSaleModalOverlay.classList.contains("is-open")) {
      els.flashSaleModalOverlay.classList.remove("is-open");
      els.flashSaleModal.setAttribute("aria-hidden", "true");
      document.body.style.overflow = "";
    }
    if (state.categoriaActiva === "ofertas") {
      state.categoriaActiva = "all";
      els.categoryTabs.querySelectorAll(".cat-tab").forEach((t) => {
        t.classList.toggle("is-active", t.dataset.category === "all");
      });
    }
    return;
  }

  els.flashCategoryTab.hidden = false;
  els.flashCategoryTab.textContent = `⚡ Ofertas (${ofertas.length})`;
  els.flashActiveBanner.hidden = false;
  els.flashBannerText.textContent =
    ofertas.length === 1
      ? "Hay 1 producto con precio promocional hoy."
      : `Hay ${ofertas.length} productos con precio promocional hoy.`;

  // Si el pop-up está abierto (ej: al actualizarse el dólar), refrescar precios tachados
  if (els.flashSaleModalOverlay.classList.contains("is-open")) {
    renderPopupOfertasPreview(ofertas);
  } else if (intentarAbrirPopup && !yaSeVioPopupOfertasEnSesion()) {
    // Mostrar automáticamente una sola vez por sesión
    marcarPopupOfertasVisto();
    abrirPopupOfertaRelampago();
  }
}

// Persistencia local del carrito y del cupón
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

function cargarCuponGuardado() {
  try {
    return JSON.parse(localStorage.getItem("humoclub_coupon")) || null;
  } catch {
    return null;
  }
}

function guardarCupon() {
  try {
    if (state.cuponAplicado) {
      localStorage.setItem("humoclub_coupon", JSON.stringify(state.cuponAplicado));
    } else {
      localStorage.removeItem("humoclub_coupon");
    }
  } catch {
    // ignorar
  }
}

let toastTimer;
function mostrarToast(mensaje) {
  els.toast.textContent = mensaje;
  els.toast.classList.add("is-visible");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => els.toast.classList.remove("is-visible"), 3000);
}

function renderBrandFilters() {
  const productosEnCat =
    state.categoriaActiva === "all"
      ? state.productos
      : state.categoriaActiva === "ofertas"
      ? obtenerProductosEnOferta()
      : state.productos.filter((p) => p.categoria === state.categoriaActiva);

  const marcas = ["all", ...new Set(productosEnCat.map((p) => p.marca))];
  if (!marcas.includes(state.marcaActiva)) {
    state.marcaActiva = "all";
  }

  els.brandFilterBlock.hidden = marcas.length <= 2 && state.categoriaActiva !== "all";
  els.brandFilters.innerHTML = marcas
    .map((m) => {
      const label = m === "all" ? "Todas" : m;
      const active = state.marcaActiva === m ? "is-active" : "";
      return `<button type="button" class="filter-chip ${active}" data-brand="${escapeHTML(m)}">${escapeHTML(label)}</button>`;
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

function encontrarVarianteCargador(prod, cable, plug) {
  const exact = buildChargerVariantName(cable, plug);
  let match = prod.sabores.find((s) => s.nombre === exact);
  if (match) return match;

  const isUsbC = cable.toLowerCase().includes("usb-c");
  const isEuro = plug.toLowerCase().includes("europea");
  match = prod.sabores.find((s) => {
    const n = s.nombre.toLowerCase();
    const okCable = isUsbC ? n.includes("usb-c") || n.includes("tipo c") : n.includes("lightning");
    const okPlug = isEuro ? n.includes("europea") || n.includes("circular") : n.includes("argentina") || n.includes("normal");
    return okCable && okPlug;
  });
  return match || prod.sabores[0] || null;
}

function textoEstadoVariante(sabor) {
  if (!sabor || sabor.estado === "agotado") return { clase: "stock-pill--agotado", texto: "Sin stock hoy" };
  if (sabor.estado === "stock") {
    return {
      clase: "stock-pill--stock",
      texto: sabor.stockPropio === 1 ? "● Último en stock" : `● En stock (${sabor.stockPropio})`
    };
  }
  return { clase: "stock-pill--pedido", texto: "○ A pedido hoy" };
}

function renderSelectorProducto(prod, matchInfo = null) {
  const pedibles = prod.sabores.filter(saborEsPedible);
  const sinDisponibilidad = pedibles.length === 0;

  if (prod.categoria === "cargadores") {
    let initCable = CHARGER_CABLES[0];
    let initPlug = CHARGER_PLUGS[0];
    let initVar = null;

    // Si la búsqueda coincidió con una combinación específica de cable + base, pre-seleccionarla
    const matchedVariantName = matchInfo?.bestPedibleFlavor || matchInfo?.bestFlavor || null;
    if (matchedVariantName) {
      outerMatch: for (const c of CHARGER_CABLES) {
        for (const p of CHARGER_PLUGS) {
          const cand = encontrarVarianteCargador(prod, c, p);
          if (cand && cand.nombre === matchedVariantName) {
            initCable = c;
            initPlug = p;
            initVar = cand;
            break outerMatch;
          }
        }
      }
    }

    if (!initVar) {
      initVar = encontrarVarianteCargador(prod, initCable, initPlug);
      if (!saborEsPedible(initVar)) {
        outer: for (const c of CHARGER_CABLES) {
          for (const p of CHARGER_PLUGS) {
            const cand = encontrarVarianteCargador(prod, c, p);
            if (saborEsPedible(cand)) {
              initCable = c;
              initPlug = p;
              initVar = cand;
              break outer;
            }
          }
        }
      }
    }

    const estadoCombo = textoEstadoVariante(initVar);
    const puedeAgregar = saborEsPedible(initVar);

    return `
      <div class="charger-options" data-charger-group="${prod.id}">
        <div class="charger-option-group">
          <label for="cable-${prod.id}">Tipo de cable</label>
          <select id="cable-${prod.id}" class="flavor-select" data-charger-cable="${prod.id}">
            ${CHARGER_CABLES.map((c) => `<option value="${escapeHTML(c)}" ${c === initCable ? "selected" : ""}>${escapeHTML(c)}</option>`).join("")}
          </select>
        </div>

        <div class="charger-option-group">
          <label for="plug-${prod.id}">Enchufe de la base</label>
          <select id="plug-${prod.id}" class="flavor-select" data-charger-plug="${prod.id}">
            ${CHARGER_PLUGS.map((pl) => `<option value="${escapeHTML(pl)}" ${pl === initPlug ? "selected" : ""}>${escapeHTML(pl)}</option>`).join("")}
          </select>
        </div>

        <div class="charger-status-line">
          <span>Combinación elegida:</span>
          <span class="stock-pill ${estadoCombo.clase}" id="charger-status-${prod.id}">${estadoCombo.texto}</span>
        </div>
      </div>

      <div class="card-actions">
        <button type="button" class="btn-add" id="add-btn-${prod.id}" data-add-id="${prod.id}" ${puedeAgregar ? "" : "disabled"}>
          ${puedeAgregar ? "Agregar" : "Sin stock hoy"}
        </button>
        <button type="button" class="btn-eye" data-quickview-id="${prod.id}" aria-label="Vista rápida de ${escapeHTML(prod.nombre)}" title="Ver detalle y opciones">
          <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"></path>
            <circle cx="12" cy="12" r="3"></circle>
          </svg>
        </button>
      </div>
    `;
  }

  const flavorScores = matchInfo?.flavorScores || {};
  const tieneCoincidenciaSabor = Boolean(matchInfo && matchInfo.flavorMatchCount > 0);
  const saborPreseleccionado = matchInfo?.bestPedibleFlavor || null;

  const saboresOrdenados = [...prod.sabores].sort((a, b) => {
    if (tieneCoincidenciaSabor) {
      const aHit = Number(Boolean(flavorScores[a.nombre]));
      const bHit = Number(Boolean(flavorScores[b.nombre]));
      if (aHit !== bHit) return bHit - aHit;
      if (aHit && bHit) {
        const aPed = Number(saborEsPedible(a));
        const bPed = Number(saborEsPedible(b));
        if (aPed !== bPed) return bPed - aPed;
        const scDiff = (flavorScores[b.nombre] || 0) - (flavorScores[a.nombre] || 0);
        if (Math.abs(scDiff) > 0.01) return scDiff;
      }
    }
    if (state.disponibilidadActiva === "stock") {
      const d = Number(b.estado === "stock") - Number(a.estado === "stock");
      if (d !== 0) return d;
    }
    if (prod.categoria === "vapes" && state.perfilActivo !== "all") {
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
      const selected = saborPreseleccionado && s.nombre === saborPreseleccionado ? "selected" : "";
      return `<option value="${escapeHTML(s.nombre)}" ${disabled} ${selected}>${escapeHTML(textoOpcionSabor(s))}</option>`;
    })
    .join("");

  const labelOpcion = prod.categoria === "airpods" ? "Versión" : "Sabor";
  const badgeCoincidencia = tieneCoincidenciaSabor
    ? `<span class="flavor-match-tag">🎯 ${matchInfo.flavorMatchCount === 1 ? "Coincidencia exacta" : `${matchInfo.flavorMatchCount} coinciden`}</span>`
    : `<span>${pedibles.length} ${pedibles.length === 1 ? "disponible" : "disponibles"}</span>`;

  return `
    <div class="flavor-group">
      <label class="flavor-group__label" for="flavor-${prod.id}">
        <span>${labelOpcion}</span>
        ${badgeCoincidencia}
      </label>
      <select id="flavor-${prod.id}" class="flavor-select ${tieneCoincidenciaSabor ? "flavor-select--matched" : ""}" ${sinDisponibilidad ? "disabled" : ""}>
        ${optionsHTML}
      </select>
    </div>

    <div class="card-actions">
      <button type="button" class="btn-add" data-add-id="${prod.id}" ${sinDisponibilidad ? "disabled" : ""}>
        ${sinDisponibilidad ? "Sin stock hoy" : "Agregar"}
      </button>
      <button type="button" class="btn-eye" data-quickview-id="${prod.id}" aria-label="Vista rápida de ${escapeHTML(prod.nombre)}" title="Ver detalle">
        <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
          <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"></path>
          <circle cx="12" cy="12" r="3"></circle>
        </svg>
      </button>
    </div>
  `;
}

function renderPrecioTarjetaHTML(prod) {
  const regular = calcularPrecioRegular(prod);
  const finalPrecio = calcularPrecioPublico(prod);

  if (esOfertaRelampagoActiva(prod)) {
    return `
      <div class="price-stack">
        ${regular > finalPrecio ? `<span class="price-old">${formatARS(regular)}</span>` : ""}
        <p class="price-promo">${formatARS(finalPrecio)}</p>
      </div>
    `;
  }
  return `<p class="product-card__price">${formatARS(finalPrecio)}</p>`;
}

function renderProductos() {
  const termino = state.busqueda.trim().toLowerCase();
  const mostrarPerfiles =
    state.categoriaActiva === "all" ||
    state.categoriaActiva === "vapes" ||
    state.categoriaActiva === "ofertas";
  els.profileFilterBlock.hidden = !mostrarPerfiles;
  if (!mostrarPerfiles && state.perfilActivo !== "all") {
    state.perfilActivo = "all";
    els.profileFilters.querySelectorAll(".profile-chip").forEach((b) => {
      b.classList.toggle("is-active", b.dataset.profile === "all");
    });
  }

  const hayFiltros =
    state.categoriaActiva !== "all" ||
    state.marcaActiva !== "all" ||
    state.disponibilidadActiva !== "all" ||
    state.perfilActivo !== "all" ||
    termino.length > 0;
  els.resetFiltersBtn.hidden = !hayFiltros;

  state.matchesBusqueda = new Map();

  let lista = state.productos.filter((prod) => {
    if (state.categoriaActiva === "ofertas") {
      if (!esOfertaRelampagoActiva(prod)) return false;
    } else if (state.categoriaActiva !== "all" && prod.categoria !== state.categoriaActiva) {
      return false;
    }

    if (state.marcaActiva !== "all" && prod.marca !== state.marcaActiva) return false;

    if (state.disponibilidadActiva === "stock") {
      if (!prod.sabores.some((s) => s.estado === "stock")) return false;
    } else if (state.disponibilidadActiva === "pedido") {
      if (!prod.sabores.some((s) => s.estado === "pedido")) return false;
    }

    if (state.perfilActivo !== "all") {
      if (prod.categoria !== "vapes") return false;
      const coincidePerfil = prod.sabores.some(
        (s) => saborEstaDisponible(s) && coincidePerfilSabor(s.nombre, state.perfilActivo)
      );
      if (!coincidePerfil) return false;
    }

    if (!termino) return true;
    const matchInfo = evaluarBusquedaProducto(prod, state.busqueda);
    if (!matchInfo.matched) return false;
    state.matchesBusqueda.set(prod.id, matchInfo);
    return true;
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
    lista.sort((a, b) => calcularPrecioPublico(a) - calcularPrecioPublico(b));
  } else if (state.orden === "price-desc") {
    lista.sort((a, b) => calcularPrecioPublico(b) - calcularPrecioPublico(a));
  } else if (state.orden === "puffs-desc") {
    lista.sort((a, b) => b.puffs - a.puffs);
  } else if (termino) {
    // Ordenar por relevancia cuando el cliente está buscando
    lista.sort((a, b) => {
      const sa = state.matchesBusqueda.get(a.id)?.score || 0;
      const sb = state.matchesBusqueda.get(b.id)?.score || 0;
      return sb - sa;
    });
  }

  els.resultsCount.textContent =
    state.categoriaActiva === "ofertas"
      ? `⚡ ${lista.length} ${lista.length === 1 ? "producto en oferta relámpago" : "productos en oferta relámpago"}`
      : `${lista.length} ${lista.length === 1 ? "producto disponible" : "productos disponibles"}`;

  if (lista.length === 0) {
    els.productGrid.innerHTML = `
      <div class="empty-state">
        <p>${
          state.categoriaActiva === "ofertas"
            ? "No hay productos en oferta relámpago que coincidan con esos filtros."
            : "No encontramos ningún producto con esos filtros. Probá limpiar la búsqueda o cambiar de categoría."
        }</p>
      </div>
    `;
    return;
  }

  els.productGrid.innerHTML = lista
    .map((prod) => {
      const enOferta = esOfertaRelampagoActiva(prod);
      const pctOferta = calcularPorcentajeOferta(prod);
      const estadoModelo = resumenEstadoModelo(prod);

      const badgeDer = enOferta
        ? `<span class="badge badge--flash">⚡ OFERTA${pctOferta > 0 ? ` -${pctOferta}%` : ""}</span>`
        : prod.tag
        ? `<span class="badge badge--promo">${escapeHTML(prod.tag)}</span>`
        : prod.esNuevo
        ? `<span class="badge badge--new">NUEVO</span>`
        : "";

      const quickHint =
        prod.categoria === "cargadores"
          ? "Elegir cable y base"
          : prod.categoria === "airpods"
          ? "Ver detalle"
          : "Ver sabores";

      return `
        <article class="product-card ${enOferta ? "product-card--flash" : ""}" data-id="${escapeHTML(prod.id)}">
          <div class="product-card__media" data-quickview-id="${escapeHTML(prod.id)}">
            <div class="product-card__badges">
              <span class="badge">${escapeHTML(formatBadgeIzquierdo(prod))}</span>
              ${badgeDer}
            </div>
            <img
              src="${escapeHTML(prod.imagen)}"
              alt="${escapeHTML(prod.nombre)}"
              class="product-card__img"
              loading="lazy"
              onerror="this.style.display='none'; this.nextElementSibling.style.display='flex';"
            />
            <div class="product-card__placeholder" style="display:none;">
              <span>${escapeHTML(prod.marca.toUpperCase())}</span>
              <strong>${escapeHTML(prod.nombre)}</strong>
              <span>${escapeHTML(formatBadgeIzquierdo(prod))}</span>
            </div>
            <span class="product-card__quickhint">${quickHint}</span>
          </div>

          <div class="product-card__body">
            <div>
              <p class="product-card__brand">${escapeHTML(prod.marca)} · ${escapeHTML(labelCategoria(prod.categoria))}</p>
              <h3 class="product-card__title">${escapeHTML(prod.nombre)}</h3>
            </div>

            ${prod.nota ? `<p class="product-card__note">${escapeHTML(prod.nota)}</p>` : ""}

            <div class="product-card__price-row">
              ${renderPrecioTarjetaHTML(prod)}
              <span class="stock-pill ${estadoModelo.clase}">${estadoModelo.texto}</span>
            </div>

            ${renderSelectorProducto(prod, state.matchesBusqueda.get(prod.id) || null)}
          </div>
        </article>
      `;
    })
    .join("");
}

// Vista rápida (Modal de Producto)
function renderPrecioModalHTML(prod) {
  const regular = calcularPrecioRegular(prod);
  const finalPrecio = calcularPrecioPublico(prod);
  const pct = calcularPorcentajeOferta(prod);

  if (esOfertaRelampagoActiva(prod)) {
    return `
      <div class="qv-price-wrap">
        <p class="qv-price qv-price--promo">${formatARS(finalPrecio)}</p>
        ${regular > finalPrecio ? `<span class="qv-price-old">${formatARS(regular)}</span>` : ""}
        <span class="stock-pill stock-pill--flash">⚡ OFERTA${pct > 0 ? ` -${pct}%` : ""}</span>
      </div>
    `;
  }
  return `<p class="qv-price">${formatARS(finalPrecio)}</p>`;
}

function abrirVistaRapida(productId, saborPreseleccionado = null, esSorpresa = false) {
  const prod = state.productos.find((p) => p.id === productId);
  if (!prod) return;

  if (prod.categoria === "cargadores") {
    let cableElegido = CHARGER_CABLES[0];
    let plugElegido = CHARGER_PLUGS[0];
    const domCable = document.getElementById(`cable-${prod.id}`);
    const domPlug = document.getElementById(`plug-${prod.id}`);
    if (domCable) cableElegido = domCable.value;
    if (domPlug) plugElegido = domPlug.value;

    const renderChargerModal = () => {
      const variante = encontrarVarianteCargador(prod, cableElegido, plugElegido);
      const st = textoEstadoVariante(variante);
      const ok = saborEsPedible(variante);

      els.productModalBody.innerHTML = `
        <div class="qv-grid">
          <div class="qv-media">
            <img src="${escapeHTML(prod.imagen)}" alt="${escapeHTML(prod.nombre)}" onerror="this.style.display='none'; this.nextElementSibling.style.display='flex';" />
            <div class="product-card__placeholder" style="display:none;">
              <span>${escapeHTML(prod.marca.toUpperCase())}</span>
              <strong>${escapeHTML(prod.nombre)}</strong>
              <span>BASE + CABLE</span>
            </div>
          </div>

          <div class="qv-info">
            <div>
              <p class="product-card__brand">${escapeHTML(prod.marca)} · CARGADORES IPHONE</p>
              <h2 class="qv-title">${escapeHTML(prod.nombre)}</h2>
            </div>
            ${renderPrecioModalHTML(prod)}
            ${prod.nota ? `<p class="product-card__note">${escapeHTML(prod.nota)}</p>` : ""}

            <div>
              <p class="filter-block__label" style="margin-bottom:8px;">1. Tipo de cable</p>
              <div class="qv-flavors" id="qvCableChips">
                ${CHARGER_CABLES.map((c) => `
                  <button type="button" class="qv-chip ${c === cableElegido ? "is-selected" : ""}" data-qv-cable="${escapeHTML(c)}">${escapeHTML(c)}</button>
                `).join("")}
              </div>
            </div>

            <div>
              <p class="filter-block__label" style="margin-bottom:8px;">2. Enchufe de la base</p>
              <div class="qv-flavors" id="qvPlugChips">
                ${CHARGER_PLUGS.map((pl) => `
                  <button type="button" class="qv-chip ${pl === plugElegido ? "is-selected" : ""}" data-qv-plug="${escapeHTML(pl)}">${escapeHTML(pl)}</button>
                `).join("")}
              </div>
            </div>

            <div class="charger-status-line">
              <span>Disponibilidad de esta combinación:</span>
              <span class="stock-pill ${st.clase}">${st.texto}</span>
            </div>

            <button type="button" class="btn-primary btn-full" id="qvAddBtn" ${ok ? "" : "disabled"}>
              ${ok ? "Agregar al pedido" : "Sin stock hoy"}
            </button>
          </div>
        </div>
      `;

      document.getElementById("qvCableChips").addEventListener("click", (e) => {
        const chip = e.target.closest("[data-qv-cable]");
        if (!chip) return;
        cableElegido = chip.dataset.qvCable;
        renderChargerModal();
      });

      document.getElementById("qvPlugChips").addEventListener("click", (e) => {
        const chip = e.target.closest("[data-qv-plug]");
        if (!chip) return;
        plugElegido = chip.dataset.qvPlug;
        renderChargerModal();
      });

      document.getElementById("qvAddBtn").addEventListener("click", () => {
        if (!variante || !saborEsPedible(variante)) return;
        agregarAlCarrito(prod.id, variante.nombre);
        cerrarVistaRapida();
      });
    };

    renderChargerModal();
    els.productModalOverlay.classList.add("is-open");
    els.productModal.setAttribute("aria-hidden", "false");
    document.body.style.overflow = "hidden";
    return;
  }

  const pedibles = prod.sabores.filter(saborEsPedible);
  const matchBusqueda = state.matchesBusqueda.get(prod.id);
  let saborElegido = saborPreseleccionado || matchBusqueda?.bestPedibleFlavor || (pedibles[0] ? pedibles[0].nombre : "");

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
        <button type="button" class="qv-chip ${active}" data-qv-flavor="${escapeHTML(s.nombre)}" ${disabled}>
          <span class="qv-chip__dot qv-chip__dot--${s.estado}"></span>
          <span>${escapeHTML(s.nombre)}${extra}</span>
        </button>
      `;
    })
    .join("");

  const tituloLista = prod.categoria === "airpods" ? "Elegí versión" : "Elegí tu sabor";

  els.productModalBody.innerHTML = `
    <div class="qv-grid">
      <div class="qv-media">
        <img src="${escapeHTML(prod.imagen)}" alt="${escapeHTML(prod.nombre)}" onerror="this.style.display='none'; this.nextElementSibling.style.display='flex';" />
        <div class="product-card__placeholder" style="display:none;">
          <span>${escapeHTML(prod.marca.toUpperCase())}</span>
          <strong>${escapeHTML(prod.nombre)}</strong>
          <span>${escapeHTML(formatBadgeIzquierdo(prod))}</span>
        </div>
      </div>

      <div class="qv-info">
        ${esSorpresa ? `<span class="qv-surprise-tag">🎲 ELECCIÓN ALEATORIA PARA VOS</span>` : ""}
        <div>
          <p class="product-card__brand">${escapeHTML(prod.marca)} · ${escapeHTML(formatBadgeIzquierdo(prod))}</p>
          <h2 class="qv-title">${escapeHTML(prod.nombre)}</h2>
        </div>
        ${renderPrecioModalHTML(prod)}
        ${prod.nota ? `<p class="product-card__note">${escapeHTML(prod.nota)}</p>` : ""}

        <div>
          <p class="filter-block__label" style="margin-bottom:8px;">${tituloLista} (${pedibles.length} disponibles)</p>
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
  const disponibles = state.productos.filter(
    (p) => p.categoria === "vapes" && p.sabores.some(saborEsPedible)
  );
  if (disponibles.length === 0) {
    mostrarToast("No hay vapes disponibles en este momento");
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
    .filter((p) => p.categoria === "vapes" && p.sabores.some(saborEsPedible))
    .map((p) => {
      let puntos = 0;
      const saboresDisp = p.sabores.filter(saborEsPedible);
      const saboresMatch = saboresDisp.filter((s) => coincidePerfilSabor(s.nombre, sabor));

      if (saboresMatch.length > 0) puntos += 40 + Math.min(saboresMatch.length * 2, 10);
      if (saboresDisp.some((s) => s.estado === "stock")) puntos += 8;
      if (esOfertaRelampagoActiva(p)) puntos += 6;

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
      const precio = calcularPrecioPublico(prod);
      const etiqueta = estadoSabor === "stock" ? "En stock" : "A pedido";
      const ofertaTxt = esOfertaRelampagoActiva(prod) ? " · ⚡ OFERTA" : "";
      return `
        <div class="quiz-card">
          <div class="quiz-card__info">
            <span class="contact-card__tag">#${i + 1} RECOMENDADO · ${escapeHTML(formatBadgeIzquierdo(prod))} · ${etiqueta}${ofertaTxt}</span>
            <strong>${escapeHTML(prod.nombre)}</strong>
            <span class="quiz-card__meta">Sabor sugerido: ${escapeHTML(saborSugerido)}</span>
          </div>
          <div class="quiz-card__right">
            <span class="quiz-card__price">${formatARS(precio)}</span>
            <button type="button" class="quiz-card__btn" data-quiz-add="${escapeHTML(prod.id)}" data-quiz-flavor="${escapeHTML(saborSugerido)}">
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

// =========================================================
// CÓDIGOS DE DESCUENTO (VALIDACIÓN CONTRA SUPABASE)
// =========================================================
function mostrarFeedbackCupon(msg, tipo = "error") {
  if (!msg) {
    els.couponFeedback.hidden = true;
    els.couponFeedback.textContent = "";
    els.couponFeedback.className = "coupon-feedback";
    return;
  }
  els.couponFeedback.hidden = false;
  els.couponFeedback.textContent = msg;
  els.couponFeedback.className =
    "coupon-feedback" + (tipo === "ok" ? " is-ok" : tipo === "warn" ? " is-warn" : "");
}

function describirCupon(cupon) {
  const alcance = cupon.solo_vapes ? "en vapes" : "en toda la tienda";
  if (cupon.tipo === "porcentaje") {
    return `${Number(cupon.valor)}% OFF ${alcance}${cupon.descripcion ? ` · ${cupon.descripcion}` : ""}`;
  }
  if (cupon.tipo === "monto_unidad") {
    return `${formatARS(cupon.valor)} menos por unidad ${alcance}${cupon.descripcion ? ` · ${cupon.descripcion}` : ""}`;
  }
  return `${formatARS(cupon.valor)} de descuento ${alcance}${cupon.descripcion ? ` · ${cupon.descripcion}` : ""}`;
}

async function consultarCuponEnSupabase(codigoTexto) {
  const limpio = String(codigoTexto || "").trim().toUpperCase();
  if (!limpio) return { valido: false, mensaje: "Ingresá un código de descuento." };

  const sb = getSupabaseClient();
  if (!sb) return { valido: false, mensaje: "Conectá Supabase para validar códigos de descuento." };

  const { data, error } = await sb.rpc("validar_codigo_descuento", { p_codigo: limpio });
  if (error) {
    console.warn("Error validando cupón:", error);
    return { valido: false, mensaje: "No se pudo validar el código ahora. Probá de nuevo." };
  }
  return data || { valido: false, mensaje: "Código inválido." };
}

async function aplicarCuponDesdeInput() {
  const codigo = els.couponInput.value.trim().toUpperCase();
  if (!codigo) {
    mostrarFeedbackCupon("Escribí un código para aplicar.");
    return;
  }

  els.applyCouponBtn.disabled = true;
  els.applyCouponBtn.textContent = "...";
  mostrarFeedbackCupon("");

  const res = await consultarCuponEnSupabase(codigo);

  els.applyCouponBtn.disabled = false;
  els.applyCouponBtn.textContent = "Aplicar";

  if (!res.valido) {
    mostrarFeedbackCupon(res.mensaje || "Código inválido o desactivado.", "error");
    return;
  }

  state.cuponAplicado = {
    codigo: res.codigo,
    descripcion: res.descripcion || "",
    tipo: res.tipo,
    valor: Number(res.valor),
    solo_vapes: Boolean(res.solo_vapes)
  };
  guardarCupon();
  els.couponInput.value = "";
  renderCarrito();
  mostrarToast(`Código ${res.codigo} aplicado`);
}

function quitarCupon() {
  state.cuponAplicado = null;
  guardarCupon();
  mostrarFeedbackCupon("");
  renderCarrito();
}

function calcularTotalesCarrito() {
  let subtotalTotal = 0;
  let subtotalVapes = 0;
  let unidadesTotal = 0;
  let unidadesVapes = 0;

  for (const item of state.carrito) {
    const prod = state.productos.find((p) => p.id === item.id);
    if (!prod) continue;
    const unitario = calcularPrecioPublico(prod);
    const sub = unitario * item.cantidad;
    subtotalTotal += sub;
    unidadesTotal += item.cantidad;
    if (prod.categoria === "vapes") {
      subtotalVapes += sub;
      unidadesVapes += item.cantidad;
    }
  }

  let descuento = 0;
  let avisoSoloVapes = false;

  if (state.cuponAplicado && subtotalTotal > 0) {
    const c = state.cuponAplicado;
    const baseMonto = c.solo_vapes ? subtotalVapes : subtotalTotal;
    const baseUnidades = c.solo_vapes ? unidadesVapes : unidadesTotal;

    if (c.solo_vapes && unidadesVapes === 0) {
      avisoSoloVapes = true;
      descuento = 0;
    } else if (c.tipo === "porcentaje") {
      descuento = Math.round(baseMonto * (Number(c.valor) / 100));
    } else if (c.tipo === "monto_unidad") {
      descuento = Math.round(Number(c.valor) * baseUnidades);
    } else if (c.tipo === "monto_fijo") {
      descuento = baseUnidades > 0 ? Math.round(Number(c.valor)) : 0;
    }

    descuento = Math.min(Math.max(0, descuento), baseMonto);
  }

  const totalFinal = Math.max(0, subtotalTotal - descuento);
  return { subtotalTotal, descuento, totalFinal, avisoSoloVapes };
}

// =========================================================
// CARRITO
// =========================================================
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
    mostrarToast("Esa opción no está disponible hoy");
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
  mostrarToast(`Agregado: ${prod.nombre}${sufijo}`);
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

  if (state.cuponAplicado) {
    els.couponInputRow.hidden = true;
    els.couponAppliedBox.hidden = false;
    els.couponAppliedCode.textContent = `🏷️ ${state.cuponAplicado.codigo}`;
    els.couponAppliedDesc.textContent = describirCupon(state.cuponAplicado);
  } else {
    els.couponInputRow.hidden = false;
    els.couponAppliedBox.hidden = true;
  }

  if (state.carrito.length === 0) {
    els.cartItems.innerHTML = `
      <div class="cart-empty">
        Tu pedido está vacío.<br />Elegí un producto del catálogo para empezar.
      </div>
    `;
    els.cartSubtotalRow.hidden = true;
    els.cartDiscountRow.hidden = true;
    els.cartTotal.textContent = "$0";
    els.sendWhatsAppBtn.disabled = true;
    return;
  }

  els.cartItems.innerHTML = state.carrito
    .map((item, idx) => {
      const prod = state.productos.find((p) => p.id === item.id);
      if (!prod) return "";
      const saborObj = prod.sabores.find((s) => s.nombre === item.sabor);
      const enOferta = esOfertaRelampagoActiva(prod);
      const precioRegular = calcularPrecioRegular(prod);
      const precioUnitario = calcularPrecioPublico(prod);
      const subtotal = precioUnitario * item.cantidad;
      const subtotalRegular = precioRegular * item.cantidad;

      const pillEstado = !saborObj || saborObj.estado === "agotado"
        ? `<span class="stock-pill stock-pill--agotado">Sin stock</span>`
        : saborObj.estado === "stock"
        ? `<span class="stock-pill stock-pill--stock">En stock</span>`
        : `<span class="stock-pill stock-pill--pedido">A pedido</span>`;

      const pillOferta = enOferta
        ? `<span class="stock-pill stock-pill--flash">⚡ Oferta</span>`
        : "";

      const prefijoOpcion =
        prod.categoria === "cargadores"
          ? ""
          : prod.categoria === "airpods"
          ? "Versión: "
          : "Sabor: ";

      return `
        <div class="cart-item">
          <div class="cart-item__top">
            <div>
              <div class="cart-item__name">${escapeHTML(item.nombre)}</div>
              <div class="cart-item__flavor">
                <span>${prefijoOpcion}${escapeHTML(item.sabor)}</span>
                ${pillEstado}
                ${pillOferta}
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
            <div style="text-align:right; line-height:1.15;">
              ${enOferta && subtotalRegular > subtotal ? `<div class="price-old" style="font-size:0.74rem;">${formatARS(subtotalRegular)}</div>` : ""}
              <span class="cart-item__subtotal" style="${enOferta ? "color:var(--warn);" : ""}">${formatARS(subtotal)}</span>
            </div>
          </div>
        </div>
      `;
    })
    .join("");

  const { subtotalTotal, descuento, totalFinal, avisoSoloVapes } = calcularTotalesCarrito();

  if (avisoSoloVapes) {
    mostrarFeedbackCupon("Este código aplica solo a vapes (sumá un vape para ver el descuento).", "warn");
  } else if (state.cuponAplicado && descuento > 0) {
    mostrarFeedbackCupon("");
  }

  if (descuento > 0 && state.cuponAplicado) {
    els.cartSubtotalRow.hidden = false;
    els.cartDiscountRow.hidden = false;
    els.cartSubtotal.textContent = formatARS(subtotalTotal);
    els.cartDiscountLabel.textContent = `Descuento (${state.cuponAplicado.codigo})`;
    els.cartDiscountValue.textContent = `-${formatARS(descuento)}`;
  } else {
    els.cartSubtotalRow.hidden = true;
    els.cartDiscountRow.hidden = true;
  }

  els.cartTotal.textContent = formatARS(totalFinal);
  els.sendWhatsAppBtn.disabled = state.enviandoPedido;
}

function toggleCarrito(abrir) {
  els.cartDrawer.classList.toggle("is-open", abrir);
  els.cartOverlay.classList.toggle("is-open", abrir);
  els.cartDrawer.setAttribute("aria-hidden", String(!abrir));
  document.body.style.overflow = abrir ? "hidden" : "";
}

// Re-valida precios/ofertas relámpago y cupón contra Supabase antes de confirmar pedido
async function enviarPedidoWhatsApp() {
  if (state.carrito.length === 0 || state.enviandoPedido) return;

  state.enviandoPedido = true;
  els.sendWhatsAppBtn.disabled = true;
  els.sendWhatsAppBtn.textContent = "Validando precios y ofertas...";

  // 1. Re-validar precios y ofertas relámpago en vivo desde Supabase
  if (supabaseEstaConfigurado()) {
    const preciosPrevios = new Map();
    for (const item of state.carrito) {
      const prod = state.productos.find((p) => p.id === item.id);
      if (prod) {
        preciosPrevios.set(prod.id, {
          precio: calcularPrecioPublico(prod),
          oferta: esOfertaRelampagoActiva(prod)
        });
      }
    }

    const fresco = await getCatalogo();
    if (fresco.origen === "supabase") {
      state.productos = fresco.productos;
      actualizarUIOfertas(false);

      let cambioDetectado = false;
      for (const item of state.carrito) {
        const prodNuevo = state.productos.find((p) => p.id === item.id);
        const prev = preciosPrevios.get(item.id);
        if (!prodNuevo) {
          cambioDetectado = true;
          break;
        }
        if (
          prev &&
          (prev.precio !== calcularPrecioPublico(prodNuevo) ||
            prev.oferta !== esOfertaRelampagoActiva(prodNuevo))
        ) {
          cambioDetectado = true;
          break;
        }
      }

      if (cambioDetectado) {
        renderBrandFilters();
        renderStats();
        renderProductos();
        renderCarrito();
        mostrarToast("Una oferta o precio cambió. Revisá el total actualizado y confirmá de nuevo.");
        state.enviandoPedido = false;
        els.sendWhatsAppBtn.textContent = "Enviar pedido por WhatsApp";
        els.sendWhatsAppBtn.disabled = state.carrito.length === 0;
        return;
      }
    }
  }

  // 2. Re-validar cupón de descuento si hay uno aplicado
  if (state.cuponAplicado) {
    const check = await consultarCuponEnSupabase(state.cuponAplicado.codigo);
    if (!check.valido) {
      state.cuponAplicado = null;
      guardarCupon();
      renderCarrito();
      mostrarFeedbackCupon("Tu código fue desactivado o ya no es válido. Revisá el nuevo total.", "error");
      state.enviandoPedido = false;
      els.sendWhatsAppBtn.textContent = "Enviar pedido por WhatsApp";
      els.sendWhatsAppBtn.disabled = false;
      return;
    }
    state.cuponAplicado = {
      codigo: check.codigo,
      descripcion: check.descripcion || "",
      tipo: check.tipo,
      valor: Number(check.valor),
      solo_vapes: Boolean(check.solo_vapes)
    };
    guardarCupon();
  }

  const waWindow = window.open("", "_blank");
  els.sendWhatsAppBtn.textContent = "Registrando pedido...";

  let tieneAPedido = false;
  const itemsPayload = [];
  const lineasProductos = [];

  for (const item of state.carrito) {
    const prod = state.productos.find((p) => p.id === item.id);
    if (!prod) continue;
    const saborObj = prod.sabores.find((s) => s.nombre === item.sabor);
    const enOferta = esOfertaRelampagoActiva(prod);
    const precioRegular = calcularPrecioRegular(prod);
    const precioUnitario = calcularPrecioPublico(prod);
    const subtotal = precioUnitario * item.cantidad;

    const esAPedido = saborObj?.estado !== "stock";
    if (esAPedido) tieneAPedido = true;

    itemsPayload.push({
      producto_id: prod.id,
      producto_nombre: prod.nombre,
      sabor_id: saborObj?.id ?? null,
      sabor_nombre: item.sabor,
      cantidad: item.cantidad,
      precio_unitario_ars: Math.round(precioUnitario),
      precio_regular_ars: Math.round(precioRegular),
      subtotal_ars: Math.round(subtotal),
      tipo_stock: esAPedido ? "pedido" : "stock",
      es_oferta: enOferta
    });

    const tagEstado = esAPedido ? " [A pedido]" : " [En stock]";
    const tagOferta = enOferta ? " ⚡OFERTA" : "";
    lineasProductos.push(
      `• ${item.cantidad}x ${item.nombre} — *${item.sabor}*${tagEstado}${tagOferta} (${formatARS(subtotal)})`
    );
  }

  const { subtotalTotal, descuento, totalFinal } = calcularTotalesCarrito();
  const codigoUsado = descuento > 0 && state.cuponAplicado ? state.cuponAplicado.codigo : null;

  const nombre = els.customerName.value.trim();
  const entrega = els.deliveryMethod.value;
  const pago = els.paymentMethod.value;
  const horarioNota = els.customerAddress.value.trim();

  let pedidoId = null;
  const sb = getSupabaseClient();
  if (sb && itemsPayload.length > 0) {
    try {
      const { data, error } = await sb.rpc("crear_pedido_publico", {
        p_cliente_nombre: nombre,
        p_entrega: entrega,
        p_pago: pago,
        p_horario_nota: horarioNota,
        p_total_ars: Math.round(totalFinal),
        p_dolar_cotizacion: state.dolarCripto,
        p_items: itemsPayload,
        p_codigo_descuento: codigoUsado,
        p_descuento_ars: Math.round(descuento)
      });
      if (!error && data) {
        pedidoId = data;
      } else if (error) {
        console.warn("Error validando pedido en Supabase:", error.message);
        if ((error.message || "").toLowerCase().includes("oferta relámpago") || (error.message || "").toLowerCase().includes("código de descuento")) {
          if (waWindow && !waWindow.closed) waWindow.close();
          const refreshed = await getCatalogo();
          if (refreshed.origen === "supabase") {
            state.productos = refreshed.productos;
            actualizarUIOfertas(false);
            renderProductos();
            renderCarrito();
          }
          mostrarToast(error.message);
          state.enviandoPedido = false;
          els.sendWhatsAppBtn.textContent = "Enviar pedido por WhatsApp";
          els.sendWhatsAppBtn.disabled = state.carrito.length === 0;
          return;
        }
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
    codigoUsado ? `*Subtotal:* ${formatARS(subtotalTotal)}` : null,
    codigoUsado ? `*Código descuento (${codigoUsado}):* -${formatARS(descuento)}` : null,
    `*Total estimado:* ${formatARS(totalFinal)}`,
    nombre ? `*Nombre:* ${nombre}` : null,
    `*Entrega:* ${entrega}`,
    horarioNota ? `*Horario estimado:* ${horarioNota}` : null,
    `*Medio de pago:* ${pago}`,
    "",
    tieneAPedido
      ? "¿Me confirmás disponibilidad de los productos a pedido y horario para coordinar?"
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
  // Pop-up y banner de ofertas relámpago
  els.flashModalViewBtn.addEventListener("click", irASeccionOfertas);
  els.flashBannerBtn.addEventListener("click", irASeccionOfertas);
  els.closeFlashModal.addEventListener("click", cerrarPopupOfertaRelampago);
  els.flashModalLaterBtn.addEventListener("click", cerrarPopupOfertaRelampago);
  els.flashSaleModalOverlay.addEventListener("click", (e) => {
    if (e.target === els.flashSaleModalOverlay) cerrarPopupOfertaRelampago();
  });

  // Categorías
  els.categoryTabs.addEventListener("click", (e) => {
    const tab = e.target.closest("[data-category]");
    if (!tab) return;
    els.categoryTabs.querySelectorAll(".cat-tab").forEach((t) => t.classList.remove("is-active"));
    tab.classList.add("is-active");
    state.categoriaActiva = tab.dataset.category;
    renderBrandFilters();
    renderProductos();
  });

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
    state.categoriaActiva = "all";
    state.marcaActiva = "all";
    state.disponibilidadActiva = "all";
    state.perfilActivo = "all";
    state.busqueda = "";
    els.searchInput.value = "";
    els.clearSearchBtn.hidden = true;
    els.categoryTabs.querySelectorAll(".cat-tab").forEach((t) => {
      t.classList.toggle("is-active", t.dataset.category === "all");
    });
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

  els.productGrid.addEventListener("change", (e) => {
    const sel = e.target.closest("[data-charger-cable], [data-charger-plug]");
    if (!sel) return;
    const prodId = sel.dataset.chargerCable || sel.dataset.chargerPlug;
    const prod = state.productos.find((p) => p.id === prodId);
    if (!prod) return;

    const cable = document.getElementById(`cable-${prodId}`)?.value;
    const plug = document.getElementById(`plug-${prodId}`)?.value;
    const variante = encontrarVarianteCargador(prod, cable, plug);
    const st = textoEstadoVariante(variante);
    const ok = saborEsPedible(variante);

    const statusPill = document.getElementById(`charger-status-${prodId}`);
    if (statusPill) {
      statusPill.className = `stock-pill ${st.clase}`;
      statusPill.textContent = st.texto;
    }

    const addBtn = document.getElementById(`add-btn-${prodId}`);
    if (addBtn) {
      addBtn.disabled = !ok;
      addBtn.textContent = ok ? "Agregar" : "Sin stock hoy";
    }
  });

  els.productGrid.addEventListener("click", (e) => {
    const addBtn = e.target.closest("[data-add-id]");
    if (addBtn) {
      const id = addBtn.dataset.addId;
      const prod = state.productos.find((p) => p.id === id);
      if (!prod) return;

      if (prod.categoria === "cargadores") {
        const cable = document.getElementById(`cable-${id}`)?.value;
        const plug = document.getElementById(`plug-${id}`)?.value;
        const variante = encontrarVarianteCargador(prod, cable, plug);
        if (variante) agregarAlCarrito(id, variante.nombre);
        return;
      }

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

  els.applyCouponBtn.addEventListener("click", aplicarCuponDesdeInput);
  els.couponInput.addEventListener("keydown", (e) => {
    if (e.key === "Enter") {
      e.preventDefault();
      aplicarCuponDesdeInput();
    }
  });
  els.removeCouponBtn.addEventListener("click", quitarCupon);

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
      if (els.flashSaleModalOverlay.classList.contains("is-open")) {
        cerrarPopupOfertaRelampago();
      }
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

  if (state.cuponAplicado && supabaseEstaConfigurado()) {
    const check = await consultarCuponEnSupabase(state.cuponAplicado.codigo);
    if (check.valido) {
      state.cuponAplicado = {
        codigo: check.codigo,
        descripcion: check.descripcion || "",
        tipo: check.tipo,
        valor: Number(check.valor),
        solo_vapes: Boolean(check.solo_vapes)
      };
    } else {
      state.cuponAplicado = null;
    }
    guardarCupon();
  }

  renderBrandFilters();
  renderStats();
  renderProductos();
  renderCarrito();

  await obtenerDolarCripto();
  renderProductos();
  renderCarrito();
  // Evaluar pop-up de ofertas relámpago una vez que los precios reales (y dólar) están listos
  actualizarUIOfertas(true);

  // Sincronización silenciosa con Supabase al volver a la pestaña (máx. cada 15s)
  let ultimaSincronizacion = Date.now();
  document.addEventListener("visibilitychange", async () => {
    if (document.visibilityState !== "visible" || !supabaseEstaConfigurado()) return;
    if (Date.now() - ultimaSincronizacion < 15000) return;
    ultimaSincronizacion = Date.now();
    const fresco = await getCatalogo();
    if (fresco.origen === "supabase") {
      state.productos = fresco.productos;
      actualizarUIOfertas(false);
      renderBrandFilters();
      renderStats();
      renderProductos();
      renderCarrito();
    }
  });
}

init();
