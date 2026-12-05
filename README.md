# ausgabenrechner
Einfacher Ausgabenrechner für den privaten Nutzen

## Lokal starten

Voraussetzungen: Java 21, Docker

```bash
docker compose up -d          # PostgreSQL starten
cd backend && ./mvnw spring-boot:run
```

Tests (brauchen Docker für Testcontainers):

```bash
cd backend && ./mvnw verify
```
