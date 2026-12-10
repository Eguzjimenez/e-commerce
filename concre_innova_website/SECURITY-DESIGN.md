# Permisos y privacidad — 10 de diciembre de 2026

- Administración: solamente rol y estado de cuentas ajenas. Se retiraron la creación de cuentas por el administrador, la elección de contraseñas ajenas y la edición administrativa de nombre, correo y teléfono. Primero cada persona registra su cuenta; después puede asignarse su rol. Los datos del formulario son de solo lectura y el envío contiene únicamente `idUsuario` e `idRol`.
- Se deshabilitan las acciones de inactivación y cambio de rol sobre la propia cuenta administrativa.
- Las auditorías de usuarios se generan en la API; se eliminó el envío de auditorías arbitrarias desde el navegador.
- Cambiar de sesión vuelve a montar los componentes con datos privados, incluyendo chat, navegación y páginas. Las peticiones pendientes verifican que siguen perteneciendo a la misma sesión antes de devolver datos o guardar un token renovado. Una respuesta antigua no restaura una cuenta cerrada ni elimina una cuenta nueva. Los archivos privados aplican la misma comprobación.
- Al cerrar o expirar sesión se limpian carrito, favoritos locales, historial local de cambios de cuenta y cursor de notificaciones. Cambiar de cuenta también limpia los datos locales de la anterior. Los favoritos persistidos en el servidor se conservan en su cuenta.
- El cliente confirma que compartirá su historial antes de pedir soporte; se retiró del panel del personal la opción de consultar conversaciones privadas con el bot.
- Los títulos dinámicos de las notificaciones se tratan como texto.

## Compatibilidad y publicación

Esta versión requiere la API que incluye `20261210_SeguridadDisenoRolesYPrivacidad.sql`. La migración debe aplicarse antes del próximo despliegue. En esta tarea solamente se actualizan los repositorios de aplicación; el repositorio de despliegue y Azure se mantienen sin cambios.

Validación: Jest (`npm test -- --runInBand`) y compilación de producción (`npm run build`). Las pruebas cubren controles administrativos, consentimiento de chat, respuestas privadas pendientes, renovación tras logout y reinicio de estado al cambiar de cuenta.
