document.addEventListener("DOMContentLoaded", function () {
    const loginForm = document.getElementById("formLogin");
    const usuario = document.getElementById("usuario");
    const contrasena = document.getElementById("clave");
    const rol = document.getElementById("rol");
    const btnIngresar = document.getElementById("btnIngresar");
    const mensaje = document.getElementById("mensaje");
    const errUsuario = document.getElementById("errUsuario");
    const errClave = document.getElementById("errClave");

    if (!loginForm) return;

    // Misma URL base de la API que APP.API_BASE en js/guard.js (el login no carga guard.js).
    // Si el backend cambia de puerto o de ruta, actualizar ambos archivos.
    const API_BASE = "/api";

    // Guarda un dato en localStorage sin fallar si el navegador lo bloquea.
    function guardarValorLocal(clave, valor) {
        try { localStorage.setItem(clave, valor); } catch (e) { /* sin almacenamiento */ }
    }

    try {
        localStorage.removeItem("token");
        localStorage.removeItem("usuario");
        localStorage.removeItem("rol");
        localStorage.removeItem("nombre");
    } catch (e) { /* sin almacenamiento */ }

    // Rutas relativas a index.html (raíz del proyecto), según las carpetas reales.
    const rutasPorRol = {
        Admin: "AdministradoresWeb/administradores.html",
        Medico: "medicosWeb/Resumen.html",
        Paciente: "Pacientes/Paciente.html"
    };

    // Oculta los errores de usuario y contraseña.
    function ocultarMensajesDeError() {
        errUsuario.hidden = true;
        errClave.hidden = true;
        mensaje.hidden = true;
        mensaje.textContent = "";
    }

    // Muestra un mensaje de error o de éxito bajo el formulario.
    function mostrarMensajeDeAlerta(texto) {
        mensaje.textContent = texto;
        mensaje.hidden = false;
    }

    // Acepta solo rutas internas (evita redirigir a otros sitios).
    function obtenerDestinoSeguro(url) {
        if (typeof url !== "string" || !url.trim()) return null;
        try {
            const destino = new URL(url, window.location.href);
            return destino.origin === window.location.origin ? destino.href : null;
        } catch (e) {
            return null;
        }
    }

    usuario.addEventListener("input", function () {
        if (usuario.value.trim()) errUsuario.hidden = true;
    });

    contrasena.addEventListener("input", function () {
        if (contrasena.value) errClave.hidden = true;
    });

    loginForm.addEventListener("submit", async function (event) {
        event.preventDefault();
        ocultarMensajesDeError();

        const user = usuario.value.trim();
        const contra = contrasena.value;
        const Rol = rol.value;

        let valido = true;

        if (!user) {
            errUsuario.hidden = false;
            valido = false;
        }

        if (!contra) {
            errClave.hidden = false;
            valido = false;
        }

        if (!valido) {
            (user ? contrasena : usuario).focus();
            return;
        }

        btnIngresar.disabled = true;
        btnIngresar.textContent = "Ingresando...";

        let redirigiendo = false;

        try {
            const response = await fetch(API_BASE + "/auth/login", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    usuario: user,
                    contrasena: contra,
                    rol: Rol
                })
            });

            // Lee la respuesta sin fallar si el servidor no devuelve JSON (por ejemplo, una página de error).
            const texto = await response.text();
            let data = {};
            try { data = texto ? JSON.parse(texto) : {}; } catch (e) { data = {}; }

            if (!response.ok) {
                mostrarMensajeDeAlerta(
                    data.mensaje || data.message ||
                    (response.status === 401 ? "Usuario, contraseña o rol incorrectos." : "No se pudo iniciar sesión. Intenta de nuevo.")
                );
                return;
            }

            const destino =
                obtenerDestinoSeguro(data.redirectUrl || data.redictUrl) ||
                obtenerDestinoSeguro(rutasPorRol[Rol]);

            if (!destino) {
                throw new Error("El portal para el rol " + Rol + " aún no está disponible.");
            }

            if (data.token) guardarValorLocal("token", data.token);
            guardarValorLocal("usuario", user);
            guardarValorLocal("rol", Rol);
            guardarValorLocal("nombre", data.nombre || data.nombreCompleto || user);

            redirigiendo = true;
            window.location.href = destino;
        } catch (error) {
            const sinConexion = error instanceof TypeError;
            mostrarMensajeDeAlerta(
                sinConexion
                    ? "No se pudo conectar con el servidor. Intenta de nuevo."
                    : error.message || "No se pudo iniciar sesión."
            );
        } finally {
            // Si ya se está redirigiendo, el botón queda bloqueado para evitar un doble envío
            if (!redirigiendo) {
                btnIngresar.disabled = false;
                btnIngresar.textContent = "Ingresar";
            }
        }
    });
});
