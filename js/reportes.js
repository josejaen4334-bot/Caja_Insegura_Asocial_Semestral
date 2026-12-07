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
        if (!s) return;

        var principal = document.querySelector("main");
        if (!principal) return;

        function lista(r) {
            if (Array.isArray(r)) return r;
            if (r && typeof r === "object") return r.items || r.data || r.resultados || [];
            return [];
        }
        function h(tag, props, hijos) {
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
        function pad(n) { return (n < 10 ? "0" : "") + n; }
        function fecha(v) {
            var m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(v || ""));
            return m ? m[3] + "/" + m[2] + "/" + m[1] : v == null ? "" : String(v);
        }
        function dinero(n) { return "$" + (Number(n) || 0).toFixed(2); }
        function agrupar(filas, clave) {
            var m = {};
            filas.forEach(function (f) { var k = clave(f) || "Sin dato"; (m[k] = m[k] || []).push(f); });
            return Object.keys(m).sort().map(function (k) { return { clave: k, filas: m[k] }; });
        }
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
                }
            },
            {
                id: "citasMedico", titulo: "Citas por médico", desc: "Carga de trabajo de cada médico.",
                rutas: ["/citas"],
                enc: ["Médico", "Total", "Pendientes", "Confirmadas", "Canceladas"],
                filas: function (d) {
                    return agrupar(d[0], function (c) { return c.medico; }).map(function (g) {
                        function n(e) { return g.filas.filter(function (c) { return estadoCita(c.estado) === e; }).length; }
                        return [g.clave, g.filas.length, n("Pendiente"), n("Confirmada"), n("Cancelada")];
                    });
                }
            },
            {
                id: "agenda", titulo: "Agenda de citas", desc: "Listado completo ordenado por fecha y hora.",
                rutas: ["/citas"],
                enc: ["Fecha", "Hora", "Paciente", "Médico", "Motivo", "Estado"],
                filas: function (d) {
                    return d[0].slice().sort(function (a, b) { return (String(a.fecha) + String(a.hora)).localeCompare(String(b.fecha) + String(b.hora)); })
                        .map(function (c) { return [fecha(c.fecha), String(c.hora || "").slice(0, 5), c.paciente, c.medico, c.motivo, c.estado || "Programada"]; });
                }
            },
            {
                id: "pacientes", titulo: "Directorio de pacientes", desc: "Datos de contacto de los pacientes registrados.",
                rutas: ["/pacientes"],
                enc: ["Nombre", "Cédula", "Teléfono", "Correo", "Fecha de nacimiento"],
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
                }
            },
            {
                id: "expedientes", titulo: "Expedientes por estado", desc: "Expedientes activos, pendientes e inactivos.",
                rutas: ["/expedientes"],
                enc: ["Estado", "Cantidad"],
                filas: function (d) {
                    return agrupar(d[0], function (e) { return e.estado || "Activo"; }).map(function (g) { return [g.clave, g.filas.length]; });
                }
            }
        ];

        // Facturación solo para Administración
        if (s.rol === "Admin") {
            REPORTES.push({
                id: "facturacion", titulo: "Facturación por estado", desc: "Facturas y montos pagados, pendientes y anulados.",
                rutas: ["/facturas"],
                enc: ["Estado", "Facturas", "Monto total"],
                filas: function (d) {
                    return agrupar(d[0], function (f) { return f.estado || "Pendiente"; }).map(function (g) {
                        return [g.clave, g.filas.length, dinero(g.filas.reduce(function (a, f) { return a + (Number(f.monto) || 0); }, 0))];
                    });
                }
            });
        }

        var vista = h("div", { class: "rep-prev", "aria-live": "polite" });
        var activo = null;

        function mostrar(rep, boton) {
            Array.prototype.forEach.call(document.querySelectorAll(".rep-card"), function (b) { b.setAttribute("aria-pressed", b === boton ? "true" : "false"); });
            vista.textContent = "";
            vista.appendChild(h("p", { class: "rep-msg", text: "Generando reporte..." }));
            Promise.all(rep.rutas.map(function (r) { return APP.api(r).then(lista); })).then(function (datos) {
                var filas = rep.filas(datos);
                activo = { rep: rep, filas: filas };
                vista.textContent = "";
                var generado = new Date().toLocaleString("es-PA");
                vista.appendChild(h("div", { class: "rep-prev-h" }, [
                    h("div", {}, [h("h3", { text: rep.titulo }), h("small", { class: "muted", text: "Generado el " + generado + " · " + filas.length + (filas.length === 1 ? " fila" : " filas") })]),
                    h("div", { class: "rep-acc" }, [
                        h("button", { type: "button", text: "Descargar CSV", onclick: function () {
                            if (!filas.length) { APP.toast("Este reporte no tiene datos para exportar.", true); return; }
                            APP.descargarCSV("reporte-" + rep.id + "-" + hoy(), rep.enc, filas);
                        } }),
                        h("button", { type: "button", class: "sec", text: "Imprimir / PDF", onclick: function () {
                            document.body.classList.add("imprimiendo-reporte");
                            window.addEventListener("afterprint", function quitar() {
                                document.body.classList.remove("imprimiendo-reporte");
                                window.removeEventListener("afterprint", quitar);
                            });
                            window.print();
                        } })
                    ])
                ]));
                if (!filas.length) { vista.appendChild(h("p", { class: "rep-msg", text: "Aún no hay datos para este reporte." })); return; }
                vista.appendChild(h("div", { class: "rep-tabla" }, [
                    h("table", {}, [
                        h("thead", {}, [h("tr", {}, rep.enc.map(function (c) { return h("th", { text: c }); }))]),
                        h("tbody", {}, filas.map(function (f) { return h("tr", {}, f.map(function (c) { return h("td", { text: c == null ? "" : String(c) }); })); }))
                    ])
                ]));
            }, function (err) {
                vista.textContent = "";
                vista.appendChild(h("p", { class: "rep-msg", text: (err && err.message) || "No se pudo generar el reporte." }));
            });
        }

        var tarjetas = REPORTES.map(function (rep) {
            var b = h("button", { type: "button", class: "rep-card", "aria-pressed": "false" }, [h("strong", { text: rep.titulo }), h("span", { text: rep.desc })]);
            b.addEventListener("click", function () { mostrar(rep, b); });
            return b;
        });

        principal.appendChild(h("section", { class: "rep-panel", "aria-labelledby": "repTitulo" }, [
            h("h2", { id: "repTitulo", text: "Reportes exportables" }),
            h("p", { text: "Elige un reporte para ver la vista previa y descargarlo en CSV (se abre en Excel) o guardarlo como PDF." }),
            h("div", { class: "rep-grid" }, tarjetas),
            vista
        ]));
    }

    if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", iniciar);
    else iniciar();
})();
