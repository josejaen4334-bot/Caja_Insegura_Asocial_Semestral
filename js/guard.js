/* guard.js (en el <head> de todas las páginas protegidas, SIN defer):
 *  - exige sesión (si no hay, vuelve al login) y valida <html data-roles="...">
 *    (por defecto Admin,Medico). Un rol sin acceso va a SU propio inicio, no a una página inexistente.
 *  - expone window.APP: api() con token, toast(), confirmar(), descargarCSV(), logout()
 *    y las notificaciones (campana) que se calculan con datos reales de la API.
 *  - El control de acceso real vive en la API; esto solo evita mostrar pantallas que no corresponden. */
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
        Paciente: "../Pacientes/pacientesPortal.html"
    };
    APP.HOME_URL = "Resumen.html";

    // Páginas de citas por rol (para los enlaces de las notificaciones).
    var CITAS = {
        Admin: "../AdministradoresWeb/administradoresCitas.html",
        Medico: "../medicosWeb/Citas.html",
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
        try {
            ["token", "usuario", "rol", "nombre"].forEach(function (k) { localStorage.removeItem(k); });
        } catch (e) { /* sin almacenamiento */ }
        window.location.replace(APP.LOGIN_URL);
    };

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
        }).then(
            function (res) {
                return res.text().then(function (texto) {
                    var data = null;
                    try { data = texto ? JSON.parse(texto) : null; } catch (e) { data = null; }

                    if (res.status === 401) {
                        APP.logout();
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
                    return data;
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

    APP.toast = function (texto, esError) {
        var t = document.createElement("div");
        t.className = "toast" + (esError ? " error" : "");
        t.setAttribute("role", esError ? "alert" : "status");
        t.textContent = texto;
        document.body.appendChild(t);
        setTimeout(function () { t.remove(); }, 3800);
    };

    // Ventana de confirmación. Devuelve una promesa: true si el usuario acepta.
    APP.confirmar = function (titulo, texto, etiqueta) {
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

            function fin(v) {
                document.removeEventListener("keydown", tecla);
                fondo.remove();
                if (previo && previo.focus) previo.focus();
                resolve(v);
            }
            function tecla(e) { if (e.key === "Escape") fin(false); }
            ok.addEventListener("click", function () { fin(true); });
            no.addEventListener("click", function () { fin(false); });
            fondo.addEventListener("mousedown", function (e) { if (e.target === fondo) fin(false); });
            document.addEventListener("keydown", tecla);
            document.body.appendChild(fondo);
            no.focus();
        });
    };

    // Descarga un CSV (con BOM para que Excel respete las tildes). Neutraliza fórmulas (=, +, -, @).
    APP.descargarCSV = function (nombre, encabezados, filas) {
        function celda(v) {
            var s = v == null ? "" : String(v);
            if (/^[=+\-@\t\r]/.test(s) && !/^-?\d+(\.\d+)?$/.test(s)) s = "'" + s;
            return /[",\n\r]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
        }
        var lineas = [encabezados.map(celda).join(",")].concat(filas.map(function (f) { return f.map(celda).join(","); }));
        var blob = new Blob(["﻿" + lineas.join("\r\n")], { type: "text/csv;charset=utf-8" });
        var url = URL.createObjectURL(blob);
        var a = document.createElement("a");
        a.href = url; a.download = nombre + ".csv";
        document.body.appendChild(a); a.click(); a.remove();
        setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
    };

    // Validación común de campos de formulario. Devuelve el mensaje de error o "" si es válido.
    // c: { label, type, required, noFuturo, noPasado, min }  v: valor ya recortado  editando: true al editar.
    APP.validarCampo = function (c, v, editando) {
        var hoy = new Date();
        var hoyIso = hoy.getFullYear() + "-" + (hoy.getMonth() + 1 < 10 ? "0" : "") + (hoy.getMonth() + 1) + "-" + (hoy.getDate() < 10 ? "0" : "") + hoy.getDate();
        if (c.required && !v) return "Completa el campo «" + c.label + "».";
        if (!v) return "";
        if (c.type === "email" && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v)) return "El correo no tiene un formato válido (ej. nombre@correo.com).";
        if (c.type === "tel" && !/^\+?[\d\s()-]{7,20}$/.test(v)) return "El teléfono solo puede llevar números, espacios, guiones y paréntesis (mínimo 7 dígitos).";
        if (c.type === "number") {
            var n = Number(v);
            if (!isFinite(n)) return "«" + c.label + "» debe ser un número.";
            if (c.min !== undefined && n < c.min) return "«" + c.label + "» debe ser mayor que " + c.min + ".";
        }
        if (c.type === "date") {
            if (c.noFuturo && v > hoyIso) return "«" + c.label + "» no puede ser una fecha futura.";
            if (c.noPasado && !editando && v < hoyIso) return "«" + c.label + "» no puede ser una fecha pasada.";
        }
        if (c.key === "cedula" && !/^[A-Za-z0-9-]{5,20}$/.test(v)) return "La cédula solo admite letras, números y guiones (ej. 8-123-456).";
        if (c.type !== "date" && c.type !== "time" && v.length > 120) return "«" + c.label + "» es demasiado largo (máximo 120 caracteres).";
        return "";
    };

    // ---------- notificaciones (datos reales de la API) ----------
    function lista(r) {
        if (Array.isArray(r)) return r;
        if (r && typeof r === "object") return r.items || r.data || r.resultados || [];
        return [];
    }
    function pedir(ruta) { return APP.api(ruta).then(lista).catch(function () { return null; }); }
    function pad(n) { return (n < 10 ? "0" : "") + n; }
    function iso(d) { return d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate()); }
    function plural(n, uno, varios) { return n + " " + (n === 1 ? uno : varios); }
    function norm(t) { return String(t == null ? "" : t).trim().toLowerCase(); }

    APP.calcularAlertas = function (rol, nombre) {
        var pedidos = rol === "Paciente"
            ? [pedir("/citas")]
            : [pedir("/citas"), pedir("/consultas"), pedir("/expedientes"), rol === "Admin" ? pedir("/facturas") : Promise.resolve(null)];

        return Promise.all(pedidos).then(function (r) {
            var alertas = [];
            var citas = r[0] || [];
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

            if (r[3]) {
                var porCobrar = r[3].filter(function (f) { return /^pendient/i.test(String(f.estado || "Pendiente")); });
                if (porCobrar.length) {
                    var total = porCobrar.reduce(function (a, f) { return a + (Number(f.monto) || 0); }, 0);
                    alertas.push({ t: plural(porCobrar.length, "factura por cobrar", "facturas por cobrar"), d: "Total pendiente: $" + total.toFixed(2), href: "../AdministradoresWeb/administradoresFacturacion.html" });
                }
            }
            return alertas;
        });
    };

    function montarCampana(boton, sesion) {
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

        function pintar() {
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
            panel = document.createElement("div");
            panel.className = "notif-panel";
            panel.setAttribute("role", "region");
            panel.setAttribute("aria-label", "Notificaciones");
            envoltura.appendChild(panel);
            boton.setAttribute("aria-expanded", "true");
            document.addEventListener("click", fuera, true);
            document.addEventListener("keydown", tecla);
            pintar();
            actualizar();
        });

        actualizar();
    }

    // ---------- Control de acceso (antes de pintar la página) ----------
    var raiz = document.documentElement;
    var sesion = APP.session();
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
        if (e.persisted && !APP.session()) window.location.replace(APP.LOGIN_URL);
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
                APP.logout();
            });
        });

        // Ayuda
        document.querySelectorAll(".help a").forEach(function (a) {
            a.addEventListener("click", function (e) {
                e.preventDefault();
                APP.toast("Para ayuda, comunícate con el administrador de la clínica.");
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
        Array.prototype.forEach.call(campanas, function (b) { montarCampana(b, sesion); });

        raiz.style.visibility = "";
    });
})();
