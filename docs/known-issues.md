[⬅️ Volver al README](../README.es.md)

# Fallos conocidos

Revisados el 23 de diciembre de 2026 jugando partidas con bots contra el servidor real. Los fallos de la lista anterior están corregidos, salvo los que siguen.

## Abiertos

| Dónde | Observación |
| --- | --- |
| Registro con correo y contraseña | No verifica el correo: alguien puede registrarse con uno ajeno e impedir que su dueño entre con Google o Discord. Hace falta configurar el envío de correos y decidir el flujo. |
| `ExperienceService` / `experience.ts` | La fórmula de niveles está duplicada sin comprobación automática de que coincidan. Hoy coinciden. |
| `frontend/public/achievements/` | Los archivos `*_sketch.webp` y la mayoría de los `*_big.webp` no se usan. **No borrar** `ach_5_big.webp`, `ach_6_big.webp` ni `ach_7_big.webp` (salen en «Saber más»). **No borrar** `ach_8_sketch.webp`, `ach_9_sketch.webp` ni `ach_10_sketch.webp`: son las imágenes de tres logros. |

## Ten en cuenta

- Las partidas guardadas antes del arreglo conservan un `cards_played` inflado (cada carta contaba 2).
- Las cartas caóticas ya entran al mazo (15 % por mazo construido): conviene vigilar el equilibrio.
