#!/usr/bin/env python3
"""
Plantage ESP32 Mock Device Simulator
Simulates telemetry published by an ESP32-S3 soil moisture sensor device over REST HTTP.
Auto-loads backend credentials and simulator defaults from .env in the project root.
"""

import argparse
import json
import math
import os
import random
import sys
import time
import urllib.request
import urllib.error
from datetime import datetime, timezone


def load_env_file(env_path):
    """Loads key=value pairs from .env file into os.environ if not set."""
    if not os.path.exists(env_path):
        return
    with open(env_path, "r") as f:
        for line in f:
            line = line.strip()
            if not line or line.startswith("#") or "=" not in line:
                continue
            key, val = line.split("=", 1)
            key = key.strip()
            val = val.strip().strip('"').strip("'")
            if key not in os.environ:
                os.environ[key] = val


def calculate_raw_from_percent(percent, dry_raw=3200, wet_raw=1200):
    """Calculates analog raw value from moisture percentage."""
    percent = max(0.0, min(100.0, percent))
    return int(dry_raw - (percent * (dry_raw - wet_raw) / 100.0))


class MoistureSimulator:
    def __init__(self, mode="drying", dry_raw=3200, wet_raw=1200):
        self.mode = mode
        self.dry_raw = dry_raw
        self.wet_raw = wet_raw
        self.current_percent = 85.0
        self.tick_count = 0

    def next_reading(self):
        self.tick_count += 1
        if self.mode == "drying":
            self.current_percent -= random.uniform(0.3, 0.8)
            if self.current_percent <= 20.0:
                print(" 💧 [SIMULATOR] Soil dry! Automated watering event triggered.")
                self.current_percent = random.uniform(85.0, 92.0)
        elif self.mode == "sine":
            self.current_percent = 55.0 + 25.0 * math.sin(self.tick_count * 0.26) + random.uniform(-1.5, 1.5)
        elif self.mode == "random":
            self.current_percent = random.uniform(40.0, 75.0)

        self.current_percent = max(0.0, min(100.0, self.current_percent))
        raw = calculate_raw_from_percent(self.current_percent, self.dry_raw, self.wet_raw)
        return raw, round(self.current_percent, 1)


# Minimal valid 1x1 pixel red JPEG byte stream for virtual camera uploads
SAMPLE_JPEG = bytes([
    0xFF, 0xD8, 0xFF, 0xE0, 0x00, 0x10, 0x4A, 0x46, 0x49, 0x46, 0x00, 0x01, 0x01, 0x01, 0x00, 0x60,
    0x00, 0x60, 0x00, 0x00, 0xFF, 0xDB, 0x00, 0x43, 0x00, 0x08, 0x06, 0x06, 0x07, 0x06, 0x05, 0x08,
    0x07, 0x07, 0x07, 0x09, 0x09, 0x08, 0x0A, 0x0C, 0x14, 0x0D, 0x0C, 0x0B, 0x0B, 0x0C, 0x19, 0x12,
    0x13, 0x0F, 0x14, 0x1D, 0x1A, 0x1F, 0x1E, 0x1D, 0x1A, 0x1C, 0x1C, 0x20, 0x24, 0x2E, 0x27, 0x20,
    0x22, 0x2C, 0x23, 0x1C, 0x1C, 0x28, 0x37, 0x29, 0x2C, 0x30, 0x31, 0x34, 0x34, 0x34, 0x1F, 0x27,
    0x39, 0x3D, 0x38, 0x32, 0x3C, 0x2E, 0x33, 0x34, 0x32, 0xFF, 0xC0, 0x00, 0x0B, 0x08, 0x00, 0x01,
    0x00, 0x01, 0x01, 0x01, 0x11, 0x00, 0xFF, 0xC4, 0x00, 0x1F, 0x00, 0x00, 0x01, 0x05, 0x01, 0x01,
    0x01, 0x01, 0x01, 0x01, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x01, 0x02, 0x03, 0x04,
    0x05, 0x06, 0x07, 0x08, 0x09, 0x0A, 0x0B, 0xFF, 0xDA, 0x00, 0x08, 0x01, 0x01, 0x00, 0x00, 0x3F,
    0x00, 0x37, 0xFF, 0xD9
])


def post_telemetry(api_url, payload):
    data = json.dumps(payload).encode("utf-8")
    req = urllib.request.Request(api_url, data=data, headers={"Content-Type": "application/json"})
    try:
        with urllib.request.urlopen(req) as response:
            return response.status == 200
    except Exception as e:
        print(f"❌ HTTP POST failed to {api_url}: {e}")
        return False


def post_snapshot(api_url, token, image_bytes):
    req = urllib.request.Request(api_url, data=image_bytes, headers={
        "Content-Type": "image/jpeg",
        "X-Device-Token": token
    })
    try:
        with urllib.request.urlopen(req) as response:
            return response.status == 200
    except Exception as e:
        print(f"❌ Camera snapshot upload failed to {api_url}: {e}")
        return False


def main():
    root_dir = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
    load_env_file(os.path.join(root_dir, ".env"))

    env_api = os.getenv("API_BASE_URL", "http://localhost:8080")
    env_device_key = os.getenv("MOCK_DEVICE_KEY", "mock-esp32-1")
    env_sensor_key = os.getenv("MOCK_SENSOR_KEY", "soil-1")
    env_token = os.getenv("MOCK_DEVICE_TOKEN", "mock-device-token")

    parser = argparse.ArgumentParser(description="Plantage ESP32 Mock Device Simulator over REST HTTP")
    parser.add_argument("--api-url", default=env_api, help=f"Backend API base URL (default: {env_api})")
    parser.add_argument("--device-key", default=env_device_key, help=f"Device key (default: {env_device_key})")
    parser.add_argument("--sensor-key", default=env_sensor_key, help=f"Sensor key (default: {env_sensor_key})")
    parser.add_argument("--token", default=env_token, help="Device authentication token")
    parser.add_argument("--mode", choices=["drying", "sine", "random"], default="drying", help="Simulation pattern")
    parser.add_argument("--interval", type=float, default=3.0, help="Interval between readings in seconds")
    parser.add_argument("--enable-camera", action="store_true", help="Enable simulated camera snapshots")
    parser.add_argument("--dry-raw", type=int, default=3200, help="Calibrated dry raw value")
    parser.add_argument("--wet-raw", type=int, default=1200, help="Calibrated wet raw value")
    args = parser.parse_args()

    telemetry_url = f"{args.api_url.rstrip('/')}/api/v1/sensor-devices/{args.device_key}/readings"
    snapshot_url = f"{args.api_url.rstrip('/')}/api/v1/sensor-devices/{args.device_key}/snapshots"

    print("==================================================")
    print(" 🌱 Plantage Mock Device Simulator Started (REST HTTP)")
    print(f" Device Key : {args.device_key}")
    print(f" Sensor Key : {args.sensor_key}")
    print(f" Pattern    : {args.mode}")
    print(f" Camera Sim : {args.enable_camera}")
    print(f" Target Endpoint: {telemetry_url}")
    print("==================================================")

    simulator = MoistureSimulator(mode=args.mode, dry_raw=args.dry_raw, wet_raw=args.wet_raw)
    reading_count = 0

    try:
        while True:
            reading_count += 1
            raw, percent = simulator.next_reading()
            now_iso = datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")

            payload = {
                "deviceKey": args.device_key,
                "sensorKey": args.sensor_key,
                "type": "soil_moisture",
                "raw": raw,
                "value": percent,
                "unit": "percent",
                "measuredAt": now_iso,
                "token": args.token,
            }

            if post_telemetry(telemetry_url, payload):
                print(f"[{now_iso}] 📤 Posted REST reading: moisture={percent}% (raw={raw})")

            if args.enable_camera and reading_count % 3 == 0:
                if post_snapshot(snapshot_url, args.token, SAMPLE_JPEG):
                    print(f"[{now_iso}] 📸 Posted simulated camera snapshot")

            time.sleep(args.interval)
    except KeyboardInterrupt:
        print("\n Shutting down simulator...")


if __name__ == "__main__":
    main()
