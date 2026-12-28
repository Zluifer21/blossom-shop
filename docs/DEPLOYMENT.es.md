# Cómo está desplegada la demo

[Read in English](DEPLOYMENT.md)

## Acceso

| Qué | Dónde |
| --- | --- |
| Aplicación web | https://blossom-shop-phi.vercel.app |
| Documentación de la API (Swagger UI) | https://blossom-shop-api.onrender.com/swagger-ui.html |
| Estado de la API | https://blossom-shop-api.onrender.com/actuator/health |
| Código fuente | https://github.com/Zluifer21/blossom-shop |

Usuario de demostración: `user@shop.dev` / `User1234!`. También puedes registrar tu propia cuenta. La contraseña de administrador no se publica; se comparte en privado.

**Primera visita:** la API y la base de datos gratuitas se suspenden cuando no se usan, así que la primera petición puede tardar un minuto o más. La web muestra un aviso y espera.

## Arquitectura

```mermaid
flowchart LR
    U[Navegador] -->|archivos estáticos| V[Vercel<br/>aplicación React]
    U -->|/api: JSON + JWT + cookie| V
    V -->|reenvía /api| R[Render<br/>Spring Boot en Docker]
    R -->|JDBC sobre TLS| N[(Neon<br/>PostgreSQL)]
    R -->|subida firmada| C[Cloudinary<br/>fotos de productos]
    U -->|fotos| C
    G[GitHub] -->|push a main| V
    G -->|despliegue manual| R
    G -->|push| A[GitHub Actions<br/>pruebas]
```

| Servicio | Función | Plan | Despliegue |
| --- | --- | --- | --- |
| Neon | Base de datos PostgreSQL | Gratis, Ohio | La API aplica el esquema (Flyway) |
| Render | API (`backend/`, Docker) | Gratis, Ohio | Manual |
| Vercel | Aplicación web (`frontend/`) | Gratis | Automático en cada push a `main` |
| Cloudinary | Fotos subidas de productos | Gratis | No se despliega |
| GitHub Actions | Pruebas, lint y compilación | Gratis | En cada push y pull request |

La base de datos y la API están en la misma región para que las consultas sean rápidas.

## Montarlo desde cero

El orden importa: cada paso necesita un dato del anterior.

### 1. Base de datos: Neon

1. Crea un proyecto en la misma región que usará la API.
2. De los datos de conexión, toma el host, la base, el usuario y la contraseña.
3. La API los necesita como dirección JDBC, con usuario y contraseña aparte:
   `DB_URL=jdbc:postgresql://<host>/<base>?sslmode=require`

No hay que ejecutar SQL a mano. Al arrancar, Flyway aplica las migraciones de `backend/src/main/resources/db/migration`: esquema, catálogo de demostración y cambios posteriores. Hibernate solo valida que las entidades coincidan.

### 2. Almacenamiento de fotos: Cloudinary

Crea una cuenta y, en **Settings → API Keys**, toma el cloud name, la API key y el API secret. Se unen en un solo valor:

`cloudinary://<api_key>:<api_secret>@<cloud_name>`

Las fotos se guardan como `blossom-shop/products/<id>`, así que volver a subir reemplaza la anterior. En la base de datos solo queda la dirección. Al arrancar, la API copia desde Unsplash una foto de ejemplo para cada producto de demostración que no tenga, así que una foto quitada vuelve tras un reinicio; `DEMO_PHOTOS=false` lo desactiva.

### 3. API: Render

1. **New → Web Service**, desde el repositorio Git.
2. Directorio raíz `backend`, entorno **Docker**, misma región que la base de datos.
3. Añade las variables de entorno:

| Variable | Valor |
| --- | --- |
| `DB_URL` | La dirección JDBC del paso 1 |
| `DB_USERNAME`, `DB_PASSWORD` | De Neon (secretos) |
| `JWT_SECRET` | `openssl rand -base64 32` (secreto). Debe ser Base64 de al menos 32 bytes |
| `CLOUDINARY_URL` | Del paso 2 (secreto). El valor empieza por `cloudinary://` |
| `CORS_ALLOWED_ORIGINS` | La dirección de la web del paso 4, sin barra final |
| `JWT_EXPIRATION`, `REFRESH_EXPIRATION` | Opcionales. Por defecto, token de acceso `PT15M` y sesión `P7D` |
| `SEED_USERS` | `true` crea las cuentas de demostración |
| `SEED_ADMIN_PASSWORD` | Una contraseña generada (secreto) |
| `JAVA_TOOL_OPTIONS` | `-XX:MaxRAMPercentage=75`, para aprovechar la memoria de la instancia pequeña |

`backend/Dockerfile` construye la imagen en dos etapas: Maven compila el jar y luego solo el jar se copia a un entorno Java 21 que se ejecuta con un usuario sin privilegios. El puerto se lee de `PORT`.

El servicio se conectó como repositorio Git público, por lo que **no** se redespliega al hacer push: usa **Manual Deploy → Deploy latest commit**.

### 4. Aplicación web: Vercel

1. Importa el repositorio y define `frontend` como directorio raíz (detecta Vite).
2. Pon la dirección de la API en la regla `/api` de `frontend/vercel.json`. El navegador solo habla con el dominio de la web, así que la cookie de sesión es propia. `vercel.json` además compila con `VITE_API_URL` vacía, así que en Vercel no hace falta ninguna variable.
3. Despliega, pon la dirección resultante en `CORS_ALLOWED_ORIGINS` en Render y vuelve a desplegar la API.

Además de `/api`, `frontend/vercel.json` envía todas las rutas, salvo `/assets/`, a `index.html`: así recargar `/cart` funciona y un archivo antiguo que ya no existe devuelve 404.

## Publicar un cambio

1. Ejecuta las comprobaciones: `./mvnw verify` en `backend/`, y `npm run lint && npm test && npm run build` en `frontend/`.
2. Haz push a `main`. Vercel publica la web; GitHub Actions ejecuta las pruebas.
3. Si cambió `backend/`, ejecuta **Manual Deploy** en Render. Las migraciones nuevas se aplican al arrancar.

GitHub Actions no bloquea los despliegues, así que revísalo antes de dar por buena una versión. Para volver atrás, usa **Rollback** en Render o promueve un despliegue anterior en Vercel. Volver atrás no deshace las migraciones de la base de datos.

## Problemas encontrados al desplegar

| Síntoma | Causa y solución |
| --- | --- |
| La API no arranca: clave JWT demasiado corta | Una cadena hexadecimal generada queda corta al leerse como Base64. Usa `openssl rand -base64 32` |
| La API no arranca: `Illegal character in scheme name` | `CLOUDINARY_URL` tenía el nombre de la variable pegado dentro del valor. Deja solo `cloudinary://…` |
| "We couldn't reach the server" al primer uso | Los servicios gratuitos estaban dormidos. La web ahora espera y reintenta lo que es seguro repetir |
| "Failed to fetch dynamically imported module" | Una pestaña abierta durante un despliegue pidió archivos antiguos. La app ahora se recarga sola una vez |

Si un despliegue falla en Render, la versión anterior sigue funcionando.
