# Qué hacer ante una brecha de seguridad

Hay brecha cuando alguien accede a datos personales sin permiso, o cuando se pierden o se alteran: base de datos expuesta, cuenta de administración robada, clave filtrada o servidor comprometido.

1. **Contener.** Activar el modo mantenimiento o apagar el servidor. Cambiar las claves afectadas (`APP_KEY`, base de datos, Redis, Reverb, Google, Discord) y las contraseñas de administración. No borrar los registros.
2. **Apuntar.** Cuándo se detectó, qué ha pasado, qué datos y cuántas personas afecta, y qué se ha hecho. Se apunta siempre, aunque no haya que notificarla.
3. **Avisar a la AEPD en 72 horas** desde que se conoce, salvo que sea improbable que suponga un riesgo para las personas: <https://www.aepd.es>.
4. **Avisar a los afectados** cuanto antes si el riesgo es alto, por ejemplo si se filtran correos y contraseñas: qué ha pasado, qué datos y qué deben hacer.
5. **Corregir** la causa y comprobarlo antes de volver a abrir.

Dónde mirar: registro de acciones de la Sala de control, `backend/storage/logs` (14 días) y registros de los contenedores y del servidor.
