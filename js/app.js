/* app.js al final del <body> en medicos/: despacha por <body data-page> y usa
 * textContent (nunca innerHTML) para datos de la API. Endpoints (APP.API_BASE,
 * JSON camelCase): GET/POST /pacientes { nombre, cedula, telefono, correo,
 * fechaNacimiento }, /citas { fecha(yyyy-MM-dd), hora, paciente, medico, motivo,
 * estado }, /consultas { paciente, motivo, estado, hora }, /expedientes { id,
 * numeroExpediente, nombrePaciente, fechaCreacion, medicoResponsable, estado } y
 * GET /expedientes/{id}, /medicos { nombre, especialidad, correo, telefono },
 * /empleados { nombre, cargo, correo, telefono }, /facturas { numero, paciente,
 * concepto, monto, estado }. GET acepta array o { items | data | resultados }. */
(function () {
    "use strict";

    var APP = window.APP;
    if (!APP) return;

    var pagina = document.body.getAttribute("data-page");

    //utilidades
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

    function icono(nombre) { return h("span", { class: "i i-" + nombre }); }

    function lista(r) {
        if (Array.isArray(r)) return r;
        if (r && typeof r === "object") return r.items || r.data || r.resultados || [];
        return [];
    }

    function claseEstado(t) {
        t = String(t || "");
        if (/^(activ|finaliz|pagad|confirmad|completad)/i.test(t)) return "ok";
        if (/^(pendient|en espera|en curso|programad)/i.test(t)) return "wait";
        if (/^(inactiv|anulad|cancelad|vencid)/i.test(t)) return "off";
        return "wait";
    }

    function soloFecha(v) {
        var m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(v || ""));
        return m ? new Date(+m[1], +m[2] - 1, +m[3]) : null;
    }

    function fmtFecha(v) {
        var d = soloFecha(v);
        return d ? pad(d.getDate()) + "/" + pad(d.getMonth() + 1) + "/" + d.getFullYear() : v == null ? "" : String(v);
    }

    function fmtDinero(v) {
        var n = Number(v);
        return isFinite(n) && v !== "" && v != null
            ? "$" + n.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })
            : "";
    }

    function iniciales(nombre) {
        var p = String(nombre || "?").trim().split(/\s+/);
        return ((p[0] || "?")[0] + (p.length > 1 ? p[p.length - 1][0] : "")).toUpperCase();
    }

    function pad(n) { return (n < 10 ? "0" : "") + n; }

    function hoyISO() {
        var d = new Date();
        return d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate());
    }

    function mayus(t) { return t.charAt(0).toUpperCase() + t.slice(1); }

    function tarjetaVacia(ico, titulo, texto, extra) {
        return h("div", { class: "card vacio" }, [
            h("span", { class: "vacio-ico" }, [icono(ico)]),
            h("b", { text: titulo }),
            h("p", { text: texto }),
            extra
        ]);
    }

    function cargar(ruta) {
        return APP.api(ruta).then(lista).catch(function () { return null; });
    }

    //ventana modal con formulario
    function abrirModal(cfg) {
        var previo = document.activeElement;
        var error = h("p", { class: "form-error", role: "alert", hidden: true });
        var inputs = {};

        var campos = cfg.campos.map(function (c) {
            var control;
            if (c.opciones) {
                control = h("select", { id: "f_" + c.key }, c.opciones.map(function (o) {
                    return h("option", { value: o, text: o });
                }));
            } else {
                control = h("input", {
                    id: "f_" + c.key,
                    type: c.type || "text",
                    step: c.type === "number" ? "0.01" : false,
                    min: c.type === "number" ? "0" : false,
                    autocomplete: "off"
                });
            }
            inputs[c.key] = control;
            return h("label", { class: "field", for: "f_" + c.key }, [
                h("span", { text: c.label + (c.required ? " *" : "") }),
                control
            ]);
        });

        var guardar = h("button", { class: "btn", type: "submit", text: cfg.guardar || "Guardar" });
        var cancelar = h("button", { class: "btn sec", type: "button", text: "Cancelar" });
        var form = h("form", { class: "card modal", novalidate: true }, [
            h("h2", { text: cfg.titulo }),
            h("div", { class: "fgrid" }, campos),
            error,
            h("div", { class: "modal-actions" }, [cancelar, guardar])
        ]);
        var fondo = h("div", { class: "modal-bg", role: "dialog", "aria-modal": "true", "aria-label": cfg.titulo }, [form]);

        function cerrar() {
            document.removeEventListener("keydown", alTeclear);
            fondo.remove();
            if (previo && previo.focus) previo.focus();
        }
        function alTeclear(e) { if (e.key === "Escape") cerrar(); }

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
                if (c.required && !v) {
                    error.textContent = "Completa el campo «" + c.label + "».";
                    error.hidden = false;
                    inputs[c.key].focus();
                    return;
                }
                if (v && c.type === "email" && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v)) {
                    error.textContent = "El correo no tiene un formato válido.";
                    error.hidden = false;
                    inputs[c.key].focus();
                    return;
                }
                if (v !== "") datos[c.key] = c.type === "number" ? Number(v) : v;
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

    //páginas con tabla + nuevo
    var LISTAS = {
        pacientes: {
            ruta: "/pacientes",
            icono: "users",
            vacio: ["Aún no hay pacientes", "Cuando registres a tu primer paciente aparecerá aquí."],
            columnas: [
                { key: "nombre", label: "Paciente", avatar: true },
                { key: "cedula", label: "Cédula" },
                { key: "telefono", label: "Teléfono" },
                { key: "correo", label: "Correo" }
            ],
            campos: [
                { key: "nombre", label: "Nombre completo", required: true },
                { key: "cedula", label: "Cédula" },
                { key: "telefono", label: "Teléfono", type: "tel" },
                { key: "correo", label: "Correo", type: "email" },
                { key: "fechaNacimiento", label: "Fecha de nacimiento", type: "date" }
            ],
            tituloNuevo: "Nuevo paciente",
            exito: "Paciente registrado.",
            subtitulo: function (n) { return n ? n + (n === 1 ? " paciente registrado" : " pacientes registrados") : "Aún no hay pacientes registrados"; }
        },
        citas: {
            ruta: "/citas",
            icono: "cal",
            vacio: ["No hay citas programadas", "Las citas que agendes aparecerán aquí."],
            columnas: [
                { key: "fecha", label: "Fecha", tipo: "fecha" },
                { key: "hora", label: "Hora" },
                { key: "paciente", label: "Paciente" },
                { key: "medico", label: "Médico" },
                { key: "motivo", label: "Motivo" },
                { key: "estado", label: "Estado", tipo: "estado", porDefecto: "Programada" }
            ],
            campos: [
                { key: "paciente", label: "Paciente", required: true },
                { key: "medico", label: "Médico", required: true },
                { key: "fecha", label: "Fecha", type: "date", required: true },
                { key: "hora", label: "Hora", type: "time", required: true },
                { key: "motivo", label: "Motivo" }
            ],
            tituloNuevo: "Nueva cita",
            exito: "Cita agendada.",
            subtitulo: function (n) { return n ? n + (n === 1 ? " cita registrada" : " citas registradas") : "No hay citas programadas"; }
        },
        consultas: {
            ruta: "/consultas",
            icono: "steth",
            vacio: ["No hay consultas hoy", "Cuando atiendas a un paciente aparecerá aquí."],
            columnas: [
                { key: "paciente", label: "Paciente", avatar: true },
                { key: "motivo", label: "Motivo" },
                { key: "hora", label: "Hora" },
                { key: "estado", label: "Estado", tipo: "estado", porDefecto: "En espera" }
            ],
            campos: [
                { key: "paciente", label: "Paciente", required: true },
                { key: "motivo", label: "Motivo de la consulta" },
                { key: "hora", label: "Hora", type: "time" },
                { key: "estado", label: "Estado", opciones: ["En espera", "En curso", "Finalizada"] }
            ],
            extra: function () { return { fecha: hoyISO() }; },
            tituloNuevo: "Iniciar consulta",
            guardar: "Iniciar",
            exito: "Consulta registrada.",
            stats: [
                { label: "En espera", re: /espera/i, nota: "Pacientes en sala" },
                { label: "En curso", re: /curso/i, nota: "Atenciones activas" },
                { label: "Finalizadas", re: /finaliz/i, nota: "Del listado" }
            ],
            subtitulo: function () { return "Atención médica del día"; }
        },
        expedientes: {
            ruta: "/expedientes",
            icono: "folder",
            vacio: ["Aún no hay expedientes", "Crea el primero con el botón «Nuevo expediente»."],
            columnas: [
                { key: "numeroExpediente", label: "N.º Expediente" },
                { key: "nombrePaciente", label: "Paciente" },
                { key: "fechaCreacion", label: "Fecha de creación", tipo: "fecha" },
                { key: "medicoResponsable", label: "Médico responsable" },
                { key: "estado", label: "Estado", tipo: "estado", porDefecto: "Activo" }
            ],
            ver: function (f) { return "Expediente.html?id=" + encodeURIComponent(f.id); },
            filtros: [
                { label: "Todos" },
                { label: "Activos", re: /^activ/i },
                { label: "Pendientes", re: /^pendient/i },
                { label: "Inactivos", re: /^inactiv/i }
            ],
            filtroClave: "estado",
            campos: [
                { key: "nombrePaciente", label: "Paciente", required: true },
                { key: "medicoResponsable", label: "Médico responsable", required: true },
                { key: "estado", label: "Estado", opciones: ["Activo", "Pendiente", "Inactivo"] }
            ],
            tituloNuevo: "Nuevo expediente",
            exito: "Expediente creado.",
            subtitulo: function () { return "Historial médico y documentación de los pacientes."; }
        },
        medicos: {
            ruta: "/medicos",
            icono: "users",
            vacio: ["No hay médicos registrados", "Cuando se registren médicos en el sistema, su información aparecerá aquí."],
            columnas: [
                { key: "nombre", label: "Médico", avatar: true },
                { key: "especialidad", label: "Especialidad" },
                { key: "correo", label: "Correo" },
                { key: "telefono", label: "Teléfono" }
            ],
            campos: [
                { key: "nombre", label: "Nombre completo", required: true },
                { key: "especialidad", label: "Especialidad", required: true },
                { key: "correo", label: "Correo", type: "email" },
                { key: "telefono", label: "Teléfono", type: "tel" }
            ],
            tituloNuevo: "Nuevo médico",
            exito: "Médico registrado.",
            subtitulo: function () { return "Administración del personal médico de la clínica."; }
        },
        empleados: {
            ruta: "/empleados",
            icono: "users",
            vacio: ["No hay empleados registrados", "Los empleados aparecerán aquí cuando se incorporen al sistema."],
            columnas: [
                { key: "nombre", label: "Empleado", avatar: true },
                { key: "cargo", label: "Cargo" },
                { key: "correo", label: "Correo" },
                { key: "telefono", label: "Teléfono" }
            ],
            campos: [
                { key: "nombre", label: "Nombre completo", required: true },
                { key: "cargo", label: "Cargo", required: true },
                { key: "correo", label: "Correo", type: "email" },
                { key: "telefono", label: "Teléfono", type: "tel" }
            ],
            tituloNuevo: "Nuevo empleado",
            exito: "Empleado registrado.",
            subtitulo: function () { return "Administración de los empleados de la clínica."; }
        },
        facturacion: {
            ruta: "/facturas",
            icono: "file",
            vacio: ["No hay facturas registradas", "Las facturas generadas por los servicios de la clínica aparecerán aquí."],
            columnas: [
                { key: "numero", label: "N.º Factura" },
                { key: "paciente", label: "Paciente" },
                { key: "concepto", label: "Concepto" },
                { key: "monto", label: "Monto", tipo: "dinero" },
                { key: "estado", label: "Estado", tipo: "estado", porDefecto: "Pendiente" }
            ],
            campos: [
                { key: "paciente", label: "Paciente", required: true },
                { key: "concepto", label: "Concepto", required: true },
                { key: "monto", label: "Monto (USD)", type: "number", required: true },
                { key: "estado", label: "Estado", opciones: ["Pendiente", "Pagada", "Anulada"] }
            ],
            tituloNuevo: "Nueva factura",
            exito: "Factura registrada.",
            subtitulo: function () { return "Control y administración de facturas."; }
        }
    };

    function iniciarLista(cfg) {
        var cont = document.getElementById("contenido");
        var buscador = document.querySelector(".search input");
        var subt = document.getElementById("subtitulo");
        var zonaFiltros = document.getElementById("filtros");
        var zonaStats = document.getElementById("stats");
        var btnNuevo = document.getElementById("btnNuevo");

        var filas = [];
        var estadoCarga = "cargando";
        var errorCarga = null;
        var filtro = cfg.filtros ? cfg.filtros[0] : null;

        var q = new URLSearchParams(window.location.search).get("q");
        if (q && buscador) buscador.value = q;

        function texto(f, c) {
            var v = f[c.key];
            if ((v == null || v === "") && c.porDefecto) v = c.porDefecto;
            if (c.tipo === "fecha") return fmtFecha(v);
            if (c.tipo === "dinero") return fmtDinero(v);
            return v == null ? "" : String(v);
        }

        function visibles() {
            var t = buscador ? buscador.value.trim().toLowerCase() : "";
            return filas.filter(function (f) {
                if (filtro && filtro.re) {
                    var e = f[cfg.filtroClave] == null ? "" : f[cfg.filtroClave];
                    if (!filtro.re.test(String(e))) return false;
                }
                if (!t) return true;
                return cfg.columnas.map(function (c) { return texto(f, c); }).join(" ").toLowerCase().indexOf(t) !== -1;
            });
        }

        function pintarStats() {
            if (!zonaStats || !cfg.stats) return;
            zonaStats.textContent = "";
            cfg.stats.forEach(function (s) {
                var n = filas.filter(function (f) { return s.re.test(String(f.estado || "")); }).length;
                zonaStats.appendChild(h("div", { class: "card stat" }, [
                    h("span", { text: s.label }),
                    h("strong", { text: String(n) }),
                    h("small", { text: s.nota })
                ]));
            });
        }

        function pintar() {
            cont.textContent = "";
            if (subt && cfg.subtitulo) subt.textContent = cfg.subtitulo(filas.length);
            pintarStats();

            if (estadoCarga === "cargando") {
                cont.appendChild(h("p", { class: "muted vacio-txt", text: "Cargando..." }));
                return;
            }
            if (estadoCarga === "error") {
                cont.appendChild(tarjetaVacia(cfg.icono,
                    errorCarga && errorCarga.network ? "No se pudo conectar con el servidor" : "No se pudo cargar la información",
                    errorCarga ? errorCarga.message : "",
                    h("button", { class: "btn", type: "button", text: "Reintentar", onclick: recargar })));
                return;
            }
            if (!filas.length) {
                cont.appendChild(tarjetaVacia(cfg.icono, cfg.vacio[0], cfg.vacio[1]));
                return;
            }

            var datos = visibles();
            if (!datos.length) {
                cont.appendChild(tarjetaVacia("search", "Sin resultados", "Prueba con otra búsqueda u otro filtro."));
                return;
            }

            var cabecera = h("tr", {}, cfg.columnas.map(function (c) { return h("th", { text: c.label }); }));
            if (cfg.ver) cabecera.appendChild(h("th", { text: "Acciones" }));

            var cuerpo = h("tbody", {}, datos.map(function (f) {
                var tr = h("tr", {}, cfg.columnas.map(function (c) {
                    var t = texto(f, c);
                    if (c.tipo === "estado") {
                        return h("td", {}, [h("span", { class: "tag " + claseEstado(t), text: t })]);
                    }
                    if (c.avatar) {
                        return h("td", {}, [h("span", { class: "av", text: iniciales(t) }), h("span", { text: t })]);
                    }
                    return h("td", { text: t });
                }));
                if (cfg.ver) {
                    tr.appendChild(h("td", {}, [h("a", { href: cfg.ver(f), class: "enlace", text: "Ver expediente" })]));
                }
                return tr;
            }));

            cont.appendChild(h("section", { class: "card table-wrap" }, [
                h("table", {}, [h("thead", {}, [cabecera]), cuerpo])
            ]));
        }

        function recargar() {
            estadoCarga = "cargando";
            pintar();
            APP.api(cfg.ruta).then(function (r) {
                filas = lista(r);
                estadoCarga = "ok";
                pintar();
            }, function (err) {
                errorCarga = err;
                estadoCarga = "error";
                pintar();
            });
        }

        if (zonaFiltros && cfg.filtros) {
            cfg.filtros.forEach(function (f) {
                var b = h("button", { class: "chip" + (f === filtro ? " on" : ""), type: "button", text: f.label });
                b.addEventListener("click", function () {
                    filtro = f;
                    zonaFiltros.querySelectorAll(".chip").forEach(function (x) { x.classList.remove("on"); });
                    b.classList.add("on");
                    pintar();
                });
                zonaFiltros.appendChild(b);
            });
        }

        if (buscador) buscador.addEventListener("input", function () { if (estadoCarga === "ok") pintar(); });

        if (btnNuevo) {
            btnNuevo.addEventListener("click", function () {
                abrirModal({
                    titulo: cfg.tituloNuevo,
                    guardar: cfg.guardar,
                    campos: cfg.campos,
                    alGuardar: function (datos) {
                        var cuerpo = Object.assign({}, cfg.extra ? cfg.extra() : {}, datos);
                        return APP.api(cfg.ruta, { method: "POST", body: cuerpo }).then(function () {
                            APP.toast(cfg.exito);
                            recargar();
                        });
                    }
                });
            });
        }

        recargar();
    }

    //Resumen
    function iniciarResumen() {
        var hoy = hoyISO();
        var fecha = mayus(new Date().toLocaleDateString("es-PA", { weekday: "long", day: "numeric", month: "long" }));
        var subt = document.getElementById("subtitulo");
        if (subt) subt.textContent = fecha;

        Promise.all([cargar("/citas"), cargar("/pacientes"), cargar("/consultas"), cargar("/expedientes")]).then(function (r) {
            var citas = r[0], pacientes = r[1], consultas = r[2], expedientes = r[3];
            var mes = hoy.slice(0, 7);

            function poner(id, v) { var e = document.getElementById(id); if (e) e.textContent = v; }

            var citasHoy = (citas || []).filter(function (c) { return String(c.fecha || "").slice(0, 10) === hoy; });
            poner("stCitas", String(citasHoy.length));
            poner("stCitasT", citasHoy.length ? "Programadas para hoy" : "Sin citas programadas");
            if (subt) subt.textContent = fecha + " · " + (citasHoy.length ? "Tienes " + citasHoy.length + (citasHoy.length === 1 ? " cita hoy" : " citas hoy") : "Aún no tienes citas para hoy");

            poner("stPac", String((pacientes || []).length));
            poner("stPacT", pacientes && pacientes.length ? "Registrados" : "Aún sin registros");

            var consMes = (consultas || []).filter(function (c) { return String(c.fecha || c.fechaCreacion || "").slice(0, 7) === mes; });
            poner("stCons", String(consMes.length));
            poner("stConsT", consMes.length ? "Este mes" : "Sin consultas");

            var pend = (expedientes || []).filter(function (e) { return /pendient/i.test(String(e.estado || "")); });
            poner("stExp", String(pend.length));
            poner("stExpT", pend.length ? "Requieren atención" : "Nada pendiente");

            var prox = (citas || []).filter(function (c) { return String(c.fecha || "").slice(0, 10) >= hoy; })
                .sort(function (a, b) { return (String(a.fecha) + String(a.hora)).localeCompare(String(b.fecha) + String(b.hora)); })
                .slice(0, 5);
            var ul = document.getElementById("proximas");
            var vacio = document.getElementById("proximasVacio");
            if (ul && prox.length) {
                if (vacio) vacio.hidden = true;
                prox.forEach(function (c) {
                    ul.appendChild(h("li", {}, [
                        h("time", { text: c.hora || fmtFecha(c.fecha) }),
                        h("div", {}, [h("span", { text: c.paciente || "" }), h("small", { text: (c.motivo || "") + (c.fecha && c.hora ? " · " + fmtFecha(c.fecha) : "") })]),
                        h("span", { class: "tag " + claseEstado(c.estado || "Programada"), text: c.estado || "Programada" })
                    ]));
                });
            }
        });
    }

    //Reportes
    function iniciarReportes() {
        var mes = hoyISO().slice(0, 7);
        Promise.all([cargar("/consultas"), cargar("/pacientes"), cargar("/citas")]).then(function (r) {
            var consultas = r[0], pacientes = r[1], citas = r[2];
            function poner(id, v, nota) {
                var e = document.getElementById(id), s = document.getElementById(id + "T");
                if (e) e.textContent = v;
                if (s) s.textContent = nota;
            }
            var cons = (consultas || []).filter(function (c) { return String(c.fecha || c.fechaCreacion || "").slice(0, 7) === mes; });
            poner("rpCons", String(cons.length), consultas ? "Este mes" : "Sin datos");
            poner("rpPac", String((pacientes || []).length), pacientes ? "En total" : "Sin datos");
            var canc = (citas || []).filter(function (c) { return /cancelad/i.test(String(c.estado || "")); });
            poner("rpCanc", String(canc.length), citas ? "En total" : "Sin datos");

            var graf = document.getElementById("grafica");
            if (!graf) return;
            graf.textContent = "";
            var conFecha = (citas || []).filter(function (c) { return soloFecha(c.fecha); });
            if (!conFecha.length) {
                graf.appendChild(tarjetaVacia("chart", "Aún no hay datos para mostrar", "Los reportes se generarán con la actividad de la clínica."));
                return;
            }
            var meses = [];
            var d = new Date();
            for (var i = 5; i >= 0; i--) {
                var m = new Date(d.getFullYear(), d.getMonth() - i, 1);
                meses.push({ clave: m.getFullYear() + "-" + pad(m.getMonth() + 1), etiqueta: m.toLocaleDateString("es-PA", { month: "short" }), n: 0 });
            }
            conFecha.forEach(function (c) {
                var clave = String(c.fecha).slice(0, 7);
                meses.forEach(function (m) { if (m.clave === clave) m.n++; });
            });
            var max = Math.max.apply(null, meses.map(function (m) { return m.n; })) || 1;
            var barras = h("div", { class: "bars", role: "img", "aria-label": "Citas por mes" }, meses.map(function (m, i) {
                var b = h("i", {});
                b.style.height = Math.max(4, Math.round((m.n / max) * 100)) + "%";
                return h("div", { class: i === meses.length - 1 ? "hi" : "" }, [h("span", { text: String(m.n) }), b, h("span", { text: m.etiqueta })]);
            }));
            graf.appendChild(h("div", { class: "card" }, [h("div", { class: "card-h" }, [h("h2", { text: "Citas por mes" })]), barras]));
        });

        var exp = document.getElementById("btnExportar");
        if (exp) exp.addEventListener("click", function () { window.print(); });
    }

    //Configuración
    function iniciarConfiguracion() {
        var s = APP.session() || {};
        var u = document.getElementById("cfgSesion");
        if (u) u.textContent = (s.usuario || "—") + " · " + (s.rol || "—");
        var a = document.getElementById("cfgApi");
        if (a) a.textContent = APP.API_BASE;

        var salir = document.getElementById("btnSalir");
        if (salir) salir.addEventListener("click", APP.logout);

        var probar = document.getElementById("btnProbar");
        var res = document.getElementById("cfgConexion");
        if (probar && res) {
            probar.addEventListener("click", function () {
                res.textContent = "Probando...";
                // Cualquier respuesta HTTP (incluso 404) significa que el servidor está alcanzable.
                fetch(APP.API_BASE + "/", { method: "GET" }).then(function () {
                    res.textContent = "Servidor alcanzable";
                }, function () {
                    res.textContent = "Sin conexión con el servidor";
                });
            });
        }
    }

    //Detalle de expediente
    function iniciarExpediente() {
        var cont = document.getElementById("detalle");
        var id = new URLSearchParams(window.location.search).get("id");
        var volver = h("a", { class: "btn sec", href: "Expedientes.html", text: "Volver a expedientes" });

        if (!id) {
            cont.appendChild(tarjetaVacia("folder", "Ningún expediente seleccionado", "Elige uno desde la lista de expedientes.", volver));
            return;
        }
        cont.appendChild(h("p", { class: "muted vacio-txt", text: "Cargando..." }));

        APP.api("/expedientes/" + encodeURIComponent(id)).then(function (e) {
            cont.textContent = "";
            if (!e || typeof e !== "object") throw new Error("Expediente no encontrado.");
            var estado = e.estado || "Activo";
            var filas = [
                ["N.º de expediente", e.numeroExpediente],
                ["Fecha de creación", fmtFecha(e.fechaCreacion)],
                ["Médico responsable", e.medicoResponsable],
                ["Estado", estado]
            ];
            cont.appendChild(h("section", { class: "card stack" }, [
                h("div", { class: "card-h" }, [
                    h("div", { class: "perfil" }, [
                        h("span", { class: "av lg", text: iniciales(e.nombrePaciente) }),
                        h("div", {}, [h("h2", { text: e.nombrePaciente || "Paciente" }), h("small", { class: "muted", text: "Expediente clínico" })])
                    ]),
                    h("span", { class: "tag " + claseEstado(estado), text: estado })
                ]),
                h("dl", { class: "datos" }, filas.reduce(function (acc, f) {
                    acc.push(h("dt", { text: f[0] }), h("dd", { text: f[1] == null || f[1] === "" ? "—" : String(f[1]) }));
                    return acc;
                }, [])),
                h("div", { class: "modal-actions" }, [volver])
            ]));
        }).catch(function (err) {
            cont.textContent = "";
            cont.appendChild(tarjetaVacia("folder",
                err.status === 404 ? "Expediente no encontrado" : err.network ? "No se pudo conectar con el servidor" : "No se pudo cargar el expediente",
                err.status === 404 ? "Puede que haya sido eliminado." : err.message, volver));
        });
    }

    //búsqueda global (páginas sin tabla)
    function busquedaGlobal() {
        var b = document.querySelector("[data-busqueda-global]");
        if (!b) return;
        b.addEventListener("keydown", function (e) {
            if (e.key === "Enter" && b.value.trim()) {
                window.location.href = "Pacientes.html?q=" + encodeURIComponent(b.value.trim());
            }
        });
    }

    //arranque
    function arrancar() {
        busquedaGlobal();
        if (LISTAS[pagina]) iniciarLista(LISTAS[pagina]);
        else if (pagina === "resumen") iniciarResumen();
        else if (pagina === "reportes") iniciarReportes();
        else if (pagina === "configuracion") iniciarConfiguracion();
        else if (pagina === "expediente") iniciarExpediente();
    }

    if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", arrancar);
    else arrancar();
})();