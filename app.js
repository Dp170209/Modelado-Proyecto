// app.js
"use strict";

/**
 * Simulador DISMAC (frontend puro)
 * - Reorden por categoría (inventario total de la categoría)
 * - 60 productos estrella (IDs + nombres + categoría)
 * - Demanda: Poisson por producto (lambda histórico) o Uniforme (min-max)
 * - Incluye Factor de Demanda para escenarios de alta demanda (para ver reorden dentro de 30 días)
 * - Muestra detalle diario: inventario inicio/fin, demanda total/satisfecha/insatisfecha, pedidos/recepciones
 */

let chartInstance = null;

// ======================================================
// 1) Catálogo de 60 productos (extraído de tu Excel inventario)
//    Campos: id, name, category, lambda (promedio diario histórico aproximado)
// ======================================================
const PRODUCT_CATALOG = [{"id":"P001","name":"Samsung Smart TV QLED 55\" 4K (Q60C)","category":"Tecnología","lambda":1.344},{"id":"P002","name":"LG Smart TV OLED 55\" 4K (C3)","category":"Tecnología","lambda":1.434},{"id":"P003","name":"Sony Smart TV LED 65\" 4K (X85K)","category":"Tecnología","lambda":1.836},{"id":"P004","name":"Samsung Smart TV Crystal UHD 55\" (CU7000)","category":"Tecnología","lambda":1.342},{"id":"P005","name":"LG Smart TV NanoCell 55\" 4K (NANO75)","category":"Tecnología","lambda":1.423},{"id":"P006","name":"Apple iPhone 14 128GB","category":"Tecnología","lambda":1.536},{"id":"P007","name":"Samsung Galaxy S23 256GB","category":"Tecnología","lambda":1.679},{"id":"P008","name":"Xiaomi 13T Pro 256GB","category":"Tecnología","lambda":1.584},{"id":"P009","name":"Google Pixel 7 128GB","category":"Tecnología","lambda":1.712},{"id":"P010","name":"Samsung Galaxy A54 128GB","category":"Tecnología","lambda":1.596},{"id":"P011","name":"Lenovo Legion 5 15\" Ryzen 7 / RTX 3060","category":"Tecnología","lambda":1.687},{"id":"P012","name":"ASUS TUF Gaming A15 Ryzen 7 / RTX 4060","category":"Tecnología","lambda":1.557},{"id":"P013","name":"HP Victus 16 i5 / RTX 4050","category":"Tecnología","lambda":1.683},{"id":"P014","name":"Dell Inspiron 15 i7 / 16GB / 512GB SSD","category":"Tecnología","lambda":1.646},{"id":"P015","name":"MacBook Air M2 13\" 256GB","category":"Tecnología","lambda":1.539},{"id":"P016","name":"PlayStation 5 Standard 1TB","category":"Tecnología","lambda":1.668},{"id":"P017","name":"Xbox Series X 1TB","category":"Tecnología","lambda":1.642},{"id":"P018","name":"Nintendo Switch OLED 64GB","category":"Tecnología","lambda":1.691},{"id":"P019","name":"Laptop Lenovo IdeaPad 3 i5 / 8GB / 512GB SSD","category":"Tecnología","lambda":1.642},{"id":"P020","name":"Monitor LG UltraGear 27\" 144Hz (27GN800)","category":"Tecnología","lambda":1.576},{"id":"P021","name":"Refrigerador LG No Frost 420L (DoorCooling)","category":"Electrodomésticos","lambda":1.537},{"id":"P022","name":"Refrigerador Samsung No Frost 450L (Digital Inverter)","category":"Electrodomésticos","lambda":1.55},{"id":"P023","name":"Refrigerador Mabe No Frost 340L","category":"Electrodomésticos","lambda":1.391},{"id":"P024","name":"Lavadora Samsung 19kg (EcoBubble)","category":"Electrodomésticos","lambda":1.466},{"id":"P025","name":"Lavadora LG 18kg (TurboDrum)","category":"Electrodomésticos","lambda":1.421},{"id":"P026","name":"Lavadora Mabe 18kg automática","category":"Electrodomésticos","lambda":1.42},{"id":"P027","name":"Cocina Whirlpool 5 hornillas acero inoxidable","category":"Electrodomésticos","lambda":1.362},{"id":"P028","name":"Cocina Bosch 4 hornillas gas + horno","category":"Electrodomésticos","lambda":1.382},{"id":"P029","name":"Microondas Panasonic 32L inverter","category":"Electrodomésticos","lambda":1.34},{"id":"P030","name":"Microondas LG 30L Smart Inverter","category":"Electrodomésticos","lambda":1.39},{"id":"P031","name":"Aire acondicionado LG Inverter 12000 BTU","category":"Electrodomésticos","lambda":1.347},{"id":"P032","name":"Aire acondicionado Samsung Inverter 12000 BTU","category":"Electrodomésticos","lambda":1.408},{"id":"P033","name":"Congelador horizontal Mabe 300L","category":"Electrodomésticos","lambda":1.29},{"id":"P034","name":"Horno eléctrico Oster 45L","category":"Electrodomésticos","lambda":1.359},{"id":"P035","name":"Freidora de aire Philips 6.2L","category":"Electrodomésticos","lambda":1.518},{"id":"P036","name":"Cafetera Nespresso Essenza Mini","category":"Electrodomésticos","lambda":1.421},{"id":"P037","name":"Licuadora Oster 1200W vaso vidrio","category":"Electrodomésticos","lambda":1.451},{"id":"P038","name":"Aspiradora Samsung 2000W","category":"Electrodomésticos","lambda":1.362},{"id":"P039","name":"Aspiradora robot Xiaomi Mi Robot Vacuum","category":"Electrodomésticos","lambda":1.55},{"id":"P040","name":"Lavavajillas Whirlpool 14 cubiertos","category":"Electrodomésticos","lambda":1.429},{"id":"P041","name":"Juego de sala seccional tipo L (tela)","category":"Muebles","lambda":1.237},{"id":"P042","name":"Juego de sala 3-2-1 (ecocuero)","category":"Muebles","lambda":1.318},{"id":"P043","name":"Sofá cama 3 plazas (mecanismo clic-clac)","category":"Muebles","lambda":1.353},{"id":"P044","name":"Comedor 6 sillas MDF + vidrio","category":"Muebles","lambda":1.383},{"id":"P045","name":"Comedor 4 sillas compacto","category":"Muebles","lambda":1.342},{"id":"P046","name":"Ropero 6 puertas melamina","category":"Muebles","lambda":1.292},{"id":"P047","name":"Ropero 3 puertas con espejo","category":"Muebles","lambda":1.233},{"id":"P048","name":"Cama 2 plazas con cajonera","category":"Muebles","lambda":1.353},{"id":"P049","name":"Cama Queen con respaldo capitoné","category":"Muebles","lambda":1.352},{"id":"P050","name":"Colchón Queen ortopédico (resortes pocket)","category":"Muebles","lambda":1.374},{"id":"P051","name":"Colchón 2 plazas espuma alta densidad","category":"Muebles","lambda":1.359},{"id":"P052","name":"Escritorio oficina 120cm con cajones","category":"Muebles","lambda":1.203},{"id":"P053","name":"Escritorio gamer con soporte monitor","category":"Muebles","lambda":1.245},{"id":"P054","name":"Silla ergonómica oficina con soporte lumbar","category":"Muebles","lambda":1.28},{"id":"P055","name":"Silla gamer reclinable 180°","category":"Muebles","lambda":1.306},{"id":"P056","name":"Mesa de centro estilo nórdico","category":"Muebles","lambda":1.14},{"id":"P057","name":"Mueble TV 55\" con repisas","category":"Muebles","lambda":1.292},{"id":"P058","name":"Biblioteca 5 niveles melamina","category":"Muebles","lambda":1.134},{"id":"P059","name":"Cómoda 6 cajones","category":"Muebles","lambda":1.134},{"id":"P060","name":"Set veladores (2 unidades) melamina","category":"Muebles","lambda":1.158}];

// Categorías (derivadas del catálogo)
const CATEGORIES = Array.from(new Set(PRODUCT_CATALOG.map(p => p.category)));

// ======================================================
// 2) RNG reproducible
// ======================================================
function makeRng(seed) {
  let s = (seed >>> 0) || 1;
  return {
    next() {
      s = (1664525 * s + 1013904223) >>> 0;
      return s / 4294967296;
    },
    int(min, max) {
      if (max < min) [min, max] = [max, min];
      const r = this.next();
      return Math.floor(r * (max - min + 1)) + min;
    }
  };
}

// ======================================================
// 3) Muestreo de demanda
// ======================================================
function samplePoisson(lambda, rng) {
  // Para lambda grande: aproximación normal (más eficiente)
  if (lambda <= 0) return 0;
  if (lambda >= 30) {
    // Box-Muller
    const u1 = Math.max(rng.next(), 1e-12);
    const u2 = Math.max(rng.next(), 1e-12);
    const z = Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2);
    const x = Math.round(lambda + Math.sqrt(lambda) * z);
    return Math.max(0, x);
  }

  // Knuth (lambda pequeña)
  const L = Math.exp(-lambda);
  let k = 0;
  let p = 1;
  do {
    k++;
    p *= rng.next();
  } while (p > L);
  return k - 1;
}

// ======================================================
// 4) Construcción del estado inicial
// ======================================================
function buildInitialProducts(initialStockPerProduct) {
  return PRODUCT_CATALOG.map(p => ({
    id: p.id,
    name: p.name,
    category: p.category,
    stock: initialStockPerProduct,

    // métricas por producto
    stockoutDays: 0,          // días con quiebre (producto-día)
    unmetDemandUnits: 0,      // unidades no atendidas
    totalDemandUnits: 0,
    satisfiedDemandUnits: 0,

    lambda: p.lambda
  }));
}

function groupByCategory(products) {
  const map = new Map();
  for (const cat of CATEGORIES) map.set(cat, []);
  for (const pr of products) map.get(pr.category).push(pr);
  return map;
}

function sumCategoryStock(catProducts) {
  let s = 0;
  for (const p of catProducts) s += p.stock;
  return s;
}

function distributeOrderEqually(catProducts, orderQuantity) {
  const n = catProducts.length;
  if (n === 0 || orderQuantity <= 0) return;

  const base = Math.floor(orderQuantity / n);
  let rem = orderQuantity - base * n;

  for (let i = 0; i < n; i++) {
    catProducts[i].stock += base;
  }
  for (let i = 0; i < rem; i++) {
    catProducts[i].stock += 1;
  }
}

// ======================================================
// 5) Simulación
// ======================================================
function simulate(params) {
  const rng = makeRng(params.seed);

  const products = buildInitialProducts(params.initialStockPerProduct);
  const catMap = groupByCategory(products);

  // Estado de pedidos por categoría (pedido pendiente + día de llegada)
  const orderState = {};
  for (const cat of CATEGORIES) {
    orderState[cat] = { hasPendingOrder: false, arrivalDay: null, ordersPlaced: 0 };
  }

  // Históricos para gráficas y tabla diaria
  const chartSeries = { labels: [], byCategory: {} };
  for (const cat of CATEGORIES) chartSeries.byCategory[cat] = [];

  // Tabla diaria: 30 días * 3 categorías = 90 filas (detalle comprensible)
  const dailyRows = [];

  // Métricas globales
  let globalTotalDemand = 0;
  let globalSatisfiedDemand = 0;
  let globalUnmetDemand = 0;
  let globalStockoutEvents = 0; // producto-día con falta
  let globalOrders = 0;

  for (let day = 1; day <= params.simulationDays; day++) {
    // Medidas al inicio del día por categoría
    const startStockByCat = {};
    for (const cat of CATEGORIES) {
      startStockByCat[cat] = sumCategoryStock(catMap.get(cat));
    }

    // 1) Recepciones al inicio del día
    const receiptsByCat = {};
    for (const cat of CATEGORIES) receiptsByCat[cat] = "—";

    for (const cat of CATEGORIES) {
      const st = orderState[cat];
      if (st.hasPendingOrder && st.arrivalDay === day) {
        const qty = params.orderQuantityByCategory[cat];
        distributeOrderEqually(catMap.get(cat), qty);
        st.hasPendingOrder = false;
        st.arrivalDay = null;
        receiptsByCat[cat] = `Recibido lote (${qty})`;
      }
    }

    // 2) Demanda y atención de demanda (producto por producto)
    const demandByCat = {};
    const satisfiedByCat = {};
    const unmetByCat = {};
    for (const cat of CATEGORIES) {
      demandByCat[cat] = 0;
      satisfiedByCat[cat] = 0;
      unmetByCat[cat] = 0;
    }

    for (const p of products) {
      let demand = 0;

      if (params.demandModel === "poisson") {
        const scaledLambda = Math.max(0, p.lambda * params.demandMultiplier);
        demand = samplePoisson(scaledLambda, rng);
      } else {
        demand = rng.int(params.uniformMin, params.uniformMax);
        demand = Math.round(demand * params.demandMultiplier);
      }

      demand = Math.max(0, demand);

      p.totalDemandUnits += demand;
      demandByCat[p.category] += demand;
      globalTotalDemand += demand;

      if (p.stock >= demand) {
        p.stock -= demand;
        p.satisfiedDemandUnits += demand;
        satisfiedByCat[p.category] += demand;
        globalSatisfiedDemand += demand;
      } else {
        const satisfied = p.stock;
        const unmet = demand - p.stock;

        p.stock = 0;

        p.satisfiedDemandUnits += satisfied;
        p.unmetDemandUnits += unmet;
        p.stockoutDays += 1;

        satisfiedByCat[p.category] += satisfied;
        unmetByCat[p.category] += unmet;

        globalSatisfiedDemand += satisfied;
        globalUnmetDemand += unmet;
        globalStockoutEvents += 1;
      }
    }

    // 3) Inventario al final del día (antes de decidir reorden)
    const endStockByCat = {};
    for (const cat of CATEGORIES) {
      endStockByCat[cat] = sumCategoryStock(catMap.get(cat));
    }

    // 4) Decisión de reorden por categoría (evaluando inventario total fin de día)
    const ordersByCat = {};
    for (const cat of CATEGORIES) ordersByCat[cat] = "—";

    for (const cat of CATEGORIES) {
      const currentTotal = endStockByCat[cat];
      const reorderPoint = params.reorderPointByCategory[cat];
      const st = orderState[cat];

      if (currentTotal <= reorderPoint && !st.hasPendingOrder) {
        st.hasPendingOrder = true;
        st.arrivalDay = day + params.deliveryTimeDays;
        st.ordersPlaced += 1;

        globalOrders += 1;
        ordersByCat[cat] = `Pedido emitido (llega día ${st.arrivalDay})`;
      }
    }

    // 5) Guardar filas diarias (una por categoría)
    for (const cat of CATEGORIES) {
      dailyRows.push({
        day,
        category: cat,
        startStock: startStockByCat[cat],
        demand: demandByCat[cat],
        satisfied: satisfiedByCat[cat],
        unmet: unmetByCat[cat],
        endStock: endStockByCat[cat],
        orderPlaced: ordersByCat[cat],
        receipt: receiptsByCat[cat]
      });
    }

    // 6) Series para gráfico (inventario total fin de día)
    chartSeries.labels.push(`D${day}`);
    for (const cat of CATEGORIES) {
      chartSeries.byCategory[cat].push(endStockByCat[cat]);
    }
  }

  const serviceLevel = globalTotalDemand > 0 ? (100 * (globalSatisfiedDemand / globalTotalDemand)) : 100;

  // Top 10: por quiebres de stock (días), desempate por demanda insatisfecha
  const top10 = [...products]
    .sort((a, b) =>
      (b.stockoutDays - a.stockoutDays) ||
      (b.unmetDemandUnits - a.unmetDemandUnits) ||
      a.id.localeCompare(b.id)
    )
    .slice(0, 10);

  return {
    products,
    dailyRows,
    chartSeries,
    metrics: {
      serviceLevel,
      globalOrders,
      globalStockoutEvents,
      globalUnmetDemand
    },
    top10
  };
}

// ======================================================
// 6) UI helpers
// ======================================================
function getNumber(id, fallback = 0) {
  const el = document.getElementById(id);
  const v = Number(el.value);
  return Number.isFinite(v) ? v : fallback;
}

function fmtInt(n) {
  return new Intl.NumberFormat("es-BO").format(Math.round(n));
}

function fmtPct(n) {
  return `${n.toFixed(2)}%`;
}

function setText(id, value) {
  const el = document.getElementById(id);
  el.textContent = value;
}

function readParamsFromUI() {
  const simulationDays = Math.max(1, Math.floor(getNumber("simulationDays", 30)));
  const deliveryTimeDays = Math.max(0, Math.floor(getNumber("deliveryTimeDays", 3)));
  const initialStockPerProduct = Math.max(0, Math.floor(getNumber("initialStockPerProduct", 500)));
  const seed = Math.max(0, Math.floor(getNumber("randomSeed", 42)));

  const demandModel = document.getElementById("demandModel").value;
  const demandMultiplier = Math.max(1, getNumber("demandMultiplier", 15));

  const uniformMin = Math.max(0, Math.floor(getNumber("uniformMin", 5)));
  const uniformMax = Math.max(0, Math.floor(getNumber("uniformMax", 15)));

  // Reorden y pedido por categoría
  const reorderPointByCategory = {};
  const orderQuantityByCategory = {};

  for (const cat of CATEGORIES) {
    reorderPointByCategory[cat] = Math.max(0, Math.floor(getNumber(`reorderPoint_${cat}`, 5000)));
    orderQuantityByCategory[cat] = Math.max(0, Math.floor(getNumber(`orderQuantity_${cat}`, 3000)));
  }

  // Validación mínima
  if (uniformMax < uniformMin) {
    throw new Error("En demanda Uniforme: el máximo no puede ser menor que el mínimo.");
  }

  return {
    simulationDays,
    deliveryTimeDays,
    initialStockPerProduct,
    seed,
    demandModel,
    demandMultiplier,
    uniformMin,
    uniformMax,
    reorderPointByCategory,
    orderQuantityByCategory
  };
}

// ======================================================
// 7) Render
// ======================================================
function renderMetrics(m) {
  setText("metricServiceLevel", fmtPct(m.serviceLevel));
  setText("metricOrders", fmtInt(m.globalOrders));
  setText("metricStockouts", fmtInt(m.globalStockoutEvents));
  setText("metricUnmetDemand", fmtInt(m.globalUnmetDemand));
}

function renderChart(chartSeries) {
  const canvas = document.getElementById("inventoryChart");
  if (!canvas) return;

  if (chartInstance) {
    chartInstance.destroy();
    chartInstance = null;
  }

  const datasets = CATEGORIES.map(cat => ({
    label: `Inventario total — ${cat}`,
    data: chartSeries.byCategory[cat],
    tension: 0.25
  }));

  chartInstance = new Chart(canvas, {
    type: "line",
    data: { labels: chartSeries.labels, datasets },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      interaction: { mode: "index", intersect: false },
      plugins: { legend: { display: true } },
      scales: {
        y: { beginAtZero: true, title: { display: true, text: "Unidades" } },
        x: { title: { display: true, text: "Día" } }
      }
    }
  });
}

function renderDailySummaryTable(rows, categoryFilter) {
  const tbody = document.querySelector("#dailySummaryTable tbody");
  tbody.innerHTML = "";

  const filtered = categoryFilter && categoryFilter !== "ALL"
    ? rows.filter(r => r.category === categoryFilter)
    : rows;

  for (const r of filtered) {
    const tr = document.createElement("tr");

    const unmetClass = r.unmet > 0 ? "text-warning" : "text-success";
    const orderClass = r.orderPlaced !== "—" ? "highlight" : "";
    const receiptClass = r.receipt !== "—" ? "highlight" : "";

    tr.innerHTML = `
      <td>${r.day}</td>
      <td>${r.category}</td>
      <td>${fmtInt(r.startStock)}</td>
      <td>${fmtInt(r.demand)}</td>
      <td>${fmtInt(r.satisfied)}</td>
      <td class="${unmetClass}">${fmtInt(r.unmet)}</td>
      <td>${fmtInt(r.endStock)}</td>
      <td class="${orderClass}">${r.orderPlaced}</td>
      <td class="${receiptClass}">${r.receipt}</td>
    `;
    tbody.appendChild(tr);
  }
}

function renderTop10(top10) {
  const tbody = document.querySelector("#top10Table tbody");
  tbody.innerHTML = "";

  top10.forEach((p, idx) => {
    const tr = document.createElement("tr");
    const stockoutClass = p.stockoutDays > 0 ? "text-danger" : "text-success";
    const unmetClass = p.unmetDemandUnits > 0 ? "text-warning" : "text-success";

    tr.innerHTML = `
      <td>${idx + 1}</td>
      <td>${p.id}</td>
      <td>${p.name}</td>
      <td>${p.category}</td>
      <td>${fmtInt(p.stock)}</td>
      <td class="${stockoutClass}">${fmtInt(p.stockoutDays)}</td>
      <td class="${unmetClass}">${fmtInt(p.unmetDemandUnits)}</td>
    `;
    tbody.appendChild(tr);
  });
}

function renderProductsTable(products, categoryFilter, sortBy) {
  let rows = [...products];

  if (categoryFilter && categoryFilter !== "ALL") {
    rows = rows.filter(p => p.category === categoryFilter);
  }

  rows.sort((a, b) => {
    switch (sortBy) {
      case "name": return a.name.localeCompare(b.name) || a.id.localeCompare(b.id);
      case "finalStock": return (b.stock - a.stock) || a.id.localeCompare(b.id);
      case "stockoutDays": return (b.stockoutDays - a.stockoutDays) || (b.unmetDemandUnits - a.unmetDemandUnits) || a.id.localeCompare(b.id);
      case "unmetDemand": return (b.unmetDemandUnits - a.unmetDemandUnits) || (b.stockoutDays - a.stockoutDays) || a.id.localeCompare(b.id);
      case "id":
      default: return a.id.localeCompare(b.id);
    }
  });

  const tbody = document.querySelector("#productsTable tbody");
  tbody.innerHTML = "";

  for (const p of rows) {
    const tr = document.createElement("tr");

    const stockoutClass = p.stockoutDays > 0 ? "text-danger" : "text-success";
    const unmetClass = p.unmetDemandUnits > 0 ? "text-warning" : "text-success";

    tr.innerHTML = `
      <td>${p.id}</td>
      <td>${p.name}</td>
      <td>${p.category}</td>
      <td>${fmtInt(p.stock)}</td>
      <td class="${stockoutClass}">${fmtInt(p.stockoutDays)}</td>
      <td>${fmtInt(p.totalDemandUnits)}</td>
      <td>${fmtInt(p.satisfiedDemandUnits)}</td>
      <td class="${unmetClass}">${fmtInt(p.unmetDemandUnits)}</td>
    `;
    tbody.appendChild(tr);
  }
}

// ======================================================
// 8) Acciones UI
// ======================================================
let lastResult = null;

function runSimulation() {
  try {
    const params = readParamsFromUI();
    lastResult = simulate(params);

    renderMetrics(lastResult.metrics);
    renderChart(lastResult.chartSeries);

    const categoryFilter = document.getElementById("categoryFilter").value;
    renderDailySummaryTable(lastResult.dailyRows, categoryFilter);

    const sortBy = document.getElementById("productSort").value;
    renderTop10(lastResult.top10);
    renderProductsTable(lastResult.products, categoryFilter, sortBy);
  } catch (err) {
    alert(err.message || String(err));
  }
}

function resetView() {
  setText("metricServiceLevel", "—");
  setText("metricOrders", "—");
  setText("metricStockouts", "—");
  setText("metricUnmetDemand", "—");

  document.querySelector("#dailySummaryTable tbody").innerHTML = "";
  document.querySelector("#top10Table tbody").innerHTML = "";
  document.querySelector("#productsTable tbody").innerHTML = "";

  if (chartInstance) {
    chartInstance.destroy();
    chartInstance = null;
  }

  lastResult = null;
}

function attachEvents() {
  document.getElementById("btnRun").addEventListener("click", runSimulation);
  document.getElementById("btnReset").addEventListener("click", resetView);

  document.getElementById("categoryFilter").addEventListener("change", () => {
    if (!lastResult) return;
    const cat = document.getElementById("categoryFilter").value;
    renderDailySummaryTable(lastResult.dailyRows, cat);

    const sortBy = document.getElementById("productSort").value;
    renderProductsTable(lastResult.products, cat, sortBy);
  });

  document.getElementById("productSort").addEventListener("change", () => {
    if (!lastResult) return;
    const cat = document.getElementById("categoryFilter").value;
    const sortBy = document.getElementById("productSort").value;
    renderProductsTable(lastResult.products, cat, sortBy);
  });

  document.getElementById("demandModel").addEventListener("change", () => {
    // opcional: re-simular automáticamente al cambiar modelo
    runSimulation();
  });
}

document.addEventListener("DOMContentLoaded", () => {
  attachEvents();

  // Corrida automática al cargar (para que se vea "de primera")
  runSimulation();
});
