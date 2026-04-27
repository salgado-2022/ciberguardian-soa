# CiberGuardian — Verificador de Seguridad Digital para Ciudadanos Colombianos

CiberGuardian es una plataforma SOA (Service-Oriented Architecture) que permite a ciudadanos colombianos verificar la seguridad de URLs, archivos y códigos QR antes de abrirlos, integrándose con la API de VirusTotal. Los resultados se presentan en español, sin tecnicismos, con clasificación de riesgo (SEGURO / SOSPECHOSO / PELIGROSO).

## Arquitectura

El backend es un **monorepo** con 8 servicios independientes + 3 paquetes compartidos:

| Puerto | Servicio | Descripción |
|--------|----------|-------------|
| 8000 | API Gateway | Punto de entrada único. Valida JWT, rate limiting, enrutamiento |
| 3000 | Auth Service | Registro, login, refresh token, eliminación de cuenta (JWT RS256) |
| 3001 | URL Analysis Service | Análisis de URLs vía VirusTotal con Circuit Breaker y caché |
| 3002 | File Analysis Service | Análisis de archivos (PDF, DOCX, APK, EXE, ZIP, máx 32 MB) |
| 3003 | QR Scanner Service | Extracción de URL desde contenido QR y análisis |
| 3004 | Notifications Service | Suscripciones y alertas cuando una URL cambia de estado |
| 3005 | Reports Service | Reportes comunitarios y mapa de calor por ciudad colombiana |
| 3006 | Content Service | Artículos educativos sobre ciberseguridad |

Paquetes compartidos (`packages/`):
- `@ciberguardian/shared-types` — DTOs y tipos TypeScript compartidos
- `@ciberguardian/shared-utils` — Logger (pino), caché en memoria, hashing SHA-256, manejo de errores
- `@ciberguardian/domain` — Entidades de dominio e interfaces Repository

## Patrones implementados

- **API Gateway** — punto de entrada único con JWT, rate limiting y proxy a servicios
- **Circuit Breaker** (opossum) — protege la integración con VirusTotal; fallback a caché
- **Repository** (DDD) — toda persistencia detrás de interfaces; SQLite en desarrollo
- **Clean Architecture** — domain → application → infrastructure → interface

## Requisitos previos

- **Node.js 20+**
- **npm** (incluido con Node.js)

## Instalación

```bash
# 1. Clonar el repositorio
git clone https://github.com/ciberguardian-team/ciberguardian-soa.git
cd ciberguardian-soa

# 2. Instalar dependencias (workspaces npm)
npm install

# 3. Configurar variables de entorno
cp .env.example .env
# Editar .env si se desea (funciona con valores por defecto en modo mock)

# 4. Generar claves RSA para JWT (RS256)
npm run generate-keys
```

## Ejecución

```bash
# Levantar los 8 servicios simultáneamente
npm run dev
```

Esto arranca todos los servicios con `concurrently`. El API Gateway queda disponible en `http://localhost:8000`.

Para levantar un servicio individual:
```bash
npm run dev:gateway       # API Gateway (8000)
npm run dev:auth          # Auth Service (3000)
npm run dev:url-analysis  # URL Analysis (3001)
npm run dev:file-analysis # File Analysis (3002)
npm run dev:qr-scanner    # QR Scanner (3003)
npm run dev:notifications # Notifications (3004)
npm run dev:reports       # Reports (3005)
npm run dev:content       # Content (3006)
```

</text>
</invoke>

## Modo Mock (sin API key de VirusTotal)

Si `VIRUSTOTAL_API_KEY` está vacía en `.env`, el sistema opera en **modo mock** que simula los tres niveles de riesgo según patrones en la URL:

| Patrón en la URL | Resultado simulado |
|------------------|--------------------|
| Contiene `malware` | PELIGROSO |
| Contiene `suspicious` | SOSPECHOSO |
| Cualquier otra | SEGURO |

Esto permite probar todo el flujo sin consumir la cuota de VirusTotal (500 req/día).

## Pruebas

```bash
# Ejecutar tests de un servicio específico
npx jest --config apps/api-gateway/jest.config.js --runInBand
npx jest --config apps/auth-service/jest.config.js --runInBand
npx jest --config apps/url-analysis-service/jest.config.js --runInBand
npx jest --config apps/file-analysis-service/jest.config.js --runInBand
npx jest --config packages/shared-utils/jest.config.js
```

> Las pruebas del auth controller (integración) requieren que las claves RSA estén generadas (`npm run generate-keys`).

Framework: **Jest** + **ts-jest** + **supertest** para endpoints HTTP.

## Endpoints principales

Todos los endpoints pasan por el API Gateway (`http://localhost:8000`).

### Health check
```
GET /health
```

### Autenticación
```
POST /api/v1/auth/register   — Registro (email, password, name)
POST /api/v1/auth/login      — Login (retorna accessToken + refreshToken)
POST /api/v1/auth/refresh    — Renovar tokens
DELETE /api/v1/auth/me        — Eliminar cuenta (derecho al olvido)
```

### Análisis
```
POST /api/v1/analysis/url     — Analizar URL (requiere JWT)
POST /api/v1/analysis/qr      — Analizar contenido QR (requiere JWT)
POST /api/v1/analysis/file    — Analizar archivo (requiere JWT)
GET  /api/v1/analysis/history — Historial de análisis del usuario
```

### Reportes comunitarios
```
POST /api/v1/reports          — Crear reporte (requiere JWT)
GET  /api/v1/reports/heatmap  — Mapa de calor (público)
GET  /api/v1/reports/recent   — Reportes recientes (público)
```

### Notificaciones
```
POST /api/v1/notifications/subscribe      — Suscribirse a cambios
GET  /api/v1/notifications/subscriptions  — Ver suscripciones
GET  /api/v1/notifications/alerts         — Ver alertas pendientes
```

### Contenido educativo
```
GET /api/v1/content/articles              — Listar artículos (público)
GET /api/v1/content/articles/:id          — Artículo por ID (público)
```

> Para ejemplos completos con `curl`, ver [`docs/curl-commands.md`](docs/curl-commands.md).

## Estructura del proyecto

```
ciberguardian-soa/
├── apps/
│   ├── api-gateway/             # API Gateway (puerto 8000)
│   ├── auth-service/            # Autenticación (3000)
│   ├── url-analysis-service/    # Análisis de URLs (3001)
│   ├── file-analysis-service/   # Análisis de archivos (3002)
│   ├── qr-scanner-service/      # QR Scanner (3003)
│   ├── notifications-service/   # Notificaciones (3004)
│   ├── reports-service/         # Reportes comunitarios (3005)
│   └── content-service/         # Contenido educativo (3006)
├── packages/
│   ├── shared-types/            # DTOs y tipos compartidos
│   ├── shared-utils/            # Logger, caché, hashing, errores
│   └── domain/                  # Entidades e interfaces Repository
├── docs/
│   └── curl-commands.md         # Comandos curl para testing manual
├── keys/                        # Claves RSA (generadas, no versionadas)
├── data/                        # Bases SQLite locales (no versionadas)
├── .env.example                 # Plantilla de variables de entorno
├── generate-keys.ts             # Generador de claves RSA 2048-bit
├── tsconfig.base.json           # Configuración TypeScript base
└── package.json                 # Workspaces npm
```

Cada servicio sigue la estructura DDD por capas:
```
apps/<servicio>/src/
├── domain/          # Entidades, errores de dominio (sin dependencias externas)
├── application/     # Casos de uso, schemas de validación
├── infrastructure/  # Implementaciones: persistencia, clientes HTTP
├── interface/       # Controllers REST, middleware
├── config/          # Variables de entorno validadas con Zod
├── server.ts        # Construcción del servidor Express
└── index.ts         # Entry point
```

## Stack tecnológico

- **Runtime:** Node.js 20 LTS + TypeScript 6 (strict mode)
- **Framework HTTP:** Express.js 5
- **Validación:** Zod
- **Autenticación:** JWT RS256 (access: 1h, refresh: 7d)
- **Hash de contraseñas:** bcrypt (salt = 12)
- **Circuit Breaker:** opossum
- **Persistencia (dev):** SQLite (better-sqlite3) + caché en memoria
- **Persistencia (prod):** PostgreSQL 15+ con PostGIS + Redis 7+
- **Logger:** pino (JSON estructurado)
- **Testing:** Jest + ts-jest + supertest

## Variables de entorno

Ver [`.env.example`](.env.example) para la lista completa. Las principales:

| Variable | Descripción | Default |
|----------|-------------|---------|
| `VIRUSTOTAL_API_KEY` | API key de VirusTotal (vacía = modo mock) | _(vacía)_ |
| `JWT_PRIVATE_KEY_PATH` | Ruta a clave privada RSA | `./keys/private.pem` |
| `JWT_PUBLIC_KEY_PATH` | Ruta a clave pública RSA | `./keys/public.pem` |
| `API_GATEWAY_PORT` | Puerto del API Gateway | `8000` |
| `RATE_LIMIT_MAX` | Máximo análisis/hora por usuario | `20` |

## Equipo

Proyecto del Politécnico Grancolombiano — Facultad de Ingeniería, Diseño e Innovación — Arquitectura del Software.

- Alexander Vásques Ossa
- Jennyfer Jazmin Bastidas Toro
- Juan Salgado Gonzales
- Heider Leytón López

Docente: Isabel Andrea Mahecha Nieto

## Licencia

MIT
