#!/usr/bin/env python3
"""
Plantage ESP32 Mock Device Simulator
Simulates telemetry published by an ESP32-S3 soil moisture sensor device.
Auto-loads MQTT credentials and simulator defaults from .env in the project root.
"""

import argparse
import json
import math
import os
import random
import sys
import time
from datetime import datetime, timezone
import paho.mqtt.client as mqtt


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
            # 24-tick cycle sine wave between 30% and 80%
            self.current_percent = 55.0 + 25.0 * math.sin(self.tick_count * 0.26) + random.uniform(-1.5, 1.5)
        elif self.mode == "random":
            self.current_percent = random.uniform(40.0, 75.0)

        self.current_percent = max(0.0, min(100.0, self.current_percent))
        raw = calculate_raw_from_percent(self.current_percent, self.dry_raw, self.wet_raw)
        return raw, round(self.current_percent, 1)


def main():
    # Load root .env file before parsing CLI arguments so .env provides default values
    root_dir = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
    load_env_file(os.path.join(root_dir, ".env"))

    env_host = os.getenv("MQTT_HOST", "localhost")
    env_port = int(os.getenv("MQTT_PORT", "1883"))
    env_user = os.getenv("MQTT_USERNAME", "")
    env_pass = os.getenv("MQTT_PASSWORD", "")
    env_ssl = os.getenv("MQTT_SSL", "false").lower() in ("true", "1", "yes") or env_port == 8883
    env_device_key = os.getenv("MOCK_DEVICE_KEY", "mock-esp32-1")
    env_sensor_key = os.getenv("MOCK_SENSOR_KEY", "soil-1")
    env_token = os.getenv("MOCK_DEVICE_TOKEN", "mock-device-token")

    parser = argparse.ArgumentParser(description="Plantage ESP32 Mock Device Simulator")
    parser.add_argument("--host", default=env_host, help=f"MQTT broker host (default from .env: {env_host})")
    parser.add_argument("--port", type=int, default=env_port, help=f"MQTT broker port (default from .env: {env_port})")
    parser.add_argument("--username", default=env_user, help="MQTT username")
    parser.add_argument("--password", default=env_pass, help="MQTT password")
    parser.add_argument("--ssl", action="store_true", default=env_ssl, help="Enable SSL/TLS for MQTT connection")
    parser.add_argument("--device-key", default=env_device_key, help=f"Device key (default: {env_device_key})")
    parser.add_argument("--sensor-key", default=env_sensor_key, help=f"Sensor key (default: {env_sensor_key})")
    parser.add_argument("--token", default=env_token, help="Device authentication token")
    parser.add_argument("--mode", choices=["drying", "sine", "random"], default="drying", help="Simulation pattern")
    parser.add_argument("--interval", type=float, default=3.0, help="Interval between readings in seconds")
    parser.add_argument("--dry-raw", type=int, default=3200, help="Calibrated dry raw value")
    parser.add_argument("--wet-raw", type=int, default=1200, help="Calibrated wet raw value")
    args = parser.parse_args()

    print("==================================================")
    print(" 🌱 Plantage Mock Device Simulator Started")
    print(f" Device Key : {args.device_key}")
    print(f" Sensor Key : {args.sensor_key}")
    print(f" Pattern    : {args.mode}")
    print(f" MQTT Broker: {args.host}:{args.port} (TLS: {args.ssl})")
    print("==================================================")

    topic = f"plantage/devices/{args.device_key}/sensors/{args.sensor_key}/readings"

    client = mqtt.Client(mqtt.CallbackAPIVersion.VERSION2, client_id=f"sim-{args.device_key}")
    if args.username:
        client.username_pw_set(args.username, args.password)
    if args.ssl:
        client.tls_set()

    try:
        client.connect(args.host, args.port, keepalive=60)
        client.loop_start()
        print(f" Connected to MQTT broker. Publishing to topic: {topic}\n")
    except Exception as e:
        print(f"❌ Failed to connect to MQTT broker ({args.host}:{args.port}): {e}")
        sys.exit(1)

    simulator = MoistureSimulator(mode=args.mode, dry_raw=args.dry_raw, wet_raw=args.wet_raw)

    try:
        while True:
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

            payload_json = json.dumps(payload)
            client.publish(topic, payload_json, qos=1)
            print(f"[{now_iso}] 📤 Published reading: moisture={percent}% (raw={raw})")
            time.sleep(args.interval)
    except KeyboardInterrupt:
        print("\n Shutting down simulator...")
    finally:
        client.loop_stop()
        client.disconnect()


if __name__ == "__main__":
    main()
