/* app.js al final del <body> en medicosWeb/: despacha por <body data-page> y usa textContent
 * (nunca innerHTML) para datos de la API. Trabaja contra la API real (ver LEEME_API.md);
 * guard.js normaliza respuestas (id, fecha, hora, nombreCompleto) y adapta lo que se envía. */
document.addEventListener("DOMContentLoaded", function () {
    "use strict";

    var APP = window.APP;
    if (!APP) return;

    var pagina = document.body.getAttribute("data-page");

    //utilidades (compartidas en guard.js)
    var crearElemento = APP.crearElemento, extraerLista = APP.extraerLista, rellenarConCero = APP.rellenarConCero, fechaDeHoyISO = APP.fechaDeHoyISO, convertirTextoAFecha = APP.convertirTextoAFecha;
    var formatearFecha = APP.formatearFecha, formatearHora = APP.formatearHora, formatearFechaHora = APP.formatearFechaHora;
    var formatearDinero = APP.formatearDinero, obtenerIniciales = APP.obtenerIniciales, obtenerClaseDeEstado = APP.obtenerClaseDeEstado;

    // Crea el <span> de un icono del sitio.
    function crearIcono(nombre) { return crearElemento("span", { class: "i i-" + nombre }); }
    // Pone en mayúscula la primera letra de un texto.
    function ponerPrimeraLetraEnMayuscula(t) { return t.charAt(0).toUpperCase() + t.slice(1); }

    // Crea la tarjeta que se muestra cuando no hay registros.
    function crearTarjetaDeListaVacia(ico, titulo, texto, extra) {
        return crearElemento("div", { class: "card vacio" }, [
            crearElemento("span", { class: "vacio-ico" }, [crearIcono(ico)]),
            crearElemento("b", { text: titulo }),
            crearElemento("p", { text: texto }),
            extra
        ]);
    }

    // Pide una lista a la API; si falla devuelve null y la página sigue funcionando.
    function cargarListaOpcional(ruta) {
        return APP.llamarApi(ruta).then(extraerLista).catch(function () { return null; });
    }

    // Abre el formulario modal con el estilo de tarjeta del portal de médicos.
    function abrirFormularioConEstiloDeTarjeta(cfg) {
        cfg.claseForm = "card modal";
        return APP.abrirFormularioModal(cfg);
    }

    //páginas con tabla + nuevo
    var LISTAS = {
        pacientes: {
            ruta: "/pacientes", singular: "paciente", archivo: "pacientes", icono: "users",
            accion: "Dar de baja", confirmarTitulo: "Dar de baja al paciente",
            confirmarTexto: "El paciente se desactiva pero se conserva su historial. ¿Continuar?", okBaja: "Paciente dado de baja.",
            vacio: ["Aún no hay pacientes", "Cuando registres a tu primer paciente aparecerá aquí."],
            columnas: [
                { key: "nombreCompleto", label: "Paciente", avatar: true },
                { key: "cedula", label: "Cédula" },
                { key: "telefono", label: "Teléfono" },
                { key: "correo", label: "Correo" }
            ],
            // Campos del formulario de esta lista.
            campos: function (ed) { return APP.CAMPOS.pacientes(ed); },
            tituloNuevo: "Nuevo paciente", exito: "Paciente registrado.",
            // Texto del encabezado según la cantidad de registros.
            subtitulo: function (n) { return n ? n + (n === 1 ? " paciente registrado" : " pacientes registrados") : "Aún no hay pacientes registrados"; }
        },
        citas: {
            ruta: "/citas", singular: "cita", archivo: "citas", icono: "cal",
            accion: "Cancelar", confirmarTitulo: "Cancelar cita",
            confirmarTexto: "La cita quedará como Cancelada. ¿Continuar?", okBaja: "Cita cancelada.",
            vacio: ["No hay citas programadas", "Las citas que agendes aparecerán aquí."],
            columnas: [
                { key: "fecha", label: "Fecha", tipo: "fecha" },
                { key: "hora", label: "Hora", tipo: "hora" },
                { key: "paciente", label: "Paciente" },
                { key: "medico", label: "Médico" },
                { key: "motivo", label: "Motivo" },
                { key: "estado", label: "Estado", tipo: "estado", porDefecto: "Programada" }
            ],
            filtros: [{ label: "Todas" }, { label: "Programadas", re: /^programada$/i }, { label: "Atendidas", re: /^atendida$/i }, { label: "Canceladas", re: /^cancelada$/i }],
            filtroClave: "estado",
            // Campos del formulario de esta lista.
            campos: function (ed) { return APP.CAMPOS.citas(ed); },
            tituloNuevo: "Nueva cita", exito: "Cita agendada.",
            // Texto del encabezado según la cantidad de registros.
            subtitulo: function (n) { return n ? n + (n === 1 ? " cita registrada" : " citas registradas") : "No hay citas programadas"; }
        },
        consultas: {
            ruta: "/consultas", singular: "consulta", archivo: "consultas", icono: "steth",
            vacio: ["No hay consultas", "Cuando atiendas a un paciente aparecerá aquí."],
            columnas: [
                { key: "paciente", label: "Paciente", avatar: true },
                { key: "medico", label: "Médico" },
                { key: "fecha", label: "Fecha", tipo: "fecha" },
                { key: "diagnostico", label: "Diagnóstico" }
            ],
            // Campos del formulario de esta lista.
            campos: function (ed) { return APP.CAMPOS.consultas(ed); },
            tituloNuevo: "Registrar consulta", guardar: "Registrar", exito: "Consulta registrada.",
            stats: [
                // Calcula el número de esta tarjeta de estadística.
                { label: "Total", fn: function (f) { return f.length; }, nota: "Consultas registradas" },
                // Calcula el número de esta tarjeta de estadística.
                { label: "Hoy", fn: function (f) { return f.filter(function (c) { return String(c.fecha || "").slice(0, 10) === fechaDeHoyISO(); }).length; }, nota: "Atendidas hoy" },
                // Calcula el número de esta tarjeta de estadística.
                { label: "Este mes", fn: function (f) { return f.filter(function (c) { return String(c.fecha || "").slice(0, 7) === fechaDeHoyISO().slice(0, 7); }).length; }, nota: "Del mes en curso" }
            ],
            // Texto del encabezado según la cantidad de registros.
            subtitulo: function () { return "Atención médica registrada"; }
        },
        expedientes: {
            ruta: "/expedientes", singular: "expediente", archivo: "expedientes", icono: "folder", soloLectura: true,
            vacio: ["Aún no hay expedientes", "Se generan automáticamente al registrar pacientes, citas y consultas."],
            columnas: [
                { key: "numeroExpediente", label: "N.º Expediente" },
                { key: "nombrePaciente", label: "Paciente" },
                { key: "cedula", label: "Cédula" },
                { key: "medicoResponsable", label: "Médico responsable" },
                { key: "totalConsultas", label: "Consultas" },
                { key: "estado", label: "Estado", tipo: "estado", porDefecto: "Activo" }
            ],
            // Devuelve la dirección de la página de detalle del registro.
            ver: function (f) { return "Expediente.html?id=" + encodeURIComponent(f.id); },
            filtros: [
                { label: "Todos" },
                { label: "Activos", re: /^activ/i },
                { label: "Pendientes", re: /^pendient/i },
                { label: "Inactivos", re: /^inactiv/i }
            ],
            filtroClave: "estado",
            // Texto del encabezado según la cantidad de registros.
            subtitulo: function () { return "Historial médico de cada paciente (se arma con sus citas y consultas)."; }
        }
    };

    // Arma una página de lista: tabla, búsqueda, filtros, crear, editar y eliminar.
    function iniciarPaginaDeLista(cfg) {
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
        var ctx = { esp: {}, cargo: {} };
        var lectura = !!cfg.soloLectura;

        var q = new URLSearchParams(window.location.search).get("q");
        if (q && buscador) buscador.value = q;

        // Devuelve el texto que se muestra en una celda (formateado según el tipo).
        function obtenerTextoDeCelda(f, c) {
            if (c.calc) return c.calc(f, ctx);
            var v = f[c.key];
            if ((v == null || v === "") && c.porDefecto) v = c.porDefecto;
            if (c.tipo === "fecha") return formatearFecha(v);
            if (c.tipo === "hora") return formatearHora(v);
            if (c.tipo === "dinero") return formatearDinero(v);
            return v == null ? "" : String(v);
        }

        // Aplica la búsqueda y el filtro de estado a las filas cargadas.
        function obtenerFilasVisibles() {
            var t = buscador ? buscador.value.trim().toLowerCase() : "";
            return filas.filter(function (f) {
                if (filtro && filtro.re) {
                    var e = f[cfg.filtroClave] == null ? "" : f[cfg.filtroClave];
                    if (!filtro.re.test(String(e))) return false;
                }
                if (!t) return true;
                return cfg.columnas.map(function (c) { return obtenerTextoDeCelda(f, c); }).join(" ").toLowerCase().indexOf(t) !== -1;
            });
        }

        // Dibuja los chips de filtro con su contador.
        function pintarTarjetasDeEstadisticas() {
            if (!zonaStats || !cfg.stats) return;
            zonaStats.textContent = "";
            cfg.stats.forEach(function (s) {
                var n = s.fn ? s.fn(filas) : filas.filter(function (f) { return s.re.test(String(f.estado || "")); }).length;
                zonaStats.appendChild(crearElemento("div", { class: "card stat" }, [
                    crearElemento("span", { text: s.label }),
                    crearElemento("strong", { text: String(n) }),
                    crearElemento("small", { text: s.nota })
                ]));
            });
        }

        // Dibuja la tabla según el estado: cargando, error, vacío o con datos.
        function pintarTablaDeLista() {
            cont.textContent = "";
            if (subt && cfg.subtitulo) subt.textContent = cfg.subtitulo(filas.length);
            pintarTarjetasDeEstadisticas();

            if (estadoCarga === "cargando") {
                cont.appendChild(crearElemento("p", { class: "muted vacio-txt", text: "Cargando..." }));
                return;
            }
            if (estadoCarga === "error") {
                cont.appendChild(crearTarjetaDeListaVacia(cfg.icono,
                    errorCarga && errorCarga.network ? "No se pudo conectar con el servidor" : "No se pudo cargar la información",
                    errorCarga ? errorCarga.message : "",
                    crearElemento("button", { class: "btn", type: "button", text: "Reintentar", onclick: recargarListaDesdeApi })));
                return;
            }
            if (!filas.length) {
                cont.appendChild(crearTarjetaDeListaVacia(cfg.icono, cfg.vacio[0], cfg.vacio[1]));
                return;
            }

            var datos = obtenerFilasVisibles();
            if (!datos.length) {
                cont.appendChild(crearTarjetaDeListaVacia("search", "Sin resultados", "Prueba con otra búsqueda u otro filtro."));
                return;
            }

            var cabecera = crearElemento("tr", {}, cfg.columnas.map(function (c) { return crearElemento("th", { text: c.label }); }));
            if (!lectura || cfg.ver) cabecera.appendChild(crearElemento("th", { text: "Acciones" }));

            var cuerpo = crearElemento("tbody", {}, datos.map(function (f) {
                var tr = crearElemento("tr", {}, cfg.columnas.map(function (c) {
                    var t = obtenerTextoDeCelda(f, c);
                    if (c.tipo === "estado") {
                        return crearElemento("td", {}, [crearElemento("span", { class: "tag " + obtenerClaseDeEstado(t), text: t })]);
                    }
                    if (c.avatar) {
                        return crearElemento("td", {}, [crearElemento("span", { class: "av", text: obtenerIniciales(t) }), crearElemento("span", { text: t })]);
                    }
                    return crearElemento("td", { text: t });
                }));
                var acc = crearElemento("span", { class: "acciones" }, []);
                if (cfg.ver) acc.appendChild(crearElemento("a", { href: cfg.ver(f), class: "enlace", text: "Ver" }));
                if (!lectura && f.id != null && f.id !== "") {
                    acc.appendChild(crearElemento("button", { class: "btn-mini", type: "button", text: "Editar", "aria-label": "Editar registro", onclick: function () { abrirFormularioDeEdicion(f); } }));
                    acc.appendChild(crearElemento("button", { class: "btn-mini peligro", type: "button", text: cfg.accion || "Eliminar", "aria-label": (cfg.accion || "Eliminar") + " registro", onclick: function () { confirmarYEliminarRegistro(f); } }));
                } else if (!cfg.ver) {
                    acc.appendChild(crearElemento("span", { class: "muted", text: "—" }));
                }
                if (!lectura || cfg.ver) tr.appendChild(crearElemento("td", {}, [acc]));
                return tr;
            }));

            cont.appendChild(crearElemento("section", { class: "card table-wrap" }, [
                crearElemento("table", {}, [crearElemento("thead", {}, [cabecera]), cuerpo])
            ]));
        }

        // Abre el formulario con los datos del registro y guarda con PUT.
        function abrirFormularioDeEdicion(fila) {
            APP.convertirCatalogosEnListas(cfg.campos(true)).then(function (campos) {
                abrirFormularioConEstiloDeTarjeta({
                    titulo: "Editar " + cfg.singular,
                    guardar: "Guardar cambios",
                    campos: campos,
                    valores: fila,
                    alGuardar: function (datos) {
                        return APP.llamarApi(cfg.ruta + "/" + encodeURIComponent(fila.id), { method: "PUT", body: Object.assign({}, fila, datos) }).then(function () {
                            APP.mostrarAviso("Cambios guardados.");
                            recargarListaDesdeApi();
                        });
                    }
                });
            });
        }

        // Pide confirmación y llama DELETE (cancela, anula o da de baja según el recurso).
        function confirmarYEliminarRegistro(fila) {
            APP.pedirConfirmacion(cfg.confirmarTitulo || "Eliminar " + cfg.singular,
                cfg.confirmarTexto || "Esta acción no se puede deshacer. ¿Quieres eliminar este registro?").then(function (si) {
                if (!si) return;
                APP.llamarApi(cfg.ruta + "/" + encodeURIComponent(fila.id), { method: "DELETE" }).then(function () {
                    APP.mostrarAviso(cfg.okBaja || "Registro eliminado.");
                    recargarListaDesdeApi();
                }, function (err) { APP.mostrarAviso(err.message || "No se pudo completar la acción.", true); });
            });
        }

        // Descarga en CSV las filas que se ven en pantalla.
        function exportarListaACSV() {
            var datos = obtenerFilasVisibles();
            if (!datos.length) { APP.mostrarAviso("No hay registros para exportar.", true); return; }
            APP.descargarArchivoCSV(cfg.archivo, cfg.columnas.map(function (c) { return c.label; }), datos.map(function (f) {
                return cfg.columnas.map(function (c) { return obtenerTextoDeCelda(f, c); });
            }));
        }

        // Vuelve a pedir los datos a la API y repinta la tabla.
        function recargarListaDesdeApi() {
            estadoCarga = "cargando";
            pintarTablaDeLista();
            var aux = (cfg.aux || []).map(function (a) { return APP.llamarApi(a.ruta).then(extraerLista).catch(function () { return []; }); });
            Promise.all([APP.llamarApi(cfg.ruta)].concat(aux)).then(function (r) {
                filas = extraerLista(r[0]);
                (cfg.aux || []).forEach(function (a, i) {
                    ctx[a.clave] = {};
                    r[i + 1].forEach(function (x) { ctx[a.clave][x.id] = x.nombre; });
                });
                estadoCarga = "ok";
                pintarTablaDeLista();
            }, function (err) {
                errorCarga = err;
                estadoCarga = "error";
                pintarTablaDeLista();
            });
        }

        if (zonaFiltros && cfg.filtros) {
            cfg.filtros.forEach(function (f) {
                var b = crearElemento("button", { class: "chip" + (f === filtro ? " on" : ""), type: "button", text: f.label });
                b.addEventListener("click", function () {
                    filtro = f;
                    zonaFiltros.querySelectorAll(".chip").forEach(function (x) { x.classList.remove("on"); });
                    b.classList.add("on");
                    pintarTablaDeLista();
                });
                zonaFiltros.appendChild(b);
            });
        }

        if (buscador) buscador.addEventListener("input", function () { if (estadoCarga === "ok") pintarTablaDeLista(); });

        if (btnNuevo && lectura) btnNuevo.hidden = true;
        if (btnNuevo && !lectura) {
            btnNuevo.parentNode.insertBefore(crearElemento("button", { class: "btn sec", type: "button", text: "Exportar CSV", onclick: exportarListaACSV }), btnNuevo);
            btnNuevo.addEventListener("click", function () {
                APP.convertirCatalogosEnListas(cfg.campos(false)).then(function (campos) {
                    abrirFormularioConEstiloDeTarjeta({
                        titulo: cfg.tituloNuevo,
                        guardar: cfg.guardar,
                        campos: campos,
                        alGuardar: function (datos) {
                            return APP.llamarApi(cfg.ruta, { method: "POST", body: datos }).then(function () {
                                APP.mostrarAviso(cfg.exito);
                                recargarListaDesdeApi();
                            });
                        }
                    });
                });
            });
        } else if (btnNuevo && lectura) {
            btnNuevo.parentNode.insertBefore(crearElemento("button", { class: "btn sec", type: "button", text: "Exportar CSV", onclick: exportarListaACSV }), btnNuevo);
        }

        recargarListaDesdeApi();
    }

    // Resumen del médico: estadísticas, próximas citas y actividad reciente.
    function iniciarPaginaDeResumen() {
        var hoy = fechaDeHoyISO();
        var fecha = ponerPrimeraLetraEnMayuscula(new Date().toLocaleDateString("es-PA", { weekday: "long", day: "numeric", month: "long" }));
        var subt = document.getElementById("subtitulo");
        if (subt) subt.textContent = fecha;

        Promise.all([cargarListaOpcional("/citas"), cargarListaOpcional("/pacientes"), cargarListaOpcional("/consultas"), cargarListaOpcional("/expedientes")]).then(function (r) {
            var citas = r[0], pacientes = r[1], consultas = r[2], expedientes = r[3];
            var mes = hoy.slice(0, 7);

            // Escribe un texto en el elemento con ese id.
            function escribirTextoPorId(id, v) { var e = document.getElementById(id); if (e) e.textContent = v; }

            var citasHoy = (citas || []).filter(function (c) { return String(c.fecha || "").slice(0, 10) === hoy; });
            escribirTextoPorId("stCitas", String(citasHoy.length));
            escribirTextoPorId("stCitasT", citasHoy.length ? "Programadas para hoy" : "Sin citas programadas");
            if (subt) subt.textContent = fecha + " · " + (citasHoy.length ? "Tienes " + citasHoy.length + (citasHoy.length === 1 ? " cita hoy" : " citas hoy") : "Aún no tienes citas para hoy");

            escribirTextoPorId("stPac", String((pacientes || []).length));
            escribirTextoPorId("stPacT", pacientes && pacientes.length ? "Registrados" : "Aún sin registros");

            var consMes = (consultas || []).filter(function (c) { return String(c.fecha || "").slice(0, 7) === mes; });
            escribirTextoPorId("stCons", String(consMes.length));
            escribirTextoPorId("stConsT", consMes.length ? "Este mes" : "Sin consultas");

            var pend = (expedientes || []).filter(function (e) { return /pendient/i.test(String(e.estado || "")); });
            escribirTextoPorId("stExp", String(pend.length));
            escribirTextoPorId("stExpT", pend.length ? "Requieren atención" : "Nada pendiente");

            var act = document.getElementById("actividad");
            var actVacio = document.getElementById("actividadVacio");
            var recientes = (consultas || []).slice().sort(function (a, b) {
                return String(b.fecha || "").localeCompare(String(a.fecha || "")) || String(b.hora || "").localeCompare(String(a.hora || ""));
            }).slice(0, 5);
            if (act && recientes.length) {
                if (actVacio) actVacio.hidden = true;
                recientes.forEach(function (c) {
                    act.appendChild(crearElemento("li", {}, [
                        crearElemento("span", { class: "av", text: obtenerIniciales(c.paciente) }),
                        crearElemento("div", {}, [crearElemento("span", { text: c.paciente || "" }), crearElemento("small", { text: (c.diagnostico || "Consulta") + (c.fecha ? " · " + formatearFecha(c.fecha) : "") })]),
                        crearElemento("span", { class: "tag ok", text: "Registrada" })
                    ]));
                });
            }

            var prox = (citas || []).filter(function (c) { return String(c.fecha || "").slice(0, 10) >= hoy; })
                .filter(function (c) { return (c.estado || "Programada") === "Programada"; })
                .sort(function (a, b) { return (String(a.fecha) + String(a.hora)).localeCompare(String(b.fecha) + String(b.hora)); })
                .slice(0, 5);
            var ul = document.getElementById("proximas");
            var vacio = document.getElementById("proximasVacio");
            if (ul && prox.length) {
                if (vacio) vacio.hidden = true;
                prox.forEach(function (c) {
                    ul.appendChild(crearElemento("li", {}, [
                        crearElemento("time", { text: formatearHora(c.hora) || formatearFecha(c.fecha) }),
                        crearElemento("div", {}, [crearElemento("span", { text: c.paciente || "" }), crearElemento("small", { text: (c.motivo || "") + (c.fecha && c.hora ? " · " + formatearFecha(c.fecha) : "") })]),
                        crearElemento("span", { class: "tag " + obtenerClaseDeEstado(c.estado || "Programada"), text: c.estado || "Programada" })
                    ]));
                });
            }
        });
    }

    // Indicadores de reportes: consultas del mes, pacientes y citas.
    function iniciarPaginaDeIndicadores() {
        var mes = fechaDeHoyISO().slice(0, 7);
        Promise.all([cargarListaOpcional("/consultas"), cargarListaOpcional("/pacientes"), cargarListaOpcional("/citas")]).then(function (r) {
            var consultas = r[0], pacientes = r[1], citas = r[2];
            // Escribe un número y su nota en la tarjeta de estadística.
            function escribirIndicadorConNota(id, v, nota) {
                var e = document.getElementById(id), s = document.getElementById(id + "T");
                if (e) e.textContent = v;
                if (s) s.textContent = nota;
            }
            var cons = (consultas || []).filter(function (c) { return String(c.fecha || "").slice(0, 7) === mes; });
            escribirIndicadorConNota("rpCons", String(cons.length), consultas ? "Este mes" : "Sin datos");
            escribirIndicadorConNota("rpPac", String((pacientes || []).length), pacientes ? "En total" : "Sin datos");
            var canc = (citas || []).filter(function (c) { return /cancelad/i.test(String(c.estado || "")); });
            escribirIndicadorConNota("rpCanc", String(canc.length), citas ? "En total" : "Sin datos");

            var graf = document.getElementById("grafica");
            if (!graf) return;
            graf.textContent = "";
            var conFecha = (citas || []).filter(function (c) { return convertirTextoAFecha(c.fecha); });
            if (!conFecha.length) {
                graf.appendChild(crearTarjetaDeListaVacia("chart", "Aún no hay datos para mostrar", "Los reportes se generarán con la actividad de la clínica."));
                return;
            }
            var meses = [];
            var d = new Date();
            for (var i = 5; i >= 0; i--) {
                var m = new Date(d.getFullYear(), d.getMonth() - i, 1);
                meses.push({ clave: m.getFullYear() + "-" + rellenarConCero(m.getMonth() + 1), etiqueta: m.toLocaleDateString("es-PA", { month: "short" }), n: 0 });
            }
            conFecha.forEach(function (c) {
                var clave = String(c.fecha).slice(0, 7);
                meses.forEach(function (m) { if (m.clave === clave) m.n++; });
            });
            var max = Math.max.apply(null, meses.map(function (m) { return m.n; })) || 1;
            var barras = crearElemento("div", { class: "bars", role: "img", "aria-label": "Citas por mes" }, meses.map(function (m, i) {
                var b = crearElemento("i", {});
                b.style.height = Math.max(4, Math.round((m.n / max) * 100)) + "%";
                return crearElemento("div", { class: i === meses.length - 1 ? "hi" : "" }, [crearElemento("span", { text: String(m.n) }), b, crearElemento("span", { text: m.etiqueta })]);
            }));
            graf.appendChild(crearElemento("div", { class: "card" }, [crearElemento("div", { class: "card-h" }, [crearElemento("h2", { text: "Citas por mes" })]), barras]));
        });

        var exp = document.getElementById("btnExportar");
        if (exp) exp.addEventListener("click", function () { window.print(); });
    }

    // Detalle de un expediente: datos del paciente y su historial de consultas.
    function iniciarPaginaDeExpediente() {
        var cont = document.getElementById("detalle");
        var id = new URLSearchParams(window.location.search).get("id");
        var volver = crearElemento("a", { class: "btn sec", href: "Expedientes.html", text: "Volver a expedientes" });

        if (!id) {
            cont.appendChild(crearTarjetaDeListaVacia("folder", "Ningún expediente seleccionado", "Elige uno desde la lista de expedientes.", volver));
            return;
        }
        cont.appendChild(crearElemento("p", { class: "muted vacio-txt", text: "Cargando..." }));

        APP.llamarApi("/expedientes/" + encodeURIComponent(id)).then(function (e) {
            cont.textContent = "";
            if (!e || typeof e !== "object") throw new Error("Expediente no encontrado.");
            var estado = e.estado || "Activo";
            var filas = [
                ["N.º de expediente", e.numeroExpediente],
                ["Cédula", e.cedula],
                ["Fecha de creación", formatearFecha(e.fechaCreacion)],
                ["Médico responsable", e.medicoResponsable],
                ["Consultas registradas", e.totalConsultas],
                ["Estado", estado]
            ];
            var cons = Array.isArray(e.consultas) ? e.consultas : [];
            var historial = cons.length
                ? crearElemento("table", {}, [
                    crearElemento("thead", {}, [crearElemento("tr", {}, ["Fecha", "Médico", "Diagnóstico", "Tratamiento"].map(function (t) { return crearElemento("th", { text: t }); }))]),
                    crearElemento("tbody", {}, cons.map(function (c) {
                        return crearElemento("tr", {}, [formatearFecha(c.fecha), c.medico || "", c.diagnostico || "", c.tratamiento || ""].map(function (t) { return crearElemento("td", { text: t }); }));
                    }))
                ])
                : crearElemento("p", { class: "muted", text: "Este paciente aún no tiene consultas registradas." });
            cont.appendChild(crearElemento("section", { class: "card stack" }, [
                crearElemento("div", { class: "card-h" }, [
                    crearElemento("div", { class: "perfil" }, [
                        crearElemento("span", { class: "av lg", text: obtenerIniciales(e.nombrePaciente) }),
                        crearElemento("div", {}, [crearElemento("h2", { text: e.nombrePaciente || "Paciente" }), crearElemento("small", { class: "muted", text: "Expediente clínico" })])
                    ]),
                    crearElemento("span", { class: "tag " + obtenerClaseDeEstado(estado), text: estado })
                ]),
                crearElemento("dl", { class: "datos" }, filas.reduce(function (acc, f) {
                    acc.push(crearElemento("dt", { text: f[0] }), crearElemento("dd", { text: f[1] == null || f[1] === "" ? "—" : String(f[1]) }));
                    return acc;
                }, [])),
                crearElemento("h3", { text: "Historial de consultas" }),
                crearElemento("div", { class: "table-wrap" }, [historial]),
                crearElemento("div", { class: "modal-actions" }, [volver])
            ]));
        }).catch(function (err) {
            cont.textContent = "";
            cont.appendChild(crearTarjetaDeListaVacia("folder",
                err.status === 404 ? "Expediente no encontrado" : err.network ? "No se pudo conectar con el servidor" : "No se pudo cargar el expediente",
                err.status === 404 ? "Puede que haya sido eliminado." : err.message, volver));
        });
    }

    // Al pulsar Enter en el buscador, abre Pacientes con ese texto.
    function conectarBusquedaGlobal() {
        var b = document.querySelector("[data-busqueda-global]");
        if (!b) return;
        b.addEventListener("keydown", function (e) {
            if (e.key === "Enter" && b.value.trim()) {
                window.location.href = "Pacientes.html?q=" + encodeURIComponent(b.value.trim());
            }
        });
    }

    // Arranca la función que corresponde a la página abierta (según data-page).
    function arrancarPortalDeMedicos() {
        conectarBusquedaGlobal();
        if (LISTAS[pagina]) iniciarPaginaDeLista(LISTAS[pagina]);
        else if (pagina === "resumen") iniciarPaginaDeResumen();
        else if (pagina === "reportes") iniciarPaginaDeIndicadores();
        else if (pagina === "expediente") iniciarPaginaDeExpediente();
    }

    arrancarPortalDeMedicos();
});
