<<<<<<< HEAD
=======
<<<<<<< HEAD
>>>>>>> ab1f1370390e9a5c34081f9d805ada5634d9dbd6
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
<<<<<<< HEAD
=======
=======
/* reportes.js: reportes exportables (CSV e impresión/PDF) con datos reales de la API.
 * Se carga DESPUÉS de guard.js en las páginas Reportes (médicos y administradores).
 * Cada reporte descarga sus datos con APP.api(); si un endpoint falla (p. ej. falta de permiso),
 * el reporte avisa en vez de mostrar números inventados. */
(function () {
    "use strict";

    function iniciar() {
        var APP = window.APP;
        if (!APP || document.body.getAttribute("data-page") !== "reportes") return;
        var s = APP.session();
>>>>>>> 84d08aa923067abfa0dec6e387e150438164f16d
>>>>>>> ab1f1370390e9a5c34081f9d805ada5634d9dbd6
        if (!s) return;

        var principal = document.querySelector("main");
        if (!principal) return;

<<<<<<< HEAD
        // Devuelve la lista de una respuesta de la API.
        function extraerLista(r) {
=======
<<<<<<< HEAD
        // Devuelve la lista de una respuesta de la API.
        function extraerLista(r) {
=======
        function lista(r) {
>>>>>>> 84d08aa923067abfa0dec6e387e150438164f16d
>>>>>>> ab1f1370390e9a5c34081f9d805ada5634d9dbd6
            if (Array.isArray(r)) return r;
            if (r && typeof r === "object") return r.items || r.data || r.resultados || [];
            return [];
        }
<<<<<<< HEAD
        // Crea un elemento HTML con atributos e hijos usando solo textContent.
        function crearElemento(tag, props, hijos) {
=======
<<<<<<< HEAD
        // Crea un elemento HTML con atributos e hijos usando solo textContent.
        function crearElemento(tag, props, hijos) {
=======
        function h(tag, props, hijos) {
>>>>>>> 84d08aa923067abfa0dec6e387e150438164f16d
>>>>>>> ab1f1370390e9a5c34081f9d805ada5634d9dbd6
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
<<<<<<< HEAD
=======
<<<<<<< HEAD
>>>>>>> ab1f1370390e9a5c34081f9d805ada5634d9dbd6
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
<<<<<<< HEAD
=======
=======
        function pad(n) { return (n < 10 ? "0" : "") + n; }
        function fecha(v) {
            var m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(v || ""));
            return m ? m[3] + "/" + m[2] + "/" + m[1] : v == null ? "" : String(v);
        }
        function dinero(n) { return "$" + (Number(n) || 0).toFixed(2); }
        function agrupar(filas, clave) {
>>>>>>> 84d08aa923067abfa0dec6e387e150438164f16d
>>>>>>> ab1f1370390e9a5c34081f9d805ada5634d9dbd6
            var m = {};
            filas.forEach(function (f) { var k = clave(f) || "Sin dato"; (m[k] = m[k] || []).push(f); });
            return Object.keys(m).sort().map(function (k) { return { clave: k, filas: m[k] }; });
        }
<<<<<<< HEAD
=======
<<<<<<< HEAD
>>>>>>> ab1f1370390e9a5c34081f9d805ada5634d9dbd6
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
<<<<<<< HEAD
=======
=======
        function estadoCita(t) {
            t = String(t || "Programada");
            if (/^(confirmad|completad|finaliz)/i.test(t)) return "Confirmada";
            if (/^(cancelad|anulad)/i.test(t)) return "Cancelada";
            return "Pendiente";
        }
        function hoy() { var d = new Date(); return d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate()); }

        var REPORTES = [
            {
                id: "citasEstado", titulo: "Citas por estado", desc: "Cuántas citas están confirmadas, pendientes o canceladas.",
                rutas: ["/citas"],
                enc: ["Estado", "Cantidad"],
                filas: function (d) {
                    return agrupar(d[0], function (c) { return estadoCita(c.estado); }).map(function (g) { return [g.clave, g.filas.length]; });
>>>>>>> 84d08aa923067abfa0dec6e387e150438164f16d
>>>>>>> ab1f1370390e9a5c34081f9d805ada5634d9dbd6
                }
            },
            {
                id: "citasMedico", titulo: "Citas por médico", desc: "Carga de trabajo de cada médico.",
                rutas: ["/citas"],
<<<<<<< HEAD
=======
<<<<<<< HEAD
>>>>>>> ab1f1370390e9a5c34081f9d805ada5634d9dbd6
                enc: ["Médico", "Total", "Programadas", "Atendidas", "Canceladas", "No asistió"],
                // Arma las filas del reporte con los datos descargados de la API.
                filas: function (d) {
                    return agruparFilasPorClave(d[0], function (c) { return c.medico; }).map(function (g) {
                        // Cuenta las citas de un grupo que tienen ese estado.
                        function contarCitasConEstado(e) { return g.filas.filter(function (c) { return obtenerEstadoDeCita(c) === e; }).length; }
                        return [g.clave, g.filas.length, contarCitasConEstado("Programada"), contarCitasConEstado("Atendida"), contarCitasConEstado("Cancelada"), contarCitasConEstado("No asistió")];
<<<<<<< HEAD
=======
=======
                enc: ["Médico", "Total", "Pendientes", "Confirmadas", "Canceladas"],
                filas: function (d) {
                    return agrupar(d[0], function (c) { return c.medico; }).map(function (g) {
                        function n(e) { return g.filas.filter(function (c) { return estadoCita(c.estado) === e; }).length; }
                        return [g.clave, g.filas.length, n("Pendiente"), n("Confirmada"), n("Cancelada")];
>>>>>>> 84d08aa923067abfa0dec6e387e150438164f16d
>>>>>>> ab1f1370390e9a5c34081f9d805ada5634d9dbd6
                    });
                }
            },
            {
                id: "agenda", titulo: "Agenda de citas", desc: "Listado completo ordenado por fecha y hora.",
                rutas: ["/citas"],
                enc: ["Fecha", "Hora", "Paciente", "Médico", "Motivo", "Estado"],
<<<<<<< HEAD
=======
<<<<<<< HEAD
>>>>>>> ab1f1370390e9a5c34081f9d805ada5634d9dbd6
                // Arma las filas del reporte con los datos descargados de la API.
                filas: function (d) {
                    return d[0].slice().sort(function (a, b) { return (String(a.fecha) + String(a.hora)).localeCompare(String(b.fecha) + String(b.hora)); })
                        .map(function (c) { return [formatearFechaDiaMesAnio(c.fecha), recortarHoraAHoraYMinutos(c.hora), c.paciente, c.medico, c.motivo, obtenerEstadoDeCita(c)]; });
<<<<<<< HEAD
=======
=======
                filas: function (d) {
                    return d[0].slice().sort(function (a, b) { return (String(a.fecha) + String(a.hora)).localeCompare(String(b.fecha) + String(b.hora)); })
                        .map(function (c) { return [fecha(c.fecha), String(c.hora || "").slice(0, 5), c.paciente, c.medico, c.motivo, c.estado || "Programada"]; });
>>>>>>> 84d08aa923067abfa0dec6e387e150438164f16d
>>>>>>> ab1f1370390e9a5c34081f9d805ada5634d9dbd6
                }
            },
            {
                id: "pacientes", titulo: "Directorio de pacientes", desc: "Datos de contacto de los pacientes registrados.",
                rutas: ["/pacientes"],
                enc: ["Nombre", "Cédula", "Teléfono", "Correo", "Fecha de nacimiento"],
<<<<<<< HEAD
=======
<<<<<<< HEAD
>>>>>>> ab1f1370390e9a5c34081f9d805ada5634d9dbd6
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
<<<<<<< HEAD
=======
=======
                filas: function (d) {
                    return d[0].map(function (p) { return [p.nombre, p.cedula, p.telefono, p.correo, fecha(p.fechaNacimiento)]; });
                }
            },
            {
                id: "consultas", titulo: "Consultas por estado", desc: "Atenciones en espera, en curso y finalizadas.",
                rutas: ["/consultas"],
                enc: ["Estado", "Cantidad"],
                filas: function (d) {
                    return agrupar(d[0], function (c) { return c.estado || "En espera"; }).map(function (g) { return [g.clave, g.filas.length]; });
>>>>>>> 84d08aa923067abfa0dec6e387e150438164f16d
>>>>>>> ab1f1370390e9a5c34081f9d805ada5634d9dbd6
                }
            },
            {
                id: "expedientes", titulo: "Expedientes por estado", desc: "Expedientes activos, pendientes e inactivos.",
                rutas: ["/expedientes"],
                enc: ["Estado", "Cantidad"],
<<<<<<< HEAD
                // Arma las filas del reporte con los datos descargados de la API.
                filas: function (d) {
                    return agruparFilasPorClave(d[0], function (e) { return e.estado || "Activo"; }).map(function (g) { return [g.clave, g.filas.length]; });
=======
<<<<<<< HEAD
                // Arma las filas del reporte con los datos descargados de la API.
                filas: function (d) {
                    return agruparFilasPorClave(d[0], function (e) { return e.estado || "Activo"; }).map(function (g) { return [g.clave, g.filas.length]; });
=======
                filas: function (d) {
                    return agrupar(d[0], function (e) { return e.estado || "Activo"; }).map(function (g) { return [g.clave, g.filas.length]; });
>>>>>>> 84d08aa923067abfa0dec6e387e150438164f16d
>>>>>>> ab1f1370390e9a5c34081f9d805ada5634d9dbd6
                }
            }
        ];

        // Facturación solo para Administración
        if (s.rol === "Admin") {
            REPORTES.push({
                id: "facturacion", titulo: "Facturación por estado", desc: "Facturas y montos pagados, pendientes y anulados.",
                rutas: ["/facturas"],
                enc: ["Estado", "Facturas", "Monto total"],
<<<<<<< HEAD
=======
<<<<<<< HEAD
>>>>>>> ab1f1370390e9a5c34081f9d805ada5634d9dbd6
                // Arma las filas del reporte con los datos descargados de la API.
                filas: function (d) {
                    return agruparFilasPorClave(d[0], function (f) { return f.estado || "Pendiente"; }).map(function (g) {
                        return [g.clave, g.filas.length, formatearDineroConDecimales(g.filas.reduce(function (a, f) { return a + (Number(f.total) || 0); }, 0))];
<<<<<<< HEAD
=======
=======
                filas: function (d) {
                    return agrupar(d[0], function (f) { return f.estado || "Pendiente"; }).map(function (g) {
                        return [g.clave, g.filas.length, dinero(g.filas.reduce(function (a, f) { return a + (Number(f.monto) || 0); }, 0))];
>>>>>>> 84d08aa923067abfa0dec6e387e150438164f16d
>>>>>>> ab1f1370390e9a5c34081f9d805ada5634d9dbd6
                    });
                }
            });
        }

<<<<<<< HEAD
=======
<<<<<<< HEAD
>>>>>>> ab1f1370390e9a5c34081f9d805ada5634d9dbd6
        var vista = crearElemento("div", { class: "rep-prev", "aria-live": "polite" });
        var activo = null;

        // Descarga los datos del reporte elegido y muestra la vista previa con sus botones.
        function mostrarReporteSeleccionado(rep, boton) {
            Array.prototype.forEach.call(document.querySelectorAll(".rep-card"), function (b) { b.setAttribute("aria-pressed", b === boton ? "true" : "false"); });
            vista.textContent = "";
            vista.appendChild(crearElemento("p", { class: "rep-msg", text: "Generando reporte..." }));
            Promise.all(rep.rutas.map(function (r) { return APP.llamarApi(r).then(extraerLista); })).then(function (datos) {
<<<<<<< HEAD
=======
=======
        var vista = h("div", { class: "rep-prev", "aria-live": "polite" });
        var activo = null;

        function mostrar(rep, boton) {
            Array.prototype.forEach.call(document.querySelectorAll(".rep-card"), function (b) { b.setAttribute("aria-pressed", b === boton ? "true" : "false"); });
            vista.textContent = "";
            vista.appendChild(h("p", { class: "rep-msg", text: "Generando reporte..." }));
            Promise.all(rep.rutas.map(function (r) { return APP.api(r).then(lista); })).then(function (datos) {
>>>>>>> 84d08aa923067abfa0dec6e387e150438164f16d
>>>>>>> ab1f1370390e9a5c34081f9d805ada5634d9dbd6
                var filas = rep.filas(datos);
                activo = { rep: rep, filas: filas };
                vista.textContent = "";
                var generado = new Date().toLocaleString("es-PA");
<<<<<<< HEAD
=======
<<<<<<< HEAD
>>>>>>> ab1f1370390e9a5c34081f9d805ada5634d9dbd6
                vista.appendChild(crearElemento("div", { class: "rep-prev-h" }, [
                    crearElemento("div", {}, [crearElemento("h3", { text: rep.titulo }), crearElemento("small", { class: "muted", text: "Generado el " + generado + " · " + filas.length + (filas.length === 1 ? " fila" : " filas") })]),
                    crearElemento("div", { class: "rep-acc" }, [
                        crearElemento("button", { type: "button", text: "Descargar CSV", onclick: function () {
                            if (!filas.length) { APP.mostrarAviso("Este reporte no tiene datos para exportar.", true); return; }
                            APP.descargarArchivoCSV("reporte-" + rep.id + "-" + obtenerFechaDeHoyISO(), rep.enc, filas);
                        } }),
                        crearElemento("button", { type: "button", class: "sec", text: "Imprimir / PDF", onclick: function () {
<<<<<<< HEAD
=======
=======
                vista.appendChild(h("div", { class: "rep-prev-h" }, [
                    h("div", {}, [h("h3", { text: rep.titulo }), h("small", { class: "muted", text: "Generado el " + generado + " · " + filas.length + (filas.length === 1 ? " fila" : " filas") })]),
                    h("div", { class: "rep-acc" }, [
                        h("button", { type: "button", text: "Descargar CSV", onclick: function () {
                            if (!filas.length) { APP.toast("Este reporte no tiene datos para exportar.", true); return; }
                            APP.descargarCSV("reporte-" + rep.id + "-" + hoy(), rep.enc, filas);
                        } }),
                        h("button", { type: "button", class: "sec", text: "Imprimir / PDF", onclick: function () {
>>>>>>> 84d08aa923067abfa0dec6e387e150438164f16d
>>>>>>> ab1f1370390e9a5c34081f9d805ada5634d9dbd6
                            document.body.classList.add("imprimiendo-reporte");
                            window.addEventListener("afterprint", function quitar() {
                                document.body.classList.remove("imprimiendo-reporte");
                                window.removeEventListener("afterprint", quitar);
                            });
                            window.print();
                        } })
                    ])
                ]));
<<<<<<< HEAD
=======
<<<<<<< HEAD
>>>>>>> ab1f1370390e9a5c34081f9d805ada5634d9dbd6
                if (!filas.length) { vista.appendChild(crearElemento("p", { class: "rep-msg", text: "Aún no hay datos para este reporte." })); return; }
                vista.appendChild(crearElemento("div", { class: "rep-tabla" }, [
                    crearElemento("table", {}, [
                        crearElemento("thead", {}, [crearElemento("tr", {}, rep.enc.map(function (c) { return crearElemento("th", { text: c }); }))]),
                        crearElemento("tbody", {}, filas.map(function (f) { return crearElemento("tr", {}, f.map(function (c) { return crearElemento("td", { text: c == null ? "" : String(c) }); })); }))
<<<<<<< HEAD
=======
=======
                if (!filas.length) { vista.appendChild(h("p", { class: "rep-msg", text: "Aún no hay datos para este reporte." })); return; }
                vista.appendChild(h("div", { class: "rep-tabla" }, [
                    h("table", {}, [
                        h("thead", {}, [h("tr", {}, rep.enc.map(function (c) { return h("th", { text: c }); }))]),
                        h("tbody", {}, filas.map(function (f) { return h("tr", {}, f.map(function (c) { return h("td", { text: c == null ? "" : String(c) }); })); }))
>>>>>>> 84d08aa923067abfa0dec6e387e150438164f16d
>>>>>>> ab1f1370390e9a5c34081f9d805ada5634d9dbd6
                    ])
                ]));
            }, function (err) {
                vista.textContent = "";
<<<<<<< HEAD
                vista.appendChild(crearElemento("p", { class: "rep-msg", text: (err && err.message) || "No se pudo generar el reporte." }));
=======
<<<<<<< HEAD
                vista.appendChild(crearElemento("p", { class: "rep-msg", text: (err && err.message) || "No se pudo generar el reporte." }));
=======
                vista.appendChild(h("p", { class: "rep-msg", text: (err && err.message) || "No se pudo generar el reporte." }));
>>>>>>> 84d08aa923067abfa0dec6e387e150438164f16d
>>>>>>> ab1f1370390e9a5c34081f9d805ada5634d9dbd6
            });
        }

        var tarjetas = REPORTES.map(function (rep) {
<<<<<<< HEAD
=======
<<<<<<< HEAD
>>>>>>> ab1f1370390e9a5c34081f9d805ada5634d9dbd6
            var b = crearElemento("button", { type: "button", class: "rep-card", "aria-pressed": "false" }, [crearElemento("strong", { text: rep.titulo }), crearElemento("span", { text: rep.desc })]);
            b.addEventListener("click", function () { mostrarReporteSeleccionado(rep, b); });
            return b;
        });

        principal.appendChild(crearElemento("section", { class: "rep-panel", "aria-labelledby": "repTitulo" }, [
            crearElemento("h2", { id: "repTitulo", text: "Reportes exportables" }),
            crearElemento("p", { text: "Elige un reporte para ver la vista previa y descargarlo en CSV (se abre en Excel) o guardarlo como PDF." }),
            crearElemento("div", { class: "rep-grid" }, tarjetas),
<<<<<<< HEAD
=======
=======
            var b = h("button", { type: "button", class: "rep-card", "aria-pressed": "false" }, [h("strong", { text: rep.titulo }), h("span", { text: rep.desc })]);
            b.addEventListener("click", function () { mostrar(rep, b); });
            return b;
        });

        principal.appendChild(h("section", { class: "rep-panel", "aria-labelledby": "repTitulo" }, [
            h("h2", { id: "repTitulo", text: "Reportes exportables" }),
            h("p", { text: "Elige un reporte para ver la vista previa y descargarlo en CSV (se abre en Excel) o guardarlo como PDF." }),
            h("div", { class: "rep-grid" }, tarjetas),
>>>>>>> 84d08aa923067abfa0dec6e387e150438164f16d
>>>>>>> ab1f1370390e9a5c34081f9d805ada5634d9dbd6
            vista
        ]));
    }

<<<<<<< HEAD
    iniciarReportesExportables();
});
=======
<<<<<<< HEAD
    iniciarReportesExportables();
});
=======
    if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", iniciar);
    else iniciar();
})();
>>>>>>> 84d08aa923067abfa0dec6e387e150438164f16d
>>>>>>> ab1f1370390e9a5c34081f9d805ada5634d9dbd6
