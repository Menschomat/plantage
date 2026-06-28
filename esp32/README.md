# 📷 ESP32-S3-CAM Moisture Sensor & Camera Firmware

MicroPython firmware for an ESP32-S3-CAM board that connects to Wi-Fi, reads a capacitive soil moisture sensor on GPIO4 (`ADC1_CH3`), captures periodic OV2640 JPEG camera snapshots, and posts telemetry over REST HTTP to the Plantage backend.

---

## 🔌 Hardware Setup & Pinout

* **Soil Moisture Sensor**: Connected to **GPIO4** (`ADC1_CH3` on ESP32-S3). GPIO4 can be read continuously while Wi-Fi is active. Power the sensor from 3.3V so analog output stays within the ESP32-S3 ADC input range.
* **Camera Module**: Standard OV2640 camera sensor initialized in 8-bit JPEG mode.

---

## 📁 Files

```text
boot.py             Connects to Wi-Fi at startup
wifi_setup.py       Starts AP setup mode when Wi-Fi is not configured
camera_setup.py     OV2640 camera initialization and JPEG capture wrapper
setup.html.j2       Wi-Fi setup page HTML template
jsqr.js             Browser QR scanner library served by setup mode
main.py             Main sensor reading & REST HTTP telemetry loop
config.example.py   Template for Wi-Fi and sensor calibration settings
typings/            Editor-only stubs for VS Code / Pyright
```

Create a local `config.py` from the example if you want to customize default sample rates or raw calibration values:

```sh
cp esp32/config.example.py esp32/config.py
```

Wi-Fi credentials are saved to `wifi.json`. Device key, token, and backend URL settings are saved to `device_config.json`.

---

## 📶 Wi-Fi & Automated QR Setup

When the ESP32 has no working Wi-Fi credentials saved, it automatically starts a local setup access point:

```text
SSID: plantage-setup
Password: plantage
Setup page: http://192.168.4.1/
```

### Setup Workflow:
1. Connect your phone or laptop to the `plantage-setup` Wi-Fi network.
2. In the Plantage web UI (**Hardware** tab), click **Add Device** or **Rotate Token** to view the onboarding QR code.
3. Scan the QR code with your phone's native camera. The setup page opens with Backend API URL, Device Key, and Device Token pre-filled!
4. Enter your home Wi-Fi name/password and tap **Save and reboot**. The ESP32 saves credentials and reboots into normal sensor mode.

---

## 🚀 Deployment Commands

Use the repo-level Makefile targets for day-to-day ESP32 work:

```sh
cd esp32
make install-tools   # Set up python tools and dependencies
make install         # Copy app files while preserving wifi.json and device_config.json
make repl            # Open serial terminal monitor
```

### Additional Commands
* **Clean Re-install**: `make clean-install` (wipes saved Wi-Fi and device credentials before installing).
* **Copy Config**: `make install-config` (explicitly copies local `config.py` to the board).
* **Specify Serial Port**: `make install PORT=/dev/cu.usbserial-10`
* **Flash MicroPython Firmware**: `make flash` (flashes fresh MicroPython binary onto brand new ESP32 boards).

---

## 🎯 Calibration

The default calibration raw values (`DRY_RAW = 3200`, `WET_RAW = 1200`) are generic placeholders. Watch the serial REPL output (`make repl`) and calibrate your sensor:

1. Hold the sensor dry in air and record the raw analog value as `DRY_RAW`.
2. Dip the sensor in water (up to the max fill line) and record the raw analog value as `WET_RAW`.
3. Update `DRY_RAW` and `WET_RAW` in `config.py` and run `make install-config`.
