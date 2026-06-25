# Plantage

Quarkus backend for managing plants, locations, sensor devices, sensors, and readings.

## Development

Run the application in dev mode:

```sh
./mvnw quarkus:dev
```

Quarkus Dev Services starts a PostgreSQL container automatically when no datasource URL is configured. Swagger UI is available at:

```text
http://localhost:8080/q/swagger-ui
```

The versioned API base path is:

```text
/api/v1
```

Run the Vue frontend in a second terminal:

```sh
cd frontend
npm install
npm run dev
```

The Vite app runs at `http://localhost:5173` and proxies `/api` requests to Quarkus on `http://localhost:8080`.

Run local Mosquitto for ESP32 sensor ingestion:

```sh
docker compose up mosquitto
```

The local MQTT credentials are:

```text
username: plantage
password: plantage
topic: plantage/devices/{deviceKey}/sensors/{sensorKey}/readings
```

Create a sensor device and sensor in the UI before configuring the ESP32. The backend generates the device token and shows an onboarding QR when the device is created or when you rotate the token. Scan that QR from the ESP32 setup page, then enter Wi-Fi credentials.

## Testing

Run the test suite:

```sh
./mvnw test
```

Tests use Quarkus Dev Services/Testcontainers with PostgreSQL and run Liquibase migrations at startup.

Check the frontend build:

```sh
cd frontend
npm run build
```

The frontend build writes static assets to `src/main/resources/META-INF/resources`, where Quarkus can serve them from `/`.

## ESP32-S3-CAM Firmware

MicroPython firmware for reading a capacitive moisture sensor from an ESP32-S3-CAM is available in:

```text
esp32/
```

The firmware connects to Wi-Fi, reads the analog sensor on GPIO4, publishes readings to MQTT, and prints debug output to the ESP32 serial terminal. See `esp32/README.md` for setup, installation, and calibration steps.

Common ESP32 commands:

```sh
make -C esp32 flash
make -C esp32 install
make -C esp32 repl
```

## Database Migrations

Liquibase is the source of truth for schema changes. The master changelog is:

```text
src/main/resources/db/changelog/db.changelog-master.yaml
```

## Devcontainer

Open the repository in the provided devcontainer to get Java 21, Maven, Docker access, and Quarkus tooling. Docker access is required for Dev Services and Testcontainers.
