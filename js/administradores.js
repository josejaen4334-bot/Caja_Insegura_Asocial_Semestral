/* administradores.js: portal de administradores (AdministradoresWeb/). Se carga con defer
 * DESPUÉS de guard.js (que expone window.APP, exige rol Admin por <html data-roles="Admin">
 * y enlaza [data-logout]). Despacha por <body data-page> y usa textContent (nunca
 * innerHTML) para los datos de la API. Endpoints (APP.API_BASE, JSON camelCase), los
 * mismos que usa js/app.js: GET/POST /pacientes, /citas, /consultas, /medicos,
 * /empleados y /facturas. GET acepta array o { items | data | resultados }.
 * Editar usa PUT {ruta}/{id} y solo aparece en filas que traen "id": el backend debe
 * exponer ese PUT. Las columnas de cada tabla deben coincidir con los <th> del HTML. */
(function () {
    "use strict";

    var APP = window.APP;
    if (!APP) return;

    // Si guard.js ya está redirigiendo (sin sesión o sin rol Admin), no hay nada que pintar.
    var sesion = APP.session();
    if (!sesion || sesion.rol !== "Admin") return;

    var pagina = document.body.getAttribute("data-page");

    // ---------- utilidades ----------
    function h(tag, props, hijos) {
        var n = document.createElement(tag);
        Object.keys(props || {}).forEach(function (k) {
            var v = props[k];
            if (v === false || v == null) return;
            if (k === "text") n.textContent = v;
            else if (k === "class") n.className = v;
            else if (k.indexOf("on") === 0) n.addEventListener(k.slice(2), v);
            else n.setAttribute(k, v === true ? "" : v);
        });
        (hijos || []).forEach(function (c) {
            if (c == null) return;
            n.appendChild(typeof c === "string" ? document.createTextNode(c) : c);
        });
        return n;
    }

    function lista(r) {
        if (Array.isArray(r)) return r;
        if (r && typeof r === "object") return r.items || r.data || r.resultados || [];
        return [];
    }

    // Carga de apoyo: si falla devuelve null y la página sigue funcionando.
    function cargar(ruta) {
        return APP.api(ruta).then(lista).catch(function () { return null; });
    }

    function pad(n) { return (n < 10 ? "0" : "") + n; }

    function hoyISO() {
        var d = new Date();
        return d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate());
    }

    function soloFecha(v) {
        var m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(v || ""));
        return m ? new Date(+m[1], +m[2] - 1, +m[3]) : null;
    }

    function fmtFecha(v) {
        var d = soloFecha(v);
        return d ? pad(d.getDate()) + "/" + pad(d.getMonth() + 1) + "/" + d.getFullYear() : v == null ? "" : String(v);
    }

    function fmtHora(v) {
        var s = v == null ? "" : String(v);
        return /^\d{2}:\d{2}/.test(s) ? s.slice(0, 5) : s;
    }

    function fmtDinero(v) {
        var n = Number(v);
        return isFinite(n) && v !== "" && v != null
            ? "$" + n.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })
            : "";
    }

    function norm(t) { return String(t == null ? "" : t).trim().toLowerCase(); }

    function fechaDe(c) { return String(c.fecha || "").slice(0, 10); }

    function unicos(arr) {
        return arr.filter(function (v, i) { return v && arr.indexOf(v) === i; });
    }

    function nombres(filas) {
        return unicos((filas || []).map(function (f) { return f.nombre; }));
    }

    // Estados -> color (misma lógica que el portal de médicos).
    function claseEstado(t) {
        t = String(t || "");
        if (/^(activ|finaliz|pagad|confirmad|completad)/i.test(t)) return "ok";
        if (/^(inactiv|anulad|cancelad|vencid)/i.test(t)) return "off";
        return "wait";
    }

    function clasesBadge(t) {
        return "badge " + { ok: "badge-confirmada", wait: "badge-pendiente", off: "badge-cancelada" }[claseEstado(t)];
    }

    // Agrupa los estados de una cita en los tres del filtro: Confirmada, Pendiente, Cancelada.
    function grupoCita(t) {
        t = String(t || "");
        if (/^(confirmad|completad|finaliz)/i.test(t)) return "Confirmada";
        if (/^(cancelad|anulad)/i.test(t)) return "Cancelada";
        return "Pendiente";
    }

    function ponerFecha() {
        var t = document.getElementById("fechaActual");
        if (!t) return;
        t.textContent = new Date().toLocaleDateString("es-PA", { weekday: "long", day: "numeric", month: "long", year: "numeric" }).toUpperCase();
        t.setAttribute("datetime", hoyISO());
    }

    // ---------- ventana modal con formulario (crear y editar) ----------
    function abrirModal(cfg) {
        var previo = document.activeElement;
        var error = h("p", { class: "form-error", role: "alert", hidden: true });
        var valores = cfg.valores || {};
        var inputs = {};
        var datalists = [];

        var campos = cfg.campos.map(function (c) {
            var control;
            var actual = valores[c.key] == null ? "" : String(valores[c.key]);
            if (c.type === "date") actual = actual.slice(0, 10);
            if (c.type === "time") actual = actual.slice(0, 5);

            if (c.opciones) {
                var ops = c.opciones.slice();
                if (actual && ops.indexOf(actual) === -1) ops.push(actual);
                control = h("select", { id: "f_" + c.key }, ops.map(function (o) {
                    return h("option", { value: o, text: o });
                }));
            } else {
                var conLista = c.sugerencias && c.sugerencias.length;
                control = h("input", {
                    id: "f_" + c.key,
                    type: c.type || "text",
                    step: c.type === "number" ? "0.01" : false,
                    min: c.type === "number" ? "0" : false,
                    list: conLista ? "dl_" + c.key : false,
                    autocomplete: "off"
                });
                if (conLista) {
                    datalists.push(h("datalist", { id: "dl_" + c.key }, c.sugerencias.map(function (o) {
                        return h("option", { value: o });
                    })));
                }
            }
            control.value = actual;
            inputs[c.key] = control;
            return h("label", { class: "field", for: "f_" + c.key }, [
                h("span", { text: c.label + (c.required ? " *" : "") }),
                control
            ]);
        });

        var guardar = h("button", { class: "btn", type: "submit", text: cfg.guardar || "Guardar" });
        var cancelar = h("button", { class: "btn sec", type: "button", text: "Cancelar" });
        var form = h("form", { class: "modal", novalidate: true }, [
            h("h2", { text: cfg.titulo }),
            h("div", { class: "fgrid" }, campos),
            error,
            h("div", { class: "modal-actions" }, [cancelar, guardar])
        ].concat(datalists));
        var fondo = h("div", { class: "modal-bg", role: "dialog", "aria-modal": "true", "aria-label": cfg.titulo }, [form]);

        function cerrar() {
            document.removeEventListener("keydown", alTeclear);
            fondo.remove();
            if (previo && previo.focus) previo.focus();
        }
        function alTeclear(e) { if (e.key === "Escape") cerrar(); }

        function fallo(texto, input) {
            error.textContent = texto;
            error.hidden = false;
            input.focus();
        }

        cancelar.addEventListener("click", cerrar);
        fondo.addEventListener("mousedown", function (e) { if (e.target === fondo) cerrar(); });
        document.addEventListener("keydown", alTeclear);

        form.addEventListener("submit", function (e) {
            e.preventDefault();
            error.hidden = true;

            var datos = {};
            for (var i = 0; i < cfg.campos.length; i++) {
                var c = cfg.campos[i];
                var v = inputs[c.key].value.trim();
                if (c.required && !v) return fallo("Completa el campo «" + c.label + "».", inputs[c.key]);
                if (v && c.type === "email" && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v)) {
                    return fallo("El correo no tiene un formato válido.", inputs[c.key]);
                }
                if (v && c.type === "number" && !isFinite(Number(v))) {
                    return fallo("«" + c.label + "» debe ser un número.", inputs[c.key]);
                }
                // Vacío: se omite al crear (un "" rompe fechas en el backend) y va como null al editar.
                if (v !== "") datos[c.key] = c.type === "number" ? Number(v) : v;
                else if (cfg.enBlanco !== undefined) datos[c.key] = cfg.enBlanco;
            }

            guardar.disabled = true;
            guardar.textContent = "Guardando...";
            Promise.resolve(cfg.alGuardar(datos)).then(cerrar, function (err) {
                error.textContent = err.message || "No se pudo guardar.";
                error.hidden = false;
                guardar.disabled = false;
                guardar.textContent = cfg.guardar || "Guardar";
            });
        });

        document.body.appendChild(fondo);
        var primero = form.querySelector("input,select");
        if (primero) primero.focus();
    }

    // ---------- tabla con búsqueda y filtro por estado ----------
    // Rellena <tbody id="tablaAgendaBody">; las cabeceras salen del HTML.
    function crearTabla(cfg) {
        var cuerpo = document.getElementById("tablaAgendaBody");
        if (!cuerpo) return null;
        var buscador = document.querySelector(".agenda-acciones input[type=search]");
        var selEstado = document.getElementById("filtroEstado");
        var contador = document.getElementById("cantidadRegistradosAgenda");
        var tabla = cuerpo.parentNode;
        var nCols = tabla.tHead && tabla.tHead.rows[0] ? tabla.tHead.rows[0].cells.length : cfg.columnas.length;

        var filas = [];
        var vista = "cargando";
        var errorCarga = null;

        var colEstado = cfg.columnas.filter(function (c) { return c.tipo === "estado"; })[0];

        function estadoDe(f) {
            var v = f.estado;
            return v == null || v === "" ? (colEstado && colEstado.porDefecto) || "" : String(v);
        }

        function texto(f, c) {
            if (c.calc) return c.calc(f, cfg.ctx || {});
            var v = f[c.key];
            if ((v == null || v === "") && c.porDefecto) v = c.porDefecto;
            if (c.tipo === "fecha") return fmtFecha(v);
            if (c.tipo === "hora") return fmtHora(v);
            if (c.tipo === "dinero") return fmtDinero(v);
            return v == null ? "" : String(v);
        }

        function coincide(f, estado) {
            return cfg.grupoEstado ? cfg.grupoEstado(estadoDe(f)) === estado : norm(estadoDe(f)) === norm(estado);
        }

        function visibles() {
            var t = buscador ? norm(buscador.value) : "";
            var e = selEstado ? selEstado.value : "";
            return filas.filter(function (f) {
                if (e && !coincide(f, e)) return false;
                if (!t) return true;
                return norm(cfg.columnas.map(function (c) { return texto(f, c); }).join(" ")).indexOf(t) !== -1;
            });
        }

        function mensaje(contenido) {
            cuerpo.appendChild(h("tr", {}, [h("td", { class: "estado-fila", colspan: String(nCols) }, contenido)]));
        }

        function ponerContador(n, total) {
            if (!contador) return;
            if (vista !== "ok") { contador.textContent = ""; return; }
            var etiqueta = total === 1 ? " registro" : " registros";
            contador.textContent = n === total ? total + etiqueta : n + " de " + total + etiqueta;
        }

        function botonEditar(f) {
            if (f.id == null || f.id === "") return h("span", { class: "sin-id", text: "—" });
            return h("button", {
                class: "btn-editar",
                type: "button",
                text: "Editar",
                onclick: function () { cfg.editar(f); }
            });
        }

        function pintar() {
            cuerpo.textContent = "";

            if (vista === "cargando") { ponerContador(0, 0); mensaje(["Cargando..."]); return; }
            if (vista === "error") {
                ponerContador(0, 0);
                mensaje([
                    h("p", { text: (errorCarga && errorCarga.message) || "No se pudo cargar la información." }),
                    h("button", { class: "btn sec", type: "button", text: "Reintentar", onclick: function () { cfg.recargar(); } })
                ]);
                return;
            }
            if (!filas.length) { ponerContador(0, 0); mensaje([cfg.vacio || "No hay registros."]); return; }

            var datos = visibles();
            ponerContador(datos.length, filas.length);
            if (!datos.length) { mensaje(["Sin resultados. Prueba con otra búsqueda u otro filtro."]); return; }

            datos.forEach(function (f) {
                var celdas = cfg.columnas.map(function (c) {
                    var t = texto(f, c);
                    if (c.tipo === "estado") return h("td", {}, [h("span", { class: clasesBadge(t), text: t })]);
                    return h("td", { text: t });
                });
                if (cfg.editar) celdas.push(h("td", {}, [botonEditar(f)]));
                cuerpo.appendChild(h("tr", {}, celdas));
            });
        }

        if (buscador) buscador.addEventListener("input", function () { if (vista === "ok") pintar(); });
        if (selEstado) selEstado.addEventListener("change", function () { if (vista === "ok") pintar(); });

        pintar();

        return {
            cargando: function () { vista = "cargando"; pintar(); },
            poner: function (nuevas) { filas = nuevas || []; vista = "ok"; pintar(); },
            error: function (err) { errorCarga = err; vista = "error"; pintar(); }
        };
    }

    // ---------- páginas de listado: citas, pacientes, médicos, consultas, empleados, facturación ----------
    var PAGINAS = {
        citas: {
            ruta: "/citas",
            singular: "cita",
            aux: [{ clave: "medicos", ruta: "/medicos" }, { clave: "pacientes", ruta: "/pacientes" }],
            vacio: "No hay citas registradas.",
            grupoEstado: grupoCita,
            columnas: [
                { key: "paciente" },
                { key: "medico" },
                { calc: function (f, ctx) { return ctx.especialidad[norm(f.medico)] || "—"; } },
                { key: "fecha", tipo: "fecha" },
                { key: "hora", tipo: "hora" },
                { key: "estado", tipo: "estado", porDefecto: "Programada" }
            ],
            campos: function (ctx) {
                return [
                    { key: "paciente", label: "Paciente", required: true, sugerencias: nombres(ctx.pacientes) },
                    { key: "medico", label: "Médico", required: true, sugerencias: nombres(ctx.medicos) },
                    { key: "fecha", label: "Fecha", type: "date", required: true },
                    { key: "hora", label: "Hora", type: "time", required: true },
                    { key: "motivo", label: "Motivo" },
                    { key: "estado", label: "Estado", opciones: ["Pendiente", "Confirmada", "Cancelada"] }
                ];
            },
            tituloNuevo: "Nueva cita",
            exito: "Cita agendada."
        },
        pacientes: {
            ruta: "/pacientes",
            singular: "paciente",
            vacio: "Aún no hay pacientes registrados.",
            columnas: [{ key: "nombre" }, { key: "cedula" }, { key: "telefono" }, { key: "correo" }],
            campos: function () {
                return [
                    { key: "nombre", label: "Nombre completo", required: true },
                    { key: "cedula", label: "Cédula" },
                    { key: "telefono", label: "Teléfono", type: "tel" },
                    { key: "correo", label: "Correo", type: "email" },
                    { key: "fechaNacimiento", label: "Fecha de nacimiento", type: "date" }
                ];
            },
            tituloNuevo: "Nuevo paciente",
            exito: "Paciente registrado."
        },
        medicos: {
            ruta: "/medicos",
            singular: "médico",
            vacio: "No hay médicos registrados.",
            columnas: [{ key: "nombre" }, { key: "especialidad" }, { key: "correo" }, { key: "telefono" }],
            campos: function () {
                return [
                    { key: "nombre", label: "Nombre completo", required: true },
                    { key: "especialidad", label: "Especialidad", required: true },
                    { key: "correo", label: "Correo", type: "email" },
                    { key: "telefono", label: "Teléfono", type: "tel" }
                ];
            },
            tituloNuevo: "Nuevo médico",
            exito: "Médico registrado."
        },
        consultas: {
            ruta: "/consultas",
            singular: "consulta",
            aux: [{ clave: "pacientes", ruta: "/pacientes" }],
            vacio: "No hay consultas registradas.",
            columnas: [
                { key: "paciente" },
                { key: "motivo" },
                { key: "hora", tipo: "hora" },
                { key: "estado", tipo: "estado", porDefecto: "En espera" }
            ],
            campos: function (ctx) {
                return [
                    { key: "paciente", label: "Paciente", required: true, sugerencias: nombres(ctx.pacientes) },
                    { key: "motivo", label: "Motivo de la consulta" },
                    { key: "hora", label: "Hora", type: "time" },
                    { key: "estado", label: "Estado", opciones: ["En espera", "En curso", "Finalizada"] }
                ];
            },
            extra: function () { return { fecha: hoyISO() }; },
            tituloNuevo: "Nueva consulta",
            exito: "Consulta registrada."
        },
        empleados: {
            ruta: "/empleados",
            singular: "empleado",
            vacio: "No hay empleados registrados.",
            columnas: [{ key: "nombre" }, { key: "cargo" }, { key: "correo" }, { key: "telefono" }],
            campos: function () {
                return [
                    { key: "nombre", label: "Nombre completo", required: true },
                    { key: "cargo", label: "Cargo", required: true },
                    { key: "correo", label: "Correo", type: "email" },
                    { key: "telefono", label: "Teléfono", type: "tel" }
                ];
            },
            tituloNuevo: "Nuevo empleado",
            exito: "Empleado registrado."
        },
        facturacion: {
            ruta: "/facturas",
            singular: "factura",
            aux: [{ clave: "pacientes", ruta: "/pacientes" }],
            vacio: "No hay facturas registradas.",
            columnas: [
                { key: "numero" },
                { key: "paciente" },
                { key: "concepto" },
                { key: "monto", tipo: "dinero" },
                { key: "estado", tipo: "estado", porDefecto: "Pendiente" }
            ],
            campos: function (ctx) {
                return [
                    { key: "paciente", label: "Paciente", required: true, sugerencias: nombres(ctx.pacientes) },
                    { key: "concepto", label: "Concepto", required: true },
                    { key: "monto", label: "Monto (USD)", type: "number", required: true },
                    { key: "estado", label: "Estado", opciones: ["Pendiente", "Pagada", "Anulada"] }
                ];
            },
            tituloNuevo: "Nueva factura",
            exito: "Factura registrada."
        }
    };

    function iniciarLista(def) {
        var ctx = { medicos: [], pacientes: [], especialidad: {} };
        var btnNuevo = document.getElementById("btnNuevo");
        var aux = def.aux || [];

        var tabla = crearTabla({
            columnas: def.columnas,
            ctx: ctx,
            vacio: def.vacio,
            grupoEstado: def.grupoEstado,
            editar: editar,
            recargar: recargar
        });
        if (!tabla) return;

        function recargar() {
            tabla.cargando();
            var pedidos = [APP.api(def.ruta).then(lista)].concat(aux.map(function (a) { return cargar(a.ruta); }));
            Promise.all(pedidos).then(function (r) {
                aux.forEach(function (a, i) { ctx[a.clave] = r[i + 1] || []; });
                ctx.especialidad = {};
                ctx.medicos.forEach(function (m) { ctx.especialidad[norm(m.nombre)] = m.especialidad; });
                tabla.poner(r[0]);
            }, function (err) { tabla.error(err); });
        }

        function nuevo() {
            abrirModal({
                titulo: def.tituloNuevo,
                campos: def.campos(ctx),
                alGuardar: function (datos) {
                    var cuerpo = Object.assign({}, def.extra ? def.extra() : {}, datos);
                    return APP.api(def.ruta, { method: "POST", body: cuerpo }).then(function () {
                        APP.toast(def.exito);
                        recargar();
                    });
                }
            });
        }

        function editar(fila) {
            abrirModal({
                titulo: "Editar " + def.singular,
                guardar: "Guardar cambios",
                campos: def.campos(ctx),
                valores: fila,
                enBlanco: null,
                alGuardar: function (datos) {
                    return APP.api(def.ruta + "/" + encodeURIComponent(fila.id), {
                        method: "PUT",
                        body: Object.assign({}, fila, datos)
                    }).then(function () {
                        APP.toast("Cambios guardados.");
                        recargar();
                    });
                }
            });
        }

        if (btnNuevo) btnNuevo.addEventListener("click", nuevo);
        recargar();
    }

    // ---------- Resumen ----------
    function ponerTexto(id, v) {
        var e = document.getElementById(id);
        if (e) e.textContent = v;
    }

    function graficoEstados(citas) {
        var cont = document.getElementById("graficoEstadoCitas");
        if (!cont) return;
        cont.textContent = "";
        if (!citas) { cont.appendChild(h("p", { class: "chart-vacio", text: "No se pudo cargar la información." })); return; }
        if (!citas.length) { cont.appendChild(h("p", { class: "chart-vacio", text: "Aún no hay citas registradas." })); return; }

        var cuentas = { Confirmada: 0, Pendiente: 0, Cancelada: 0 };
        citas.forEach(function (c) { cuentas[grupoCita(c.estado || "Programada")]++; });
        cont.appendChild(h("ul", { class: "estado-lista" }, ["Confirmada", "Pendiente", "Cancelada"].map(function (g) {
            return h("li", { class: "estado-item" }, [
                h("span", { class: "badge badge-" + g.toLowerCase(), text: g }),
                h("strong", { text: String(cuentas[g]) })
            ]);
        })));
    }

    function graficoMeses(citas) {
        var cont = document.getElementById("graficoActividades");
        if (!cont) return;
        cont.textContent = "";
        if (!citas) { cont.appendChild(h("p", { class: "chart-vacio", text: "No se pudo cargar la información." })); return; }
        var conFecha = citas.filter(function (c) { return soloFecha(c.fecha); });
        if (!conFecha.length) { cont.appendChild(h("p", { class: "chart-vacio", text: "Aún no hay actividad para mostrar." })); return; }

        var meses = [];
        var hoy = new Date();
        for (var i = 5; i >= 0; i--) {
            var m = new Date(hoy.getFullYear(), hoy.getMonth() - i, 1);
            meses.push({ clave: m.getFullYear() + "-" + pad(m.getMonth() + 1), etiqueta: m.toLocaleDateString("es-PA", { month: "short" }), n: 0 });
        }
        conFecha.forEach(function (c) {
            var clave = String(c.fecha).slice(0, 7);
            meses.forEach(function (m) { if (m.clave === clave) m.n++; });
        });
        var max = Math.max.apply(null, meses.map(function (m) { return m.n; })) || 1;
        cont.appendChild(h("div", { class: "bars", role: "img", "aria-label": "Citas por mes" }, meses.map(function (m, idx) {
            var barra = h("i", {});
            barra.style.height = Math.max(4, Math.round((m.n / max) * 100)) + "%";
            return h("div", { class: idx === meses.length - 1 ? "hi" : "" }, [h("span", { text: String(m.n) }), barra, h("span", { text: m.etiqueta })]);
        })));
    }

    function iniciarResumen() {
        var tabla = crearTabla({
            columnas: [
                { key: "hora", tipo: "hora" },
                { key: "paciente" },
                { key: "medico" },
                { key: "estado", tipo: "estado", porDefecto: "Programada" }
            ],
            vacio: "No hay citas programadas para hoy.",
            grupoEstado: grupoCita,
            recargar: recargar
        });
        if (!tabla) return;

        function recargar() {
            tabla.cargando();
            Promise.all([APP.api("/citas").then(lista), cargar("/pacientes"), cargar("/medicos")]).then(function (r) {
                var citas = r[0], pacientes = r[1], medicos = r[2];
                var hoy = hoyISO();

                ponerTexto("statCitasHoy", String(citas.filter(function (c) { return fechaDe(c) === hoy; }).length));
                ponerTexto("statPacientes", pacientes ? String(pacientes.length) : "--");
                ponerTexto("statMedicos", medicos ? String(medicos.length) : "--");
                ponerTexto("statCitasPendientes", String(citas.filter(function (c) { return grupoCita(c.estado || "Programada") === "Pendiente"; }).length));

                graficoMeses(citas);
                graficoEstados(citas);

                tabla.poner(citas.filter(function (c) { return fechaDe(c) === hoy; }).sort(function (a, b) {
                    return String(a.hora || "").localeCompare(String(b.hora || ""));
                }));
            }, function (err) {
                ["statCitasHoy", "statPacientes", "statMedicos", "statCitasPendientes"].forEach(function (id) { ponerTexto(id, "--"); });
                graficoMeses(null);
                graficoEstados(null);
                tabla.error(err);
            });
        }

        recargar();
    }

    // ---------- Reportes ----------
    function sumaMonto(facturas, re) {
        return facturas
            .filter(function (f) { return re.test(String(f.estado || "Pendiente")); })
            .reduce(function (acc, f) { return acc + (Number(f.monto) || 0); }, 0);
    }

    function iniciarReportes() {
        var tabla = crearTabla({
            columnas: [{ key: "indicador" }, { key: "total" }],
            vacio: "No hay indicadores para mostrar.",
            recargar: recargar
        });
        if (!tabla) return;

        function recargar() {
            tabla.cargando();
            Promise.all([
                cargar("/citas"), cargar("/pacientes"), cargar("/medicos"),
                cargar("/empleados"), cargar("/consultas"), cargar("/facturas")
            ]).then(function (r) {
                var citas = r[0], pacientes = r[1], medicos = r[2], empleados = r[3], consultas = r[4], facturas = r[5];

                if (r.every(function (x) { return x === null; })) {
                    var err = new Error("No se pudo conectar con el servidor.");
                    err.network = true;
                    tabla.error(err);
                    return;
                }

                var hoy = hoyISO();
                function total(arr) { return arr ? String(arr.length) : "—"; }
                function citasGrupo(g) {
                    return citas ? String(citas.filter(function (c) { return grupoCita(c.estado || "Programada") === g; }).length) : "—";
                }

                tabla.poner([
                    { indicador: "Citas registradas", total: total(citas) },
                    { indicador: "Citas de hoy", total: citas ? String(citas.filter(function (c) { return fechaDe(c) === hoy; }).length) : "—" },
                    { indicador: "Citas pendientes", total: citasGrupo("Pendiente") },
                    { indicador: "Citas confirmadas", total: citasGrupo("Confirmada") },
                    { indicador: "Citas canceladas", total: citasGrupo("Cancelada") },
                    { indicador: "Pacientes registrados", total: total(pacientes) },
                    { indicador: "Médicos", total: total(medicos) },
                    { indicador: "Empleados", total: total(empleados) },
                    { indicador: "Consultas registradas", total: total(consultas) },
                    { indicador: "Facturas emitidas", total: total(facturas) },
                    { indicador: "Facturado (pagado)", total: facturas ? fmtDinero(sumaMonto(facturas, /^pagad/i)) : "—" },
                    { indicador: "Por cobrar (pendiente)", total: facturas ? fmtDinero(sumaMonto(facturas, /^pendient/i)) : "—" }
                ]);
            });
        }

        recargar();
    }

    // ---------- arranque ----------
    function arrancar() {
        ponerFecha();
        if (PAGINAS[pagina]) iniciarLista(PAGINAS[pagina]);
        else if (pagina === "resumen") iniciarResumen();
        else if (pagina === "reportes") iniciarReportes();
    }

    if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", arrancar);
    else arrancar();
})();
