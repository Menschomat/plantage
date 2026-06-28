import os
import sys
import json
import pytest
from unittest.mock import MagicMock, patch

sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), "..")))

import wifi_setup


def test_decode_form_value():
    assert wifi_setup.decode_form_value("hello+world") == "hello world"
    assert wifi_setup.decode_form_value("user%40example.com") == "user@example.com"
    assert wifi_setup.decode_form_value("invalid%2Gvalue") == "invalid%2Gvalue"


def test_parse_form():
    form = wifi_setup.parse_form("ssid=My%20Wifi&password=secret%21&empty=")
    assert form["ssid"] == "My Wifi"
    assert form["password"] == "secret!"
    assert form["empty"] == ""


def test_response():
    resp = wifi_setup.response("<h1>OK</h1>", status="200 OK")
    assert "HTTP/1.1 200 OK" in resp
    assert "Content-Length: 11" in resp
    assert "<h1>OK</h1>" in resp


def test_credentials_load_save(tmp_path, monkeypatch):
    cred_file = tmp_path / "wifi.json"
    monkeypatch.setattr(wifi_setup, "CREDENTIALS_FILE", str(cred_file))

    assert wifi_setup.load_credentials() is None

    wifi_setup.save_credentials("HomeNet", "pass123")
    assert wifi_setup.load_credentials() == ("HomeNet", "pass123")

    cred_file.write_text("invalid json")
    assert wifi_setup.load_credentials() is None

    cred_file.write_text(json.dumps({"ssid": " ", "password": "x"}))
    assert wifi_setup.load_credentials() is None


def test_save_device_config(tmp_path, monkeypatch):
    config_file = tmp_path / "device_config.json"
    monkeypatch.setattr(wifi_setup, "DEVICE_CONFIG_FILE", str(config_file))

    fields = {
        "mqttHost": "hivemq.cloud ",
        "mqttPort": "8883",
        "mqttUsername": "usr ",
        "mqttPassword": "pwd",
        "deviceKey": "key1 ",
        "deviceToken": "token1",
    }
    wifi_setup.save_device_config(fields)

    data = json.loads(config_file.read_text())
    assert data["mqttHost"] == "hivemq.cloud"
    assert data["mqttPort"] == 8883
    assert data["mqttUsername"] == "usr"


def test_connect_wifi():
    mock_wlan = MagicMock()
    with patch("wifi_setup.network.WLAN", return_value=mock_wlan):
        # 1st call check already connected
        mock_wlan.isconnected.return_value = True
        assert wifi_setup.connect_wifi("SSID", "PASS") is True

        # 2nd call loop connects successfully
        mock_wlan.isconnected.side_effect = [False, False, True, True]
        with patch("time.sleep"):
            assert wifi_setup.connect_wifi("SSID", "PASS") is True

        # 3rd call timeout failure
        mock_wlan.isconnected.side_effect = None
        mock_wlan.isconnected.return_value = False
        with patch("time.sleep"), patch("time.time", side_effect=[0, 10, 100, 200]):
            assert wifi_setup.connect_wifi("SSID", "PASS") is False


def test_setup_page(tmp_path, monkeypatch):
    template_file = tmp_path / "setup.html.j2"
    template_file.write_text("<h1>Setup</h1>{{ message }}")
    monkeypatch.setattr(wifi_setup, "SETUP_TEMPLATE_FILE", str(template_file))

    assert "<h1>Setup</h1><p>Error</p>" in wifi_setup.setup_page("Error")

    monkeypatch.setattr(wifi_setup, "SETUP_TEMPLATE_FILE", str(tmp_path / "missing.j2"))
    assert "Plantage Wi-Fi Setup" in wifi_setup.setup_page()


def test_send_file(tmp_path):
    client = MagicMock()
    file_path = tmp_path / "test.html"
    file_path.write_text("<h1>Content</h1>")

    wifi_setup.send_file(client, str(file_path), "text/html")
    assert client.send.call_count >= 2

    # test fallback
    client.reset_mock()
    wifi_setup.send_file(client, str(tmp_path / "nonexistent.html"), "text/html", fallback="fallback")
    assert client.send.call_count == 2

    # test 404
    client.reset_mock()
    wifi_setup.send_file(client, str(tmp_path / "nonexistent.html"), "text/html", fallback=None)
    assert client.send.call_count == 1


def test_ensure_wifi():
    with patch("wifi_setup.load_credentials", return_value=("SSID", "PASS")):
        with patch("wifi_setup.connect_wifi", return_value=True):
            wifi_setup.ensure_wifi()

    with patch("wifi_setup.load_credentials", return_value=None):
        with patch("wifi_setup.start_setup_ap") as mock_ap:
            wifi_setup.ensure_wifi()
            mock_ap.assert_called_once()
