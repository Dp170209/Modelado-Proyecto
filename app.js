// app.js
document.addEventListener('DOMContentLoaded', function() {
    // Mapeo de tipos de producto
    const tiposProducto = {
        1: 'Electrodomésticos',
        2: 'Tecnología',
        3: 'Muebles',
        4: 'Electrodomésticos pequeños',
        5: 'Climatización',
        6: 'Accesorios'
    };

    // Variables globales
    let simulationData = [];
    let currentFilter = 'todos';

    // Elementos del DOM
    const form = document.querySelector('.parameters');
    const resultsSection = document.getElementById('resultsSection');
    const tableBody = document.getElementById('tableBody');
    const btnSimular = document.getElementById('btnSimular');
    const btnReset = document.getElementById('btnReset');
    const btnAplicarInventario = document.getElementById('btnAplicarInventario');
    const btnExport = document.getElementById('btnExport');
    const filterType = document.getElementById('filterType');
    const scenarioSelect = document.getElementById('scenario');

    // Inicialización
    initEventListeners();

    // Función para inicializar los event listeners
    function initEventListeners() {
        btnSimular.addEventListener('click', runSimulation);
        btnReset.addEventListener('click', resetForm);
        btnAplicarInventario.addEventListener('click', aplicarInventarioATodos);
        btnExport.addEventListener('click', exportToCSV);
        filterType.addEventListener('change', filterTable);
        scenarioSelect.addEventListener('change', applyScenario);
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
        const seed = parseInt(document.getElementById('seed').value);
        const dias = parseInt(document.getElementById('dias').value);
        const R = parseInt(document.getElementById('r').value);
        const Q = parseInt(document.getElementById('q').value);
        const L = parseInt(document.getElementById('l').value);
        const ddMin = parseInt(document.getElementById('dd_min').value);
        const ddMax = parseInt(document.getElementById('dd_max').value);

        // Inicializar inventario
        let IA = {
            1: parseInt(document.getElementById('ia1').value),
            2: parseInt(document.getElementById('ia2').value),
            3: parseInt(document.getElementById('ia3').value),
            4: parseInt(document.getElementById('ia4').value),
            5: parseInt(document.getElementById('ia5').value),
            6: parseInt(document.getElementById('ia6').value)
        };

        // Inicializar estado del sistema
        let PP = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0, 6: 0 };
        let TRE = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0, 6: 0 };
        let DST = 0; // Demanda Satisfecha Total
        let DIT = 0; // Demanda Insatisfecha Total
        let NP = 0;  // Número de Pedidos
        let DQ = 0;  // Días con Quiebre

        // Inicializar generador de números aleatorios
        const rng = new SeededRandom(seed);

        // Arreglo para almacenar los resultados diarios
        simulationData = [];

        // Simulación día por día
        for (let DA = 1; DA <= dias; DA++) {
            // Paso A: Actualizar entregas
            for (let i = 1; i <= 6; i++) {
                if (PP[i] === 1) {
                    TRE[i]--;
                    if (TRE[i] === 0) {
                        IA[i] += Q;
                        PP[i] = 0;
                    }
                }
            }

            // Guardar inventario inicial (después de actualizaciones)
            const IA_inicial = { ...IA };

            // Paso B: Seleccionar tipo de producto y demanda
            const TPD = rng.nextInt(1, 6);
            const DD = rng.nextInt(ddMin, ddMax);

            // Variables para el registro diario
            let recepcion = 0;
            let sat = 0;
            let ins = 0;
            let IA_fin = 0;
            let PP_fin = 0;
            let TRE_fin = 0;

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
            IA_fin = IA[TPD];
            PP_fin = PP[TPD];
            TRE_fin = TRE[TPD];

            // Paso D: Evaluar reorden (solo para el tipo seleccionado)
            if (IA[TPD] <= R && PP[TPD] === 0) {
                PP[TPD] = 1;
                TRE[TPD] = L;
                NP++;
                // Actualizar valores para el registro si es necesario
                PP_fin = 1;
                TRE_fin = L;
            }

            // Guardar datos del día
            simulationData.push({
                dia: DA,
                tipo: TPD,
                nombreTipo: tiposProducto[TPD],
                demanda: DD,
                ia_inicial: IA_inicial[TPD],
                recepcion: (PP[TPD] === 1 && TRE[TPD] === L - 1) ? Q : 0,
                atendido: sat,
                insatisfecho: ins,
                ia_final: IA_fin,
                pp_final: PP_fin,
                tre_final: TRE_fin,
                np_acumulado: NP,
                dq_acumulado: DQ
            });
        }

        // Calcular métricas finales
        const TD = DST + DIT;
        const NS = TD > 0 ? (DST / TD * 100).toFixed(2) : 0;

        // Mostrar resultados
        showResults(NS, TD, DQ, NP, IA);
        renderTable();
        resultsSection.style.display = 'block';

        // Desplazarse a la sección de resultados
        resultsSection.scrollIntoView({ behavior: 'smooth' });
    }

    // Función para validar los inputs
    function validateInputs() {
        const ddMin = parseInt(document.getElementById('dd_min').value);
        const ddMax = parseInt(document.getElementById('dd_max').value);
        
        if (ddMin > ddMax) {
            alert('El valor mínimo de demanda no puede ser mayor que el máximo');
            return false;
        }

        const dias = parseInt(document.getElementById('dias').value);
        if (dias <= 0) {
            alert('El número de días debe ser mayor a 0');
            return false;
        }

        const q = parseInt(document.getElementById('q').value);
        if (q <= 0) {
            alert('La cantidad de pedido (Q) debe ser mayor a 0');
            return false;
        }

        const l = parseInt(document.getElementById('l').value);
        if (l < 1) {
            alert('El tiempo de entrega (L) debe ser al menos 1');
            return false;
        }

        return true;
    }

    // Función para mostrar los resultados
    function showResults(ns, td, dq, np, inventarioFinal) {
        // Actualizar tarjetas de resumen
        document.getElementById('ns').textContent = `${ns}%`;
        document.getElementById('td').textContent = td.toLocaleString();
        document.getElementById('dq').textContent = dq;
        document.getElementById('np').textContent = np;

        // Actualizar inventario final
        const finalInventory = document.getElementById('finalInventory');
        finalInventory.innerHTML = '';

        for (let i = 1; i <= 6; i++) {
            const div = document.createElement('div');
            div.className = 'form-group';
            div.innerHTML = `
                <label>${tiposProducto[i]}:</label>
                <div class="inventory-value">${inventarioFinal[i].toLocaleString()}</div>
            `;
            finalInventory.appendChild(div);
        }
    }

    // Función para renderizar la tabla
    function renderTable() {
        tableBody.innerHTML = '';
        
        const filteredData = currentFilter === 'todos' 
            ? simulationData 
            : simulationData.filter(item => item.tipo.toString() === currentFilter);

        filteredData.forEach(dia => {
            const row = document.createElement('tr');
            
            // Resaltar filas con demanda insatisfecha
            if (dia.insatisfecho > 0) {
                row.classList.add('highlight');
            }

            row.innerHTML = `
                <td>${dia.dia}</td>
                <td>${dia.nombreTipo}</td>
                <td>${dia.demanda}</td>
                <td>${dia.ia_inicial}</td>
                <td>${dia.recepcion > 0 ? dia.recepcion : '-'}</td>
                <td>${dia.atendido}</td>
                <td class="${dia.insatisfecho > 0 ? 'text-danger' : ''}">
                    ${dia.insatisfecho > 0 ? dia.insatisfecho : '-'}
                </td>
                <td>${dia.ia_final}</td>
                <td>${dia.pp_final ? 'Sí' : 'No'}</td>
                <td>${dia.pp_final ? dia.tre_final : '-'}</td>
                <td>${dia.np_acumulado}</td>
                <td>${dia.dq_acumulado}</td>
            `;

            tableBody.appendChild(row);
        });
    }

    // Función para filtrar la tabla por tipo de producto
    function filterTable() {
        currentFilter = this.value;
        renderTable();
    }

    // Función para aplicar el inventario a todos los tipos
    function aplicarInventarioATodos() {
        const valor = document.getElementById('ia1').value;
        for (let i = 1; i <= 6; i++) {
            document.getElementById(`ia${i}`).value = valor;
        }
    }

    // Función para aplicar un escenario predefinido
    function applyScenario() {
        const scenario = this.value;
        
        switch (scenario) {
            case 'base':
                document.getElementById('r').value = 200;
                document.getElementById('q').value = 300;
                document.getElementById('l').value = 3;
                document.getElementById('dd_min').value = 50;
                document.getElementById('dd_max').value = 150;
                break;
                
            case 'alta_demanda':
                document.getElementById('dd_min').value = 100;
                document.getElementById('dd_max').value = 220;
                break;
                
            case 'lead_alto':
                document.getElementById('l').value = 5;
                break;
                
            case 'stock_seguridad':
                document.getElementById('r').value = 300;
                break;
                
            case 'pedido_chico':
                document.getElementById('q').value = 150;
                break;
        }
    }

    // Función para exportar a CSV
    function exportToCSV() {
        if (simulationData.length === 0) {
            alert('No hay datos para exportar');
            return;
        }

        // Encabezados
        let csv = 'Día,Tipo,Demanda,Inv. Inicial,Recibido,Atendido,Faltante,Inv. Final,Pedido Pend.,Días Rest.,Pedidos Acum.,Días Quiebre\n';
        
        // Datos
        simulationData.forEach(dia => {
            csv += `"${dia.dia}","${dia.nombreTipo}",${dia.demanda},${dia.ia_inicial},` +
                  `${dia.recepcion || 0},${dia.atendido},${dia.insatisfecho || 0},` +
                  `${dia.ia_final},"${dia.pp_final ? 'Sí' : 'No'}",` +
                  `"${dia.pp_final ? dia.tre_final : '-'}",${dia.np_acumulado},${dia.dq_acumulado}\n`;
        });

        // Crear y descargar archivo
        const blob = new Blob(["\uFEFF" + csv], { type: 'text/csv;charset=utf-8;' });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = `simulacion_inventario_${new Date().toISOString().slice(0, 10)}.csv`;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
    }

    // Función para reiniciar el formulario
    function resetForm() {
        form.reset();
        resultsSection.style.display = 'none';
        simulationData = [];
        tableBody.innerHTML = '';
    }
});