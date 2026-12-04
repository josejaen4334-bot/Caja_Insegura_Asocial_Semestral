/*
 * guard.js — se carga en el <head> de cada página de medicos/.
 * - Exige sesión (la que guarda login.js) y si no hay, vuelve al login.
 * - Restringe páginas por rol con <html data-roles="Admin"> (por defecto: Admin y Medico).
 * - Pone el rol/usuario en la barra lateral y oculta "Administración" a quien no es Admin.
 * - Cierra sesión con cualquier enlace [data-logout].
 * - Expone window.APP.api() para llamar a la API con el token.
 *
 * Nota: esto solo controla lo que se ve en el navegador. La seguridad real
 * (permisos por rol) debe validarla el servidor en cada endpoint.
 */
(function () {
    "use strict";

    var APP = (window.APP = window.APP || {});

    // Única URL base de la API. Si el backend corre en otro puerto, cámbiala solo aquí.
    // Ej.: "https://localhost:7000/api"
    APP.API_BASE = "/api";
    APP.LOGIN_URL = "../index.html";
    APP.HOME_URL = "Resumen.html";

    function leer(clave) {
        try { return localStorage.getItem(clave); } catch (e) { return null; }
    }

    APP.session = function () {
        var token = leer("token");
        var usuario = leer("usuario");
        var rol = leer("rol");
        return rol && (token || usuario) ? { token: token, usuario: usuario, rol: rol } : null;
    };

    APP.logout = function () {
        try {
            localStorage.removeItem("token");
            localStorage.removeItem("usuario");
            localStorage.removeItem("rol");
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
                        var err = new Error((data && (data.mensaje || data.message)) || "Error " + res.status + " del servidor.");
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

    APP.toast = function (texto) {
        var t = document.createElement("div");
        t.className = "toast";
        t.setAttribute("role", "status");
        t.textContent = texto;
        document.body.appendChild(t);
        setTimeout(function () { t.remove(); }, 3500);
    };

    // ---- Control de acceso (antes de pintar la página) ----
    var raiz = document.documentElement;
    var sesion = APP.session();
    var permitidos = (raiz.getAttribute("data-roles") || "Admin,Medico").split(",");

    raiz.style.visibility = "hidden";

    if (!sesion) {
        window.location.replace(APP.LOGIN_URL);
        return;
    }
    if (permitidos.indexOf(sesion.rol) === -1) {
        // Rol sin acceso a esta página: a Resumen si puede verlo, si no al login.
        var puedeResumen = sesion.rol === "Admin" || sesion.rol === "Medico";
        window.location.replace(puedeResumen ? APP.HOME_URL : APP.LOGIN_URL);
        return;
    }

    // Si se vuelve con "Atrás" tras cerrar sesión, la página en caché no debe mostrarse.
    window.addEventListener("pageshow", function (e) {
        if (e.persisted && !APP.session()) window.location.replace(APP.LOGIN_URL);
    });

    document.addEventListener("DOMContentLoaded", function () {
        var etiqueta = { Admin: "Administrador", Medico: "Médico", Paciente: "Paciente" }[sesion.rol] || sesion.rol;

        // Tarjeta de rol en la barra lateral
        var role = document.querySelector(".role > span:nth-child(2)");
        if (role) {
            role.textContent = "";
            var rol = document.createElement("span");
            rol.textContent = etiqueta;
            role.appendChild(rol);
            if (sesion.usuario) {
                role.appendChild(document.createElement("br"));
                var u = document.createElement("small");
                u.className = "muted";
                u.textContent = sesion.usuario;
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

        // Ayuda y notificaciones (aún sin contenido real)
        document.querySelectorAll(".help a").forEach(function (a) {
            a.addEventListener("click", function (e) {
                e.preventDefault();
                APP.toast("El centro de ayuda aún no está disponible.");
            });
        });
        document.querySelectorAll("[data-notificaciones]").forEach(function (b) {
            b.addEventListener("click", function () {
                APP.toast("No tienes notificaciones nuevas.");
            });
        });

        raiz.style.visibility = "";
    });
})();