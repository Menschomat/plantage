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


@patch("main.publish")
def test_publish_reading(mock_publish):
    config = {
        "mqttHost": "mqtt.example.com",
        "mqttPort": 8883,
        "deviceKey": "esp32-1",
        "deviceToken": "token123",
        "mqttUsername": "user",
        "mqttPassword": "pwd",
    }
    with patch("main.measured_at", return_value="2026-06-28T13:30:00Z"):
        main.publish_reading(config, 2000, 50.0)
        mock_publish.assert_called_once()
        args = mock_publish.call_args[0]
        assert args[0] == "mqtt.example.com"
        assert args[1] == 8883
        assert args[4] == "plantage/devices/esp32-1/sensors/soil-1/readings"


@patch("main.publish")
def test_publish_reading_incomplete(mock_publish):
    config = {"mqttHost": "mqtt.example.com"} # missing deviceKey and deviceToken
    main.publish_reading(config, 2000, 50.0)
    mock_publish.assert_not_called()


@patch("main.configure_adc")
@patch("main.read_average", return_value=2000)
@patch("main.publish_reading")
@patch("time.sleep", side_effect=KeyboardInterrupt)
def test_run(mock_sleep, mock_pub, mock_read, mock_cfg):
    with pytest.raises(KeyboardInterrupt):
        main.run()
    mock_cfg.assert_called_once()
    mock_read.assert_called_once()
    mock_pub.assert_called_once()

