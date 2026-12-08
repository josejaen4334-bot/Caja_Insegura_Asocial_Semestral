/* administradores.js: portal de administradores. Va después de guard.js y despacha según <body data-page>.
 * Usa la API real (ver LEEME_API.md); guard.js adapta los nombres (id, fecha, hora, nombreCompleto).
 * Las columnas de cada tabla coinciden con los <th> del HTML. */
document.addEventListener("DOMContentLoaded", function () {
    "use strict";

    var APP = window.APP;
    if (!APP) return;

    // Si guard.js ya está redirigiendo (sin sesión o sin rol Admin), no hay nada que pintar.
    var sesion = APP.obtenerSesion();
    if (!sesion || sesion.rol !== "Admin") return;

    var pagina = document.body.getAttribute("data-page");

    // ---------- utilidades (compartidas en guard.js) ----------
    var rellenarConCero = APP.rellenarConCero;
    var crearElemento = APP.crearElemento, extraerLista = APP.extraerLista, fechaDeHoyISO = APP.fechaDeHoyISO, convertirTextoAFecha = APP.convertirTextoAFecha;
    var formatearFecha = APP.formatearFecha, formatearHora = APP.formatearHora, formatearFechaHora = APP.formatearFechaHora;
    var formatearDinero = APP.formatearDinero, normalizarTexto = APP.normalizarTexto, obtenerClaseDeEstado = APP.obtenerClaseDeEstado;

    // Pide una lista a la API; si falla devuelve null y la página sigue funcionando.
    function cargarListaOpcional(ruta) {
        return APP.llamarApi(ruta).then(extraerLista).catch(function () { return null; });
    }

    // Devuelve solo la parte yyyy-MM-dd de la fecha de un registro.
    function obtenerFechaDeRegistro(c) { return String(c.fecha || "").slice(0, 10); }

    // Devuelve las clases CSS de la etiqueta según el estado.
    function obtenerClasesDeEtiquetaEstado(t) {
        return "badge " + { ok: "badge-confirmada", wait: "badge-pendiente", off: "badge-cancelada" }[obtenerClaseDeEstado(t)];
    }

    // Escribe la fecha de hoy en el encabezado de la página.
    function mostrarFechaDeHoyEnCabecera() {
        var t = document.getElementById("fechaActual");
        if (!t) return;
        t.textContent = new Date().toLocaleDateString("es-PA", { weekday: "long", day: "numeric", month: "long", year: "numeric" }).toUpperCase();
        t.setAttribute("datetime", fechaDeHoyISO());
    }

    var abrirModal = APP.abrirFormularioModal;

    // Crea la tabla con búsqueda, filtro por estado, contador y acciones por fila.
    function crearTablaDeRegistros(cfg) {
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

        // Devuelve el estado de una fila (o el valor por defecto de la columna).
        function obtenerEstadoDeFila(f) {
            var v = f.estado;
            return v == null || v === "" ? (colEstado && colEstado.porDefecto) || "" : String(v);
        }

        // Devuelve el texto de una celda formateado según el tipo (fecha, hora, dinero...).
        function obtenerTextoDeCelda(f, c) {
            if (c.calc) return c.calc(f, cfg.ctx || {});
            var v = f[c.key];
            if ((v == null || v === "") && c.porDefecto) v = c.porDefecto;
            if (c.tipo === "fecha") return formatearFecha(v);
            if (c.tipo === "hora") return formatearHora(v);
            if (c.tipo === "fechahora") return formatearFechaHora(v);
            if (c.tipo === "dinero") return formatearDinero(v);
            return v == null ? "" : String(v);
        }

        // Indica si la fila tiene el estado elegido en el filtro.
        function coincideConEstadoElegido(f, estado) {
            return normalizarTexto(obtenerEstadoDeFila(f)) === normalizarTexto(estado);
        }

        // Aplica la búsqueda y el filtro de estado a las filas cargadas.
        function obtenerFilasVisibles() {
            var t = buscador ? normalizarTexto(buscador.value) : "";
            var e = selEstado ? selEstado.value : "";
            return filas.filter(function (f) {
                if (e && !coincideConEstadoElegido(f, e)) return false;
                if (!t) return true;
                return normalizarTexto(cfg.columnas.map(function (c) { return obtenerTextoDeCelda(f, c); }).join(" ")).indexOf(t) !== -1;
            });
        }

        // Muestra un mensaje (cargando, error o vacío) ocupando toda la tabla.
        function mostrarMensajeEnTabla(contenido) {
            cuerpo.appendChild(crearElemento("tr", {}, [crearElemento("td", { class: "estado-fila", colspan: String(nCols) }, contenido)]));
        }

        // Muestra cuántos registros se ven de cuántos hay.
        function mostrarContadorDeRegistros(n, total) {
            if (!contador) return;
            if (vista !== "ok") { contador.textContent = ""; return; }
            var etiqueta = total === 1 ? " registro" : " registros";
            contador.textContent = n === total ? total + etiqueta : n + " de " + total + etiqueta;
        }

        // Crea el botón Editar de una fila.
        function crearBotonEditar(f) {
            if (f.id == null || f.id === "") return crearElemento("span", { class: "sin-id", text: "—" });
            return crearElemento("button", {
                class: "btn-editar",
                type: "button",
                text: "Editar",
                onclick: function () { cfg.editar(f); }
            });
        }

        // Crea los botones de acción de una fila (editar y eliminar o dar de baja).
        function crearAccionesDeFila(f) {
            if (f.id == null || f.id === "") return crearElemento("span", { class: "sin-id", text: "—" });
            var cont = crearElemento("span", { class: "celda-acciones" }, [crearBotonEditar(f)]);
            if (cfg.eliminar) {
                cont.appendChild(crearElemento("button", {
                    class: "btn-eliminar",
                    type: "button",
                    text: cfg.accion || "Eliminar",
                    "aria-label": (cfg.accion || "Eliminar") + " registro",
                    onclick: function () { cfg.eliminar(f); }
                }));
            }
            return cont;
        }

        // Descarga en CSV las filas que se ven en pantalla.
        function exportarTablaACSV() {
            var datos = obtenerFilasVisibles();
            if (!datos.length) { APP.mostrarAviso("No hay registros para exportar.", true); return; }
            var enc = [].map.call(tabla.tHead.rows[0].cells, function (c) { return c.textContent; });
            if (cfg.editar) enc = enc.slice(0, cfg.columnas.length);
            APP.descargarArchivoCSV(cfg.archivo || "registros", enc, datos.map(function (f) {
                return cfg.columnas.map(function (c) { return obtenerTextoDeCelda(f, c); });
            }));
        }

        // Dibuja la tabla según el estado: cargando, error, vacío o con datos.
        function pintarFilasDeTabla() {
            cuerpo.textContent = "";

            if (vista === "cargando") { mostrarContadorDeRegistros(0, 0); mostrarMensajeEnTabla(["Cargando..."]); return; }
            if (vista === "error") {
                mostrarContadorDeRegistros(0, 0);
                mostrarMensajeEnTabla([
                    crearElemento("p", { text: (errorCarga && errorCarga.message) || "No se pudo cargar la información." }),
                    crearElemento("button", { class: "btn sec", type: "button", text: "Reintentar", onclick: function () { cfg.recargar(); } })
                ]);
                return;
            }
            if (!filas.length) { mostrarContadorDeRegistros(0, 0); mostrarMensajeEnTabla([cfg.vacio || "No hay registros."]); return; }

            var datos = obtenerFilasVisibles();
            mostrarContadorDeRegistros(datos.length, filas.length);
            if (!datos.length) { mostrarMensajeEnTabla(["Sin resultados. Prueba con otra búsqueda u otro filtro."]); return; }

            datos.forEach(function (f) {
                var celdas = cfg.columnas.map(function (c) {
                    var t = obtenerTextoDeCelda(f, c);
                    if (c.tipo === "estado") return crearElemento("td", {}, [crearElemento("span", { class: obtenerClasesDeEtiquetaEstado(t), text: t })]);
                    return crearElemento("td", { text: t });
                });
                if (cfg.editar) celdas.push(crearElemento("td", {}, [crearAccionesDeFila(f)]));
                cuerpo.appendChild(crearElemento("tr", {}, celdas));
            });
        }

        if (buscador) buscador.addEventListener("input", function () { if (vista === "ok") pintarFilasDeTabla(); });
        if (selEstado) selEstado.addEventListener("change", function () { if (vista === "ok") pintarFilasDeTabla(); });

        var zona = document.querySelector(".agenda-acciones");
        if (zona && cfg.archivo) {
            zona.appendChild(crearElemento("button", { class: "btn sec", type: "button", text: "Exportar CSV", onclick: exportarTablaACSV }));
        }

        pintarFilasDeTabla();

        return {
            cargando: function () { vista = "cargando"; pintarFilasDeTabla(); },
            poner: function (nuevas) { filas = nuevas || []; vista = "ok"; pintarFilasDeTabla(); },
            error: function (err) { errorCarga = err; vista = "error"; pintarFilasDeTabla(); }
        };
    }

    // ---------- páginas de listado ----------
    var PAGINAS = {
        citas: {
            ruta: "/citas", singular: "cita", archivo: "citas", accion: "Cancelar",
            confirmarTitulo: "Cancelar cita", confirmarTexto: "La cita quedará como Cancelada. ¿Continuar?", okBaja: "Cita cancelada.",
            aux: [{ clave: "medicos", ruta: "/medicos" }, { clave: "especialidades", ruta: "/especialidades" }],
            vacio: "No hay citas registradas.",
            columnas: [
                { key: "paciente" },
                { key: "medico" },
                // Calcula el valor de la columna usando datos de apoyo (especialidades, cargos, médicos).
                { calc: function (f, ctx) { return ctx.espDeMedico[f.idMedico] || "—"; } },
                { key: "fecha", tipo: "fecha" },
                { key: "hora", tipo: "hora" },
                { key: "estado", tipo: "estado", porDefecto: "Programada" }
            ],
            // Campos del formulario de esta página.
            campos: function (ctx, ed) { return APP.CAMPOS.citas(ed); },
            tituloNuevo: "Nueva cita", exito: "Cita agendada."
        },
        pacientes: {
            ruta: "/pacientes", singular: "paciente", archivo: "pacientes", accion: "Dar de baja",
            confirmarTitulo: "Dar de baja al paciente", confirmarTexto: "El paciente se desactiva pero se conserva su historial. ¿Continuar?", okBaja: "Paciente dado de baja.",
            vacio: "Aún no hay pacientes registrados.",
            columnas: [{ key: "nombreCompleto" }, { key: "cedula" }, { key: "telefono" }, { key: "correo" }],
            // Campos del formulario de esta página.
            campos: function (ctx, ed) { return APP.CAMPOS.pacientes(ed); },
            tituloNuevo: "Nuevo paciente", exito: "Paciente registrado."
        },
        medicos: {
            ruta: "/medicos", singular: "médico", archivo: "medicos", accion: "Dar de baja",
            confirmarTitulo: "Dar de baja al médico", confirmarTexto: "El médico queda como Inactivo. ¿Continuar?", okBaja: "Médico dado de baja.",
            aux: [{ clave: "especialidades", ruta: "/especialidades" }],
            vacio: "No hay médicos registrados.",
            columnas: [
                { key: "nombreCompleto" },
                // Calcula el valor de la columna usando datos de apoyo (especialidades, cargos, médicos).
                { calc: function (f, ctx) { return ctx.espNombre[f.idEspecialidad] || String(f.idEspecialidad || "—"); } },
                { key: "correo" }, { key: "telefono" },
                { key: "estado", tipo: "estado", porDefecto: "Activo" }
            ],
            // Campos del formulario de esta página.
            campos: function (ctx, ed) { return APP.CAMPOS.medicos(ed); },
            tituloNuevo: "Nuevo médico", exito: "Médico registrado."
        },
        consultas: {
            ruta: "/consultas", singular: "consulta", archivo: "consultas",
            vacio: "No hay consultas registradas.",
            columnas: [{ key: "paciente" }, { key: "medico" }, { key: "fecha", tipo: "fecha" }, { key: "diagnostico" }],
            // Campos del formulario de esta página.
            campos: function (ctx, ed) { return APP.CAMPOS.consultas(ed); },
            tituloNuevo: "Nueva consulta", exito: "Consulta registrada."
        },
        empleados: {
            ruta: "/empleados", singular: "empleado", archivo: "empleados", accion: "Dar de baja",
            confirmarTitulo: "Dar de baja al empleado", confirmarTexto: "El empleado queda como Inactivo. ¿Continuar?", okBaja: "Empleado dado de baja.",
            aux: [{ clave: "cargos", ruta: "/cargos" }],
            vacio: "No hay empleados registrados.",
            columnas: [
                { key: "nombreCompleto" },
                // Calcula el valor de la columna usando datos de apoyo (especialidades, cargos, médicos).
                { calc: function (f, ctx) { return ctx.cargoNombre[f.idCargo] || String(f.idCargo || "—"); } },
                { key: "correo" }, { key: "telefono" },
                { key: "estado", tipo: "estado", porDefecto: "Activo" }
            ],
            // Campos del formulario de esta página.
            campos: function (ctx, ed) { return APP.CAMPOS.empleados(ed); },
            // Rechaza correo o teléfono que ya tenga otro empleado.
            validarDuplicados: true,
            tituloNuevo: "Nuevo empleado", exito: "Empleado registrado."
        },
        facturacion: {
            ruta: "/facturas", singular: "factura", archivo: "facturas", accion: "Anular",
            confirmarTitulo: "Anular factura", confirmarTexto: "La factura quedará Anulada. ¿Continuar?", okBaja: "Factura anulada.",
            vacio: "No hay facturas registradas.",
            columnas: [
                { key: "numeroFactura" }, { key: "paciente" }, { key: "fecha", tipo: "fecha" },
                { key: "total", tipo: "dinero" },
                { key: "estado", tipo: "estado", porDefecto: "Pendiente" }
            ],
            // Campos del formulario de esta página.
            campos: function (ctx, ed) { return APP.CAMPOS.facturas(ed); },
            tituloNuevo: "Nueva factura", exito: "Factura registrada."
        },
        bitacora: {
            ruta: "/bitacora?limite=500", soloLectura: true, archivo: "bitacora",
            vacio: "Aún no hay actividad registrada.",
            columnas: [
                { key: "fecha", tipo: "fechahora" }, { key: "nombreUsuario" }, { key: "rol" },
                { key: "accion" }, { key: "recurso" },
                { key: "resultado" },
                { key: "detalle" }
            ]
        }
    };

    // Arma una página de lista: carga datos, tabla, crear, editar y eliminar.
    function iniciarPaginaDeLista(def) {
        var ctx = { medicos: [], especialidades: [], cargos: [], espDeMedico: {}, espNombre: {}, cargoNombre: {} };
        var btnNuevo = document.getElementById("btnNuevo");
        var aux = def.aux || [];
        var lectura = !!def.soloLectura;

        var tabla = crearTablaDeRegistros({
            columnas: def.columnas,
            ctx: ctx,
            vacio: def.vacio,
            editar: lectura ? null : abrirFormularioDeEdicion,
            eliminar: lectura ? null : confirmarYEliminarRegistro,
            accion: def.accion,
            archivo: def.archivo,
            recargar: recargarListaYCatalogos
        });
        if (!tabla) return;

        // Pide a la API la lista y los catálogos de apoyo, y repinta la tabla.
        function recargarListaYCatalogos() {
            tabla.cargando();
            var pedidos = [APP.llamarApi(def.ruta).then(extraerLista)].concat(aux.map(function (a) { return cargarListaOpcional(a.ruta); }));
            Promise.all(pedidos).then(function (r) {
                aux.forEach(function (a, i) { ctx[a.clave] = r[i + 1] || []; });
                ctx.espNombre = {}; ctx.cargoNombre = {}; ctx.espDeMedico = {};
                ctx.especialidades.forEach(function (e) { ctx.espNombre[e.id] = e.nombre; });
                ctx.cargos.forEach(function (c) { ctx.cargoNombre[c.id] = c.nombre; });
                ctx.medicos.forEach(function (m) { ctx.espDeMedico[m.idMedico] = ctx.espNombre[m.idEspecialidad]; });
                tabla.poner(r[0]);
            }, function (err) { tabla.error(err); });
        }

        // Revisa que el correo y el teléfono no los tenga ya otro empleado (idActual = el que se edita).
        function verificarCorreoYTelefonoUnicos(datos, idActual) {
            if (!def.validarDuplicados) return Promise.resolve();
            var correo = APP.normalizarTexto(datos.correo);
            var telefono = String(datos.telefono || "").replace(/\D/g, "");
            if (!correo && !telefono) return Promise.resolve();
            return APP.llamarApi(def.ruta).then(extraerLista).then(function (lista) {
                var otros = lista.filter(function (e) { return String(e.id) !== String(idActual); });
                if (correo && otros.some(function (e) { return APP.normalizarTexto(e.correo) === correo; }))
                    throw new Error("Ese correo ya está registrado en otro empleado.");
                if (telefono && otros.some(function (e) { return String(e.telefono || "").replace(/\D/g, "") === telefono; }))
                    throw new Error("Ese teléfono ya está registrado en otro empleado.");
            });
        }

        // Abre el formulario para crear un registro nuevo con POST.
        function abrirFormularioDeCreacion() {
            APP.convertirCatalogosEnListas(def.campos(ctx, false)).then(function (campos) {
                abrirModal({
                    titulo: def.tituloNuevo,
                    campos: campos,
                    alGuardar: function (datos) {
                        return verificarCorreoYTelefonoUnicos(datos, null).then(function () {
                            return APP.llamarApi(def.ruta, { method: "POST", body: datos });
                        }).then(function () {
                            APP.mostrarAviso(def.exito);
                            recargarListaYCatalogos();
                        });
                    }
                });
            });
        }

        // Abre el formulario con los datos del registro y guarda con PUT.
        function abrirFormularioDeEdicion(fila) {
            APP.convertirCatalogosEnListas(def.campos(ctx, true)).then(function (campos) {
                abrirModal({
                    titulo: "Editar " + def.singular,
                    guardar: "Guardar cambios",
                    campos: campos,
                    valores: fila,
                    alGuardar: function (datos) {
                        return verificarCorreoYTelefonoUnicos(datos, fila.id).then(function () {
                            return APP.llamarApi(def.ruta + "/" + encodeURIComponent(fila.id), {
                                method: "PUT",
                                body: Object.assign({}, fila, datos)
                            });
                        }).then(function () {
                            APP.mostrarAviso("Cambios guardados.");
                            recargarListaYCatalogos();
                        });
                    }
                });
            });
        }

        // Pide confirmación y llama DELETE (cancela, anula o da de baja según el recurso).
        function confirmarYEliminarRegistro(fila) {
            APP.pedirConfirmacion(def.confirmarTitulo || "Eliminar " + def.singular,
                def.confirmarTexto || "Esta acción no se puede deshacer. ¿Quieres eliminar este registro?").then(function (si) {
                if (!si) return;
                APP.llamarApi(def.ruta + "/" + encodeURIComponent(fila.id), { method: "DELETE" }).then(function () {
                    APP.mostrarAviso(def.okBaja || "Registro eliminado.");
                    recargarListaYCatalogos();
                }, function (err) { APP.mostrarAviso(err.message || "No se pudo completar la acción.", true); });
            });
        }

        if (btnNuevo) btnNuevo.addEventListener("click", abrirFormularioDeCreacion);
        recargarListaYCatalogos();
    }

    // Escribe un texto en el elemento con ese id.
    function escribirTextoPorId(id, v) {
        var e = document.getElementById(id);
        if (e) e.textContent = v;
    }

    // Dibuja la lista de citas por estado con su contador.
    function dibujarGraficoDeEstados(citas) {
        var cont = document.getElementById("graficoEstadoCitas");
        if (!cont) return;
        cont.textContent = "";
        if (!citas) { cont.appendChild(crearElemento("p", { class: "chart-vacio", text: "No se pudo cargar la información." })); return; }
        if (!citas.length) { cont.appendChild(crearElemento("p", { class: "chart-vacio", text: "Aún no hay citas registradas." })); return; }

        var cuentas = { "Programada": 0, "Atendida": 0, "Cancelada": 0, "No asistió": 0 };
        citas.forEach(function (c) { var e = c.estado || "Programada"; if (cuentas[e] !== undefined) cuentas[e]++; });
        cont.appendChild(crearElemento("ul", { class: "estado-lista" }, Object.keys(cuentas).map(function (g) {
            return crearElemento("li", { class: "estado-item" }, [
                crearElemento("span", { class: obtenerClasesDeEtiquetaEstado(g), text: g }),
                crearElemento("strong", { text: String(cuentas[g]) })
            ]);
        })));
    }

    // Dibuja las barras de citas de los últimos meses.
    function dibujarGraficoDeMeses(citas) {
        var cont = document.getElementById("graficoActividades");
        if (!cont) return;
        cont.textContent = "";
        if (!citas) { cont.appendChild(crearElemento("p", { class: "chart-vacio", text: "No se pudo cargar la información." })); return; }
        var conFecha = citas.filter(function (c) { return convertirTextoAFecha(c.fecha); });
        if (!conFecha.length) { cont.appendChild(crearElemento("p", { class: "chart-vacio", text: "Aún no hay actividad para mostrar." })); return; }

        var meses = [];
        var hoy = new Date();
        for (var i = 5; i >= 0; i--) {
            var m = new Date(hoy.getFullYear(), hoy.getMonth() - i, 1);
            meses.push({ clave: m.getFullYear() + "-" + rellenarConCero(m.getMonth() + 1), etiqueta: m.toLocaleDateString("es-PA", { month: "short" }), n: 0 });
        }
        conFecha.forEach(function (c) {
            var clave = String(c.fecha).slice(0, 7);
            meses.forEach(function (m) { if (m.clave === clave) m.n++; });
        });
        var max = Math.max.apply(null, meses.map(function (m) { return m.n; })) || 1;
        cont.appendChild(crearElemento("div", { class: "bars", role: "img", "aria-label": "Citas por mes" }, meses.map(function (m, idx) {
            var barra = crearElemento("i", {});
            barra.style.height = Math.max(4, Math.round((m.n / max) * 100)) + "%";
            return crearElemento("div", { class: idx === meses.length - 1 ? "hi" : "" }, [crearElemento("span", { text: String(m.n) }), barra, crearElemento("span", { text: m.etiqueta })]);
        })));
    }

    // Resumen del administrador: estadísticas, gráficos y citas de hoy.
    function iniciarPaginaDeResumen() {
        var tabla = crearTablaDeRegistros({
            columnas: [
                { key: "hora", tipo: "hora" },
                { key: "paciente" },
                { key: "medico" },
                { key: "estado", tipo: "estado", porDefecto: "Programada" }
            ],
            vacio: "No hay citas programadas para hoy.",
            recargar: recargarResumen
        });
        if (!tabla) return;

        // Pide los datos del resumen a la API y actualiza tarjetas y gráficos.
        function recargarResumen() {
            tabla.cargando();
            Promise.all([APP.llamarApi("/citas").then(extraerLista), cargarListaOpcional("/pacientes"), cargarListaOpcional("/medicos")]).then(function (r) {
                var citas = r[0], pacientes = r[1], medicos = r[2];
                var hoy = fechaDeHoyISO();

                escribirTextoPorId("statCitasHoy", String(citas.filter(function (c) { return obtenerFechaDeRegistro(c) === hoy; }).length));
                escribirTextoPorId("statPacientes", pacientes ? String(pacientes.length) : "--");
                escribirTextoPorId("statMedicos", medicos ? String(medicos.length) : "--");
                escribirTextoPorId("statCitasPendientes", String(citas.filter(function (c) { return (c.estado || "Programada") === "Programada"; }).length));

                dibujarGraficoDeMeses(citas);
                dibujarGraficoDeEstados(citas);

                tabla.poner(citas.filter(function (c) { return obtenerFechaDeRegistro(c) === hoy; }).sort(function (a, b) {
                    return String(a.hora || "").localeCompare(String(b.hora || ""));
                }));
            }, function (err) {
                ["statCitasHoy", "statPacientes", "statMedicos", "statCitasPendientes"].forEach(function (id) { escribirTextoPorId(id, "--"); });
                dibujarGraficoDeMeses(null);
                dibujarGraficoDeEstados(null);
                tabla.error(err);
            });
        }

        recargarResumen();
    }

    // Suma el total de las facturas cuyo estado cumple la expresión dada.
    function sumarTotalDeFacturas(facturas, re) {
        return facturas
            .filter(function (f) { return re.test(String(f.estado || "Pendiente")); })
            .reduce(function (acc, f) { return acc + (Number(f.total) || 0); }, 0);
    }

    // Tabla de indicadores generales (pacientes, citas, facturas...).
    function iniciarPaginaDeIndicadores() {
        var tabla = crearTablaDeRegistros({
            columnas: [{ key: "indicador" }, { key: "total" }],
            archivo: "indicadores",
            vacio: "No hay indicadores para mostrar.",
            recargar: recargarIndicadores
        });
        if (!tabla) return;

        // Pide los datos a la API y calcula cada indicador.
        function recargarIndicadores() {
            tabla.cargando();
            Promise.all([
                cargarListaOpcional("/citas"), cargarListaOpcional("/pacientes"), cargarListaOpcional("/medicos"),
                cargarListaOpcional("/empleados"), cargarListaOpcional("/consultas"), cargarListaOpcional("/facturas")
            ]).then(function (r) {
                var citas = r[0], pacientes = r[1], medicos = r[2], empleados = r[3], consultas = r[4], facturas = r[5];

                if (r.every(function (x) { return x === null; })) {
                    var err = new Error("No se pudo conectar con el servidor.");
                    err.network = true;
                    tabla.error(err);
                    return;
                }

                var hoy = fechaDeHoyISO();
                // Devuelve la cantidad de registros de una lista (o "—" si no cargó).
                function contarRegistros(arr) { return arr ? String(arr.length) : "—"; }
                // Cuenta las citas que tienen el estado indicado.
                function contarCitasPorEstado(g) {
                    return citas ? String(citas.filter(function (c) { return (c.estado || "Programada") === g; }).length) : "—";
                }

                tabla.poner([
                    { indicador: "Citas registradas", total: contarRegistros(citas) },
                    { indicador: "Citas de hoy", total: citas ? String(citas.filter(function (c) { return obtenerFechaDeRegistro(c) === hoy; }).length) : "—" },
                    { indicador: "Citas programadas", total: contarCitasPorEstado("Programada") },
                    { indicador: "Citas atendidas", total: contarCitasPorEstado("Atendida") },
                    { indicador: "Citas canceladas", total: contarCitasPorEstado("Cancelada") },
                    { indicador: "Citas con inasistencia", total: contarCitasPorEstado("No asistió") },
                    { indicador: "Pacientes registrados", total: contarRegistros(pacientes) },
                    { indicador: "Médicos", total: contarRegistros(medicos) },
                    { indicador: "Empleados", total: contarRegistros(empleados) },
                    { indicador: "Consultas registradas", total: contarRegistros(consultas) },
                    { indicador: "Facturas emitidas", total: contarRegistros(facturas) },
                    { indicador: "Facturado (pagado)", total: facturas ? formatearDinero(sumarTotalDeFacturas(facturas, /^pagad/i)) : "—" },
                    { indicador: "Por cobrar (pendiente)", total: facturas ? formatearDinero(sumarTotalDeFacturas(facturas, /^pendient/i)) : "—" }
                ]);
            });
        }

        recargarIndicadores();
    }

    // Arranca la función que corresponde a la página abierta (según data-page).
    function arrancarPortalDeAdministradores() {
        mostrarFechaDeHoyEnCabecera();
        if (PAGINAS[pagina]) iniciarPaginaDeLista(PAGINAS[pagina]);
        else if (pagina === "resumen") iniciarPaginaDeResumen();
        else if (pagina === "reportes") iniciarPaginaDeIndicadores();
    }

    arrancarPortalDeAdministradores();
});
