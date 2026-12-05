document.addEventListener("DOMContentLoaded", function () {
    const loginForm = document.getElementById("formLogin");
    const usuario = document.getElementById("usuario");
    const contrasena = document.getElementById("clave");
    const rolSelec = document.getElementById("rol");
    const btnIngresar = document.getElementById("btnIngresar");
    const mensaje = document.getElementById("mensaje");
    const errUsuario = document.getElementById("errUsuario");
    const errClave = document.getElementById("errClave");

    if (!loginForm) return;

    // Estar en el login equivale a no tener sesión: se limpia lo guardado antes.
    // (localStorage puede lanzar error en modo privado o con el almacenamiento bloqueado.)
    function guardar(clave, valor) {
        try { localStorage.setItem(clave, valor); } catch (e) { /* sin almacenamiento */ }
    }

    try {
        localStorage.removeItem("token");
        localStorage.removeItem("usuario");
        localStorage.removeItem("rol");
    } catch (e) { /* sin almacenamiento */ }

    // Rutas relativas a index.html (raíz del proyecto), según las carpetas reales.
    // Paciente no tiene portal todavía: cuando exista su carpeta, agrégala aquí.
    const rutasPorRol = {
        Admin: "AdministradoresWeb/administradores.html",
        Medico: "medicosWeb/Resumen.html"
    };

    function limpiarErrores() {
        errUsuario.hidden = true;
        errClave.hidden = true;
        mensaje.hidden = true;
        mensaje.textContent = "";
    }

    function mostrarAlerta(texto) {
        mensaje.textContent = texto;
        mensaje.hidden = false;
    }

    // Solo acepta destinos del mismo sitio (evita redirecciones a páginas externas).
    function destinoSeguro(url) {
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
        limpiarErrores();

        const user = usuario.value.trim();
        const contra = contrasena.value;
        const rol = rolSelec.value;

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
            const response = await fetch("/api/auth/login", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ usuario: user, contrasena: contra, rol: rol })
            });

            const data = await response.json().catch(function () {
                return {};
            });

            if (!response.ok) {
                throw new Error(
                    data.mensaje || data.message || "El usuario, contraseña o rol son incorrectos."
                );
            }

            const destino =
                destinoSeguro(data.redirectUrl || data.redictUrl) ||
                destinoSeguro(rutasPorRol[rol]);

            if (!destino) {
                throw new Error("El portal para el rol " + rol + " aún no está disponible.");
            }

            if (data.token) guardar("token", data.token);
            guardar("usuario", user);
            guardar("rol", rol);

            redirigiendo = true;
            window.location.href = destino;
        } catch (error) {
            const sinConexion = error instanceof TypeError;
            mostrarAlerta(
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