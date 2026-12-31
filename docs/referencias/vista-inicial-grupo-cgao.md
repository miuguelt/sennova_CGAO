# Vista institucional simplificada del Grupo Investigadores CGAO

Actualizado el 31 de diciembre de 2026 por autorización explícita del usuario para simplificar la plataforma con diseño minimalista y facilitar su comprensión para usuarios nuevos.

## Comportamiento de entrada

- Al iniciar sesión, los roles con acceso al tablero personal (`admin`, `investigador`, `aprendiz`) entran a **`dashboard` (Inicio)**, enfocado en sus tareas, próximos pasos y hasta 4 métricas clave sin duplicar.
- El rol `instructor`, cuyo único módulo autorizado es `grupos`, conserva entrada directa a **Grupo CGAO**.
- Al abrir la sección **Grupo CGAO** (`grupos`), se muestra la pestaña **`stats` (Resumen)** con un encabezado limpio, una sola fila de 4 indicadores y el tablero de resultados, sin banners oscuros duplicados ni jerga técnica interna (como referencias a `PostgreSQL`).

## Principios visuales

- Jerarquía limpia con lenguaje cotidiano primero y códigos oficiales como subtítulos discretos (`GrupLAC`, `CvLAC`, `GTH-F-074`).
- Una sola fila de indicadores en `Resumen`, evitando duplicar cifras entre el encabezado y el contenido de la pestaña.
- Respeta todos los permisos y vistas personales definidos para cada rol.

## Comprobación

La prueba `opens on the Grupo CGAO impact dashboard as the initial tab` confirma que al abrir `GrupoModule` la pestaña de resumen inicia seleccionada, que el tablero de resultados está visible y que el panel GrupLAC/CvLAC no reemplaza la vista inicial del grupo.
