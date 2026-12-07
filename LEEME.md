<<<<<<< HEAD
=======
<<<<<<< HEAD
>>>>>>> ab1f1370390e9a5c34081f9d805ada5634d9dbd6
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
<<<<<<< HEAD
=======
=======
# Clínica CIA – Sitio web (DS V) que consume la API en C#

Abrir `index.html` (login). Todas las llamadas usan `APP.API_BASE` (`/api`), que se cambia **solo** en `js/guard.js`
(y `API_BASE` al inicio de `js/pacientes.js` para la página pública).

## Contrato con la API (JSON camelCase, `Authorization: Bearer <token>`)
| Recurso | Endpoints | Campos |
|---|---|---|
| Login | `POST /api/auth/login` `{usuario, contrasena, rol}` → `{token, nombre?, redirectUrl?}`; 401 si es incorrecto | rol: Admin, Medico, Paciente |
| Pacientes | GET/POST `/pacientes`, PUT/DELETE `/pacientes/{id}` | nombre, cedula, telefono, correo, fechaNacimiento |
| Citas | `/citas` | paciente, medico, fecha (yyyy-MM-dd), hora, motivo, estado |
| Consultas | `/consultas` | paciente, motivo, fecha, hora, estado |
| Expedientes | `/expedientes` y GET `/expedientes/{id}` | numeroExpediente, nombrePaciente, fechaCreacion, medicoResponsable, estado |
| Médicos | `/medicos` | nombre, especialidad, correo, telefono |
| Empleados | `/empleados` | nombre, cargo, correo, telefono |
| Facturas | `/facturas` | numero, paciente, concepto, monto, estado |

Cada elemento debe traer `id` para poder editar y eliminar. Los GET aceptan arreglo o `{items|data|resultados}`.
La autorización real (qué rol ve qué) debe aplicarse en la API; la web solo oculta lo que no corresponde.

## Archivos
- `js/guard.js` sesión, roles, `APP.api`, notificaciones, confirmaciones, CSV, validación común
- `js/app.js` portal médicos · `js/administradores.js` portal administradores · `js/reportes.js` reportes exportables
- `js/pacientes.js` página pública · `js/pacientesPortal.js` portal del paciente · `js/login.js` inicio de sesión
>>>>>>> 84d08aa923067abfa0dec6e387e150438164f16d
>>>>>>> ab1f1370390e9a5c34081f9d805ada5634d9dbd6
