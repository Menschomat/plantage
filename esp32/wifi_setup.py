import json
import machine
import network
import socket
import time

try:
    from config import AP_PASSWORD, AP_SSID, RESET_BUTTON_HOLD_S, RESET_BUTTON_PIN, WIFI_TIMEOUT_MS
except ImportError:
    AP_SSID = "plantage-setup"
    AP_PASSWORD = "plantage"
    WIFI_TIMEOUT_MS = 15000
    RESET_BUTTON_PIN = 0
    RESET_BUTTON_HOLD_S = 3


CREDENTIALS_FILE = "wifi.json"
DEVICE_CONFIG_FILE = "device_config.json"
SETUP_TEMPLATE_FILE = "setup.html.j2"


def load_credentials():
    try:
        with open(CREDENTIALS_FILE, "r") as file:
            credentials = json.load(file)
    except Exception as e:
        print("wifi: credentials read error:", e)
        return None

    if not isinstance(credentials, dict):
        print("wifi: credentials file is not a dictionary:", type(credentials))
        return None

    ssid = credentials.get("ssid", "").strip()
    password = credentials.get("password", "")

    if not ssid:
        print("wifi: credentials file has empty ssid")
        return None

    print("wifi: loaded credentials for ssid =", ssid)
    return ssid, password


def save_credentials(ssid, password):
    with open(CREDENTIALS_FILE, "w") as file:
        json.dump({"ssid": ssid, "password": password}, file)


def save_device_config(fields):
    api_url = fields.get("apiUrl", "").strip() or fields.get("mqttHost", "").strip()
    config = {
        "apiUrl": api_url,
        "deviceKey": fields.get("deviceKey", "").strip(),
        "deviceToken": fields.get("deviceToken", ""),
    }

    with open(DEVICE_CONFIG_FILE, "w") as file:
        json.dump(config, file)


def connect_wifi(ssid, password):
    wlan = network.WLAN(network.STA_IF)
    wlan.active(True)

    if wlan.isconnected():
        print("wifi: already connected", wlan.ifconfig()[0])
        return True

    print("wifi: connecting to", ssid)
    wlan.connect(ssid, password)

    deadline = time.time() + (WIFI_TIMEOUT_MS / 1000)
    while not wlan.isconnected() and time.time() < deadline:
        time.sleep(0.25)

    if wlan.isconnected():
        print("wifi: connected", wlan.ifconfig()[0])
        return True

    print("wifi: connection failed")
    return False


def response(body, status="200 OK", content_type="text/html"):
    return (
        "HTTP/1.1 {}\r\n"
        "Content-Type: {}\r\n"
        "Connection: close\r\n"
        "Content-Length: {}\r\n"
        "\r\n"
        "{}"
    ).format(status, content_type, len(body), body)


def decode_form_value(value):
    value = value.replace("+", " ")
    output = ""
    index = 0

    while index < len(value):
        if value[index] == "%" and index + 2 < len(value):
            try:
                output += chr(int(value[index + 1 : index + 3], 16))
                index += 3
                continue
            except ValueError:
                pass

        output += value[index]
        index += 1

    return output


def parse_form(body):
    fields = {}

    for pair in body.split("&"):
        if not pair:
            continue

        key, separator, value = pair.partition("=")
        if separator:
            fields[decode_form_value(key)] = decode_form_value(value)

    return fields


def load_setup_template():
    try:
        with open(SETUP_TEMPLATE_FILE, "r") as file:
            return file.read()
    except OSError:
        return """<!doctype html>
<html>
<body>
  <h1>Plantage Wi-Fi Setup</h1>
  {{ message }}
  <form method="post" action="/save">
    <label>Wi-Fi name <input name="ssid" required></label>
    <label>Wi-Fi password <input name="password" type="password"></label>
    <button type="submit">Save and reboot</button>
  </form>
</body>
</html>"""


def setup_page(message=""):
    message_html = "<p>{}</p>".format(message) if message else ""
    return load_setup_template().replace("{{ message }}", message_html)


def send_file(client, filepath, content_type, fallback=None):
    try:
        import os
        try:
            size = os.stat(filepath)[6]
        except OSError:
            size = 0

        if size > 0:
            headers = (
                "HTTP/1.1 200 OK\r\n"
                "Content-Type: {}\r\n"
                "Connection: close\r\n"
                "Content-Length: {}\r\n"
                "\r\n"
            ).format(content_type, size)
            client.send(headers.encode("utf-8"))

            with open(filepath, "rb") as file:
                buffer = bytearray(1024)
                while True:
                    n = file.readinto(buffer)
                    if n == 0:
                        break
                    client.send(buffer[:n])
        else:
            raise OSError
    except Exception:
        if fallback is not None:
            fallback_bytes = fallback.encode("utf-8")
            headers = (
                "HTTP/1.1 200 OK\r\n"
                "Content-Type: {}\r\n"
                "Connection: close\r\n"
                "Content-Length: {}\r\n"
                "\r\n"
            ).format(content_type, len(fallback_bytes))
            client.send(headers.encode("utf-8"))
            client.send(fallback_bytes)
        else:
            headers = (
                "HTTP/1.1 404 Not Found\r\n"
                "Connection: close\r\n"
                "\r\n"
            )
            client.send(headers.encode("utf-8"))


def start_setup_ap():
    ap = network.WLAN(network.AP_IF)
    ap.active(True)

    if AP_PASSWORD:
        ap.config(essid=AP_SSID, password=AP_PASSWORD)
    else:
        ap.config(essid=AP_SSID)

    print("setup: access point started")
    print("setup: ssid =", AP_SSID)
    print("setup: password =", AP_PASSWORD if AP_PASSWORD else "(open)")
    print("setup: open http://192.168.4.1/")

    address = socket.getaddrinfo("0.0.0.0", 80)[0][-1]
    server = socket.socket()
    server.setsockopt(socket.SOL_SOCKET, socket.SO_REUSEADDR, 1)
    server.bind(address)
    server.listen(1)

    while True:
        client, _ = server.accept()

        try:
            client.settimeout(2.0)
            request_bytes = client.recv(2048)
            request = request_bytes.decode("utf-8", "ignore")
            request_line = request.split("\r\n", 1)[0]

            if request_line.startswith("POST /save"):
                body = request.split("\r\n\r\n", 1)[1] if "\r\n\r\n" in request else ""
                fields = parse_form(body)
                ssid = fields.get("ssid", "").strip()
                password = fields.get("password", "")

                if ssid:
                    save_credentials(ssid, password)
                    save_device_config(fields)
                    body = setup_page("Saved. Rebooting now.")
                    client.send(response(body).encode("utf-8"))
                    client.close()
                    time.sleep(1)
                    machine.reset()
                else:
                    client.send(response(setup_page("Wi-Fi name is required."), "400 Bad Request").encode("utf-8"))
            else:
                client.send(response(setup_page()).encode("utf-8"))
        except Exception as error:
            print("setup: request error", error)
        finally:
            try:
                client.close()
            except Exception:
                pass


def reset_saved_config():
    import os
    for filename in (CREDENTIALS_FILE, DEVICE_CONFIG_FILE):
        try:
            os.remove(filename)
            print("reset: removed", filename)
        except OSError:
            pass


def check_reset_button(pin_number=None, hold_seconds=None):
    if pin_number is None:
        pin_number = RESET_BUTTON_PIN
    if hold_seconds is None:
        hold_seconds = RESET_BUTTON_HOLD_S

    try:
        from machine import Pin
        btn = Pin(pin_number, Pin.IN, Pin.PULL_UP)
        if btn.value() == 0:
            print("button: BOOT button LOW detected, hold for {}s to reset...".format(hold_seconds))
            start = time.time()
            while btn.value() == 0 and (time.time() - start) < hold_seconds:
                time.sleep(0.1)
            if (time.time() - start) >= hold_seconds:
                print("button: long-press confirmed! Clearing saved Wi-Fi and device config...")
                reset_saved_config()
                return True
    except Exception as e:
        print("button: check failed", e)
    return False


def ensure_wifi():
    if check_reset_button():
        print("wifi: reset button pressed, starting setup mode")
        start_setup_ap()
        return

    credentials = load_credentials()

    if credentials:
        ssid, password = credentials
        if connect_wifi(ssid, password):
            return

    print("wifi: no working credentials, starting setup mode")
    start_setup_ap()
