.PHONY: help test test-coverage test-backend test-frontend test-esp32

.DEFAULT_GOAL := help

help:
	@echo "Plantage project commands:"
	@echo "  make test           Run unit/integration test suites across all modules"
	@echo "  make test-coverage  Run tests with code coverage reports across all modules"
	@echo "  make test-backend   Run Quarkus backend tests"
	@echo "  make test-frontend  Run Vitest frontend tests"
	@echo "  make test-esp32     Run Pytest ESP32 firmware tests"

test: test-backend test-frontend test-esp32

test-coverage:
	@echo "=== Running Backend Tests (Quarkus) ==="
	./mvnw test
	@echo "=== Running Frontend Tests with Coverage (Vitest) ==="
	npm --prefix frontend run test:coverage
	@echo "=== Running ESP32 Firmware Tests with Coverage (Pytest) ==="
	make -C esp32 test-coverage

test-backend:
	./mvnw test

test-frontend:
	npm --prefix frontend run test:run

test-esp32:
	make -C esp32 test

.PHONY: mock-device mock-device-sine
mock-device:
	uv run --project esp32 python tools/mock_device.py --enable-camera $(if $(DEVICE),--device-key $(DEVICE),) $(if $(TOKEN),--token $(TOKEN),)

mock-device-sine:
	uv run --project esp32 python tools/mock_device.py --mode sine --enable-camera $(if $(DEVICE),--device-key $(DEVICE),) $(if $(TOKEN),--token $(TOKEN),)
