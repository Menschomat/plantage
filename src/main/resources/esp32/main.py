import json
import time
from machine import ADC, Pin

try:
    import urequests
except ImportError:
    import urllib.request

    class URequestsFallback:
        @staticmethod
        def post(url, data=None, headers=None):
            if headers is None:
                headers = {}
            if isinstance(data, str):
                data = data.encode("utf-8")
            req = urllib.request.Request(url, data=data, headers=headers)
            try:
                resp = urllib.request.urlopen(req)
                resp.close = lambda: None
                return resp
            except Exception as e:
                print("rest: post failed", e)
                return None

    urequests = URequestsFallback

try:
    from config import (
        DRY_RAW,
        SAMPLES_PER_READING,
        SAMPLE_INTERVAL_MS,
        SENSOR_TYPE,
        SENSOR_UNIT,
        SENSOR_PIN,
        WET_RAW,
    )
except ImportError:
    DRY_RAW = 3200
    WET_RAW = 1200
    SAMPLE_INTERVAL_MS = 5000
    SAMPLES_PER_READING = 8
    SENSOR_TYPE = "soil_moisture"
    SENSOR_UNIT = "percent"
    SENSOR_PIN = 4

SENSOR_KEY = "soil-1"

DEVICE_CONFIG_FILE = "device_config.json"


def configure_adc(pin_number):
    adc = ADC(Pin(pin_number))

    if hasattr(adc, "atten"):
        adc.atten(ADC.ATTN_11DB)

    width_12bit = getattr(ADC, "WIDTH_12BIT", None)
    if hasattr(adc, "width") and width_12bit is not None:
        adc.width(width_12bit)

    return adc


def read_raw_12bit(adc):
    if hasattr(adc, "read_u16"):
        return adc.read_u16() * 4095 // 65535

    return adc.read()


def read_average(adc, sample_count):
    total = 0
    count = max(1, sample_count)

    for _ in range(count):
        total += read_raw_12bit(adc)
        time.sleep(0.02)

    return total // count


def clamp(value, minimum, maximum):
    return max(minimum, min(maximum, value))


def moisture_percent(raw):
    if DRY_RAW == WET_RAW:
        return None

    percent = (DRY_RAW - raw) * 100 / (DRY_RAW - WET_RAW)
    return clamp(percent, 0, 100)


def load_device_config():
    try:
        with open(DEVICE_CONFIG_FILE, "r") as file:
            return json.load(file)
    except (OSError, ValueError):
        return {}


def measured_at():
    now = time.gmtime()
    if now[0] < 2024:
        return None
    return "{:04d}-{:02d}-{:02d}T{:02d}:{:02d}:{:02d}Z".format(
        now[0],
        now[1],
        now[2],
        now[3],
        now[4],
        now[5],
    )


def get_device_ip():
    try:
        import network
        wlan = network.WLAN(network.STA_IF)
        if wlan.isconnected():
            return wlan.ifconfig()[0]
    except Exception:
        pass
    return None


def post_reading(config, raw, percent):
    api_url = config.get("apiUrl") or config.get("apiHost") or "http://localhost:8080"
    if not api_url.startswith("http"):
        api_url = "http://" + api_url

    if not config.get("deviceKey") or not config.get("deviceToken"):
        print("rest: skipped, device_config.json is incomplete")
        return

    payload = {
        "deviceKey": config["deviceKey"],
        "sensorKey": SENSOR_KEY,
        "type": SENSOR_TYPE,
        "raw": raw,
        "value": percent,
        "unit": SENSOR_UNIT,
        "measuredAt": measured_at(),
        "token": config["deviceToken"],
    }
    device_ip = get_device_ip()
    if device_ip:
        payload["ipAddress"] = device_ip
    url = "{}/api/v1/sensor-devices/{}/readings".format(
        api_url.rstrip("/"),
        config["deviceKey"],
    )

    response = urequests.post(
        url,
        data=json.dumps(payload),
        headers={"Content-Type": "application/json"},
    )
    if hasattr(response, "close"):
        response.close()
    print("rest: posted to", url)


def post_snapshot(config):
    api_url = config.get("apiUrl") or config.get("apiHost") or "http://localhost:8080"
    if not api_url.startswith("http"):
        api_url = "http://" + api_url

    if not config.get("deviceKey") or not config.get("deviceToken"):
        return

    try:
        from camera_setup import init_camera, capture_jpeg
        if init_camera():
            image_bytes = capture_jpeg()
            if image_bytes:
                url = "{}/api/v1/sensor-devices/{}/snapshots".format(
                    api_url.rstrip("/"),
                    config["deviceKey"],
                )
                response = urequests.post(
                    url,
                    data=image_bytes,
                    headers={
                        "Content-Type": "image/jpeg",
                        "X-Device-Token": config["deviceToken"],
                    },
                )
                if hasattr(response, "close"):
                    response.close()
                print("camera: posted snapshot to", url)
    except Exception as error:
        print("camera: snapshot failed", error)


def run():
    adc = configure_adc(SENSOR_PIN)
    reading_number = 0
    device_config = load_device_config()

    print("sensor: capacitive moisture on GPIO{}".format(SENSOR_PIN))
    print("sensor: dry_raw={} wet_raw={}".format(DRY_RAW, WET_RAW))

    while True:
        reading_number += 1
        raw = read_average(adc, SAMPLES_PER_READING)
        percent = moisture_percent(raw)

        if percent is None:
            print("#{count} raw={raw} moisture=uncalibrated".format(count=reading_number, raw=raw))
        else:
            print(
                "#{count} raw={raw} moisture={percent:.1f}%".format(
                    count=reading_number,
                    raw=raw,
                    percent=percent,
                )
            )
            try:
                post_reading(device_config, raw, percent)
            except Exception as error:
                print("rest: post failed", error)

        # Sleep in small 100ms intervals so button press is detected instantly at any time
        sleep_end = time.time() + (SAMPLE_INTERVAL_MS / 1000)
        while time.time() < sleep_end:
            try:
                from wifi_setup import check_reset_button
                if check_reset_button():
                    import machine
                    machine.reset()
            except Exception:
                pass
            time.sleep(0.1)


if __name__ == "__main__":
    run()
