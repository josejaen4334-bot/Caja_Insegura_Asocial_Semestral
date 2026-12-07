/* reportes.js: reportes exportables (CSV e impresión) con datos reales de la API. Va después de guard.js
 * en las páginas de reportes (médicos y administradores). Si un endpoint falla, el reporte avisa
 * en vez de mostrar números inventados. */
document.addEventListener("DOMContentLoaded", function () {
    "use strict";

    // Arma la página de reportes: tarjetas por reporte, vista previa, CSV e impresión.
    function iniciarReportesExportables() {
        var APP = window.APP;
        if (!APP || document.body.getAttribute("data-page") !== "reportes") return;
        var s = APP.obtenerSesion();
        if (!s) return;

        var principal = document.querySelector("main");
        if (!principal) return;

        // Devuelve la lista de una respuesta de la API.
        function extraerLista(r) {
            if (Array.isArray(r)) return r;
            if (r && typeof r === "object") return r.items || r.data || r.resultados || [];
            return [];
        }
        // Crea un elemento HTML con atributos e hijos usando solo textContent.
        function crearElemento(tag, props, hijos) {
            var n = document.createElement(tag);
            Object.keys(props || {}).forEach(function (k) {
                var v = props[k];
                if (v == null || v === false) return;
                if (k === "text") n.textContent = v;
                else if (k === "class") n.className = v;
                else if (k.indexOf("on") === 0) n.addEventListener(k.slice(2), v);
                else n.setAttribute(k, v === true ? "" : v);
            });
            (hijos || []).forEach(function (c) { if (c != null) n.appendChild(typeof c === "string" ? document.createTextNode(c) : c); });
            return n;
        }
        // Agrega un cero a la izquierda a los números menores de 10.
        function rellenarConCero(n) { return (n < 10 ? "0" : "") + n; }
        // Muestra una fecha como dd/MM/yyyy.
        function formatearFechaDiaMesAnio(v) {
            var m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(v || ""));
            return m ? m[3] + "/" + m[2] + "/" + m[1] : v == null ? "" : String(v);
        }
        // Muestra un monto como $0.00.
        function formatearDineroConDecimales(n) { return "$" + (Number(n) || 0).toFixed(2); }
        // Agrupa las filas por una clave y devuelve los grupos ordenados.
        function agruparFilasPorClave(filas, clave) {
            var m = {};
            filas.forEach(function (f) { var k = clave(f) || "Sin dato"; (m[k] = m[k] || []).push(f); });
            return Object.keys(m).sort().map(function (k) { return { clave: k, filas: m[k] }; });
        }
        // Devuelve la fecha de hoy como yyyy-MM-dd.
        function obtenerFechaDeHoyISO() { var d = new Date(); return d.getFullYear() + "-" + rellenarConCero(d.getMonth() + 1) + "-" + rellenarConCero(d.getDate()); }

        var ESTADOS = ["Programada", "Atendida", "Cancelada", "No asistió"];
        // Devuelve el estado de la cita (Programada si viene vacío).
        function obtenerEstadoDeCita(c) { return c.estado || "Programada"; }
        // Deja la hora como HH:mm.
        function recortarHoraAHoraYMinutos(v) { return String(v || "").slice(0, 5); }

        var REPORTES = [
            {
                id: "citasEstado", titulo: "Citas por estado", desc: "Cuántas citas están programadas, atendidas, canceladas o sin asistencia.",
                rutas: ["/citas"],
                enc: ["Estado", "Cantidad"],
                // Arma las filas del reporte con los datos descargados de la API.
                filas: function (d) {
                    return ESTADOS.map(function (e) { return [e, d[0].filter(function (c) { return obtenerEstadoDeCita(c) === e; }).length]; });
                }
            },
            {
                id: "citasMedico", titulo: "Citas por médico", desc: "Carga de trabajo de cada médico.",
                rutas: ["/citas"],
                enc: ["Médico", "Total", "Programadas", "Atendidas", "Canceladas", "No asistió"],
                // Arma las filas del reporte con los datos descargados de la API.
                filas: function (d) {
                    return agruparFilasPorClave(d[0], function (c) { return c.medico; }).map(function (g) {
                        // Cuenta las citas de un grupo que tienen ese estado.
                        function contarCitasConEstado(e) { return g.filas.filter(function (c) { return obtenerEstadoDeCita(c) === e; }).length; }
                        return [g.clave, g.filas.length, contarCitasConEstado("Programada"), contarCitasConEstado("Atendida"), contarCitasConEstado("Cancelada"), contarCitasConEstado("No asistió")];
                    });
                }
            },
            {
                id: "agenda", titulo: "Agenda de citas", desc: "Listado completo ordenado por fecha y hora.",
                rutas: ["/citas"],
                enc: ["Fecha", "Hora", "Paciente", "Médico", "Motivo", "Estado"],
                // Arma las filas del reporte con los datos descargados de la API.
                filas: function (d) {
                    return d[0].slice().sort(function (a, b) { return (String(a.fecha) + String(a.hora)).localeCompare(String(b.fecha) + String(b.hora)); })
                        .map(function (c) { return [formatearFechaDiaMesAnio(c.fecha), recortarHoraAHoraYMinutos(c.hora), c.paciente, c.medico, c.motivo, obtenerEstadoDeCita(c)]; });
                }
            },
            {
                id: "pacientes", titulo: "Directorio de pacientes", desc: "Datos de contacto de los pacientes registrados.",
                rutas: ["/pacientes"],
                enc: ["Nombre", "Cédula", "Teléfono", "Correo", "Fecha de nacimiento"],
                // Arma las filas del reporte con los datos descargados de la API.
                filas: function (d) {
                    return d[0].map(function (p) { return [p.nombreCompleto || p.nombre, p.cedula, p.telefono, p.correo, formatearFechaDiaMesAnio(p.fechaNacimiento)]; });
                }
            },
            {
                id: "consultas", titulo: "Consultas por médico", desc: "Cantidad de consultas registradas por cada médico.",
                rutas: ["/consultas"],
                enc: ["Médico", "Consultas"],
                // Arma las filas del reporte con los datos descargados de la API.
                filas: function (d) {
                    return agruparFilasPorClave(d[0], function (c) { return c.medico; }).map(function (g) { return [g.clave, g.filas.length]; });
                }
            },
            {
                id: "expedientes", titulo: "Expedientes por estado", desc: "Expedientes activos, pendientes e inactivos.",
                rutas: ["/expedientes"],
                enc: ["Estado", "Cantidad"],
                // Arma las filas del reporte con los datos descargados de la API.
                filas: function (d) {
                    return agruparFilasPorClave(d[0], function (e) { return e.estado || "Activo"; }).map(function (g) { return [g.clave, g.filas.length]; });
                }
            }
        ];

        // Facturación solo para Administración
        if (s.rol === "Admin") {
            REPORTES.push({
                id: "facturacion", titulo: "Facturación por estado", desc: "Facturas y montos pagados, pendientes y anulados.",
                rutas: ["/facturas"],
                enc: ["Estado", "Facturas", "Monto total"],
                // Arma las filas del reporte con los datos descargados de la API.
                filas: function (d) {
                    return agruparFilasPorClave(d[0], function (f) { return f.estado || "Pendiente"; }).map(function (g) {
                        return [g.clave, g.filas.length, formatearDineroConDecimales(g.filas.reduce(function (a, f) { return a + (Number(f.total) || 0); }, 0))];
                    });
                }
            });
        }

        var vista = crearElemento("div", { class: "rep-prev", "aria-live": "polite" });
        var activo = null;

        // Descarga los datos del reporte elegido y muestra la vista previa con sus botones.
        function mostrarReporteSeleccionado(rep, boton) {
            Array.prototype.forEach.call(document.querySelectorAll(".rep-card"), function (b) { b.setAttribute("aria-pressed", b === boton ? "true" : "false"); });
            vista.textContent = "";
            vista.appendChild(crearElemento("p", { class: "rep-msg", text: "Generando reporte..." }));
            Promise.all(rep.rutas.map(function (r) { return APP.llamarApi(r).then(extraerLista); })).then(function (datos) {
                var filas = rep.filas(datos);
                activo = { rep: rep, filas: filas };
                vista.textContent = "";
                var generado = new Date().toLocaleString("es-PA");
                vista.appendChild(crearElemento("div", { class: "rep-prev-h" }, [
                    crearElemento("div", {}, [crearElemento("h3", { text: rep.titulo }), crearElemento("small", { class: "muted", text: "Generado el " + generado + " · " + filas.length + (filas.length === 1 ? " fila" : " filas") })]),
                    crearElemento("div", { class: "rep-acc" }, [
                        crearElemento("button", { type: "button", text: "Descargar CSV", onclick: function () {
                            if (!filas.length) { APP.mostrarAviso("Este reporte no tiene datos para exportar.", true); return; }
                            APP.descargarArchivoCSV("reporte-" + rep.id + "-" + obtenerFechaDeHoyISO(), rep.enc, filas);
                        } }),
                        crearElemento("button", { type: "button", class: "sec", text: "Imprimir / PDF", onclick: function () {
                            document.body.classList.add("imprimiendo-reporte");
                            window.addEventListener("afterprint", function quitar() {
                                document.body.classList.remove("imprimiendo-reporte");
                                window.removeEventListener("afterprint", quitar);
                            });
                            window.print();
                        } })
                    ])
                ]));
                if (!filas.length) { vista.appendChild(crearElemento("p", { class: "rep-msg", text: "Aún no hay datos para este reporte." })); return; }
                vista.appendChild(crearElemento("div", { class: "rep-tabla" }, [
                    crearElemento("table", {}, [
                        crearElemento("thead", {}, [crearElemento("tr", {}, rep.enc.map(function (c) { return crearElemento("th", { text: c }); }))]),
                        crearElemento("tbody", {}, filas.map(function (f) { return crearElemento("tr", {}, f.map(function (c) { return crearElemento("td", { text: c == null ? "" : String(c) }); })); }))
                    ])
                ]));
            }, function (err) {
                vista.textContent = "";
                vista.appendChild(crearElemento("p", { class: "rep-msg", text: (err && err.message) || "No se pudo generar el reporte." }));
            });
        }

        var tarjetas = REPORTES.map(function (rep) {
            var b = crearElemento("button", { type: "button", class: "rep-card", "aria-pressed": "false" }, [crearElemento("strong", { text: rep.titulo }), crearElemento("span", { text: rep.desc })]);
            b.addEventListener("click", function () { mostrarReporteSeleccionado(rep, b); });
            return b;
        });

        principal.appendChild(crearElemento("section", { class: "rep-panel", "aria-labelledby": "repTitulo" }, [
            crearElemento("h2", { id: "repTitulo", text: "Reportes exportables" }),
            crearElemento("p", { text: "Elige un reporte para ver la vista previa y descargarlo en CSV (se abre en Excel) o guardarlo como PDF." }),
            crearElemento("div", { class: "rep-grid" }, tarjetas),
            vista
        ]));
    }

    iniciarReportesExportables();
});
