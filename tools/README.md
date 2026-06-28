# 🛠️ Plantage Mock Device Simulator (`mock_device.py`)

The mock device simulator is a Python CLI utility located at `tools/mock_device.py` that simulates an ESP32-S3 wireless soil moisture sensor board and camera module. 

It allows you to develop and test Plantage locally without needing physical micro-controllers or sensors connected to your machine.

---

## ✨ Features

* 📊 **Simulation Patterns**: Generates moisture decay patterns (`drying`), sine wave oscillations (`sine`), or random variations (`random`).
* 📸 **Virtual Camera Snapshots**: Simulates periodic high-resolution JPEG camera uploads when `--enable-camera` is specified.
* 🔐 **Auto-Loading Configuration**: Auto-detects and loads default environment variables (`API_BASE_URL`, `MOCK_DEVICE_KEY`, `MOCK_DEVICE_TOKEN`) from the root `.env` file.
* ⚡ **REST HTTP Ingestion**: Sends standard JSON telemetry payloads directly to the backend ingestion endpoint (`POST /api/v1/sensor-devices/{deviceKey}/readings`).

---

## 🚀 Quick Commands (via Makefile)

Run simulator using repo-level Makefile targets from the project root:

```sh
# Start default drying simulation pattern
make mock-device

# Target a specific registered device and token
make mock-device DEVICE=office-fern TOKEN=7851cea72aca4b19a2728...

# Start sine wave oscillation pattern (simulates day/night humidity cycles)
make mock-device-sine
```

---

## ⚙️ CLI Options & Flags

You can run the Python script directly using `uv` or `python3`:

```sh
uv run --project esp32 python tools/mock_device.py [OPTIONS]
```

| Flag | Default | Description |
| :--- | :--- | :--- |
| `--api-url` | `http://localhost:8080` | Quarkus backend API base URL. |
| `--device-key` | `mock-esp32-1` | Target device key registered in Plantage. |
| `--sensor-key` | `soil-1` | Target metric key (e.g., `soil-1`). |
| `--token` | `mock-device-token` | Device authentication token (verified against database SHA-256 hash). |
| `--mode` | `drying` | Simulation pattern (`drying`, `sine`, `random`). |
| `--interval` | `3.0` | Seconds between telemetry readings. |
| `--enable-camera` | `False` | Enables periodic virtual JPEG photo uploads to `/snapshots`. |
| `--dry-raw` | `3200` | Calibrated ADC raw reading for dry air/soil. |
| `--wet-raw` | `1200` | Calibrated ADC raw reading for wet soil/water. |

---

## 💡 Example Custom Usage

### Simulate Office Fern with Camera Snapshots
```sh
uv run --project esp32 python tools/mock_device.py \
  --device-key office-fern \
  --token f75468647b52495846301ac4ba236d442a400da114ecc8291d92f941e29560ee \
  --enable-camera \
  --interval 2.0
```
