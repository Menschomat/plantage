import json
import machine
import network
import socket
import time

try:
    from config import AP_PASSWORD, AP_SSID, WIFI_TIMEOUT_MS
except ImportError:
    AP_SSID = "plantage-setup"
    AP_PASSWORD = "plantage"
    WIFI_TIMEOUT_MS = 15000


CREDENTIALS_FILE = "wifi.json"
DEVICE_CONFIG_FILE = "device_config.json"
SETUP_TEMPLATE_FILE = "setup.html.j2"


def load_credentials():
    try:
        with open(CREDENTIALS_FILE, "r") as file:
            credentials = json.load(file)
    except (OSError, ValueError):
        return None

    ssid = credentials.get("ssid", "").strip()
    password = credentials.get("password", "")

    if not ssid:
        return None

    return ssid, password


def save_credentials(ssid, password):
    with open(CREDENTIALS_FILE, "w") as file:
        json.dump({"ssid": ssid, "password": password}, file)


def save_device_config(fields):
    config = {
        "mqttHost": fields.get("mqttHost", "").strip(),
        "mqttPort": int(fields.get("mqttPort", "1883") or "1883"),
        "mqttUsername": fields.get("mqttUsername", "").strip(),
        "mqttPassword": fields.get("mqttPassword", ""),
        "deviceKey": fields.get("deviceKey", "").strip(),
        "sensorKey": fields.get("sensorKey", "").strip(),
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
                    client.send(response(body))
                    client.close()
                    time.sleep(1)
                    machine.reset()
                else:
                    client.send(response(setup_page("Wi-Fi name is required."), "400 Bad Request"))
            else:
                client.send(response(setup_page()))
        except Exception as error:
            print("setup: request error", error)
        finally:
            try:
                client.close()
            except Exception:
                pass


def ensure_wifi():
    credentials = load_credentials()

    if credentials:
        ssid, password = credentials
        if connect_wifi(ssid, password):
            return

    print("wifi: no working credentials, starting setup mode")
    start_setup_ap()
