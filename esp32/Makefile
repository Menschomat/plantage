PORT ?= /dev/cu.usbserial-10
BAUD ?= 460800
ESP32_COMMAND_DELAY ?= 0.5

.DEFAULT_GOAL := help

ESP32_VENV := /private/tmp/plantage-mpremote-venv
ESP32_PYTHON := $(ESP32_VENV)/bin/python
MPREMOTE := $(ESP32_VENV)/bin/mpremote
ESPTOOL := $(ESP32_VENV)/bin/esptool

MICROPYTHON_VERSION ?= 20260406-v1.28.0
MICROPYTHON_BOARD ?= ESP32_GENERIC_S3
MICROPYTHON_BIN := /private/tmp/$(MICROPYTHON_BOARD)-$(MICROPYTHON_VERSION).bin
MICROPYTHON_URL := https://micropython.org/resources/firmware/$(MICROPYTHON_BOARD)-$(MICROPYTHON_VERSION).bin

ESP32_APP_FILES := boot.py main.py mqtt_publish.py wifi_setup.py setup.html.j2
ESP32_PRESERVED_FILES := wifi.json device_config.json config.py

.PHONY: help
help:
	@echo "ESP32 targets:"
	@echo "  make install-tools       Install mpremote and esptool into $(ESP32_VENV)"
	@echo "  make flash               Erase flash and install MicroPython"
	@echo "  make install             Clean app files, preserve wifi.json/config.py, install app"
	@echo "  make clean-install       Remove app files plus wifi.json/config.py, install app"
	@echo "  make install-config      Copy local config.py to the device"
	@echo "  make interrupt           Stop the running script and return to REPL"
	@echo "  make repl                Open MicroPython REPL"
	@echo "  make ls                  List ESP32 files"
	@echo "  make reset               Reset the ESP32"
	@echo "  make test                Run pytest suite for firmware logic"
	@echo "  make test-coverage       Run pytest suite with coverage report"
	@echo ""
	@echo "Options:"
	@echo "  PORT=/dev/cu.usbserial-10       Serial device"
	@echo "  BAUD=460800                     Flash baud rate"

.PHONY: test test-coverage
test:
	@test -f ../.venv/bin/pytest || (cd .. && python3 -m venv .venv && .venv/bin/pip install pytest pytest-cov)
	../.venv/bin/pytest tests/

test-coverage:
	@test -f ../.venv/bin/pytest || (cd .. && python3 -m venv .venv && .venv/bin/pip install pytest pytest-cov)
	../.venv/bin/pytest tests/ --cov=. --cov-report=term-missing


.PHONY: install-tools
install-tools: $(MPREMOTE) $(ESPTOOL)

$(ESP32_PYTHON):
	python3 -m venv $(ESP32_VENV)

$(MPREMOTE) $(ESPTOOL): $(ESP32_PYTHON)
	$(ESP32_PYTHON) -m pip install --upgrade mpremote esptool

$(MICROPYTHON_BIN):
	curl -L -o $(MICROPYTHON_BIN) $(MICROPYTHON_URL)

.PHONY: flash
flash: $(ESPTOOL) $(MICROPYTHON_BIN)
	$(ESPTOOL) --port $(PORT) erase-flash
	$(ESPTOOL) --port $(PORT) --baud $(BAUD) write-flash 0 $(MICROPYTHON_BIN)

.PHONY: install
install: $(MPREMOTE) interrupt clean-app copy-app
	@echo "Preserved device config.py and wifi.json"
	$(MAKE) reset PORT=$(PORT)

.PHONY: clean-install
clean-install: $(MPREMOTE) interrupt clean-all copy-app
	$(MAKE) reset PORT=$(PORT)

.PHONY: clean-app
clean-app: $(MPREMOTE)
	@for file in $(ESP32_APP_FILES); do \
		echo "Removing $$file from ESP32 if present"; \
		$(MPREMOTE) connect $(PORT) resume fs rm :$$file >/dev/null 2>&1 || true; \
		sleep $(ESP32_COMMAND_DELAY); \
	done

.PHONY: clean-all
clean-all: clean-app
	@for file in $(ESP32_PRESERVED_FILES); do \
		echo "Removing $$file from ESP32 if present"; \
		$(MPREMOTE) connect $(PORT) resume fs rm :$$file >/dev/null 2>&1 || true; \
		sleep $(ESP32_COMMAND_DELAY); \
	done

.PHONY: copy-app
copy-app: $(MPREMOTE)
	@for file in $(ESP32_APP_FILES); do \
		echo "Copying $$file to ESP32"; \
		$(MPREMOTE) connect $(PORT) resume fs cp $$file :$$file; \
		sleep $(ESP32_COMMAND_DELAY); \
	done

.PHONY: install-config
install-config: $(MPREMOTE) interrupt
	@test -f config.py || (echo "Missing config.py"; exit 1)
	$(MPREMOTE) connect $(PORT) resume fs cp config.py :config.py

.PHONY: interrupt
interrupt: $(MPREMOTE)
	@$(ESP32_PYTHON) -c "import serial, time; s=serial.Serial('$(PORT)', 115200, timeout=1); s.write(b'\x03\x03'); s.flush(); time.sleep(0.2); s.close()" || true

.PHONY: ls
ls: $(MPREMOTE)
	$(MPREMOTE) connect $(PORT) resume fs ls

.PHONY: reset
reset: $(MPREMOTE)
	$(MPREMOTE) connect $(PORT) resume reset

.PHONY: repl
repl: $(MPREMOTE)
	$(MPREMOTE) connect $(PORT) repl
