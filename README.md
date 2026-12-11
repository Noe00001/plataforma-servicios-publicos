# Plataforma de Servicios Públicos con Microservicios

Plataforma web distribuida para la gestión integral de suscriptores, servicios públicos contratados (`Acueducto`, `Energía`, `Gas`), registro de consumos enriquecido con datos climáticos históricos (**Open-Meteo**), facturación regulatoria calculada en servidor, gestión de **PQRS** y emisión de **reportes PDF** en *streaming* (`pdfkit`) con análisis y borradores generados por **Inteligencia Artificial (Google Gemini)**.

---

## 1. Arquitectura del Sistema

El sistema está dividido en **4 componentes desplegables de forma independiente**, organizados en **5 ramas huérfanas** dentro de un mismo repositorio Git (sin mezclar archivos entre ramas):

```mermaid
flowchart LR
  U["Funcionario (Navegador)"] --> FE["frontend-react (Vercel)"]
  FE -->|"HTTPS + OAuth / Bearer JWT"| AUTH["srv-autenticacion :3001 (Render)"]
  FE -->|"HTTPS + Bearer JWT"| SRV["srv-servicios :3000 (Render)"]
  FE -->|"HTTPS + Bearer JWT"| REP["srv-reportes :3002 (Render)"]

  AUTH -->|"Google OAuth 2.0 (Authorization Code)"| G["Google Identity"]
  AUTH -->|"SSL + Pooler Session"| DB1[("Supabase PostgreSQL\nEsquema: authentication")]

  SRV -->|"SSL + Pooler Session"| DB2[("Supabase PostgreSQL\nEsquema: servicios_publicos")]
  SRV -->|"Adapter + Circuit Breaker"| METEO["Open-Meteo REST API\n(Geocoding + Archive)"]

  REP -->|"HTTPS + Reenvío Bearer JWT"| SRV
  REP -->|"GeminiAdapter"| IA["Google Gemini API"]
```

### Componentes, Ramas y Despliegue

| Componente | Rama Git (huérfana) | Plataforma | Puerto local | URL Pública (actualizar al desplegar) |
|---|---|---|---|---|
| Documentación, SQL y Postman | `main` | GitHub | — | `https://github.com/Noe00001/plataforma-servicios-publicos` |
| Microservicio de Autenticación | `srv-autenticacion` | Render | `3001` | `https://plataforma-servicios-publicos-1.onrender.com` |
| Microservicio de Servicios Públicos | `srv-servicios` | Render | `3000` | `https://plataforma-servicios-publicos.onrender.com` |
| Microservicio de Reportes e IA | `srv-reportes` | Render | `3002` | `https://plataforma-servicios-publicos-2.onrender.com` |
| Portal Web SPA (React + Vite) | `frontend-react` | Vercel | `5173` | `https://plataforma-servicios-publicos.vercel.app` |

---

## 2. Decisiones Técnicas y de Diseño

1. **Relación Cuenta ↔ Cliente**: Cada cuenta autenticada con Google representa a un **funcionario autorizado** de la empresa de servicios públicos, por lo que una cuenta puede gestionar múltiples clientes. No existen roles diferenciados (toda cuenta válida accede a las operaciones) y en `servicios_publicos.cliente.creado_por` se registra el `id` de la cuenta únicamente con fines de **auditoría**, sin llaves foráneas entre esquemas para preservar el desacoplamiento entre microservicios.
2. **Aislamiento de Datos**:
   - `srv-autenticacion` accede exclusivamente al esquema `authentication` (`cuenta`, `oauth_state`, `codigo_un_uso`).
   - `srv-servicios` accede exclusivamente al esquema `servicios_publicos` (`cliente`, `servicio_contratado`, `consumo`, `factura`, `pqrs`, `tarifa`).
   - `srv-reportes` **no posee conexión a base de datos** (`DATABASE_URL` no existe en ese servicio); consulta a `srv-servicios` por HTTPS reenviando el encabezado `Authorization: Bearer <token>`.
   - Ningún objeto se crea en el esquema `public`, y se revocan permisos sobre ambos esquemas a los roles `anon` y `authenticated` de Supabase.
3. **OAuth 2.0 Seguro sin JWT en URL**:
   - Implementación propia del flujo *Authorization Code* con `fetch`.
   - El parámetro anti-CSRF `state` y el `codigo_un_uso` (vigencia máxima de **5 minutos**) se persisten en PostgreSQL para soportar reinicios o múltiples instancias en Render.
   - El callback redirige al frontend únicamente con `?codigo=XXXX`; React lo intercambia mediante `POST /api/auth/oauth/token` para recibir el JWT HS256.
4. **Sistema de Módulos y Driver**: **ES Modules** (`"type": "module"`, Node.js `>= 20.12`) en todos los componentes y driver **`postgres`** con SSL requerido (`ssl: 'require'`) conectado al *Session Pooler* (puerto `5432`) de Supabase.
5. **Generación de PDF (`pdfkit`)**: Se utiliza el paquete **`pdfkit`** en las `dependencies` de `srv-reportes`, generando los documentos directamente en *stream* (`doc.pipe(res)`) sin escribir archivos temporales en disco, con fuentes TrueType embebidas (`SansRegular.ttf` y `SansBold.ttf`) para soportar tildes, eñes y símbolos (`m³`, `°C`), salto de página dinámico y numeración `"Página X de Y"` mediante `bufferPages: true`.
   - Además, `ReporteFacade` obtiene todos los datos HTTP y los textos de IA **antes** de emitir los encabezados PDF, garantizando que cualquier caída de `srv-servicios` responda `502`/`503` en JSON puro y nunca un PDF truncado.

---

## 3. Patrones de Diseño Implementados

| Patrón | Microservicio y Archivo | Problema que Resuelve | Justificación en el Flujo Real |
|---|---|---|---|
| **Singleton** | `srv-autenticacion` y `srv-servicios` · `src/config/db.js` | Crear un pool de conexiones por petición agota el límite del *Session Pooler* gratuito de Supabase. | Garantiza una única instancia compartida de `postgres()` durante todo el ciclo de vida del proceso. |
| **Repository** | `srv-autenticacion` y `srv-servicios` · `src/repositories/*Repository.js` | Consultas SQL mezcladas con reglas de negocio o controladores HTTP. | Aísla todo el SQL parametrizado detrás de métodos de dominio (`buscarActivoPorId`, `crear`, `consumir`, etc.). |
| **Strategy** | `srv-servicios` · `src/services/tarifas/*.js` | Cada servicio público (`Acueducto`, `Energía`, `Gas`) liquida escalones y recargos distintos; usar `if/else` acopla y dificulta cambios regulatorios. | `AcueductoStrategy` (>20 m³ +25%), `EnergiaStrategy` (>173 kWh +20%) y `GasStrategy` (plana) calculan el total en servidor ignorando valores del cliente. |
| **Adapter** | `srv-servicios` · `src/adapters/ClimaAdapter.js`<br>`srv-reportes` · `src/adapters/GeminiAdapter.js` | Los formatos JSON crudos de Open-Meteo (`daily.temperature_2m_mean[]`) y Google Gemini (`candidates[0].content.parts`) acoplan el dominio al proveedor. | Traduce respuestas externas a contratos internos simples; cambiar de proveedor meteorológico o de IA solo modifica el adaptador. |
| **Circuit Breaker** | `srv-servicios` · `src/utils/CircuitBreaker.js` | Si Open-Meteo cae o tarda, cada registro de consumo quedaría bloqueado esperando *timeouts*. | Tras `CB_FAILURE_THRESHOLD` fallos pasa de `CERRADO` a `ABIERTO` (y luego `SEMIABIERTO`), fallando en milisegundos y registrando el consumo con clima `null`. |
| **Decorator** | `srv-servicios` · `src/utils/conReintentos.js` | Fallos de red efímeros hacia Open-Meteo provocarían pérdida innecesaria del dato climático. | Envuelve la función de consulta HTTP añadiendo reintentos controlados antes de que el *Circuit Breaker* contabilice una falla definitiva. |
| **Facade** | `srv-reportes` · `src/services/ReporteFacade.js` | El controlador tendría que coordinar llamadas HTTP a `srv-servicios`, prompts de Gemini, manejo de respaldos y *streams* de `pdfkit`. | Expone métodos simples (`prepararReporteFactura`, `prepararReporteConsumos`, `prepararReportePqrs`) que ocultan la orquestación completa. |
| **Factory Method** | `srv-reportes` · `src/pdf/GeneradorReporteFactory.js` | Instanciar manualmente cada clase generadora de PDF según el endpoint. | Centraliza la creación de `GeneradorFacturaPdf`, `GeneradorConsumosPdf` y `GeneradorPqrsPdf`; añadir un nuevo reporte equivale a registrar una nueva subclase. |

---

## 4. Variables de Entorno (sin valores sensibles)

### 4.1 `srv-autenticacion`
```env
PORT=3001
DATABASE_URL=postgresql://postgres.<ref>:<password>@aws-0-<region>.pooler.supabase.com:5432/postgres?sslmode=require
GOOGLE_CLIENT_ID=
GOOGLE_CLIENT_SECRET=
GOOGLE_REDIRECT_URI=https://<srv-autenticacion>.onrender.com/api/auth/google/callback
APP_REDIRECT_URL=https://<frontend>.vercel.app/auth/callback
JWT_SECRET=
JWT_EXPIRES_IN=2h
CORS_ORIGIN=https://<frontend>.vercel.app
```

### 4.2 `srv-servicios`
```env
PORT=3000
DATABASE_URL=postgresql://postgres.<ref>:<password>@aws-0-<region>.pooler.supabase.com:5432/postgres?sslmode=require
JWT_SECRET=
CORS_ORIGIN=https://<frontend>.vercel.app
WEATHER_API_BASE_URL=https://archive-api.open-meteo.com/v1/archive
GEOCODING_API_BASE_URL=https://geocoding-api.open-meteo.com/v1/search
EXTERNAL_API_TIMEOUT_MS=4000
CB_FAILURE_THRESHOLD=3
CB_RESET_TIMEOUT_MS=60000
```

### 4.3 `srv-reportes` (sin conexión a BD)
```env
PORT=3002
JWT_SECRET=
CORS_ORIGIN=https://<frontend>.vercel.app
SERVICIOS_API_URL=https://<srv-servicios>.onrender.com
SERVICIOS_TIMEOUT_MS=60000
AI_API_URL=https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent
AI_API_KEY=
AI_TIMEOUT_MS=20000
```

### 4.4 `frontend-react`
```env
VITE_AUTH_API_URL=https://<srv-autenticacion>.onrender.com
VITE_SERVICIOS_API_URL=https://<srv-servicios>.onrender.com
VITE_REPORTES_API_URL=https://<srv-reportes>.onrender.com
```

---

## 5. Catálogo de Endpoints y Códigos HTTP

### `srv-autenticacion`
| Método | Ruta | Auth | Respuestas | Descripción |
|---|---|---|---|---|
| `GET` | `/` | No | `200` | Verificación de estado activo del microservicio. |
| `GET` | `/api/auth/google` | No | `302` | Genera `state` en BD y redirige a Google OAuth 2.0. |
| `GET` | `/api/auth/google/callback` | No | `302`, `400`, `401`, `502` | Valida `state`, obtiene usuario de Google, hace *upsert* por correo y redirige con código de un solo uso (o `?error=cancelado`). |
| `POST` | `/api/auth/oauth/token` | No | `200`, `400`, `401` | Canjea en transacción el código de un solo uso por un JWT HS256. |
| `GET` | `/api/auth/oauth/resultado` | No | `200` | Muestra en JSON el código recibido para pruebas directas desde Postman. |
| `GET` | `/api/auth/perfil` | JWT | `200`, `401` | Devuelve `{ id, correo, nombre, foto_url }` sin exponer `google_sub`. |

### `srv-servicios`
| Método | Ruta | Auth | Respuestas | Descripción |
|---|---|---|---|---|
| `GET` | `/` | No | `200` | Verificación de estado activo. |
| `GET` | `/api/clientes` | JWT | `200`, `401` | Lista clientes activos (`estado = 1`). |
| `GET` | `/api/clientes/:id` | JWT | `200`, `400`, `401`, `404` | Obtiene detalle del cliente activo junto con sus servicios. |
| `POST` | `/api/clientes` | JWT | `201`, `400`, `401`, `409` | Crea cliente y geocodifica su ciudad vía Open-Meteo si no trae coordenadas. |
| `PUT` | `/api/clientes/:id` | JWT | `200`, `400`, `401`, `404`, `409` | Actualiza datos del cliente activo. |
| `DELETE` | `/api/clientes/:id` | JWT | `200`, `400`, `401`, `404` | Realiza borrado lógico (`estado = 0`). |
| `GET` | `/api/servicios` | JWT | `200`, `401` | Lista todos los servicios contratados de clientes activos. |
| `GET` | `/api/servicios/cliente/:clienteId` | JWT | `200`, `400`, `401`, `404` | Lista servicios contratados de un cliente. |
| `POST` | `/api/servicios` | JWT | `201`, `400`, `401`, `409` | Crea servicio (`Acueducto`, `Energía`, `Gas`); `409` si ya existe activo del mismo tipo. |
| `PUT` | `/api/servicios/:id` | JWT | `200`, `400`, `401`, `404`, `409` | Actualiza medidor o estado activo validando unicidad por tipo. |
| `DELETE` | `/api/servicios/:id` | JWT | `200`, `400`, `401`, `404`, `409` | Elimina servicio; `409` si posee consumos/facturas. |
| `GET` | `/api/consumos/servicio/:servicioId` | JWT | `200`, `400`, `401`, `404` | Lista consumos de un medidor. |
| `GET` | `/api/consumos/cliente/:clienteId` | JWT | `200`, `400`, `401`, `404` | Historial consolidado de consumos y clima de un cliente. |
| `POST` | `/api/consumos` | JWT | `201`, `400`, `401`, `409` | Registra lectura (`> 0`, fecha no futura) y consulta clima histórico en Open-Meteo (resiliente ante fallos). |
| `PUT` | `/api/consumos/:id` | JWT | `200`, `400`, `401`, `404`, `409` | Edita lectura aún no facturada. |
| `DELETE` | `/api/consumos/:id` | JWT | `200`, `400`, `401`, `404`, `409` | Elimina lectura; `409` si ya tiene factura. |
| `GET` | `/api/facturas` | JWT | `200`, `401` | Lista facturas emitidas. |
| `GET` | `/api/facturas/cliente/:clienteId` | JWT | `200`, `400`, `401`, `404` | Lista facturas de un cliente. |
| `GET` | `/api/facturas/:id/detalle` | JWT | `200`, `400`, `401`, `404` | Devuelve factura + consumo + servicio + cliente en un solo JSON. |
| `POST` | `/api/facturas` | JWT | `201`, `400`, `401`, `409` | Liquida factura en servidor (`Strategy`) a partir de `{ consumoId }`. |
| `PUT` | `/api/facturas/:id/pagar` | JWT | `200`, `400`, `401`, `404`, `409` | Registra pago; `409` si ya estaba pagada. |
| `GET` | `/api/pqrs` | JWT | `200`, `400`, `401` | Lista PQRS radicadas (filtro opcional `?clienteId=`). |
| `GET` | `/api/pqrs/:id` | JWT | `200`, `400`, `401`, `404` | Obtiene detalle de una PQRS. |
| `POST` | `/api/pqrs` | JWT | `201`, `400`, `401` | Radica PQRS (nace siempre en estado `abierta`). |
| `PUT` | `/api/pqrs/:id/responder` | JWT | `200`, `400`, `401`, `404`, `409` | Registra respuesta no vacía y cambia estado a `respondida`. |

### `srv-reportes`
| Método | Ruta | Auth | Respuestas | Descripción |
|---|---|---|---|---|
| `GET` | `/` | No | `200` | Verificación de estado activo. |
| `GET` | `/api/reportes/factura/:facturaId` | JWT | `200` (PDF), `400`, `401`, `404`, `502`, `503` | Descarga factura PDF con liquidación y contexto climático. |
| `GET` | `/api/reportes/consumos/:clienteId` | JWT | `200` (PDF), `400`, `401`, `404`, `502`, `503` | Descarga historial PDF de consumos + análisis climático y recomendación IA. |
| `GET` | `/api/reportes/pqrs` | JWT | `200` (PDF), `401`, `502`, `503` | Descarga consolidado PDF de PQRS con borradores IA para casos abiertos. |

---

## 6. Configuración de Proveedores Externos

1. **Supabase (PostgreSQL)**:
   - Crear proyecto en Supabase y abrir el **SQL Editor**.
   - Ejecutar en orden: `parametrization/01_authentication.sql`, `parametrization/02_servicios_publicos.sql` y `parametrization/03_datos_ejemplo.sql`.
   - Desde **Connect → Session Pooler (puerto 5432, IPv4 compatible)** copiar la cadena `DATABASE_URL` agregando `?sslmode=require`.
2. **Google Cloud Console (OAuth 2.0)**:
   - Configurar *Pantalla de consentimiento OAuth* como **Externo** (modo Prueba) y agregar como *Usuarios de prueba* tu correo personal y la cuenta de prueba para el instructor.
   - Crear credencial **ID de cliente de OAuth 2.0 (Aplicación web)** y registrar en *URI de redireccionamiento autorizados*:
     - Producción: `https://<srv-autenticacion>.onrender.com/api/auth/google/callback`
     - Local: `http://localhost:3001/api/auth/google/callback`
3. **Open-Meteo**:
   - No requiere llave ni registro. Se consumen los endpoints públicos `/v1/search` (geocodificación por ciudad en Colombia) y `/v1/archive` (`temperature_2m_mean`, `precipitation_sum` diarios en zona `America/Bogota`).
4. **Google AI Studio (Gemini)**:
   - Generar una API Key gratuita en Google AI Studio y asignarla exclusivamente a `AI_API_KEY` en `srv-reportes`.

---

## 7. Instalación Local con `git worktree` y Despliegue

### Ejecución local simultánea
```bash
# Clonar la rama principal y montar cada rama huérfana en carpetas hermanas
git clone <URL_REPOSITORIO> main
cd main
git worktree add ../srv-autenticacion srv-autenticacion
git worktree add ../srv-servicios srv-servicios
git worktree add ../srv-reportes srv-reportes
git worktree add ../frontend-react frontend-react
```
En cada una de las 4 carpetas:
1. Copiar `.env.example` a `.env` y completar los valores (`JWT_SECRET` idéntico en los 3 microservicios).
2. Ejecutar `npm install`.
3. Iniciar con `npm start` (en los 3 microservicios) y `npm run dev` (en `frontend-react`).

### Despliegue en la Nube
- **GitHub**: Subir las 5 ramas sin fusionarlas nunca entre sí:
  ```bash
  git push -u origin main srv-autenticacion srv-servicios srv-reportes frontend-react
  ```
- **Render (3 Web Services)**: Crear un *Web Service* por cada microservicio seleccionando su rama correspondiente (`srv-autenticacion`, `srv-servicios`, `srv-reportes`), *Build Command* `npm install`, *Start Command* `npm start`, y cargar sus variables de entorno.
- **Vercel (1 Proyecto Frontend)**: Importar el repositorio seleccionando la rama `frontend-react` (*Framework Preset*: Vite), configurar `VITE_AUTH_API_URL`, `VITE_SERVICIOS_API_URL` y `VITE_REPORTES_API_URL`, y desplegar (`vercel.json` ya incluye el *rewrite* SPA para `/auth/callback`).
