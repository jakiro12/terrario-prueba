# Terratio — Monitoreo agrícola de plagas

PWA offline-first para registrar monitoreos de plagas en lotes agrícolas de soja y maíz. Permite identificar lotes mediante geolocalización, registrar observaciones y fotografías, y sincronizar los datos con una API cuando vuelve a estar disponible la conexión.

## Tecnologías

### Frontend
- Next.js 16
- React 19
- TypeScript
- Dexie / IndexedDB
- Leaflet y React Leaflet
- Turf.js
- Progressive Web App (PWA) con Service Worker

### Backend
- NestJS 12
- TypeScript
- Prisma ORM 8
- PostgreSQL 17
- Docker Compose
- Multer para recepción de fotografías

### Acceso remoto para pruebas
- ngrok para exponer la aplicación mediante HTTPS.
- Next.js Rewrites como proxy entre el frontend y el backend.

## Arquitectura

El sistema prioriza el almacenamiento local para permitir su utilización en zonas sin conexión.

- El frontend obtiene los lotes desde la API y conserva sus datos localmente.
- Los monitoreos se crean y almacenan en IndexedDB.
- Las fotografías se guardan localmente como `Blob`.
- Los registros pendientes se sincronizan cuando vuelve la conexión.
- Las fotografías se envían por separado, después de sincronizar el monitoreo.
- El backend utiliza identificadores UUID para evitar registros duplicados.
- Next.js utiliza un proxy `/api` para reenviar las peticiones al backend.

La base local permite continuar trabajando aunque se cierre la aplicación o el navegador.

## Requisitos

- Node.js
- pnpm
- Docker Desktop
- Docker Compose

Para realizar pruebas desde dispositivos móviles:
- Cuenta gratuita de ngrok.
- ngrok instalado y autenticado.

## Configuración local

### 1. Instalar dependencias

Desde la raíz del proyecto:

```bash
pnpm install
```

### 2. Configurar PostgreSQL

El proyecto utiliza Docker Compose para ejecutar PostgreSQL.

```bash
docker compose up -d postgres
```

Verificar el estado del contenedor:

```bash
docker compose ps
```

PostgreSQL queda disponible en `localhost:5432`.

Configuración local:

| Parámetro | Valor |
|---|---|
| Base de datos | `terratio` |
| Usuario | `terratio` |
| Contraseña | `terratio_dev` |
| Puerto | `5432` |

Los datos se almacenan en el volumen persistente `terratio_pgdata`.

### 3. Configurar variables de entorno

Crear `backend/.env`:

```env
DATABASE_URL=postgresql://terratio:terratio_dev@localhost:5432/terratio?schema=public
```

Crear `frontend/.env.local`:

```env
NEXT_PUBLIC_API_URL=/api
```

El prefijo `/api` permite que Next.js reenvíe las solicitudes al backend mediante la configuración de `rewrites` en `next.config.ts`.

El destino local del proxy es `http://localhost:3001`.

### 4. Preparar la base de datos

Desde la raíz del monorepo, ejecutar las migraciones:

```bash
pnpm --filter backend exec prisma db migrate
```

Cargar los lotes iniciales:

```bash
pnpm --filter backend exec tsx prisma/seed.ts
```

El seed carga los cinco lotes de prueba y sus geometrías.

### 5. Ejecutar el backend

Desde la raíz:

```bash
pnpm dev:backend
```

La API queda disponible localmente en:

`http://localhost:3001`

### 6. Ejecutar el frontend

En otra terminal:

```bash
pnpm dev:frontend
```

La aplicación queda disponible en:

`http://localhost:3000`

## Acceso remoto y pruebas desde dispositivos móviles

Para probar la PWA desde un teléfono Android o iOS sin desplegar la aplicación en un servidor externo, se utiliza ngrok.

ngrok expone el frontend mediante HTTPS. El backend permanece ejecutándose localmente y Next.js reenvía las solicitudes de API mediante el proxy `/api`.

La arquitectura queda de la siguiente manera:

```text
Dispositivo móvil
       |
       | HTTPS
       v
     ngrok
       |
       v
 Next.js (puerto 3000)
       |
       | /api/*
       v
 NestJS (puerto 3001)
       |
       v
 PostgreSQL (puerto 5432)
```

### 1. Instalar ngrok

Crear una cuenta gratuita en:

https://dashboard.ngrok.com/signup

Instalar ngrok en Windows y configurar el authtoken desde el panel de la cuenta:

https://dashboard.ngrok.com/get-started/your-authtoken

Comandos:

```powershell
ngrok config add-authtoken TU_TOKEN
```

Verificar la instalación:

```powershell
ngrok version
```

### 2. Iniciar los servicios

Mantener PostgreSQL activo:

```powershell
docker compose up -d postgres
```

Iniciar el backend:

```powershell
pnpm dev:backend
```

Compilar el frontend para utilizar la versión de producción:

```powershell
pnpm build:frontend
```

Iniciar Next.js:

```powershell
pnpm --filter frontend start
```

### 3. Crear el túnel HTTPS

En otra terminal:

```powershell
ngrok http 3000
```

ngrok genera una dirección HTTPS pública similar a:

`https://nombre-asignado.ngrok-free.dev`

Esta dirección permite acceder a la aplicación desde otros dispositivos.

No es necesario crear un segundo túnel para el backend, ya que Next.js reenvía las solicitudes `/api` hacia NestJS.

### 4. Instalar la PWA en el teléfono

1. Abrir la dirección HTTPS de ngrok desde Chrome en Android o Safari en iOS.
2. Comprobar que se carguen los lotes y el mapa.
3. Instalar la aplicación desde las opciones del navegador.
4. Probar la creación de monitoreos y la sincronización.

### Consideraciones para las pruebas remotas

- El frontend, el backend y PostgreSQL continúan ejecutándose en la computadora.
- La computadora debe permanecer encendida y conectada a Internet para permitir la sincronización.
- Si se cierra ngrok, se pierde temporalmente el acceso remoto.
- La dirección de un Quick Tunnel puede cambiar al crear uno nuevo.
- El backend no queda expuesto directamente a Internet: las solicitudes pasan por Next.js.
- El almacenamiento local del teléfono continúa funcionando aunque la computadora o el túnel no estén disponibles.
- Para sincronizar los registros será necesario recuperar la conexión con el backend.
- Las variables de entorno públicas de Next.js se incorporan durante la compilación. Si se modifican, es necesario reconstruir el frontend.

## Compilación

Desde la raíz del monorepo:

```bash
pnpm build:backend
pnpm build:frontend
```

## Monitoreos offline

Cada monitoreo tiene un identificador UUID y un estado local:

| Estado | Descripción |
|---|---|
| `draft` | Registro iniciado, todavía incompleto. |
| `pending` | Registro completo, pendiente de sincronización. |
| `synced` | Registro confirmado por el servidor. |

Los datos se conservan en IndexedDB mediante Dexie.

Si no hay conexión, el usuario puede continuar creando monitoreos. La aplicación no depende de que el backend esté disponible para guardar los registros localmente.

## Sincronización

La sincronización se realiza en dos etapas.

### 1. Sincronización de monitoreos

Los registros pendientes se envían a:

`POST /monitorings/sync`

El backend utiliza el UUID como identificador único. Si recibe un registro que ya existe, no lo vuelve a insertar.

Esto permite reintentar solicitudes sin generar registros duplicados.

La API devuelve los identificadores aceptados para que el frontend pueda actualizar el estado local.

### 2. Sincronización de fotografías

Una vez confirmado el monitoreo, su fotografía se envía por separado:

`POST /monitorings/:id/photo`

Las imágenes se almacenan en:

`backend/uploads/monitorings/`

Sus metadatos quedan asociados al monitoreo en PostgreSQL.

Si falla la carga de una fotografía, el `Blob` permanece en IndexedDB para permitir otro intento. La copia local solamente se elimina después de confirmar la carga exitosa.

### Recuperación ante errores

- Si el backend no está disponible, los registros permanecen pendientes.
- Si falla una solicitud, se conserva el error para mostrarlo en la interfaz.
- Los reintentos no generan registros duplicados.
- Las fotografías pendientes se conservan hasta completar su carga.
- La sincronización puede iniciarse manualmente o al recuperar la conexión.

## Geolocalización y asignación de lotes

Los lotes se obtienen desde la API y sus geometrías se representan mediante polígonos GeoJSON.

El sistema utiliza Turf.js para determinar la relación entre la ubicación GPS y los polígonos.

La precisión GPS se considera como un radio de incertidumbre alrededor del punto recibido.

Se contemplan tres resultados:

- **Dentro de un lote:** el área de incertidumbre queda completamente contenida en un único lote.
- **Ubicación ambigua:** el área de incertidumbre intersecta más de un lote o cruza el límite de uno.
- **Fuera de los lotes:** el área de incertidumbre no intersecta ningún lote.

El usuario puede seleccionar manualmente el lote cuando sea necesario.

Las coordenadas GeoJSON utilizan el orden estándar `[longitud, latitud]` y el sistema de referencia WGS84.

Las geometrías originales se conservan. Las normalizaciones necesarias para los cálculos se realizan sobre copias temporales.

## Simulador GPS

La aplicación incluye un simulador para probar escenarios sin depender de la ubicación física del dispositivo.

Permite utilizar ubicaciones predefinidas y modificar manualmente:

- Latitud.
- Longitud.
- Precisión GPS.

También permite trasladar temporalmente los cinco lotes a una zona cercana a la ubicación GPS real para facilitar las demostraciones. Esta simulación puede revertirse y no modifica las geometrías originales almacenadas en el backend.

### Escenarios de prueba

| Escenario | Latitud | Longitud | Precisión | Resultado esperado |
|---|---:|---:|---:|---|
| Centro de La Loma 1 | -27.2064 | -61.1850 | 10 m | La Loma 1 |
| Límite La Loma 1 / 2 | -27.2064 | -61.1799 | 30 m | Ambigua |
| Centro de Callejón | -27.2060 | -61.1700 | 10 m | Callejón |
| Callejón con baja precisión | -27.2060 | -61.1700 | 100 m | Ambigua |
| Camino | -27.2104 | -61.1750 | 10 m | Fuera de los lotes |

## PWA y funcionamiento sin conexión

La aplicación incluye:

- Web App Manifest.
- Iconos para instalación.
- Service Worker.
- Caché de recursos estáticos.
- Estrategia de caché para navegación.
- Página alternativa para navegación sin conexión.
- Persistencia local de monitoreos y fotografías.

Los datos de IndexedDB permanecen disponibles aunque se cierre la pestaña o se reinicie la aplicación.

### Limitaciones en iOS

El comportamiento de las PWA en iOS depende de la versión de Safari y del sistema operativo.

- La instalación se realiza desde Safari mediante «Añadir a pantalla de inicio».
- Algunas funciones del navegador pueden comportarse de manera diferente en modo standalone.
- La geolocalización requiere permisos del usuario.
- El almacenamiento del navegador puede estar sujeto a políticas de administración de espacio.
- La sincronización en segundo plano no debe considerarse garantizada cuando la aplicación está cerrada.

Por estos motivos, la aplicación conserva los datos localmente y permite iniciar la sincronización cuando vuelve a estar abierta y dispone de conexión.

Para probar la instalación desde un dispositivo móvil se necesita servir la aplicación mediante HTTPS.

### Limitaciones de mapas offline

Los polígonos de los lotes y la información almacenada localmente permanecen disponibles sin conexión.

Sin embargo, los mosaicos cartográficos de OpenStreetMap son recursos externos y no están precargados por el Service Worker. Por lo tanto, el mapa base puede no visualizarse cuando no hay conexión a Internet.

## Decisiones técnicas y trade-offs

- **IndexedDB como almacenamiento principal del frontend:** permite registrar datos estructurados y fotografías sin conexión.
- **Sincronización en dos etapas:** evita depender de la carga de fotografías para confirmar un monitoreo.
- **UUID e inserción idempotente:** permiten realizar reintentos seguros.
- **Precisión GPS como radio:** evita asignar automáticamente un lote cuando la ubicación no es suficientemente confiable.
- **Docker Compose para PostgreSQL:** simplifica la configuración local y mantiene los datos en un volumen persistente.
- **Almacenamiento de fotografías en el backend:** los archivos se guardan en disco y PostgreSQL conserva sus metadatos.
- **Next.js Rewrites:** permiten centralizar las solicitudes al backend bajo el mismo origen del frontend y simplifican el acceso remoto mediante un único túnel HTTPS.

## Mejoras futuras

- Autenticación y gestión de usuarios.
- Almacenamiento de fotografías en un servicio de objetos.
- Sincronización en segundo plano cuando la plataforma lo permita.
- Historial y estadísticas de monitoreos.
- Optimización de mapas y recursos para uso completamente offline.
- Planificación de recorridos y orden de inspección de lotes.
- Pruebas automatizadas de integración y geolocalización.

## Estructura del proyecto

```text
terratio/
├── backend/
│   ├── prisma/
│   ├── migrations/
│   ├── src/
│   ├── uploads/
│   └── .env
├── frontend/
│   ├── public/
│   ├── src/
│   │   ├── app/
│   │   ├── components/
│   │   ├── database/
│   │   ├── service/
│   │   └── types/
│   └── .env.local
├── compose.yml
├── package.json
└── pnpm-workspace.yaml
```
