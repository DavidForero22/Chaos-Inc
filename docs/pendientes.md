[⬅️ Volver al README](../README.es.md)

# Cosas pendientes

Lista para revisar a mano. Actualizada el 25 de diciembre de 2026, sobre la rama `dev`.

El estado sale de leer el código, no de probar la web. Marca cada casilla cuando lo hayas revisado.

## 1. Diseño de la partida (aplazado)

El banco de pruebas está en `/pruebas/partida`: una partida contra bots, sin servidor. Las mejoras solo se ven ahí, menos las animaciones de la mesa, que ya están en la partida real.

### Probar en el banco de pruebas

- [ ] Arreglos rápidos, activándolos y desactivándolos en el panel «Pruebas»
- [ ] Pósits de sospecha (idea 7)
- [ ] Efecto donde ocurre (idea 3; ahora empieza apagado, para no tapar las animaciones)
- [ ] Animaciones de la mesa, una a una, con cámara lenta (también están en la partida real)
- [ ] Todo lo anterior en móvil

### Pasar a la partida real, si te convencen

- [x] Temporizador en formato `1:54` en lugar de `0:114`
- [x] «Correo interno» en lugar de «Slack Empresarial»
- [x] Color del rol legible en tu hoja
- [x] Texturas propias en lugar de las de `transparenttextures.com`
- [ ] Ascensor en lugar de la ruleta «Conectando a la mesa…»
- [ ] Pósits de sospecha
- [ ] Efecto donde ocurre

### Decidir si se hacen

- [ ] 1 · Reloj de fichar para el turno
- [ ] 2 · Mesa ovalada con los sitios y el alcance
- [ ] 4 · Mano en abanico
- [ ] 5 · Estrés en la taza de café
- [ ] 6 · Rol como acreditación
- [ ] 8 · Registro como teletipo, con filtro por jugador
- [ ] 9 · Chuleta de fases del turno
- [ ] 10 · Mazo y ronda como objetos
- [ ] 11 · Ascensor de carga (ya hay una versión en el banco de pruebas)

### Antes de publicar

- [ ] Decidir si `/pruebas/partida` se queda: ahora puede entrar cualquiera que conozca la dirección

## 2. Revisar lo nuevo del rediseño

Hazlo en escritorio y en móvil.

- [ ] Perfil: logros, amigos, estadísticas, historial y cuenta
- [ ] Ventanas emergentes: la X para cerrar y el aviso en acciones peligrosas
- [ ] Páginas de error y su sello
- [ ] Pie de página: enlaces y contacto
- [ ] Esqueletos de carga

### Sala de control (con una cuenta de administración)

- [ ] Suspender una cuenta y comprobar que no puede entrar, tampoco con Google o Discord
- [ ] Levantar la suspensión
- [ ] Renombrar y generar contraseña temporal
- [ ] Denunciar a un jugador desde el perfil y al terminar una partida, y resolver la denuncia
- [ ] Publicar y retirar un aviso
- [ ] Modo mantenimiento: no deja crear salas ni unirse
- [ ] Cerrar una sala en vivo y ver el aviso que reciben los jugadores
- [ ] Exportar usuarios y partidas a CSV

## 3. Fallos del juego

El detalle de lo que queda abierto está en [known-issues.md](known-issues.md).

- [ ] Verificar el correo al registrarse

## 4. Restos y detalles

- [x] Icono propio en la pestaña del navegador
- [ ] Gráficas del perfil en móvil: conservan los márgenes fijos que dejaban las barras casi invisibles
- [x] Panel de administración antiguo y demás código sin usar: borrado
- [x] Pruebas automáticas del backend (`backend/tests/Feature`). El frontend aún no tiene

## 5. Seguridad, antes de desplegar

- [ ] Repasar los puntos abiertos de la auditoría del 18 de diciembre de 2026. No se detallan aquí porque el repositorio es público

## 6. Git

- [x] Unir el rediseño a `dev`
- [ ] Decidir cuándo unir `dev` a `master`
- [ ] Probar los temas claro y oscuro en un móvil real ([plan-temas.md](plan-temas.md))
- [ ] Decidir qué hacer con `tmp/`: tiene las propuestas y la auditoría de diseño, y no está en Git ni en `.gitignore`
