# CiberGuardian — Comandos curl para Testing

Guía completa de comandos curl para probar todos los endpoints del backend.
Todos los comandos apuntan al API Gateway en `http://localhost:8000`.

> **Requisito previo:** Levantar todos los servicios con `npm run dev` desde la raíz del monorepo.

---

## 1. Health Check

```bash
curl -s http://localhost:8000/health | jq
```

## 2. Status (estado consolidado de todos los servicios)

```bash
curl -s http://localhost:8000/api/v1/status | jq
```

---

## 3. Registro de usuario

```bash
curl -s -X POST http://localhost:8000/api/v1/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "email": "demo@ciberguardian.co",
    "password": "Password123!",
    "name": "Usuario Demo"
  }' | jq
```

## 4. Login

```bash
curl -s -X POST http://localhost:8000/api/v1/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "demo@ciberguardian.co",
    "password": "Password123!"
  }' | jq
```

### Guardar el token JWT en una variable

```bash
# Ejecutar el login y extraer el accessToken
TOKEN=$(curl -s -X POST http://localhost:8000/api/v1/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "demo@ciberguardian.co",
    "password": "Password123!"
  }' | jq -r '.accessToken')

echo "Token: $TOKEN"
```

---

## 5. Análisis de URL — Segura

```bash
curl -s -X POST http://localhost:8000/api/v1/analysis/url \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $TOKEN" \
  -d '{"url": "https://www.google.com"}' | jq
```

## 6. Análisis de URL — Sospechosa

```bash
curl -s -X POST http://localhost:8000/api/v1/analysis/url \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $TOKEN" \
  -d '{"url": "https://suspicious-link.com"}' | jq
```

## 7. Análisis de URL — Peligrosa

```bash
curl -s -X POST http://localhost:8000/api/v1/analysis/url \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $TOKEN" \
  -d '{"url": "https://malware-download.com"}' | jq
```

---

## 8. Historial de análisis

```bash
curl -s http://localhost:8000/api/v1/analysis/history \
  -H "Authorization: Bearer $TOKEN" | jq
```

---

## 9. Análisis de QR

```bash
curl -s -X POST http://localhost:8000/api/v1/analysis/qr \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $TOKEN" \
  -d '{"qrContent": "Escanea este código: https://www.google.com para más info"}' | jq
```

---

## 10. Crear reporte comunitario

```bash
curl -s -X POST http://localhost:8000/api/v1/reports \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $TOKEN" \
  -d '{
    "url": "https://falso-nequi.com/premio",
    "city": "Bogotá",
    "channel": "WhatsApp",
    "description": "Me llegó este enlace por WhatsApp diciendo que gané un premio de Nequi"
  }' | jq
```

## 11. Mapa de calor (público, sin auth)

```bash
curl -s http://localhost:8000/api/v1/reports/heatmap | jq
```

### Con filtros opcionales

```bash
curl -s "http://localhost:8000/api/v1/reports/heatmap?city=Bogotá" | jq
```

## 12. Reportes recientes (público, sin auth)

```bash
curl -s http://localhost:8000/api/v1/reports/recent | jq
```

### Con filtro de ciudad y límite

```bash
curl -s "http://localhost:8000/api/v1/reports/recent?city=Bogotá&limit=5" | jq
```

---

## 13. Suscribir notificación a un análisis

> Reemplazar `ANALYSIS_ID` con un `analysisId` real obtenido de un análisis previo.

```bash
curl -s -X POST http://localhost:8000/api/v1/notifications/subscribe \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $TOKEN" \
  -d '{"analysisId": "ANALYSIS_ID"}' | jq
```

## 14. Consultar suscripciones activas

```bash
curl -s http://localhost:8000/api/v1/notifications/subscriptions \
  -H "Authorization: Bearer $TOKEN" | jq
```

## 15. Verificar cambios en URLs suscritas (endpoint interno)

```bash
curl -s -X POST http://localhost:8000/api/v1/notifications/check \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $TOKEN" | jq
```

## 16. Consultar alertas pendientes

```bash
curl -s http://localhost:8000/api/v1/notifications/alerts \
  -H "Authorization: Bearer $TOKEN" | jq
```

---

## 17. Artículos educativos (público, sin auth)

```bash
curl -s http://localhost:8000/api/v1/content/articles | jq
```

### Con filtro por tipo de amenaza

```bash
curl -s "http://localhost:8000/api/v1/content/articles?threatType=phishing" | jq
```

## 18. Artículo por ID (público, sin auth)

> Reemplazar `ARTICLE_ID` con un ID real obtenido del listado de artículos.

```bash
curl -s http://localhost:8000/api/v1/content/articles/ARTICLE_ID | jq
```

---

## 19. Eliminar cuenta (derecho al olvido)

```bash
curl -s -X DELETE http://localhost:8000/api/v1/auth/me \
  -H "Authorization: Bearer $TOKEN" | jq
```

---

## Flujo completo automatizado (bash)

```bash
#!/bin/bash
# Flujo completo de testing para CiberGuardian
set -e

BASE=http://localhost:8000

echo "=== 1. Registro ==="
curl -s -X POST $BASE/api/v1/auth/register \
  -H "Content-Type: application/json" \
  -d '{"email":"test@ciberguardian.co","password":"Test1234!","name":"Test User"}' | jq

echo -e "\n=== 2. Login ==="
TOKEN=$(curl -s -X POST $BASE/api/v1/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"test@ciberguardian.co","password":"Test1234!"}' | jq -r '.accessToken')
echo "Token: ${TOKEN:0:20}..."

echo -e "\n=== 3. Análisis URL segura ==="
curl -s -X POST $BASE/api/v1/analysis/url \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $TOKEN" \
  -d '{"url":"https://www.google.com"}' | jq

echo -e "\n=== 4. Análisis URL peligrosa ==="
RESULT=$(curl -s -X POST $BASE/api/v1/analysis/url \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $TOKEN" \
  -d '{"url":"https://malware-download.com"}')
echo "$RESULT" | jq
ANALYSIS_ID=$(echo "$RESULT" | jq -r '.analysisId')

echo -e "\n=== 5. Historial ==="
curl -s $BASE/api/v1/analysis/history \
  -H "Authorization: Bearer $TOKEN" | jq

echo -e "\n=== 6. Análisis QR ==="
curl -s -X POST $BASE/api/v1/analysis/qr \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $TOKEN" \
  -d '{"qrContent":"https://suspicious-link.com/phishing"}' | jq

echo -e "\n=== 7. Crear reporte ==="
curl -s -X POST $BASE/api/v1/reports \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $TOKEN" \
  -d '{"url":"https://falso-nequi.com","city":"Bogotá","channel":"WhatsApp"}' | jq

echo -e "\n=== 8. Heatmap ==="
curl -s $BASE/api/v1/reports/heatmap | jq

echo -e "\n=== 9. Reportes recientes ==="
curl -s $BASE/api/v1/reports/recent | jq

echo -e "\n=== 10. Suscribir notificación ==="
curl -s -X POST $BASE/api/v1/notifications/subscribe \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $TOKEN" \
  -d "{\"analysisId\":\"$ANALYSIS_ID\"}" | jq

echo -e "\n=== 11. Suscripciones ==="
curl -s $BASE/api/v1/notifications/subscriptions \
  -H "Authorization: Bearer $TOKEN" | jq

echo -e "\n=== 12. Alertas ==="
curl -s $BASE/api/v1/notifications/alerts \
  -H "Authorization: Bearer $TOKEN" | jq

echo -e "\n=== 13. Artículos educativos ==="
curl -s $BASE/api/v1/content/articles | jq

echo -e "\n=== 14. Health ==="
curl -s $BASE/health | jq

echo -e "\n=== 15. Status ==="
curl -s $BASE/api/v1/status | jq

echo -e "\n=== 16. Eliminar cuenta ==="
curl -s -X DELETE $BASE/api/v1/auth/me \
  -H "Authorization: Bearer $TOKEN" | jq

echo -e "\n✅ Flujo completo ejecutado exitosamente"
```
