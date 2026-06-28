import os
import sys
import json
import pytest
from unittest.mock import MagicMock, patch

sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), "..")))

import main


def test_clamp():
    assert main.clamp(150, 0, 100) == 100
    assert main.clamp(-50, 0, 100) == 0
    assert main.clamp(50, 0, 100) == 50


def test_moisture_percent():
    with patch.object(main, "DRY_RAW", 3200), patch.object(main, "WET_RAW", 1200):
        assert main.moisture_percent(3200) == 0.0
        assert main.moisture_percent(1200) == 100.0
        assert main.moisture_percent(2200) == 50.0
        assert main.moisture_percent(4000) == 0.0
        assert main.moisture_percent(500) == 100.0

    with patch.object(main, "DRY_RAW", 1000), patch.object(main, "WET_RAW", 1000):
        assert main.moisture_percent(1000) is None


def test_read_raw_12bit():
    adc_u16 = MagicMock()
    adc_u16.read_u16.return_value = 65535
    assert main.read_raw_12bit(adc_u16) == 4095

    adc_legacy = MagicMock(spec=["read"])
    adc_legacy.read.return_value = 2048
    assert main.read_raw_12bit(adc_legacy) == 2048


def test_read_average():
    adc = MagicMock()
    adc.read_u16.return_value = 32767 # ~2047
    with patch("time.sleep"):
        avg = main.read_average(adc, sample_count=4)
        assert avg == 2047


def test_configure_adc():
    with patch("main.ADC") as mock_adc_cls:
        adc_inst = MagicMock()
        mock_adc_cls.return_value = adc_inst
        res = main.configure_adc(4)
        assert res == adc_inst
        adc_inst.atten.assert_called_once()


def test_load_device_config(tmp_path, monkeypatch):
    config_file = tmp_path / "device_config.json"
    config_file.write_text(json.dumps({"mqttHost": "localhost", "deviceKey": "dev1"}))
    monkeypatch.setattr(main, "DEVICE_CONFIG_FILE", str(config_file))
    assert main.load_device_config() == {"mqttHost": "localhost", "deviceKey": "dev1"}

    monkeypatch.setattr(main, "DEVICE_CONFIG_FILE", str(tmp_path / "nonexistent.json"))
    assert main.load_device_config() == {}


def test_measured_at():
    with patch("time.gmtime", return_value=(2026, 6, 28, 13, 30, 0, 6, 179)):
        assert main.measured_at() == "2026-06-28T13:30:00Z"

    with patch("time.gmtime", return_value=(2020, 1, 1, 0, 0, 0, 2, 1)):
        assert main.measured_at() is None


def test_get_device_ip():
    with patch.dict(sys.modules, {"network": MagicMock()}):
        import network
        mock_wlan = MagicMock()
        network.WLAN.return_value = mock_wlan
        mock_wlan.isconnected.return_value = True
        mock_wlan.ifconfig.return_value = ("192.168.1.50", "255.255.255.0", "192.168.1.1", "8.8.8.8")
        assert main.get_device_ip() == "192.168.1.50"


@patch("main.urequests.post")
def test_post_reading(mock_post):
    config = {
        "apiUrl": "http://localhost:8080",
        "deviceKey": "esp32-1",
        "deviceToken": "token123",
    }
    with patch("main.measured_at", return_value="2026-06-28T13:30:00Z"), patch("main.get_device_ip", return_value="192.168.1.50"):
        main.post_reading(config, 2000, 50.0)
        mock_post.assert_called_once()
        args, kwargs = mock_post.call_args
        assert args[0] == "http://localhost:8080/api/v1/sensor-devices/esp32-1/readings"
        assert "192.168.1.50" in kwargs["data"]


@patch("main.urequests.post")
def test_post_reading_incomplete(mock_post):
    config = {"apiUrl": "http://localhost:8080"} # missing deviceKey and deviceToken
    main.post_reading(config, 2000, 50.0)
    mock_post.assert_not_called()


@patch("main.configure_adc")
@patch("main.read_average", return_value=2000)
@patch("main.post_reading")
@patch("time.sleep", side_effect=KeyboardInterrupt)
def test_run(mock_sleep, mock_post_read, mock_read, mock_cfg):
    with pytest.raises(KeyboardInterrupt):
        main.run()
    mock_cfg.assert_called_once()
    mock_read.assert_called_once()
    mock_post_read.assert_called_once()

