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
