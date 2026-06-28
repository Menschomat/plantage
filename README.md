# 🌿 Plantage

> **Smart Plant Management & Wireless Telemetry System**  
> Powered by Java 21, Quarkus, Vue 3, TypeScript, and ESP32-S3-CAM MicroPython firmware.

![Java 21](https://img.shields.io/badge/Java-21-orange.svg)
![Quarkus](https://img.shields.io/badge/Quarkus-3.36-blue.svg)
![Vue.js](https://img.shields.io/badge/Vue.js-3.5-emerald.svg)
![TypeScript](https://img.shields.io/badge/TypeScript-5.9-blue.svg)
![MicroPython](https://img.shields.io/badge/MicroPython-ESP32--S3-black.svg)
![Build Status](https://img.shields.io/badge/tests-89%20passed-brightgreen.svg)

Plantage is a full-stack, enterprise-grade IoT plant monitoring platform. It connects physical sensors and micro-controller cameras (like the ESP32-S3-CAM) to track soil moisture levels, environment metrics, and visual plant health time-lapses in real time.

---

## ✨ Key Features

* 📊 **Wireless Telemetry & Time-Series Data**: Ingests soil moisture, humidity, and ambient metrics over a high-performance REST HTTP ingestion pipeline.
* 📸 **Visual Plant Health & Photo Galleries**: Captures periodic high-resolution JPEG camera snapshots from ESP32-S3-CAM hardware, presenting interactive photo carousels and time-lapses per plant.
* 📱 **Automated QR Code Onboarding**: Zero-friction hardware setup. The backend generates unique SHA-256 device tokens and QR codes. Scan the QR code from the ESP32 setup AP to pre-fill network and authentication credentials.
* ⚡ **Real-Time Streaming Updates**: Pushes instant telemetry updates directly to the Vue 3 dashboard using Server-Sent Events (SSE).
* 🧪 **Comprehensive Test Coverage**: Over 80% automated test coverage across all three project modules (Quarkus Backend REST tests, Vitest UI components, and Pytest firmware mocks).

---

## 🏗️ System Architecture

```mermaid
flowchart TD
    subgraph Hardware ["ESP32-S3-CAM / Hardware"]
        Moisture["Capacitive Soil Sensor"]
        Camera["OV2640 Camera Module"]
    end

    subgraph Backend ["Quarkus Backend (Port 8080)"]
        IngestAPI["REST Telemetry API (/readings & /snapshots)"]
        Panache["Panache ORM & Storage Service"]
        DB[(PostgreSQL / Dev Services)]
        SSE["ReadingEventBroadcaster (SSE)"]
    end

    subgraph Frontend ["Vue 3 SPA (Port 5173)"]
        Dashboard["Dashboard & Location Management"]
        Gallery["Plant Photo Gallery & Carousels"]
        HardwareView["Hardware Provisioning & Token Management"]
    end

    Moisture -- "HTTP POST (JSON + Token)" --> IngestAPI
    Camera -- "HTTP POST (JPEG + Token)" --> IngestAPI
    IngestAPI --> Panache
    Panache --> DB
    Panache -- "Realtime Push" --> SSE
    SSE -- "EventSource /events/readings" --> Frontend
```

---

## 📁 Repository Structure

```text
├── src/main/java/        Quarkus resources, Panache entities, DTOs, SSE ingestion
├── src/main/resources/   application.properties and Liquibase database migrations
├── src/test/java/        Quarkus REST integration tests and persistence tests
├── frontend/             Vue 3, TypeScript, Vite, Tailwind UI, and Vitest test suites
├── esp32/                MicroPython firmware & Wi-Fi setup AP for ESP32-S3-CAM
├── tools/                Mock device simulator CLI for local development and testing
└── .devcontainer/        Containerized development environment (Java 21, Maven, Docker)
```

---

## 🚀 Quick Start Guide

### Prerequisites
* **Java 21** & **Maven** (or use `./mvnw`)
* **Node.js 20+** & **npm**
* **Docker** (required for Dev Services PostgreSQL containers)
* **Python 3.12+** & **uv** (for mock simulator and firmware testing)

### 1. Start the Backend (Quarkus Dev Mode)
Quarkus automatically launches a PostgreSQL database container via Dev Services and executes Liquibase schema migrations at startup:

```sh
./mvnw quarkus:dev
```

* **Swagger UI**: Available in dev mode at `http://localhost:8080/q/swagger-ui`
* **OpenAPI Spec**: Available at `http://localhost:8080/q/openapi`
* **API Version Base Path**: `/api/v1`

### 2. Start the Frontend (Vue 3 Dev Server)
In a second terminal window:

```sh
cd frontend
npm install
npm run dev
```

The Vite development server starts at `http://localhost:5173` and proxies `/api` requests seamlessly to Quarkus on `http://localhost:8080`.

### 3. Run the Mock Sensor & Camera Simulator
Simulate an ESP32-S3-CAM board posting real-time telemetry and virtual camera photo uploads without needing physical hardware:

```sh
make mock-device DEVICE=office-fern --enable-camera
```

For complete CLI options, simulation patterns (`sine`, `drying`), and configuration flags, see [tools/README.md](file:///Users/fweihrauch/Documents/Code/plantage/tools/README.md).

---

## 📷 ESP32-S3-CAM Firmware

MicroPython firmware for ESP32-S3-CAM boards lives under `esp32/`. It connects to home Wi-Fi, reads analog soil moisture on GPIO4, captures JPEG snapshots, and posts telemetry to Quarkus.

### Common ESP32 Commands
```sh
make -C esp32 install        # Flash app code while preserving Wi-Fi & device credentials
make -C esp32 clean-install  # Wipe device config and re-install firmware
make -C esp32 repl           # Open serial REPL monitor
```

For detailed pinouts, hardware calibration, and Wi-Fi setup AP instructions, see [esp32/README.md](file:///Users/fweihrauch/Documents/Code/plantage/esp32/README.md).

---

## 🧪 Testing & Verification

Plantage enforces Test-Driven Development (TDD) and maintains automated test suites across all project layers:

```sh
make test           # Run complete test suite across all modules (Backend, Frontend, ESP32)
make test-coverage  # Run test suites and generate code coverage reports
```

Individual module verification commands:
* **Backend Java Tests**: `./mvnw test`
* **Frontend Vitest Tests**: `make test-frontend`
* **ESP32 Firmware Pytest Tests**: `make test-esp32`

---

## ⚙️ Database Schema & Migrations

Database schema changes are managed declaratively using Liquibase. The master changelog resides at:

```text
src/main/resources/db/changelog/db.changelog-master.yaml
```

---

## 📄 License

This project is licensed under the MIT License.
