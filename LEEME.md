# Clínica CIA – Sitio web que consume la API en C#

Abrir `index.html` (login). La URL de la API está en un solo lugar: `APP.API_BASE` en `js/guard.js` (`/api`).
Los nombres de los campos son **los mismos que devuelve la API** (camelCase): ver `LEEME_API.md` del backend.

## Campos principales
| Recurso | Campos |
|---|---|
| Pacientes | idPaciente, cedula, nombre, apellido, genero, fechaNacimiento, telefono, correo, direccion, tipoSangre |
| Médicos / Empleados | idMedico / idEmpleado, cedula, nombre, apellido, genero, fechaContratacion, telefono, correo, licencia, idEspecialidad / idCargo, estado |
| Citas | idCita, idPaciente, idMedico, fechaHora, motivo, estado (Programada, Atendida, Cancelada, No asistió) |
| Consultas | idConsulta, idCita, idPaciente, idMedico, fecha, sintomas, diagnostico, tratamiento, observaciones |
| Facturas | idFactura, numeroFactura, fecha, idPaciente, subtotal, porcentajeITBMS, itbms, total, estado, metodoPago, detalles[] |
| Expedientes | idPaciente, numeroExpediente, nombrePaciente, cedula, estado, totalConsultas, consultas[] (solo lectura) |

`guard.js` agrega `id`, `fecha`, `hora` y `nombreCompleto` a cada registro para las pantallas, y al enviar convierte fecha + hora en `fechaHora`.

## Archivos JS
- `guard.js` sesión, roles, `APP.llamarApi`, avisos, confirmaciones, CSV, formularios y campana de alertas
- `app.js` portal de médicos · `administradores.js` portal de administradores · `paciente.js` portal del paciente
- `reportes.js` reportes exportables · `pacientes.js` página pública · `login.js` inicio de sesión
Todos (menos `guard.js`, que debe definir `APP` antes) empiezan con `document.addEventListener("DOMContentLoaded", ...)`.
