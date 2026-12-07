/* pacientes.js: página de inicio del portal de pacientes (Pacientes/pacientes.html).
 * La API exige sesión, así que cada botón lleva al portal si ya hay sesión de paciente
 * o al inicio de sesión si no la hay. */
document.addEventListener("DOMContentLoaded", function () {
  "use strict";
  var APP = window.APP;
  var sesion = APP && APP.obtenerSesion ? APP.obtenerSesion() : null;
  if (!sesion) { try { sesion = { rol: localStorage.getItem("rol") }; } catch (e) { sesion = null; } }
  var destino = sesion && sesion.rol === "Paciente" ? "Paciente.html" : "../index.html";
  document.querySelectorAll("[data-open-mode]").forEach(function (b) {
    b.addEventListener("click", function () { window.location.href = destino; });
  });
});
