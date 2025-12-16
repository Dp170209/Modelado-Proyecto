// app.js - VERSIÓN CORREGIDA
document.addEventListener("DOMContentLoaded", function () {
  // Mapeo de tipos de producto
  const tiposProducto = {
    1: "Electrodomésticos",
    2: "Tecnología",
    3: "Muebles",
    4: "Electrodomésticos pequeños",
    5: "Climatización",
    6: "Accesorios",
  };

  // Variables globales
  let simulationData = [];
  let currentFilter = "todos";
  let charts = {}; // Para almacenar las instancias de los gráficos
  let sortColumn = null;
  let sortDirection = "asc";

  // Elementos del DOM
  const form = document.querySelector(".parameters");
  const resultsSection = document.getElementById("resultsSection");
  const tableBody = document.getElementById("tableBody");
  const btnSimular = document.getElementById("btnSimular");
  const btnReset = document.getElementById("btnReset");
  const btnAplicarInventario = document.getElementById("btnAplicarInventario");
  const btnExport = document.getElementById("btnExport");
  const filterType = document.getElementById("filterType");
  const scenarioSelect = document.getElementById("scenario");

  // Inicialización
  initEventListeners();

  // Función para inicializar los event listeners
  function initEventListeners() {
    btnSimular.addEventListener("click", runSimulation);
    btnReset.addEventListener("click", resetForm);
    btnAplicarInventario.addEventListener("click", aplicarInventarioATodos);
    btnExport.addEventListener("click", exportToCSV);
    filterType.addEventListener("change", filterTable);
    scenarioSelect.addEventListener("change", applyScenario);
  }

  // Generador de números aleatorios con semilla (LCG)
  class SeededRandom {
    constructor(seed) {
      this.seed = seed || Date.now();
      this.a = 1664525;
      this.c = 1013904223;
      this.m = Math.pow(2, 32);
    }

    next() {
      this.seed = (this.a * this.seed + this.c) % this.m;
      return this.seed / this.m;
    }

    nextInt(min, max) {
      return Math.floor(this.next() * (max - min + 1)) + min;
    }
  }

  // Función principal de simulación
  function runSimulation() {
    // Validaciones
    if (!validateInputs()) return;

    // Obtener parámetros
    const seed = parseInt(document.getElementById("seed").value);
    const dias = parseInt(document.getElementById("dias").value);
    const R = parseInt(document.getElementById("r").value);
    const Q = parseInt(document.getElementById("q").value);
    const L = parseInt(document.getElementById("l").value);
    const ddMin = parseInt(document.getElementById("dd_min").value);
    const ddMax = parseInt(document.getElementById("dd_max").value);

    // Inicializar inventario
    let IA = {
      1: parseInt(document.getElementById("ia1").value),
      2: parseInt(document.getElementById("ia2").value),
      3: parseInt(document.getElementById("ia3").value),
      4: parseInt(document.getElementById("ia4").value),
      5: parseInt(document.getElementById("ia5").value),
      6: parseInt(document.getElementById("ia6").value),
    };

    // Inicializar estado del sistema
    let PP = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0, 6: 0 };
    let TRE = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0, 6: 0 };
    let DST = 0; // Demanda Satisfecha Total
    let DIT = 0; // Demanda Insatisfecha Total
    let NP = 0; // Número de Pedidos
    let DQ = 0; // Días con Quiebre

    // Inicializar generador de números aleatorios
    const rng = new SeededRandom(seed);

    // Arreglo para almacenar los resultados diarios
    simulationData = [];

    // Simulación día por día
    for (let DA = 1; DA <= dias; DA++) {
      // **CORRECCIÓN DEL BUG**: Registrar recepciones ANTES de actualizar
      let recepcionesDia = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0, 6: 0 };

      // Paso A: Actualizar entregas
      for (let i = 1; i <= 6; i++) {
        if (PP[i] === 1) {
          TRE[i]--;
          if (TRE[i] === 0) {
            // **AQUÍ ESTÁ LA CORRECCIÓN**: Registrar la recepción
            recepcionesDia[i] = Q;
            IA[i] += Q;
            PP[i] = 0;
          }
        }
      }

      // Guardar inventario inicial (después de recepciones)
      const IA_inicial = { ...IA };

      // Paso B: Seleccionar tipo de producto y demanda
      const TPD = rng.nextInt(1, 6);
      const DD = rng.nextInt(ddMin, ddMax);

      // Variables para el registro diario
      let sat = 0;
      let ins = 0;

      // Paso C: Atender demanda (solo para el tipo seleccionado)
      if (IA[TPD] >= DD) {
        sat = DD;
        ins = 0;
        IA[TPD] -= sat;
      } else {
        sat = IA[TPD];
        ins = DD - sat;
        IA[TPD] = 0;
        DQ++;
      }

      DST += sat;
      DIT += ins;

      // Guardar estado después de atender demanda
      const IA_fin = IA[TPD];
      const PP_fin = PP[TPD];
      const TRE_fin = TRE[TPD];

      // Paso D: Evaluar reorden (solo para el tipo seleccionado)
      if (IA[TPD] <= R && PP[TPD] === 0) {
        PP[TPD] = 1;
        TRE[TPD] = L;
        NP++;
      }

      // **CORRECCIÓN**: Ahora usamos el registro correcto de recepciones
      simulationData.push({
        dia: DA,
        tipo: TPD,
        nombreTipo: tiposProducto[TPD],
        demanda: DD,
        ia_inicial: IA_inicial[TPD],
        recepcion: recepcionesDia[TPD], // Esto ahora es correcto
        atendido: sat,
        insatisfecho: ins,
        ia_final: IA_fin,
        pp_final: PP_fin,
        tre_final: TRE_fin,
        np_acumulado: NP,
        dq_acumulado: DQ,
      });
    }

    // Calcular métricas finales
    const TD = DST + DIT;
    const NS = TD > 0 ? ((DST / TD) * 100).toFixed(2) : 0;

    // Mostrar resultados
    showResults(NS, TD, DQ, NP, IA);
    renderTable();
    createCharts(); // Crear las gráficas
    resultsSection.style.display = "block";

    // Desplazarse a la sección de resultados
    resultsSection.scrollIntoView({ behavior: "smooth" });
  }

  // Función para validar los inputs
  function validateInputs() {
    const ddMin = parseInt(document.getElementById("dd_min").value);
    const ddMax = parseInt(document.getElementById("dd_max").value);

    if (ddMin > ddMax) {
      alert("El valor mínimo de demanda no puede ser mayor que el máximo");
      return false;
    }

    const dias = parseInt(document.getElementById("dias").value);
    if (dias <= 0) {
      alert("El número de días debe ser mayor a 0");
      return false;
    }

    const q = parseInt(document.getElementById("q").value);
    if (q <= 0) {
      alert("La cantidad de pedido (Q) debe ser mayor a 0");
      return false;
    }

    const l = parseInt(document.getElementById("l").value);
    if (l < 1) {
      alert("El tiempo de entrega (L) debe ser al menos 1");
      return false;
    }

    return true;
  }

  // Función para mostrar los resultados
  function showResults(ns, td, dq, np, inventarioFinal) {
    // Actualizar tarjetas de resumen
    document.getElementById("ns").textContent = `${ns}%`;
    document.getElementById("td").textContent = td.toLocaleString();
    document.getElementById("dq").textContent = dq;
    document.getElementById("np").textContent = np;

    // Actualizar inventario final
    const finalInventory = document.getElementById("finalInventory");
    finalInventory.innerHTML = "";

    for (let i = 1; i <= 6; i++) {
      const div = document.createElement("div");
      div.className = "form-group";
      div.innerHTML = `
                <label>${tiposProducto[i]}:</label>
                <div class="inventory-value">${inventarioFinal[
                  i
                ].toLocaleString()}</div>
            `;
      finalInventory.appendChild(div);
    }
  }

  // Función para renderizar la tabla
  function renderTable() {
    tableBody.innerHTML = "";

    let filteredData =
      currentFilter === "todos"
        ? [...simulationData]
        : simulationData.filter(
            (item) => item.tipo.toString() === currentFilter
          );

    // Aplicar ordenamiento si existe
    if (sortColumn !== null) {
      filteredData.sort((a, b) => {
        let aVal = a[sortColumn];
        let bVal = b[sortColumn];

        if (typeof aVal === "string") {
          aVal = aVal.toLowerCase();
          bVal = bVal.toLowerCase();
        }

        if (sortDirection === "asc") {
          return aVal > bVal ? 1 : -1;
        } else {
          return aVal < bVal ? 1 : -1;
        }
      });
    }

    filteredData.forEach((dia, index) => {
      const row = document.createElement("tr");

      // Resaltar filas con demanda insatisfecha
      if (dia.insatisfecho > 0) {
        row.classList.add("highlight");
      }

      // Alternar colores de fila
      if (index % 2 === 0) {
        row.classList.add("even-row");
      }

      row.innerHTML = `
                <td>${dia.dia}</td>
                <td><span class="category-badge">${dia.nombreTipo}</span></td>
                <td class="text-center">${dia.demanda}</td>
                <td class="text-right">${dia.ia_inicial.toLocaleString()}</td>
                <td class="text-right ${
                  dia.recepcion > 0 ? "text-success" : ""
                }">
                    ${
                      dia.recepcion > 0
                        ? "<strong>+" +
                          dia.recepcion.toLocaleString() +
                          "</strong>"
                        : "-"
                    }
                </td>
                <td class="text-right">${dia.atendido.toLocaleString()}</td>
                <td class="text-right ${
                  dia.insatisfecho > 0 ? "text-danger" : ""
                }">
                    ${
                      dia.insatisfecho > 0
                        ? "<strong>" +
                          dia.insatisfecho.toLocaleString() +
                          "</strong>"
                        : "-"
                    }
                </td>
                <td class="text-right">${dia.ia_final.toLocaleString()}</td>
                <td class="text-center">
                    ${
                      dia.pp_final
                        ? '<span class="badge badge-warning">Sí</span>'
                        : '<span class="badge badge-secondary">No</span>'
                    }
                </td>
                <td class="text-center">${
                  dia.pp_final ? dia.tre_final : "-"
                }</td>
                <td class="text-center">${dia.np_acumulado}</td>
                <td class="text-center">${dia.dq_acumulado}</td>
            `;

      tableBody.appendChild(row);
    });

    // Actualizar estadísticas de tabla
    updateTableStats(filteredData);
  }

  // Función para actualizar estadísticas de la tabla
  function updateTableStats(data) {
    const statsDiv = document.getElementById("tableStats");
    if (statsDiv) {
      const totalDemand = data.reduce((sum, d) => sum + d.demanda, 0);
      const totalSatisfied = data.reduce((sum, d) => sum + d.atendido, 0);
      const totalUnsatisfied = data.reduce((sum, d) => sum + d.insatisfecho, 0);

      statsDiv.innerHTML = `
                <span>📊 Mostrando ${data.length} registros</span>
                <span>📦 Demanda total: ${totalDemand.toLocaleString()}</span>
                <span>✅ Satisfecha: ${totalSatisfied.toLocaleString()}</span>
                <span>❌ Insatisfecha: ${totalUnsatisfied.toLocaleString()}</span>
            `;
    }
  }

  // Función para ordenar tabla
  function sortTable(column) {
    if (sortColumn === column) {
      sortDirection = sortDirection === "asc" ? "desc" : "asc";
    } else {
      sortColumn = column;
      sortDirection = "asc";
    }

    // Actualizar indicadores visuales en headers
    document.querySelectorAll("th").forEach((th) => {
      th.classList.remove("sorted-asc", "sorted-desc");
    });

    const header = document.querySelector(`th[data-column="${column}"]`);
    if (header) {
      header.classList.add(`sorted-${sortDirection}`);
    }

    renderTable();
  }

  // Función para filtrar la tabla por tipo de producto
  function filterTable() {
    currentFilter = this.value;
    renderTable();
  }

  // Función para crear todas las gráficas
  function createCharts() {
    // Destruir gráficas existentes
    Object.values(charts).forEach((chart) => {
      if (chart) chart.destroy();
    });
    charts = {};

    // Preparar datos
    const categoriesData = prepareChartsData();

    // 1. Gráfica de Evolución de Inventario
    createInventoryEvolutionChart(categoriesData);

    // 2. Gráfica de Nivel de Servicio
    createServiceLevelChart(categoriesData);

    // 3. Gráfica de Demanda vs Satisfecha
    createDemandComparisonChart(categoriesData);

    // 4. Gráfica de Quiebres
    createStockoutChart(categoriesData);

    // 5. Gráfica de Pedidos
    createOrdersChart(categoriesData);

    // 6. Gráfica de Distribución de Demanda
    createDemandDistributionChart();
  }

  // Preparar datos para las gráficas
  function prepareChartsData() {
    const categories = {};

    // Inicializar categorías
    for (let i = 1; i <= 6; i++) {
      categories[i] = {
        nombre: tiposProducto[i],
        inventoryByDay: [],
        demandaTotal: 0,
        satisfechaTotal: 0,
        insatisfechaTotal: 0,
        quiebres: 0,
        pedidos: 0,
        dias: [],
      };
    }

    // Agrupar datos por categoría
    simulationData.forEach((dia) => {
      const cat = categories[dia.tipo];
      cat.inventoryByDay.push({ dia: dia.dia, inventory: dia.ia_final });
      cat.demandaTotal += dia.demanda;
      cat.satisfechaTotal += dia.atendido;
      cat.insatisfechaTotal += dia.insatisfecho;
      if (dia.insatisfecho > 0) cat.quiebres++;
      if (dia.recepcion > 0) cat.pedidos++;
      cat.dias.push(dia.dia);
    });

    return categories;
  }

  // Colores para cada categoría
  const categoryColors = {
    1: { bg: "rgba(99, 102, 241, 0.5)", border: "rgba(99, 102, 241, 1)" },
    2: { bg: "rgba(236, 72, 153, 0.5)", border: "rgba(236, 72, 153, 1)" },
    3: { bg: "rgba(245, 158, 11, 0.5)", border: "rgba(245, 158, 11, 1)" },
    4: { bg: "rgba(16, 185, 129, 0.5)", border: "rgba(16, 185, 129, 1)" },
    5: { bg: "rgba(139, 92, 246, 0.5)", border: "rgba(139, 92, 246, 1)" },
    6: { bg: "rgba(59, 130, 246, 0.5)", border: "rgba(59, 130, 246, 1)" },
  };

  // 1. Gráfica de Evolución de Inventario
  function createInventoryEvolutionChart(categoriesData) {
    const ctx = document.getElementById("inventoryChart");
    if (!ctx) return;

    const datasets = [];
    for (let i = 1; i <= 6; i++) {
      const cat = categoriesData[i];
      if (cat.inventoryByDay.length > 0) {
        datasets.push({
          label: cat.nombre,
          data: cat.inventoryByDay.map((d) => ({ x: d.dia, y: d.inventory })),
          borderColor: categoryColors[i].border,
          backgroundColor: categoryColors[i].bg,
          tension: 0.4,
          fill: false,
        });
      }
    }

    charts.inventory = new Chart(ctx, {
      type: "line",
      data: { datasets },
      options: {
        responsive: true,
        maintainAspectRatio: true,
        interaction: {
          mode: "index",
          intersect: false,
        },
        plugins: {
          legend: {
            display: true,
            position: "bottom",
            labels: { color: "#cbd5e1", padding: 15, font: { size: 11 } },
          },
          tooltip: {
            backgroundColor: "rgba(15, 23, 42, 0.9)",
            titleColor: "#f1f5f9",
            bodyColor: "#cbd5e1",
            borderColor: "#334155",
            borderWidth: 1,
            padding: 12,
            displayColors: true,
          },
        },
        scales: {
          x: {
            type: "linear",
            title: { display: true, text: "Día", color: "#cbd5e1" },
            ticks: { color: "#94a3b8" },
            grid: { color: "#334155" },
          },
          y: {
            title: { display: true, text: "Inventario", color: "#cbd5e1" },
            ticks: { color: "#94a3b8" },
            grid: { color: "#334155" },
          },
        },
      },
    });
  }

  // 2. Gráfica de Nivel de Servicio
  function createServiceLevelChart(categoriesData) {
    const ctx = document.getElementById("serviceChart");
    if (!ctx) return;

    const labels = [];
    const data = [];
    const colors = [];

    for (let i = 1; i <= 6; i++) {
      const cat = categoriesData[i];
      if (cat.demandaTotal > 0) {
        const serviceLevel = (
          (cat.satisfechaTotal / cat.demandaTotal) *
          100
        ).toFixed(1);
        labels.push(cat.nombre);
        data.push(serviceLevel);
        colors.push(categoryColors[i].border);
      }
    }

    charts.service = new Chart(ctx, {
      type: "bar",
      data: {
        labels,
        datasets: [
          {
            label: "Nivel de Servicio (%)",
            data,
            backgroundColor: colors.map((c) => c.replace("1)", "0.6)")),
            borderColor: colors,
            borderWidth: 2,
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: true,
        plugins: {
          legend: { display: false },
          tooltip: {
            backgroundColor: "rgba(15, 23, 42, 0.9)",
            titleColor: "#f1f5f9",
            bodyColor: "#cbd5e1",
            callbacks: {
              label: function (context) {
                return context.parsed.y + "%";
              },
            },
          },
        },
        scales: {
          y: {
            beginAtZero: true,
            max: 100,
            title: { display: true, text: "Porcentaje (%)", color: "#cbd5e1" },
            ticks: { color: "#94a3b8" },
            grid: { color: "#334155" },
          },
          x: {
            ticks: { color: "#94a3b8", maxRotation: 45, minRotation: 45 },
            grid: { display: false },
          },
        },
      },
    });
  }

  // 3. Gráfica de Demanda vs Satisfecha
  function createDemandComparisonChart(categoriesData) {
    const ctx = document.getElementById("demandChart");
    if (!ctx) return;

    const labels = [];
    const demandData = [];
    const satisfiedData = [];

    for (let i = 1; i <= 6; i++) {
      const cat = categoriesData[i];
      if (cat.demandaTotal > 0) {
        labels.push(cat.nombre);
        demandData.push(cat.demandaTotal);
        satisfiedData.push(cat.satisfechaTotal);
      }
    }

    charts.demand = new Chart(ctx, {
      type: "bar",
      data: {
        labels,
        datasets: [
          {
            label: "Demanda Total",
            data: demandData,
            backgroundColor: "rgba(239, 68, 68, 0.6)",
            borderColor: "rgba(239, 68, 68, 1)",
            borderWidth: 2,
          },
          {
            label: "Satisfecha",
            data: satisfiedData,
            backgroundColor: "rgba(16, 185, 129, 0.6)",
            borderColor: "rgba(16, 185, 129, 1)",
            borderWidth: 2,
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: true,
        plugins: {
          legend: {
            display: true,
            position: "bottom",
            labels: { color: "#cbd5e1", padding: 15 },
          },
          tooltip: {
            backgroundColor: "rgba(15, 23, 42, 0.9)",
            titleColor: "#f1f5f9",
            bodyColor: "#cbd5e1",
          },
        },
        scales: {
          y: {
            beginAtZero: true,
            title: { display: true, text: "Unidades", color: "#cbd5e1" },
            ticks: { color: "#94a3b8" },
            grid: { color: "#334155" },
          },
          x: {
            ticks: { color: "#94a3b8", maxRotation: 45, minRotation: 45 },
            grid: { display: false },
          },
        },
      },
    });
  }

  // 4. Gráfica de Quiebres
  function createStockoutChart(categoriesData) {
    const ctx = document.getElementById("stockoutChart");
    if (!ctx) return;

    const labels = [];
    const data = [];
    const colors = [];

    for (let i = 1; i <= 6; i++) {
      const cat = categoriesData[i];
      labels.push(cat.nombre);
      data.push(cat.quiebres);
      colors.push(categoryColors[i].border);
    }

    charts.stockout = new Chart(ctx, {
      type: "bar",
      data: {
        labels,
        datasets: [
          {
            label: "Días con Quiebre",
            data,
            backgroundColor: colors.map((c) => c.replace("1)", "0.6)")),
            borderColor: colors,
            borderWidth: 2,
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: true,
        plugins: {
          legend: { display: false },
          tooltip: {
            backgroundColor: "rgba(15, 23, 42, 0.9)",
            titleColor: "#f1f5f9",
            bodyColor: "#cbd5e1",
          },
        },
        scales: {
          y: {
            beginAtZero: true,
            title: { display: true, text: "Días", color: "#cbd5e1" },
            ticks: { color: "#94a3b8", stepSize: 1 },
            grid: { color: "#334155" },
          },
          x: {
            ticks: { color: "#94a3b8", maxRotation: 45, minRotation: 45 },
            grid: { display: false },
          },
        },
      },
    });
  }

  // 5. Gráfica de Pedidos
  function createOrdersChart(categoriesData) {
    const ctx = document.getElementById("ordersChart");
    if (!ctx) return;

    const labels = [];
    const data = [];
    const colors = [];

    for (let i = 1; i <= 6; i++) {
      const cat = categoriesData[i];
      labels.push(cat.nombre);
      data.push(cat.pedidos);
      colors.push(categoryColors[i].border);
    }

    charts.orders = new Chart(ctx, {
      type: "doughnut",
      data: {
        labels,
        datasets: [
          {
            label: "Pedidos Recibidos",
            data,
            backgroundColor: colors.map((c) => c.replace("1)", "0.7)")),
            borderColor: colors,
            borderWidth: 2,
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: true,
        plugins: {
          legend: {
            display: true,
            position: "bottom",
            labels: { color: "#cbd5e1", padding: 15, font: { size: 11 } },
          },
          tooltip: {
            backgroundColor: "rgba(15, 23, 42, 0.9)",
            titleColor: "#f1f5f9",
            bodyColor: "#cbd5e1",
          },
        },
      },
    });
  }

  // 6. Gráfica de Distribución de Demanda
  function createDemandDistributionChart() {
    const ctx = document.getElementById("demandDistChart");
    if (!ctx) return;

    // Crear histograma de demanda
    const demands = simulationData.map((d) => d.demanda);
    const min = Math.min(...demands);
    const max = Math.max(...demands);
    const bins = 10;
    const binSize = Math.ceil((max - min) / bins);

    const histogram = new Array(bins).fill(0);
    const labels = [];

    for (let i = 0; i < bins; i++) {
      const start = min + i * binSize;
      const end = start + binSize;
      labels.push(`${start}-${end}`);
    }

    demands.forEach((demand) => {
      const binIndex = Math.min(Math.floor((demand - min) / binSize), bins - 1);
      histogram[binIndex]++;
    });

    charts.distribution = new Chart(ctx, {
      type: "bar",
      data: {
        labels,
        datasets: [
          {
            label: "Frecuencia",
            data: histogram,
            backgroundColor: "rgba(99, 102, 241, 0.6)",
            borderColor: "rgba(99, 102, 241, 1)",
            borderWidth: 2,
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: true,
        plugins: {
          legend: { display: false },
          tooltip: {
            backgroundColor: "rgba(15, 23, 42, 0.9)",
            titleColor: "#f1f5f9",
            bodyColor: "#cbd5e1",
          },
        },
        scales: {
          y: {
            beginAtZero: true,
            title: { display: true, text: "Frecuencia", color: "#cbd5e1" },
            ticks: { color: "#94a3b8", stepSize: 1 },
            grid: { color: "#334155" },
          },
          x: {
            title: {
              display: true,
              text: "Rango de Demanda",
              color: "#cbd5e1",
            },
            ticks: { color: "#94a3b8", maxRotation: 45, minRotation: 45 },
            grid: { display: false },
          },
        },
      },
    });
  }

  // Función para aplicar el inventario a todos los tipos
  function aplicarInventarioATodos() {
    const valor = document.getElementById("ia1").value;
    for (let i = 1; i <= 6; i++) {
      document.getElementById(`ia${i}`).value = valor;
    }
  }

  // Función para aplicar un escenario predefinido
  function applyScenario() {
    const scenario = this.value;

    switch (scenario) {
      case "base":
        document.getElementById("r").value = 200;
        document.getElementById("q").value = 300;
        document.getElementById("l").value = 3;
        document.getElementById("dd_min").value = 50;
        document.getElementById("dd_max").value = 150;
        break;

      case "alta_demanda":
        document.getElementById("dd_min").value = 100;
        document.getElementById("dd_max").value = 220;
        break;

      case "lead_alto":
        document.getElementById("l").value = 5;
        break;

      case "stock_seguridad":
        document.getElementById("r").value = 300;
        break;

      case "pedido_chico":
        document.getElementById("q").value = 150;
        break;
    }
  }

  // Función para exportar a CSV
  function exportToCSV() {
    if (simulationData.length === 0) {
      alert("No hay datos para exportar");
      return;
    }

    // Encabezados
    let csv =
      "Día,Tipo,Demanda,Inv. Inicial,Recibido,Atendido,Faltante,Inv. Final,Pedido Pend.,Días Rest.,Pedidos Acum.,Días Quiebre\n";

    // Datos
    simulationData.forEach((dia) => {
      csv +=
        `"${dia.dia}","${dia.nombreTipo}",${dia.demanda},${dia.ia_inicial},` +
        `${dia.recepcion || 0},${dia.atendido},${dia.insatisfecho || 0},` +
        `${dia.ia_final},"${dia.pp_final ? "Sí" : "No"}",` +
        `"${dia.pp_final ? dia.tre_final : "-"}",${dia.np_acumulado},${
          dia.dq_acumulado
        }\n`;
    });

    // Crear y descargar archivo
    const blob = new Blob(["\uFEFF" + csv], {
      type: "text/csv;charset=utf-8;",
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `simulacion_inventario_${new Date()
      .toISOString()
      .slice(0, 10)}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  }

  // Función para reiniciar el formulario
  function resetForm() {
    form.reset();
    resultsSection.style.display = "none";
    simulationData = [];
    tableBody.innerHTML = "";
    sortColumn = null;
    sortDirection = "asc";

    // Destruir todas las gráficas
    Object.values(charts).forEach((chart) => {
      if (chart) chart.destroy();
    });
    charts = {};
  }
});
