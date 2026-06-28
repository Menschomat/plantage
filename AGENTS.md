# Repository Guidelines

## Project Structure & Module Organization

This is a Quarkus backend with a Vue frontend for managing plants, locations, sensor devices, sensors, and readings. Backend code lives under `src/main/java/de/menschomat/plantage`, configuration and Liquibase migrations live under `src/main/resources`, tests live under `src/test/java/de/menschomat/plantage`, and the frontend lives under `frontend/`.

```text
src/main/java/        Quarkus resources, entities, DTOs, error handling
src/main/resources/   application.properties and db/changelog migrations
src/test/java/        Quarkus REST and persistence tests
frontend/             Vue 3, TypeScript, Vite, and Tailwind UI
esp32/                MicroPython firmware for ESP32-S3-CAM moisture readings
.devcontainer/        Java/Maven/Docker development container setup
```

## Build, Test, and Development Commands

```sh
./mvnw quarkus:dev    # run locally with Dev Services PostgreSQL
./mvnw test           # run Quarkus tests with Testcontainers/Dev Services
./mvnw package        # build the application artifact
docker compose up mosquitto  # run local MQTT broker for ESP32 readings
cd frontend && npm run dev      # run the Vue dev server
cd frontend && npm run build    # typecheck and build frontend into Quarkus static resources
make test             # run tests across all modules (backend, frontend, esp32)
make test-coverage    # run test suites with code coverage reports across all modules
make -C esp32 install     # clean and copy ESP32 firmware files, preserving credentials
make -C esp32 clean-install  # install firmware and remove saved ESP32 credentials/config
```

Swagger UI is available in dev mode at `/q/swagger-ui`; the OpenAPI document is at `/q/openapi`.

## Coding Style & Naming Conventions

Use Java 21 language level and four-space indentation. Keep REST resources, DTOs, and entities in domain-oriented packages such as `location` and `plant`. Java classes use `UpperCamelCase`; fields and methods use `lowerCamelCase`; database tables and columns use snake_case through Liquibase. Frontend code uses Vue single-file components, TypeScript, Tailwind utility classes, and two-space indentation.

## Testing Guidelines

Always follow Test-Driven Development (TDD) principles: write tests before or alongside implementation. Maintain at least 80% automated test coverage across all project modules (Backend, Frontend, and ESP32 Firmware). 
* **Backend**: Write Quarkus REST and persistence tests exercising real PostgreSQL via Testcontainers/Dev Services. Name test classes after the resource under test (e.g. `PlantResourceTest`).
* **Frontend**: Write Vitest unit/component tests for stores, utilities, and Vue components (`npm run test:coverage`). Run `npm run build` at minimum for verification.
* **ESP32 Firmware**: Write pytest unit tests with hardware mocks for MicroPython firmware modules in `esp32/` (`pytest --cov=esp32`).

## Commit & Pull Request Guidelines

No local Git history is available in this directory, so no existing commit convention can be inferred. Until a convention is adopted, use short imperative commit subjects, such as `Add plant resource` or `Implement location deletion conflict`.

Pull requests should include a concise summary, the commands run to verify the change, linked issues when applicable, and screenshots for user-facing UI changes.

## Agent-Specific Instructions

Before editing, check whether project-specific tooling has been added. Do not overwrite existing files without inspecting them first. Keep changes scoped to the requested task and update this guide when the repository structure or commands become concrete.
