JOHNNY92 – EL BINGOSAN | SITIO COMPLETO PARA CLOUDFLARE PAGES

CONTENIDO
- index.html: página pública.
- admin.html: panel de administración.
- app.js y admin.js: funcionamiento del sitio.
- styles.css: diseño adaptable a celular.
- functions/api/pronosticos.js: API para leer, publicar y eliminar.
- functions/api/login.js: acceso privado.
- functions/api/logout.js: cerrar sesión.
- _routes.json: activa las Functions para /api/*.

IMPORTANTE: ANTES DE PUBLICAR
1. En Cloudflare Pages, abre el proyecto y ve a Settings / Configuración > Functions > D1 database bindings (Vinculaciones D1).
2. Agrega una vinculación:
   Variable name / Nombre de variable: DB
   D1 database: selecciona la base de datos que ya creaste.
3. En Settings / Configuración > Variables and Secrets (Variables y secretos), crea estos secretos para Production:
   ADMIN_PASSWORD = una contraseña nueva y segura que tú elijas.
   SESSION_SECRET = una cadena aleatoria larga, por ejemplo 40 caracteres o más.
   No compartas esos valores conmigo ni los pongas en archivos públicos.
4. Guarda los cambios.

SUBIR A GITHUB
1. Descarga y descomprime este ZIP.
2. Crea un repositorio nuevo en GitHub.
3. Sube TODOS los archivos y carpetas manteniendo exactamente la estructura.
4. En Cloudflare Pages, crea un proyecto conectado a ese repositorio.
5. Framework preset: None / Ninguno.
   Build command: dejar vacío.
   Build output directory: /
6. Despliega el proyecto.

SI VAS A USAR EL PROYECTO CLOUDFLARE ACTUAL
No borres el proyecto actual todavía. Primero crea el repositorio nuevo y conecta el nuevo proyecto (o cambia el repositorio solo cuando tengas copia de seguridad).
Después configura la vinculación D1 llamada exactamente DB y los dos secretos indicados.

RUTAS
- Página pública: /
- Panel: /admin.html
- API: /api/pronosticos

PRUEBA
1. Abre /api/pronosticos. Debe mostrar JSON con "ok":true y "pronosticos".
2. Abre /admin.html, entra con la contraseña que configuraste y publica una prueba.
3. Vuelve a la página pública y actualiza.

NOTAS
- Los pronósticos VIP se etiquetan como VIP en la página pública, pero esta plantilla no bloquea su visualización por membresía; el valor vip es una etiqueta. Para un área VIP con acceso real de miembros y pagos se debe implementar autenticación individual y control de acceso antes de publicar datos privados.
- La tabla se crea automáticamente al primer acceso a la API.
- No borres la base de datos D1 que ya contiene datos. Si ya hay datos, la API usa la tabla pronosticos existente.
