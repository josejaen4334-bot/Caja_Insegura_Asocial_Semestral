<<<<<<< HEAD
/* guard.js va en el <head> de las páginas protegidas, SIN defer: debe correr antes que el resto
 * para definir window.APP (llamarApi, mostrarAviso, pedirConfirmacion...) y mandar al login sin sesión.
 * El control de acceso real vive en la API; esto solo evita mostrar pantallas que no corresponden. */
=======
<<<<<<< HEAD
/* guard.js va en el <head> de las páginas protegidas, SIN defer: debe correr antes que el resto
 * para definir window.APP (llamarApi, mostrarAviso, pedirConfirmacion...) y mandar al login sin sesión.
 * El control de acceso real vive en la API; esto solo evita mostrar pantallas que no corresponden. */
=======
/* guard.js (en el <head> de todas las páginas protegidas, SIN defer):
 *  - exige sesión (si no hay, vuelve al login) y valida <html data-roles="...">
 *    (por defecto Admin,Medico). Un rol sin acceso va a SU propio inicio, no a una página inexistente.
 *  - expone window.APP: api() con token, toast(), confirmar(), descargarCSV(), logout()
 *    y las notificaciones (campana) que se calculan con datos reales de la API.
 *  - El control de acceso real vive en la API; esto solo evita mostrar pantallas que no corresponden. */
>>>>>>> 84d08aa923067abfa0dec6e387e150438164f16d
>>>>>>> ab1f1370390e9a5c34081f9d805ada5634d9dbd6
(function () {
    "use strict";

    var APP = (window.APP = window.APP || {});

    // Única URL base de la API. Si el backend corre en otro puerto, cámbiala solo aquí.
    // Ej.: "https://localhost:7000/api"
    APP.API_BASE = "/api";
    APP.LOGIN_URL = "../index.html";

    // Inicio de cada rol (todas las páginas están a un nivel de profundidad).
    APP.HOMES = {
        Admin: "../AdministradoresWeb/administradores.html",
        Medico: "../medicosWeb/Resumen.html",
<<<<<<< HEAD
        Paciente: "../Pacientes/Paciente.html"
=======
<<<<<<< HEAD
        Paciente: "../Pacientes/Paciente.html"
=======
        Paciente: "../Pacientes/pacientesPortal.html"
>>>>>>> 84d08aa923067abfa0dec6e387e150438164f16d
>>>>>>> ab1f1370390e9a5c34081f9d805ada5634d9dbd6
    };
    APP.HOME_URL = "Resumen.html";

    // Páginas de citas por rol (para los enlaces de las notificaciones).
    var CITAS = {
        Admin: "../AdministradoresWeb/administradoresCitas.html",
        Medico: "../medicosWeb/Citas.html",
<<<<<<< HEAD
=======
<<<<<<< HEAD
>>>>>>> ab1f1370390e9a5c34081f9d805ada5634d9dbd6
        Paciente: "../Pacientes/Paciente.html"
    };

    // Lee un valor de localStorage sin fallar si el navegador lo bloquea.
    function leerValorGuardado(clave) {
        try { return localStorage.getItem(clave); } catch (e) { return null; }
    }

    APP._catalogos = {};

    // Devuelve la sesión guardada (token, usuario, rol, nombre) o null si no hay.
    APP.obtenerSesion = function () {
        var token = leerValorGuardado("token");
        var usuario = leerValorGuardado("usuario");
        var rol = leerValorGuardado("rol");
        return rol && (token || usuario) ? { token: token, usuario: usuario, rol: rol, nombre: leerValorGuardado("nombre") || usuario } : null;
    };

    // Avisa a la API, borra la sesión guardada y vuelve al login.
    APP.cerrarSesion = function () {
        var sesionActual = APP.obtenerSesion();
        if (sesionActual && sesionActual.token) {
            try { fetch(APP.API_BASE + "/auth/logout", { method: "POST", headers: { Authorization: "Bearer " + sesionActual.token }, keepalive: true }); } catch (e) { /* sin red */ }
        }
<<<<<<< HEAD
=======
=======
        Paciente: "../Pacientes/pacientesPortal.html"
    };

    function leer(clave) {
        try { return localStorage.getItem(clave); } catch (e) { return null; }
    }

    APP.session = function () {
        var token = leer("token");
        var usuario = leer("usuario");
        var rol = leer("rol");
        return rol && (token || usuario) ? { token: token, usuario: usuario, rol: rol, nombre: leer("nombre") || usuario } : null;
    };

    APP.logout = function () {
>>>>>>> 84d08aa923067abfa0dec6e387e150438164f16d
>>>>>>> ab1f1370390e9a5c34081f9d805ada5634d9dbd6
        try {
            ["token", "usuario", "rol", "nombre"].forEach(function (k) { localStorage.removeItem(k); });
        } catch (e) { /* sin almacenamiento */ }
        window.location.replace(APP.LOGIN_URL);
    };

<<<<<<< HEAD
=======
<<<<<<< HEAD
>>>>>>> ab1f1370390e9a5c34081f9d805ada5634d9dbd6
    // ---------- contrato con la API en C# ----------
    // La API usa ids (idPaciente, idMedico...) y fechaHora. Para que las pantallas trabajen cómodas,
    // las respuestas se normalizan (id, fecha, hora, nombreCompleto) y lo que se envía se adapta aquí.
    var IDS = {
        pacientes: "idPaciente", citas: "idCita", consultas: "idConsulta", medicos: "idMedico",
        empleados: "idEmpleado", facturas: "idFactura", usuarios: "idUsuario",
        expedientes: "idPaciente", bitacora: "idBitacora"
    };

    // Saca el nombre del recurso de una ruta (ej. "/citas?x=1" -> "citas").
    function obtenerRecursoDeRuta(ruta) { return String(ruta).split("?")[0].split("/")[1] || ""; }

    // Agrega id, fecha, hora y nombreCompleto a un registro para que las pantallas lo usen fácil.
    function normalizarRegistroDeApi(rec, f) {
        if (!f || typeof f !== "object" || Array.isArray(f)) return f;
        if (IDS[rec] && f.id === undefined) f.id = f[IDS[rec]];
        if (rec === "citas" && f.fechaHora) {
            f.fecha = String(f.fechaHora).slice(0, 10);
            f.hora = String(f.fechaHora).slice(11, 16);
        }
        if (typeof f.nombre === "string" && typeof f.apellido === "string") {
            f.nombreCompleto = (f.nombre + " " + f.apellido).trim();
        }
        if (Array.isArray(f.consultas)) f.consultas.forEach(function (c) { normalizarRegistroDeApi("consultas", c); });
        return f;
    }

    // Normaliza un registro o una lista de registros que llegan de la API.
    function normalizarRespuestaDeApi(rec, data) {
        if (Array.isArray(data)) { data.forEach(function (f) { normalizarRegistroDeApi(rec, f); }); return data; }
        return normalizarRegistroDeApi(rec, data);
    }

    // Convierte a número los campos idXxx que vienen como texto desde un <select>.
    function convertirIdsATexto(obj) {
        Object.keys(obj).forEach(function (k) {
            if (/^id[A-Z]/.test(k) && typeof obj[k] === "string" && obj[k] !== "") obj[k] = Number(obj[k]);
        });
        return obj;
    }

    // Prepara lo que se envía: ids numéricos, fechaHora para citas y detalles para facturas.
    function adaptarCuerpoParaApi(rec, metodo, cuerpo) {
        var b = convertirIdsATexto(Object.assign({}, cuerpo));
        delete b.id;
        if (rec === "citas") {
            if (b.fecha) b.fechaHora = b.fecha + "T" + String(b.hora || "00:00").slice(0, 5) + ":00";
            delete b.fecha; delete b.hora;
        }
        if (rec === "facturas" && metodo === "POST" && b.concepto !== undefined) {
            b.detalles = [{ concepto: b.concepto, cantidad: Number(b.cantidad) || 1, precioUnitario: Number(b.precioUnitario) || 0 }];
            delete b.concepto; delete b.cantidad; delete b.precioUnitario;
        }
        return b;
    }

    // Llama a la API con el token de la sesión y devuelve el JSON (o null si no hay cuerpo).
    APP.llamarApi = function (ruta, opciones) {
        opciones = opciones || {};
        var metodo = opciones.method || "GET";
        var rec = obtenerRecursoDeRuta(ruta);
        var headers = { Accept: "application/json" };
        var s = APP.obtenerSesion();
        if (s && s.token) headers.Authorization = "Bearer " + s.token;
        if (opciones.body !== undefined) headers["Content-Type"] = "application/json";
        if (metodo !== "GET") delete APP._catalogos["/" + rec];

        return fetch(APP.API_BASE + ruta, {
            method: metodo,
            headers: headers,
            body: opciones.body !== undefined ? JSON.stringify(adaptarCuerpoParaApi(rec, metodo, opciones.body)) : undefined
<<<<<<< HEAD
=======
=======
    // Llamadas a la API: agrega el token y devuelve el JSON (o null si no hay cuerpo).
    APP.api = function (ruta, opciones) {
        opciones = opciones || {};
        var headers = { Accept: "application/json" };
        var s = APP.session();
        if (s && s.token) headers.Authorization = "Bearer " + s.token;
        if (opciones.body !== undefined) headers["Content-Type"] = "application/json";

        return fetch(APP.API_BASE + ruta, {
            method: opciones.method || "GET",
            headers: headers,
            body: opciones.body !== undefined ? JSON.stringify(opciones.body) : undefined
>>>>>>> 84d08aa923067abfa0dec6e387e150438164f16d
>>>>>>> ab1f1370390e9a5c34081f9d805ada5634d9dbd6
        }).then(
            function (res) {
                return res.text().then(function (texto) {
                    var data = null;
                    try { data = texto ? JSON.parse(texto) : null; } catch (e) { data = null; }

                    if (res.status === 401) {
<<<<<<< HEAD
                        APP.cerrarSesion();
=======
<<<<<<< HEAD
                        APP.cerrarSesion();
=======
                        APP.logout();
>>>>>>> 84d08aa923067abfa0dec6e387e150438164f16d
>>>>>>> ab1f1370390e9a5c34081f9d805ada5634d9dbd6
                        throw new Error("Tu sesión expiró. Inicia sesión de nuevo.");
                    }
                    if (!res.ok) {
                        var msg = data && (data.mensaje || data.message || data.title);
                        if (!msg && res.status === 403) msg = "No tienes permiso para realizar esta acción.";
                        if (!msg && res.status === 404) msg = "El registro ya no existe.";
                        var err = new Error(msg || "Error " + res.status + " del servidor.");
                        err.status = res.status;
                        throw err;
                    }
<<<<<<< HEAD
                    return normalizarRespuestaDeApi(rec, data);
=======
<<<<<<< HEAD
                    return normalizarRespuestaDeApi(rec, data);
=======
                    return data;
>>>>>>> 84d08aa923067abfa0dec6e387e150438164f16d
>>>>>>> ab1f1370390e9a5c34081f9d805ada5634d9dbd6
                });
            },
            function () {
                var err = new Error("No se pudo conectar con el servidor.");
                err.network = true;
                throw err;
            }
        );
    };

    // ---------- estilos comunes (avisos, confirmación, campana) ----------
    var css =
        ".toast{position:fixed;right:24px;bottom:24px;z-index:200;padding:12px 18px;border-radius:10px;background:#082425;color:#fff;font:14px system-ui,sans-serif;box-shadow:0 6px 20px rgba(0,0,0,.25);max-width:min(92vw,420px)}" +
        ".toast.error{background:#8b2d1f}" +
        ".cfm-bg{position:fixed;inset:0;z-index:150;display:grid;place-items:center;padding:20px;background:rgba(8,36,37,.5)}" +
        ".cfm{width:100%;max-width:400px;background:#fff;color:#1c2a24;border-radius:14px;padding:22px;display:flex;flex-direction:column;gap:14px;font:15px system-ui,sans-serif;box-shadow:0 20px 40px rgba(0,0,0,.25)}" +
        ".cfm h2{margin:0;font-size:18px}.cfm p{margin:0;color:#5c6b66;line-height:1.45}" +
        ".cfm-acc{display:flex;justify-content:flex-end;gap:10px}" +
        ".cfm-acc button{height:40px;padding:0 16px;border-radius:9px;font:600 14px inherit;font-family:inherit;cursor:pointer;border:1px solid #d3dcd8;background:#fff;color:#1c2a24}" +
        ".cfm-acc button.peligro{background:#b42318;border-color:#b42318;color:#fff}" +
        ".btn-eliminar{height:30px;padding:0 12px;margin-left:6px;border:1px solid #f0c4be;border-radius:6px;background:#fff;color:#b42318;font:600 12px system-ui,sans-serif;cursor:pointer}" +
        ".btn-eliminar:hover{background:#fdecea}" +
        ".celda-acciones{white-space:nowrap}" +
        ".notif-wrap{position:relative;display:inline-block}" +
        ".notif-btn{position:relative}" +
        ".notif-badge{position:absolute;top:-6px;right:-6px;min-width:18px;height:18px;padding:0 5px;border-radius:9px;background:#d92d20;color:#fff;font:700 11px/18px system-ui,sans-serif;text-align:center}" +
        ".notif-panel{position:absolute;right:0;top:calc(100% + 8px);z-index:120;width:min(340px,86vw);background:#fff;color:#1c2a24;border:1px solid #dde4e0;border-radius:12px;box-shadow:0 12px 32px rgba(0,0,0,.18);padding:8px;text-align:left;font:14px system-ui,sans-serif}" +
        ".notif-panel h3{margin:6px 8px 8px;font-size:14px}" +
        ".notif-panel a,.notif-panel .notif-item{display:flex;flex-direction:column;gap:2px;padding:10px;border-radius:8px;color:inherit;text-decoration:none}" +
        ".notif-panel a:hover{background:#f1f5f3}" +
        ".notif-panel small{color:#6b7a75}" +
        ".notif-panel .notif-vacio{padding:14px 10px;color:#6b7a75}";
    var estilo = document.createElement("style");
    estilo.textContent = css;
    document.head.appendChild(estilo);

<<<<<<< HEAD
    // Muestra un aviso temporal en pantalla (de error si el segundo parámetro es true).
    APP.mostrarAviso = function (texto, esError) {
=======
<<<<<<< HEAD
    // Muestra un aviso temporal en pantalla (de error si el segundo parámetro es true).
    APP.mostrarAviso = function (texto, esError) {
=======
    APP.toast = function (texto, esError) {
>>>>>>> 84d08aa923067abfa0dec6e387e150438164f16d
>>>>>>> ab1f1370390e9a5c34081f9d805ada5634d9dbd6
        var t = document.createElement("div");
        t.className = "toast" + (esError ? " error" : "");
        t.setAttribute("role", esError ? "alert" : "status");
        t.textContent = texto;
        document.body.appendChild(t);
        setTimeout(function () { t.remove(); }, 3800);
    };

<<<<<<< HEAD
    // Abre una ventana de confirmación y devuelve una promesa con true o false.
    APP.pedirConfirmacion = function (titulo, texto, etiqueta) {
=======
<<<<<<< HEAD
    // Abre una ventana de confirmación y devuelve una promesa con true o false.
    APP.pedirConfirmacion = function (titulo, texto, etiqueta) {
=======
    // Ventana de confirmación. Devuelve una promesa: true si el usuario acepta.
    APP.confirmar = function (titulo, texto, etiqueta) {
>>>>>>> 84d08aa923067abfa0dec6e387e150438164f16d
>>>>>>> ab1f1370390e9a5c34081f9d805ada5634d9dbd6
        return new Promise(function (resolve) {
            var previo = document.activeElement;
            var ok = document.createElement("button");
            ok.type = "button"; ok.className = "peligro"; ok.textContent = etiqueta || "Eliminar";
            var no = document.createElement("button");
            no.type = "button"; no.textContent = "Cancelar";
            var caja = document.createElement("div");
            caja.className = "cfm";
            var h2 = document.createElement("h2"); h2.textContent = titulo;
            var p = document.createElement("p"); p.textContent = texto || "";
            var acc = document.createElement("div"); acc.className = "cfm-acc";
            acc.appendChild(no); acc.appendChild(ok);
            caja.appendChild(h2); caja.appendChild(p); caja.appendChild(acc);
            var fondo = document.createElement("div");
            fondo.className = "cfm-bg"; fondo.setAttribute("role", "alertdialog");
            fondo.setAttribute("aria-modal", "true"); fondo.setAttribute("aria-label", titulo);
            fondo.appendChild(caja);

<<<<<<< HEAD
            // Cierra la ventana de confirmación y entrega la respuesta elegida.
            function cerrarVentanaDeConfirmacion(v) {
                document.removeEventListener("keydown", cerrarConfirmacionConEscape);
=======
<<<<<<< HEAD
            // Cierra la ventana de confirmación y entrega la respuesta elegida.
            function cerrarVentanaDeConfirmacion(v) {
                document.removeEventListener("keydown", cerrarConfirmacionConEscape);
=======
            function fin(v) {
                document.removeEventListener("keydown", tecla);
>>>>>>> 84d08aa923067abfa0dec6e387e150438164f16d
>>>>>>> ab1f1370390e9a5c34081f9d805ada5634d9dbd6
                fondo.remove();
                if (previo && previo.focus) previo.focus();
                resolve(v);
            }
<<<<<<< HEAD
=======
<<<<<<< HEAD
>>>>>>> ab1f1370390e9a5c34081f9d805ada5634d9dbd6
            // Cancela la confirmación al pulsar Escape.
            function cerrarConfirmacionConEscape(e) { if (e.key === "Escape") cerrarVentanaDeConfirmacion(false); }
            ok.addEventListener("click", function () { cerrarVentanaDeConfirmacion(true); });
            no.addEventListener("click", function () { cerrarVentanaDeConfirmacion(false); });
            fondo.addEventListener("mousedown", function (e) { if (e.target === fondo) cerrarVentanaDeConfirmacion(false); });
            document.addEventListener("keydown", cerrarConfirmacionConEscape);
<<<<<<< HEAD
=======
=======
            function tecla(e) { if (e.key === "Escape") fin(false); }
            ok.addEventListener("click", function () { fin(true); });
            no.addEventListener("click", function () { fin(false); });
            fondo.addEventListener("mousedown", function (e) { if (e.target === fondo) fin(false); });
            document.addEventListener("keydown", tecla);
>>>>>>> 84d08aa923067abfa0dec6e387e150438164f16d
>>>>>>> ab1f1370390e9a5c34081f9d805ada5634d9dbd6
            document.body.appendChild(fondo);
            no.focus();
        });
    };

<<<<<<< HEAD
=======
<<<<<<< HEAD
>>>>>>> ab1f1370390e9a5c34081f9d805ada5634d9dbd6
    // Descarga un CSV con encabezados y filas (con BOM para Excel).
    APP.descargarArchivoCSV = function (nombre, encabezados, filas) {
        // Prepara una celda para CSV: comillas y neutraliza fórmulas de Excel.
        function escaparCeldaParaCSV(v) {
<<<<<<< HEAD
=======
=======
    // Descarga un CSV (con BOM para que Excel respete las tildes). Neutraliza fórmulas (=, +, -, @).
    APP.descargarCSV = function (nombre, encabezados, filas) {
        function celda(v) {
>>>>>>> 84d08aa923067abfa0dec6e387e150438164f16d
>>>>>>> ab1f1370390e9a5c34081f9d805ada5634d9dbd6
            var s = v == null ? "" : String(v);
            if (/^[=+\-@\t\r]/.test(s) && !/^-?\d+(\.\d+)?$/.test(s)) s = "'" + s;
            return /[",\n\r]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
        }
<<<<<<< HEAD
        var lineas = [encabezados.map(escaparCeldaParaCSV).join(",")].concat(filas.map(function (f) { return f.map(escaparCeldaParaCSV).join(","); }));
=======
<<<<<<< HEAD
        var lineas = [encabezados.map(escaparCeldaParaCSV).join(",")].concat(filas.map(function (f) { return f.map(escaparCeldaParaCSV).join(","); }));
=======
        var lineas = [encabezados.map(celda).join(",")].concat(filas.map(function (f) { return f.map(celda).join(","); }));
>>>>>>> 84d08aa923067abfa0dec6e387e150438164f16d
>>>>>>> ab1f1370390e9a5c34081f9d805ada5634d9dbd6
        var blob = new Blob(["﻿" + lineas.join("\r\n")], { type: "text/csv;charset=utf-8" });
        var url = URL.createObjectURL(blob);
        var a = document.createElement("a");
        a.href = url; a.download = nombre + ".csv";
        document.body.appendChild(a); a.click(); a.remove();
        setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
    };

<<<<<<< HEAD
=======
<<<<<<< HEAD
>>>>>>> ab1f1370390e9a5c34081f9d805ada5634d9dbd6
    // Crea un elemento HTML con atributos e hijos usando solo textContent (sin innerHTML).
    APP.crearElemento = function (tag, props, hijos) {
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
    };
    var crearElemento = APP.crearElemento;

    // Devuelve la lista de una respuesta, sea un arreglo o un objeto {items|data|resultados}.
    APP.extraerLista = function (r) {
        if (Array.isArray(r)) return r;
        if (r && typeof r === "object") return r.items || r.data || r.resultados || [];
        return [];
    };
    // Agrega un cero a la izquierda a los números menores de 10.
    APP.rellenarConCero = function (n) { return (n < 10 ? "0" : "") + n; };
    // Devuelve la fecha de hoy como yyyy-MM-dd en hora local.
    APP.fechaDeHoyISO = function () {
        var d = new Date();
        return d.getFullYear() + "-" + APP.rellenarConCero(d.getMonth() + 1) + "-" + APP.rellenarConCero(d.getDate());
    };
    // Convierte un texto yyyy-MM-dd en objeto Date local (o null si no es válido).
    APP.convertirTextoAFecha = function (v) {
        var m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(v || ""));
        return m ? new Date(+m[1], +m[2] - 1, +m[3]) : null;
    };
    // Muestra una fecha como dd/MM/yyyy.
    APP.formatearFecha = function (v) {
        var d = APP.convertirTextoAFecha(v);
        return d ? APP.rellenarConCero(d.getDate()) + "/" + APP.rellenarConCero(d.getMonth() + 1) + "/" + d.getFullYear() : v == null ? "" : String(v);
    };
    // Muestra una hora como HH:mm.
    APP.formatearHora = function (v) {
        var s = v == null ? "" : String(v);
        return /^\d{2}:\d{2}/.test(s) ? s.slice(0, 5) : s;
    };
    // Muestra una fecha y hora como dd/MM/yyyy HH:mm.
    APP.formatearFechaHora = function (v) {
        var s = String(v == null ? "" : v);
        var m = /^(\d{4})-(\d{2})-(\d{2})[T ](\d{2}:\d{2})/.exec(s);
        return m ? m[3] + "/" + m[2] + "/" + m[1] + " " + m[4] : APP.formatearFecha(s);
    };
    // Muestra un monto como dinero en USD, por ejemplo $1,250.00.
    APP.formatearDinero = function (v) {
        var n = Number(v);
        return isFinite(n) && v !== "" && v != null
            ? "$" + n.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })
            : "";
    };
    // Pasa a minúsculas y quita espacios para comparar textos.
    APP.normalizarTexto = function (t) { return String(t == null ? "" : t).trim().toLowerCase(); };
    // Devuelve las iniciales de un nombre (máximo dos letras).
    APP.obtenerIniciales = function (nombre) {
        var p = String(nombre || "?").trim().split(/\s+/);
        return ((p[0] || "?")[0] + (p.length > 1 ? p[p.length - 1][0] : "")).toUpperCase();
    };

    // Devuelve ok, wait u off según el estado, para elegir el color de la etiqueta.
    APP.obtenerClaseDeEstado = function (t) {
        t = String(t || "");
        if (/^(activ|finaliz|pagad|confirmad|completad|atendid|realizad)/i.test(t)) return "ok";
        if (/^(inactiv|anulad|cancelad|vencid|no asisti)/i.test(t)) return "off";
        return "wait";
    };

    // ---------- catálogos para los <select> (pacientes, médicos, especialidades, cargos) ----------
    var ARMAR = {
        // Convierte un paciente en opción {v, l} para un desplegable.
        "/pacientes": function (f) { return { v: f.idPaciente, l: (f.nombreCompleto || f.nombre) + (f.cedula ? " · " + f.cedula : "") }; },
        // Convierte un médico activo en opción {v, l} para un desplegable.
        "/medicos": function (f) { return /^inactiv/i.test(f.estado || "") ? null : { v: f.idMedico, l: "Dr(a). " + (f.nombreCompleto || f.nombre) }; },
        // Convierte una especialidad en opción {v, l} para un desplegable.
        "/especialidades": function (f) { return { v: f.id, l: f.nombre }; },
        // Convierte un cargo en opción {v, l} para un desplegable.
        "/cargos": function (f) { return { v: f.id, l: f.nombre }; }
    };

    // Carga (y guarda en memoria) las opciones de un catálogo; devuelve [] si falla.
    APP.cargarCatalogo = function (ruta) {
        if (!APP._catalogos[ruta]) {
            APP._catalogos[ruta] = APP.llamarApi(ruta).then(function (r) {
                return APP.extraerLista(r).map(ARMAR[ruta]).filter(Boolean);
            }).catch(function () { return []; });
        }
        return APP._catalogos[ruta];
    };

    // Reemplaza los campos con "catalogo" por desplegables con datos de la API.
    APP.convertirCatalogosEnListas = function (campos) {
        return Promise.all(campos.map(function (c) {
            if (!c.catalogo) return c;
            return APP.cargarCatalogo(c.catalogo).then(function (ops) {
                var n = Object.assign({}, c);
                if (ops.length) {
                    n.opciones = c.required ? [{ v: "", l: "Seleccione..." }].concat(ops) : [{ v: "", l: "—" }].concat(ops);
                } else {
                    n.type = "number"; n.entero = true; n.label = c.label + " (ID)";
                }
                return n;
            });
        }));
    };

    // Valida un campo del formulario y devuelve el mensaje de error o "" si es válido.
    APP.validarCampoDeFormulario = function (c, v, editando) {
        var hoyIso = APP.fechaDeHoyISO();
        if (c.required && !v) return c.opciones ? "Seleccione «" + c.label + "»." : "Completa el campo «" + c.label + "».";
<<<<<<< HEAD
=======
=======
    // Validación común de campos de formulario. Devuelve el mensaje de error o "" si es válido.
    // c: { label, type, required, noFuturo, noPasado, min }  v: valor ya recortado  editando: true al editar.
    APP.validarCampo = function (c, v, editando) {
        var hoy = new Date();
        var hoyIso = hoy.getFullYear() + "-" + (hoy.getMonth() + 1 < 10 ? "0" : "") + (hoy.getMonth() + 1) + "-" + (hoy.getDate() < 10 ? "0" : "") + hoy.getDate();
        if (c.required && !v) return "Completa el campo «" + c.label + "».";
>>>>>>> 84d08aa923067abfa0dec6e387e150438164f16d
>>>>>>> ab1f1370390e9a5c34081f9d805ada5634d9dbd6
        if (!v) return "";
        if (c.type === "email" && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v)) return "El correo no tiene un formato válido (ej. nombre@correo.com).";
        if (c.type === "tel" && !/^\+?[\d\s()-]{7,20}$/.test(v)) return "El teléfono solo puede llevar números, espacios, guiones y paréntesis (mínimo 7 dígitos).";
        if (c.type === "number") {
            var n = Number(v);
            if (!isFinite(n)) return "«" + c.label + "» debe ser un número.";
<<<<<<< HEAD
            if (c.entero && !/^\d+$/.test(v)) return "«" + c.label + "» debe ser un número entero.";
            if (c.min !== undefined && n < c.min) return "«" + c.label + "» debe ser al menos " + c.min + ".";
=======
<<<<<<< HEAD
            if (c.entero && !/^\d+$/.test(v)) return "«" + c.label + "» debe ser un número entero.";
            if (c.min !== undefined && n < c.min) return "«" + c.label + "» debe ser al menos " + c.min + ".";
=======
            if (c.min !== undefined && n < c.min) return "«" + c.label + "» debe ser mayor que " + c.min + ".";
>>>>>>> 84d08aa923067abfa0dec6e387e150438164f16d
>>>>>>> ab1f1370390e9a5c34081f9d805ada5634d9dbd6
        }
        if (c.type === "date") {
            if (c.noFuturo && v > hoyIso) return "«" + c.label + "» no puede ser una fecha futura.";
            if (c.noPasado && !editando && v < hoyIso) return "«" + c.label + "» no puede ser una fecha pasada.";
        }
        if (c.key === "cedula" && !/^[A-Za-z0-9-]{5,20}$/.test(v)) return "La cédula solo admite letras, números y guiones (ej. 8-123-456).";
<<<<<<< HEAD
=======
<<<<<<< HEAD
>>>>>>> ab1f1370390e9a5c34081f9d805ada5634d9dbd6
        if (!c.opciones && c.type !== "date" && c.type !== "time" && c.type !== "number" && v.length > 120) return "«" + c.label + "» es demasiado largo (máximo 120 caracteres).";
        return "";
    };

    // Abre un formulario en ventana modal para crear o editar y guarda con alGuardar.
    APP.abrirFormularioModal = function (cfg) {
        var previo = document.activeElement;
        var error = crearElemento("p", { class: "form-error", role: "alert", hidden: true });
        var valores = cfg.valores || null;
        var inputs = {};

        var campos = cfg.campos.map(function (c) {
            var control;
            var actual = valores && valores[c.key] != null ? String(valores[c.key]) : (c.defecto != null ? String(c.defecto) : "");
            if (c.type === "date") actual = actual.slice(0, 10);
            if (c.type === "time") actual = actual.slice(0, 5);

            if (c.opciones) {
                var ops = c.opciones.slice();
                var hay = ops.some(function (o) { return String(typeof o === "object" ? o.v : o) === actual; });
                if (actual && !hay) ops.push({ v: actual, l: actual });
                control = crearElemento("select", { id: "f_" + c.key }, ops.map(function (o) {
                    return typeof o === "object"
                        ? crearElemento("option", { value: String(o.v), text: o.l })
                        : crearElemento("option", { value: o, text: o });
                }));
            } else {
                control = crearElemento("input", {
                    id: "f_" + c.key,
                    type: c.type || "text",
                    step: c.type === "number" ? (c.entero ? "1" : "0.01") : false,
                    min: c.type === "number" ? String(c.min !== undefined ? c.min : (c.entero ? 1 : 0)) : false,
                    maxlength: !c.type || c.type === "text" || c.type === "tel" || c.type === "email" ? "120" : false,
                    autocomplete: "off"
                });
            }
            control.value = actual;
            inputs[c.key] = control;
            return crearElemento("label", { class: "field", for: "f_" + c.key }, [
                crearElemento("span", { text: c.label + (c.required ? " *" : "") }),
                control
            ]);
        });

        var guardar = crearElemento("button", { class: "btn", type: "submit", text: cfg.guardar || "Guardar" });
        var cancelar = crearElemento("button", { class: "btn sec", type: "button", text: "Cancelar" });
        var form = crearElemento("form", { class: cfg.claseForm || "modal", novalidate: true }, [
            crearElemento("h2", { text: cfg.titulo }),
            crearElemento("div", { class: "fgrid" }, campos),
            error,
            crearElemento("div", { class: "modal-actions" }, [cancelar, guardar])
        ]);
        var fondo = crearElemento("div", { class: "modal-bg", role: "dialog", "aria-modal": "true", "aria-label": cfg.titulo }, [form]);

        // Cierra el formulario y devuelve el foco al elemento anterior.
        function cerrarFormularioModal() {
            document.removeEventListener("keydown", cerrarFormularioConEscape);
            fondo.remove();
            if (previo && previo.focus) previo.focus();
        }
        // Cierra el formulario al pulsar Escape.
        function cerrarFormularioConEscape(e) { if (e.key === "Escape") cerrarFormularioModal(); }

        cancelar.addEventListener("click", cerrarFormularioModal);
        fondo.addEventListener("mousedown", function (e) { if (e.target === fondo) cerrarFormularioModal(); });
        document.addEventListener("keydown", cerrarFormularioConEscape);

        form.addEventListener("submit", function (e) {
            e.preventDefault();
            error.hidden = true;

            var datos = {};
            for (var i = 0; i < cfg.campos.length; i++) {
                var c = cfg.campos[i];
                var v = inputs[c.key].value.trim();
                var msg = APP.validarCampoDeFormulario(c, v, !!valores);
                inputs[c.key].setAttribute("aria-invalid", msg ? "true" : "false");
                if (msg) {
                    error.textContent = msg;
                    error.hidden = false;
                    inputs[c.key].focus();
                    return;
                }
                if (v !== "") datos[c.key] = c.type === "number" ? Number(v) : v;
                else if (valores) datos[c.key] = null;   // al editar, un campo vacío se envía como null
            }

            guardar.disabled = true;
            guardar.textContent = "Guardando...";
            Promise.resolve(cfg.alGuardar(datos)).then(cerrarFormularioModal, function (err) {
                error.textContent = err.message || "No se pudo guardar.";
                error.hidden = false;
                guardar.disabled = false;
                guardar.textContent = cfg.guardar || "Guardar";
            });
        });

        document.body.appendChild(fondo);
        var primero = form.querySelector("input,select");
        if (primero) primero.focus();
    };

    // ---------- campos de formulario compartidos (portal de médicos y de administradores) ----------
    var GENERO = [{ v: "", l: "Seleccione..." }, { v: "M", l: "Masculino" }, { v: "F", l: "Femenino" }];
    // Campos comunes de paciente, médico y empleado, más los extras de cada uno.
    function crearCamposDePersona(extra) {
        return [
            { key: "cedula", label: "Cédula", required: true },
            { key: "nombre", label: "Nombre", required: true },
            { key: "apellido", label: "Apellido", required: true },
            { key: "genero", label: "Género", required: true, opciones: GENERO }
        ].concat(extra);
    }
    var METODOS = [{ v: "", l: "—" }, "Efectivo", "Tarjeta", "Transferencia", "Yappy", "Seguro"];

    APP.ESTADOS_CITA = ["Programada", "Atendida", "Cancelada", "No asistió"];
    APP.CAMPOS = {
        // Campos del formulario de pacientes.
        pacientes: function () {
            return crearCamposDePersona([
                { key: "fechaNacimiento", label: "Fecha de nacimiento", type: "date", required: true, noFuturo: true },
                { key: "telefono", label: "Teléfono", type: "tel" },
                { key: "correo", label: "Correo", type: "email" },
                { key: "direccion", label: "Dirección" },
                { key: "tipoSangre", label: "Tipo de sangre", opciones: [{ v: "", l: "—" }, "A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"] }
            ]);
        },
        // Campos del formulario de médicos.
        medicos: function () {
            return crearCamposDePersona([
                { key: "fechaContratacion", label: "Fecha de contratación", type: "date", required: true, noFuturo: true },
                { key: "licencia", label: "Licencia", required: true },
                { key: "idEspecialidad", label: "Especialidad", required: true, catalogo: "/especialidades" },
                { key: "telefono", label: "Teléfono", type: "tel" },
                { key: "correo", label: "Correo", type: "email" },
                { key: "estado", label: "Estado", opciones: ["Activo", "Inactivo"], defecto: "Activo" }
            ]);
        },
        // Campos del formulario de empleados.
        empleados: function () {
            return crearCamposDePersona([
                { key: "fechaContratacion", label: "Fecha de contratación", type: "date", required: true, noFuturo: true },
                { key: "idCargo", label: "Cargo", required: true, catalogo: "/cargos" },
                { key: "telefono", label: "Teléfono", type: "tel" },
                { key: "correo", label: "Correo", type: "email" },
                { key: "estado", label: "Estado", opciones: ["Activo", "Inactivo"], defecto: "Activo" }
            ]);
        },
        // Campos del formulario de citas (al editar se agrega el estado).
        citas: function (editando) {
            var c = [
                { key: "idPaciente", label: "Paciente", required: true, catalogo: "/pacientes" },
                { key: "idMedico", label: "Médico", required: true, catalogo: "/medicos" },
                { key: "fecha", label: "Fecha", type: "date", required: true, noPasado: true },
                { key: "hora", label: "Hora", type: "time", required: true },
                { key: "motivo", label: "Motivo" }
            ];
            if (editando) c.push({ key: "estado", label: "Estado", opciones: APP.ESTADOS_CITA });
            return c;
        },
        // Campos del formulario de consultas (el médico solo lo elige admin o empleado).
        consultas: function (editando) {
            var c = [];
            if (!editando) {
                var s = APP.obtenerSesion() || {};
                c.push({ key: "idPaciente", label: "Paciente", required: true, catalogo: "/pacientes" });
                // Un médico registra con su propio id (lo pone la API); admin y empleados eligen.
                if (s.rol !== "Medico") c.push({ key: "idMedico", label: "Médico", required: true, catalogo: "/medicos" });
                c.push({ key: "idCita", label: "ID de cita (opcional)", type: "number", entero: true, min: 1 });
                c.push({ key: "fecha", label: "Fecha", type: "date", noFuturo: true, defecto: APP.fechaDeHoyISO() });
            }
            return c.concat([
                { key: "sintomas", label: "Síntomas" },
                { key: "diagnostico", label: "Diagnóstico", required: true },
                { key: "tratamiento", label: "Tratamiento" },
                { key: "observaciones", label: "Observaciones" }
            ]);
        },
        // Campos del formulario de facturas (al editar solo estado y método de pago).
        facturas: function (editando) {
            if (editando) return [
                { key: "estado", label: "Estado", opciones: ["Pendiente", "Pagada", "Anulada"] },
                { key: "metodoPago", label: "Método de pago", opciones: METODOS }
            ];
            return [
                { key: "idPaciente", label: "Paciente", required: true, catalogo: "/pacientes" },
                { key: "concepto", label: "Concepto", required: true },
                { key: "cantidad", label: "Cantidad", type: "number", entero: true, min: 1, required: true, defecto: 1 },
                { key: "precioUnitario", label: "Precio unitario (USD)", type: "number", min: 0.01, required: true },
                { key: "porcentajeITBMS", label: "ITBMS (%)", type: "number", min: 0, defecto: 7 },
                { key: "metodoPago", label: "Método de pago", opciones: METODOS },
                { key: "estado", label: "Estado", opciones: ["Pendiente", "Pagada"], defecto: "Pendiente" }
            ];
        }
    };

    // Devuelve la lista de una respuesta de la API.
    function extraerLista(r) {
<<<<<<< HEAD
=======
=======
        if (c.type !== "date" && c.type !== "time" && v.length > 120) return "«" + c.label + "» es demasiado largo (máximo 120 caracteres).";
        return "";
    };

    // ---------- notificaciones (datos reales de la API) ----------
    function lista(r) {
>>>>>>> 84d08aa923067abfa0dec6e387e150438164f16d
>>>>>>> ab1f1370390e9a5c34081f9d805ada5634d9dbd6
        if (Array.isArray(r)) return r;
        if (r && typeof r === "object") return r.items || r.data || r.resultados || [];
        return [];
    }
<<<<<<< HEAD
=======
<<<<<<< HEAD
>>>>>>> ab1f1370390e9a5c34081f9d805ada5634d9dbd6
    // Pide una lista a la API; si falla devuelve null para que las alertas sigan funcionando.
    function pedirListaOpcionalALaApi(ruta) { return APP.llamarApi(ruta).then(extraerLista).catch(function () { return null; }); }
    // Agrega un cero a la izquierda a los números menores de 10.
    function rellenarConCero(n) { return (n < 10 ? "0" : "") + n; }
    // Convierte un Date en texto yyyy-MM-dd.
    function convertirFechaAISO(d) { return d.getFullYear() + "-" + rellenarConCero(d.getMonth() + 1) + "-" + rellenarConCero(d.getDate()); }
    // Devuelve "1 cita" o "3 citas" según la cantidad.
    function elegirSingularOPlural(n, uno, varios) { return n + " " + (n === 1 ? uno : varios); }
    // Pasa a minúsculas y quita espacios para comparar textos.
    function normalizarTexto(t) { return String(t == null ? "" : t).trim().toLowerCase(); }

    // Calcula las alertas de la campana según el rol (citas de hoy, vencidas, facturas pendientes...).
    APP.calcularAlertasDelUsuario = function (rol, nombre) {
        var pedidos = rol === "Paciente"
            ? [pedirListaOpcionalALaApi("/citas")]
            : [pedirListaOpcionalALaApi("/citas"), pedirListaOpcionalALaApi("/consultas"), pedirListaOpcionalALaApi("/expedientes"), rol === "Admin" ? pedirListaOpcionalALaApi("/facturas") : Promise.resolve(null)];
<<<<<<< HEAD
=======
=======
    function pedir(ruta) { return APP.api(ruta).then(lista).catch(function () { return null; }); }
    function pad(n) { return (n < 10 ? "0" : "") + n; }
    function iso(d) { return d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate()); }
    function plural(n, uno, varios) { return n + " " + (n === 1 ? uno : varios); }
    function norm(t) { return String(t == null ? "" : t).trim().toLowerCase(); }

    APP.calcularAlertas = function (rol, nombre) {
        var pedidos = rol === "Paciente"
            ? [pedir("/citas")]
            : [pedir("/citas"), pedir("/consultas"), pedir("/expedientes"), rol === "Admin" ? pedir("/facturas") : Promise.resolve(null)];
>>>>>>> 84d08aa923067abfa0dec6e387e150438164f16d
>>>>>>> ab1f1370390e9a5c34081f9d805ada5634d9dbd6

        return Promise.all(pedidos).then(function (r) {
            var alertas = [];
            var citas = r[0] || [];
<<<<<<< HEAD
=======
<<<<<<< HEAD
>>>>>>> ab1f1370390e9a5c34081f9d805ada5634d9dbd6
            var hoy = convertirFechaAISO(new Date());
            var en3 = new Date(); en3.setDate(en3.getDate() + 3);
            var limite = convertirFechaAISO(en3);
            var enlaceCitas = CITAS[rol] || "#";

            if (rol === "Paciente") {
                var mias = citas;   // la API ya devuelve solo las del paciente
                var proximas = mias.filter(function (c) {
                    var f = String(c.fecha || "").slice(0, 10);
                    return f >= hoy && f <= limite && /^programada$/i.test(String(c.estado || "Programada"));
                });
                if (proximas.length) alertas.push({ t: elegirSingularOPlural(proximas.length, "cita próxima", "citas próximas"), d: "En los próximos 3 días. Llega 10 minutos antes.", href: enlaceCitas });
                return alertas;
            }

            var deHoy = citas.filter(function (c) { return String(c.fecha || "").slice(0, 10) === hoy && /^programada$/i.test(String(c.estado || "Programada")); });
            if (deHoy.length) alertas.push({ t: elegirSingularOPlural(deHoy.length, "cita para hoy", "citas para hoy"), d: "Revisa la agenda del día.", href: enlaceCitas });

            var vencidas = citas.filter(function (c) {
                return String(c.fecha || "").slice(0, 10) < hoy && /^programada$/i.test(String(c.estado || "Programada"));
            });
            if (vencidas.length) alertas.push({ t: elegirSingularOPlural(vencidas.length, "cita sin cerrar", "citas sin cerrar"), d: "Pasaron de fecha y siguen como Programada.", href: enlaceCitas });

            var expPend = (r[2] || []).filter(function (e) { return /^pendient/i.test(String(e.estado || "")); });
            if (expPend.length) alertas.push({ t: elegirSingularOPlural(expPend.length, "expediente pendiente", "expedientes pendientes"), d: "Requieren atención.", href: "../medicosWeb/Expedientes.html" });
<<<<<<< HEAD
=======
=======
            var hoy = iso(new Date());
            var en3 = new Date(); en3.setDate(en3.getDate() + 3);
            var limite = iso(en3);
            var enlaceCitas = CITAS[rol] || "#";

            if (rol === "Paciente") {
                var mias = citas.filter(function (c) { return norm(c.paciente) === norm(nombre); });
                var proximas = mias.filter(function (c) {
                    var f = String(c.fecha || "").slice(0, 10);
                    return f >= hoy && f <= limite && !/^(cancelad|anulad)/i.test(String(c.estado || ""));
                });
                if (proximas.length) alertas.push({ t: plural(proximas.length, "cita próxima", "citas próximas"), d: "En los próximos 3 días. Llega 10 minutos antes.", href: enlaceCitas });
                var pend = mias.filter(function (c) { return /^(pendient|programad)/i.test(String(c.estado || "Pendiente")); });
                if (pend.length) alertas.push({ t: plural(pend.length, "solicitud pendiente", "solicitudes pendientes"), d: "La clínica aún debe confirmarlas.", href: enlaceCitas });
                return alertas;
            }

            var deHoy = citas.filter(function (c) { return String(c.fecha || "").slice(0, 10) === hoy; });
            if (deHoy.length) alertas.push({ t: plural(deHoy.length, "cita para hoy", "citas para hoy"), d: "Revisa la agenda del día.", href: enlaceCitas });

            var sinConfirmar = citas.filter(function (c) {
                return String(c.fecha || "").slice(0, 10) >= hoy && /^(pendient|programad)/i.test(String(c.estado || "Programada"));
            });
            if (sinConfirmar.length) alertas.push({ t: plural(sinConfirmar.length, "cita por confirmar", "citas por confirmar"), d: "Citas futuras que siguen pendientes.", href: enlaceCitas });

            var espera = (r[1] || []).filter(function (c) { return /espera/i.test(String(c.estado || "En espera")); });
            if (espera.length) alertas.push({ t: plural(espera.length, "paciente en espera", "pacientes en espera"), d: "Consultas sin iniciar.", href: rol === "Admin" ? "../AdministradoresWeb/administradoresConsultas.html" : "../medicosWeb/Consultas.html" });

            var expPend = (r[2] || []).filter(function (e) { return /^pendient/i.test(String(e.estado || "")); });
            if (expPend.length) alertas.push({ t: plural(expPend.length, "expediente pendiente", "expedientes pendientes"), d: "Requieren atención.", href: "../medicosWeb/Expedientes.html" });
>>>>>>> 84d08aa923067abfa0dec6e387e150438164f16d
>>>>>>> ab1f1370390e9a5c34081f9d805ada5634d9dbd6

            if (r[3]) {
                var porCobrar = r[3].filter(function (f) { return /^pendient/i.test(String(f.estado || "Pendiente")); });
                if (porCobrar.length) {
<<<<<<< HEAD
                    var total = porCobrar.reduce(function (a, f) { return a + (Number(f.total) || 0); }, 0);
                    alertas.push({ t: elegirSingularOPlural(porCobrar.length, "factura por cobrar", "facturas por cobrar"), d: "Total pendiente: $" + total.toFixed(2), href: "../AdministradoresWeb/administradoresFacturacion.html" });
=======
<<<<<<< HEAD
                    var total = porCobrar.reduce(function (a, f) { return a + (Number(f.total) || 0); }, 0);
                    alertas.push({ t: elegirSingularOPlural(porCobrar.length, "factura por cobrar", "facturas por cobrar"), d: "Total pendiente: $" + total.toFixed(2), href: "../AdministradoresWeb/administradoresFacturacion.html" });
=======
                    var total = porCobrar.reduce(function (a, f) { return a + (Number(f.monto) || 0); }, 0);
                    alertas.push({ t: plural(porCobrar.length, "factura por cobrar", "facturas por cobrar"), d: "Total pendiente: $" + total.toFixed(2), href: "../AdministradoresWeb/administradoresFacturacion.html" });
>>>>>>> 84d08aa923067abfa0dec6e387e150438164f16d
>>>>>>> ab1f1370390e9a5c34081f9d805ada5634d9dbd6
                }
            }
            return alertas;
        });
    };

<<<<<<< HEAD
    // Conecta el botón de la campana con su panel de alertas.
    function montarCampanaDeNotificaciones(boton, sesion) {
=======
<<<<<<< HEAD
    // Conecta el botón de la campana con su panel de alertas.
    function montarCampanaDeNotificaciones(boton, sesion) {
=======
    function montarCampana(boton, sesion) {
>>>>>>> 84d08aa923067abfa0dec6e387e150438164f16d
>>>>>>> ab1f1370390e9a5c34081f9d805ada5634d9dbd6
        var badge = document.createElement("span");
        badge.className = "notif-badge";
        badge.hidden = true;
        boton.classList.add("notif-btn");
        boton.appendChild(badge);
        boton.setAttribute("aria-haspopup", "true");
        boton.setAttribute("aria-expanded", "false");

        var envoltura = document.createElement("span");
        envoltura.className = "notif-wrap";
        boton.parentNode.insertBefore(envoltura, boton);
        envoltura.appendChild(boton);

        var panel = null;
        var alertas = null;

<<<<<<< HEAD
        // Dibuja las alertas dentro del panel (o "Todo en orden" si no hay).
        function pintarListaDeAlertas() {
=======
<<<<<<< HEAD
        // Dibuja las alertas dentro del panel (o "Todo en orden" si no hay).
        function pintarListaDeAlertas() {
=======
        function pintar() {
>>>>>>> 84d08aa923067abfa0dec6e387e150438164f16d
>>>>>>> ab1f1370390e9a5c34081f9d805ada5634d9dbd6
            if (!panel) return;
            panel.textContent = "";
            var t = document.createElement("h3"); t.textContent = "Notificaciones";
            panel.appendChild(t);
            if (alertas === null) {
                var c = document.createElement("div"); c.className = "notif-vacio"; c.textContent = "Cargando...";
                panel.appendChild(c); return;
            }
            if (!alertas.length) {
                var v = document.createElement("div"); v.className = "notif-vacio"; v.textContent = "No tienes notificaciones nuevas.";
                panel.appendChild(v); return;
            }
            alertas.forEach(function (a) {
                var el = document.createElement("a");
                el.href = a.href;
                var s = document.createElement("strong"); s.textContent = a.t;
                var d = document.createElement("small"); d.textContent = a.d;
                el.appendChild(s); el.appendChild(d);
                panel.appendChild(el);
            });
        }

<<<<<<< HEAD
=======
<<<<<<< HEAD
>>>>>>> ab1f1370390e9a5c34081f9d805ada5634d9dbd6
        // Recalcula las alertas y actualiza el panel y el contador.
        function actualizarAlertasDeLaCampana() {
            return APP.calcularAlertasDelUsuario(sesion.rol, sesion.nombre).then(function (a) {
                alertas = a;
                badge.textContent = String(a.length);
                badge.hidden = !a.length;
                pintarListaDeAlertas();
            });
        }

        // Oculta el panel de alertas.
        function cerrarPanelDeAlertas() {
            if (!panel) return;
            panel.remove(); panel = null;
            boton.setAttribute("aria-expanded", "false");
            document.removeEventListener("click", cerrarPanelAlHacerClicAfuera, true);
            document.removeEventListener("keydown", cerrarPanelConEscape);
        }
        // Cierra el panel si se hace clic fuera de él.
        function cerrarPanelAlHacerClicAfuera(e) { if (!envoltura.contains(e.target)) cerrarPanelDeAlertas(); }
        // Cierra el panel al pulsar Escape.
        function cerrarPanelConEscape(e) { if (e.key === "Escape") { cerrarPanelDeAlertas(); boton.focus(); } }

        boton.addEventListener("click", function () {
            if (panel) { cerrarPanelDeAlertas(); return; }
<<<<<<< HEAD
=======
=======
        function actualizar() {
            return APP.calcularAlertas(sesion.rol, sesion.nombre).then(function (a) {
                alertas = a;
                badge.textContent = String(a.length);
                badge.hidden = !a.length;
                pintar();
            });
        }

        function cerrar() {
            if (!panel) return;
            panel.remove(); panel = null;
            boton.setAttribute("aria-expanded", "false");
            document.removeEventListener("click", fuera, true);
            document.removeEventListener("keydown", tecla);
        }
        function fuera(e) { if (!envoltura.contains(e.target)) cerrar(); }
        function tecla(e) { if (e.key === "Escape") { cerrar(); boton.focus(); } }

        boton.addEventListener("click", function () {
            if (panel) { cerrar(); return; }
>>>>>>> 84d08aa923067abfa0dec6e387e150438164f16d
>>>>>>> ab1f1370390e9a5c34081f9d805ada5634d9dbd6
            panel = document.createElement("div");
            panel.className = "notif-panel";
            panel.setAttribute("role", "region");
            panel.setAttribute("aria-label", "Notificaciones");
            envoltura.appendChild(panel);
            boton.setAttribute("aria-expanded", "true");
<<<<<<< HEAD
=======
<<<<<<< HEAD
>>>>>>> ab1f1370390e9a5c34081f9d805ada5634d9dbd6
            document.addEventListener("click", cerrarPanelAlHacerClicAfuera, true);
            document.addEventListener("keydown", cerrarPanelConEscape);
            pintarListaDeAlertas();
            actualizarAlertasDeLaCampana();
        });

        actualizarAlertasDeLaCampana();
<<<<<<< HEAD
=======
=======
            document.addEventListener("click", fuera, true);
            document.addEventListener("keydown", tecla);
            pintar();
            actualizar();
        });

        actualizar();
>>>>>>> 84d08aa923067abfa0dec6e387e150438164f16d
>>>>>>> ab1f1370390e9a5c34081f9d805ada5634d9dbd6
    }

    // ---------- Control de acceso (antes de pintar la página) ----------
    var raiz = document.documentElement;
<<<<<<< HEAD
    var sesion = APP.obtenerSesion();
=======
<<<<<<< HEAD
    var sesion = APP.obtenerSesion();
=======
    var sesion = APP.session();
>>>>>>> 84d08aa923067abfa0dec6e387e150438164f16d
>>>>>>> ab1f1370390e9a5c34081f9d805ada5634d9dbd6
    var permitidos = (raiz.getAttribute("data-roles") || "Admin,Medico").split(",").map(function (r) { return r.trim(); });

    raiz.style.visibility = "hidden";

    if (!sesion) {
        window.location.replace(APP.LOGIN_URL);
        return;
    }
    if (permitidos.indexOf(sesion.rol) === -1) {
        // Rol sin acceso a esta página: a su propio inicio, si no al login.
        window.location.replace(APP.HOMES[sesion.rol] || APP.LOGIN_URL);
        return;
    }

    // Si se vuelve con "Atrás" tras cerrar sesión, la página en caché no debe mostrarse.
    window.addEventListener("pageshow", function (e) {
<<<<<<< HEAD
        if (e.persisted && !APP.obtenerSesion()) window.location.replace(APP.LOGIN_URL);
=======
<<<<<<< HEAD
        if (e.persisted && !APP.obtenerSesion()) window.location.replace(APP.LOGIN_URL);
=======
        if (e.persisted && !APP.session()) window.location.replace(APP.LOGIN_URL);
>>>>>>> 84d08aa923067abfa0dec6e387e150438164f16d
>>>>>>> ab1f1370390e9a5c34081f9d805ada5634d9dbd6
    });

    document.addEventListener("DOMContentLoaded", function () {
        var etiqueta = { Admin: "Administrador", Medico: "Médico", Paciente: "Paciente" }[sesion.rol] || sesion.rol;

        // Tarjeta de rol en la barra lateral (portal de médicos)
        var role = document.querySelector(".role > span:nth-child(2)");
        if (role) {
            role.textContent = "";
            var rol = document.createElement("span");
            rol.textContent = etiqueta;
            role.appendChild(rol);
            if (sesion.nombre) {
                role.appendChild(document.createElement("br"));
                var u = document.createElement("small");
                u.className = "muted";
                u.textContent = sesion.nombre;
                role.appendChild(u);
            }
        }

        // "Administración" solo para Admin
        if (sesion.rol !== "Admin") {
            document.querySelectorAll(".sidebar .group").forEach(function (g) {
                if (/administraci/i.test(g.textContent)) {
                    var nav = g.nextElementSibling;
                    if (nav && nav.tagName === "NAV") nav.remove();
                    g.remove();
                }
            });
        }

        // Cerrar sesión
        document.querySelectorAll("[data-logout]").forEach(function (a) {
            a.addEventListener("click", function (e) {
                e.preventDefault();
<<<<<<< HEAD
                APP.cerrarSesion();
=======
<<<<<<< HEAD
                APP.cerrarSesion();
=======
                APP.logout();
>>>>>>> 84d08aa923067abfa0dec6e387e150438164f16d
>>>>>>> ab1f1370390e9a5c34081f9d805ada5634d9dbd6
            });
        });

        // Ayuda
        document.querySelectorAll(".help a").forEach(function (a) {
            a.addEventListener("click", function (e) {
                e.preventDefault();
<<<<<<< HEAD
                APP.mostrarAviso("Para ayuda, comunícate con el administrador de la clínica.");
=======
<<<<<<< HEAD
                APP.mostrarAviso("Para ayuda, comunícate con el administrador de la clínica.");
=======
                APP.toast("Para ayuda, comunícate con el administrador de la clínica.");
>>>>>>> 84d08aa923067abfa0dec6e387e150438164f16d
>>>>>>> ab1f1370390e9a5c34081f9d805ada5634d9dbd6
            });
        });

        // Campana: el portal de administradores no la trae en el HTML, se agrega al encabezado.
        var campanas = document.querySelectorAll("[data-notificaciones]");
        if (!campanas.length) {
            var cab = document.querySelector("main > header.top, main > header");
            if (cab && !document.querySelector(".header-actions")) {
                var b = document.createElement("button");
                b.type = "button";
                b.className = "icon-btn";
                b.setAttribute("aria-label", "Notificaciones");
                b.setAttribute("data-notificaciones", "");
                b.innerHTML = '<span class="i i-bell" aria-hidden="true"></span>';
                b.style.cssText = "width:40px;height:38px;padding:0;display:inline-grid;place-items:center;background:#fff;color:#0F2426;border:1px solid #D3E2E0;";
                var nuevo = cab.querySelector("#btnNuevo");
                if (nuevo) {
                    var grupo = document.createElement("div");
                    grupo.style.cssText = "display:flex;gap:10px;align-items:center;flex-wrap:wrap";
                    cab.insertBefore(grupo, nuevo);
                    grupo.appendChild(b);
                    grupo.appendChild(nuevo);
                } else {
                    cab.appendChild(b);
                }
                campanas = [b];
            } else {
                campanas = document.querySelectorAll("[data-notificaciones]");
            }
        }
<<<<<<< HEAD
        Array.prototype.forEach.call(campanas, function (b) { montarCampanaDeNotificaciones(b, sesion); });
=======
<<<<<<< HEAD
        Array.prototype.forEach.call(campanas, function (b) { montarCampanaDeNotificaciones(b, sesion); });
=======
        Array.prototype.forEach.call(campanas, function (b) { montarCampana(b, sesion); });
>>>>>>> 84d08aa923067abfa0dec6e387e150438164f16d
>>>>>>> ab1f1370390e9a5c34081f9d805ada5634d9dbd6

        raiz.style.visibility = "";
    });
})();
