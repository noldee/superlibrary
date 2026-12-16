# SuperLibrary

Cliente de Angular 22 con componentes Zard, Tailwind y Lucide. Necesita la versión de [library-books](https://github.com/noldee/library-books) con `GET /api/v1/me`, préstamos con vencimiento y mensajes del administrador.

## Desarrollo

1. Usa Node 24.15 o posterior de la rama 24 y pnpm 12.15.0.
2. En el backend configura PostgreSQL de desarrollo, JWT, `FRONTEND_URL=http://localhost:4200`, `RESEND_API_KEY` y `RESEND_FROM`. Arranca con `./mvnw -Dspring-boot.run.profiles=dev spring-boot:run`.
3. Ejecuta `pnpm install --frozen-lockfile` y `pnpm start`. Abre [localhost:4200/register](http://localhost:4200/register). El proxy local envía `/api/**` al puerto 8080.
4. Verifica el correo de Gmail desde el enlace e inicia sesión. La contraseña es exclusiva de SuperLibrary. El rol se consulta en el servidor. El primer administrador se configura siguiendo el README del backend.
5. Para desplegar, configura la URL HTTPS pública de Spring Boot en `src/environments/environment.production.ts` sin barra final ni `/api/v1`. Para usar cookies SameSite=Strict, usa dominios del mismo sitio y configura FRONTEND_URL en Spring Boot. Si prefieres usar el mismo origen, deja apiOrigin vacío y dirige `/api/**` al backend HTTPS antes de la regla de rutas de Angular. La configuración actual de Vercel solo cubre la aplicación estática. Mantén el mismo origen para las cookies. Nunca coloques claves en Angular.

## Catálogo y permisos

- `/user` permite buscar en Open Library con el filtro de acceso público y abrir la ficha para leer según disponibilidad. Los sitios externos controlan sus propios permisos.
- El catálogo abre con una selección de obras de Open Library incluida en `src/app/selection.ts` y la actualiza con la primera página del servidor. Si el proveedor tarda más de diez segundos o falla, puedes reintentar o continuar en Open Library. El respaldo solo filtra la primera página por título y autor. Las portadas y la lectura externa requieren conexión.
- La lectura dentro de SuperLibrary usa Gutendex. Autoriza en el servidor los identificadores de Gutenberg permitidos en tu jurisdicción mediante `GUTENBERG_ALLOWED_IDS`. Si no autorizas títulos, la vista de préstamos puede quedar vacía.
- Cada préstamo fechado empieza al solicitarlo y vence al final del día local elegido. Un préstamo vencido ocupa su cupo hasta que se devuelve, se cambia o se cancela. La renovación requiere aprobación. El servidor comprueba los permisos al descargar el texto. Un bloqueo no retira copias que el lector ya descargó.
- `/admin/dashboard` permite ver préstamos por lector, decidir solicitudes, cancelar un préstamo concreto y enviar mensajes al buzón con copia opcional por correo.
- `pnpm build` genera la aplicación y `pnpm test --watch=false` ejecuta las pruebas.

## Prueba manual

Con cuentas de desarrollo verificadas, solicita cinco títulos diferentes, comprueba el límite y devuelve uno. Solicita un cambio y una renovación. Desde otra sesión de administrador, responde a las solicitudes y envía un mensaje de prueba. Tras cancelar un préstamo verifica que se rechace su lectura y que los demás sigan disponibles. Usa un buzón de prueba para comprobar confirmaciones y recordatorios.

## Recuperar el acceso

Angular usa `proxy.json` en desarrollo. No necesita un archivo `.env`. La clave de Resend solo pertenece al servidor. Con Spring Boot en ejecución, abre http://localhost:4200/api/v1/health y comprueba que devuelva JSON con estado UP.

En http://localhost:4200/login puedes pedir un enlace de verificación aunque no recuerdes la contraseña. El registro de una cuenta existente conserva su contraseña. Para cambiarla usa **¿Olvidaste tu contraseña?**. Abre el último enlace de cada tipo. La verificación dura 24 horas y la recuperación 30 minutos.
