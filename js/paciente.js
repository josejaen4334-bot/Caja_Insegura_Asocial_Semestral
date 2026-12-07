/* paciente.js: portal del paciente (Pacientes/Paciente*.html). Se carga con defer después de guard.js
 * y despacha según <body data-page>. La API ya devuelve solo los datos del paciente con sesión. */
document.addEventListener("DOMContentLoaded", function () {
    "use strict";

    var APP = window.APP;
    if (!APP) return;

    var sesion = APP.obtenerSesion();
    if (!sesion || sesion.rol !== "Paciente") return;

    var paginaActual = document.body.getAttribute("data-page");
    var crearElemento = APP.crearElemento;

    // Muestra el nombre del paciente en el subtítulo de la cabecera.
    function mostrarSaludoEnSubtitulo(textoExtra) {
        var subtitulo = document.getElementById("subtitulo");
        if (!subtitulo) return;
        var nombre = sesion.nombre || sesion.usuario || "";
        subtitulo.textContent = (nombre ? "Hola, " + nombre : "Hola") + (textoExtra ? " · " + textoExtra : "");
    }

    // Escribe un texto en el elemento con ese id (si existe en la página).
    function escribirTextoPorId(id, texto) {
        var elemento = document.getElementById(id);
        if (elemento) elemento.textContent = texto;
    }

    // Pide una lista a la API y devuelve null si falla, para que la página siga funcionando.
    function cargarListaOpcional(ruta) {
        return APP.llamarApi(ruta).then(APP.extraerLista).catch(function () { return null; });
    }

    // Devuelve la etiqueta de color (ok/wait/off) del estado de una cita o factura.
    function crearEtiquetaEstado(estado) {
        return crearElemento("span", { class: "tag " + APP.obtenerClaseDeEstado(estado), text: estado });
    }

    // Convierte una fila (lista de textos o nodos) en <tr> con una celda por valor.
    function crearFilaDeTabla(celdas) {
        return crearElemento("tr", {}, celdas.map(function (celda) {
            var contenido = typeof celda === "object" && celda !== null ? [celda] : [];
            return crearElemento("td", typeof celda === "object" && celda !== null ? {} : { text: celda == null ? "" : String(celda) }, contenido);
        }));
    }

    // Llena la tabla de un contenedor o muestra el texto de "vacío" si no hay filas.
    function pintarTablaOMensajeVacio(idContenedorTabla, idMensajeVacio, filas) {
        var contenedor = document.getElementById(idContenedorTabla);
        var mensajeVacio = document.getElementById(idMensajeVacio);
        if (!contenedor) return;
        var cuerpo = contenedor.querySelector("tbody");
        cuerpo.textContent = "";
        filas.forEach(function (fila) { cuerpo.appendChild(fila); });
        contenedor.hidden = !filas.length;
        if (mensajeVacio) mensajeVacio.hidden = !!filas.length;
    }

    // Muestra un error de carga dentro del mensaje vacío de la página.
    function mostrarErrorDeCarga(idMensajeVacio, error) {
        var mensaje = document.getElementById(idMensajeVacio);
        if (!mensaje) return;
        mensaje.hidden = false;
        mensaje.textContent = error.message || "No se pudo cargar la información.";
    }

    // Abre el formulario para agendar una cita y la envía a POST /citas.
    function abrirFormularioNuevaCita(alTerminar) {
        APP.convertirCatalogosEnListas(APP.CAMPOS.citas(false)).then(function (campos) {
            // El paciente no elige paciente: la API lo toma de la sesión.
            var camposDelPaciente = campos.filter(function (campo) { return campo.key !== "idPaciente"; });
            APP.abrirFormularioModal({
                titulo: "Solicitar cita",
                guardar: "Agendar cita",
                claseForm: "card modal",
                campos: camposDelPaciente,
                alGuardar: function (datos) {
                    return APP.llamarApi("/citas", { method: "POST", body: datos }).then(function () {
                        APP.mostrarAviso("Cita agendada.");
                        alTerminar();
                    });
                }
            });
        });
    }

    // Conecta (una sola vez) el botón "Solicitar cita" con el formulario; al guardar recarga la página.
    function conectarBotonSolicitarCita() {
        var boton = document.getElementById("btnNuevo");
        if (boton) boton.addEventListener("click", function () { abrirFormularioNuevaCita(cargarDatosDePaginaActual); });
    }

    // Cancela una cita programada (DELETE /citas/{id}) después de confirmar.
    function cancelarCitaConConfirmacion(cita, alTerminar) {
        APP.pedirConfirmacion("Cancelar cita", "¿Seguro que quieres cancelar esta cita?", "Sí, cancelar").then(function (confirmo) {
            if (!confirmo) return;
            APP.llamarApi("/citas/" + encodeURIComponent(cita.id), { method: "DELETE" }).then(function () {
                APP.mostrarAviso("Cita cancelada.");
                alTerminar();
            }, function (error) { APP.mostrarAviso(error.message || "No se pudo cancelar.", true); });
        });
    }

    // Devuelve las citas programadas desde hoy, de la más próxima a la más lejana.
    function obtenerCitasProgramadasOrdenadas(citas) {
        var hoy = APP.fechaDeHoyISO();
        return citas.filter(function (cita) {
            return (cita.estado || "Programada") === "Programada" && cita.fecha >= hoy;
        }).sort(function (a, b) { return (a.fecha + a.hora).localeCompare(b.fecha + b.hora); });
    }

    // Suma el total de las facturas que siguen en estado Pendiente.
    function sumarSaldoPendiente(facturas) {
        return facturas.filter(function (factura) { return factura.estado === "Pendiente"; })
            .reduce(function (suma, factura) { return suma + (Number(factura.total) || 0); }, 0);
    }

    // Resumen: próxima cita, citas pendientes y saldo por pagar.
    function iniciarPaginaResumen() {
        mostrarSaludoEnSubtitulo("");

        Promise.all([cargarListaOpcional("/citas"), cargarListaOpcional("/facturas")]).then(function (resultado) {
            var citas = resultado[0], facturas = resultado[1];
            var proximas = citas ? obtenerCitasProgramadasOrdenadas(citas) : [];

            if (proximas.length) {
                escribirTextoPorId("stProx", APP.formatearFecha(proximas[0].fecha));
                escribirTextoPorId("stProxT", APP.formatearHora(proximas[0].hora) + " · Dr(a). " + proximas[0].medico);
            } else {
                escribirTextoPorId("stProx", "—");
                escribirTextoPorId("stProxT", citas ? "Sin citas próximas" : "No se pudo cargar");
            }

            escribirTextoPorId("stCitas", citas ? String(proximas.length) : "—");
            escribirTextoPorId("stCitasT", proximas.length ? "Programadas" : "Nada pendiente");

            var saldo = facturas ? sumarSaldoPendiente(facturas) : null;
            escribirTextoPorId("stFact", saldo === null ? "—" : APP.formatearDinero(saldo));
            escribirTextoPorId("stFactT", saldo ? "Por pagar" : "Estás al día");
        });
    }

    // Crea la fila de una cita con botón Cancelar si todavía está programada.
    function crearFilaDeCita(cita, alTerminar) {
        var estado = cita.estado || "Programada";
        var accion = estado === "Programada"
            ? crearElemento("button", { class: "btn-mini peligro", type: "button", text: "Cancelar",
                onclick: function () { cancelarCitaConConfirmacion(cita, alTerminar); } })
            : "—";
        return crearFilaDeTabla([APP.formatearFecha(cita.fecha), APP.formatearHora(cita.hora), "Dr(a). " + cita.medico,
            cita.motivo, crearEtiquetaEstado(estado), accion]);
    }

    // Mis citas: lista todas mis citas y permite cancelar las programadas.
    function iniciarPaginaCitas() {
        APP.llamarApi("/citas").then(function (respuesta) {
            var citas = APP.extraerLista(respuesta).sort(function (a, b) { return (b.fecha + b.hora).localeCompare(a.fecha + a.hora); });
            pintarTablaOMensajeVacio("tCitas", "vCitas", citas.map(function (cita) { return crearFilaDeCita(cita, cargarDatosDePaginaActual); }));
        }, function (error) { mostrarErrorDeCarga("vCitas", error); });
    }

    // Mi historial: consultas ya atendidas, con médico y diagnóstico.
    function iniciarPaginaHistorial() {
        APP.llamarApi("/consultas").then(function (respuesta) {
            var consultas = APP.extraerLista(respuesta).sort(function (a, b) { return String(b.fecha).localeCompare(String(a.fecha)); });
            pintarTablaOMensajeVacio("tHistorial", "vHistorial", consultas.map(function (consulta) {
                return crearFilaDeTabla([APP.formatearFecha(consulta.fecha), "Dr(a). " + consulta.medico,
                    consulta.diagnostico, crearEtiquetaEstado("Atendida")]);
            }));
        }, function (error) { mostrarErrorDeCarga("vHistorial", error); });
    }

    // Devuelve el concepto de la factura (primera línea + cuántas más tiene).
    function resumirConceptoDeFactura(factura) {
        var detalles = factura.detalles || [];
        if (!detalles.length) return "—";
        return detalles[0].concepto + (detalles.length > 1 ? " (+" + (detalles.length - 1) + " más)" : "");
    }

    // Mis facturas: número, fecha, concepto, total y estado de cada factura.
    function iniciarPaginaFacturas() {
        APP.llamarApi("/facturas").then(function (respuesta) {
            var facturas = APP.extraerLista(respuesta).sort(function (a, b) { return String(b.fecha).localeCompare(String(a.fecha)); });
            pintarTablaOMensajeVacio("tFacturas", "vFacturas", facturas.map(function (factura) {
                return crearFilaDeTabla([factura.numeroFactura, APP.formatearFecha(factura.fecha), resumirConceptoDeFactura(factura),
                    APP.formatearDinero(factura.total), crearEtiquetaEstado(factura.estado)]);
            }));
        }, function (error) { mostrarErrorDeCarga("vFacturas", error); });
    }

    // Carga los datos de la página abierta (también se usa para refrescar tras agendar o cancelar).
    function cargarDatosDePaginaActual() {
        if (paginaActual === "paciente") iniciarPaginaResumen();
        else if (paginaActual === "paciente-citas") iniciarPaginaCitas();
        else if (paginaActual === "paciente-historial") iniciarPaginaHistorial();
        else if (paginaActual === "paciente-facturas") iniciarPaginaFacturas();
    }

    // Arranque: conecta el botón de solicitar cita y carga los datos de la página.
    function arrancarPortalPaciente() {
        conectarBotonSolicitarCita();
        cargarDatosDePaginaActual();
    }

    arrancarPortalPaciente();
});
