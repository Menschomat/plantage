import os
import sys
import pytest
from unittest.mock import patch, MagicMock

sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), "../..")))

from tools.mock_device import load_env_file, calculate_raw_from_percent, MoistureSimulator


def test_calculate_raw_from_percent():
    assert calculate_raw_from_percent(0.0, dry_raw=3200, wet_raw=1200) == 3200
    assert calculate_raw_from_percent(100.0, dry_raw=3200, wet_raw=1200) == 1200
    assert calculate_raw_from_percent(50.0, dry_raw=3200, wet_raw=1200) == 2200


def test_load_env_file(tmp_path, monkeypatch):
    env_file = tmp_path / ".env"
    env_file.write_text("TEST_MOCK_ENV_KEY=mock_val\n# comment line\nINVALID_LINE\n")

    monkeypatch.delenv("TEST_MOCK_ENV_KEY", raising=False)
    load_env_file(str(env_file))
    assert os.environ.get("TEST_MOCK_ENV_KEY") == "mock_val"

    # test missing file
    load_env_file(str(tmp_path / "nonexistent.env"))


def test_moisture_simulator_drying():
    sim = MoistureSimulator(mode="drying")
    sim.current_percent = 20.1
    raw, percent = sim.next_reading()
    # Moisture should have dropped below 20 and triggered watering resetting to > 80%
    assert percent >= 80.0
    assert raw < 2000


def test_moisture_simulator_sine():
    sim = MoistureSimulator(mode="sine")
    raw, percent = sim.next_reading()
    assert 20.0 <= percent <= 90.0
    assert isinstance(raw, int)


def test_moisture_simulator_random():
    sim = MoistureSimulator(mode="random")
    raw, percent = sim.next_reading()
    assert 30.0 <= percent <= 80.0


def test_post_telemetry_and_snapshot():
    from tools.mock_device import post_telemetry, post_snapshot, SAMPLE_JPEG
    with patch("urllib.request.urlopen") as mock_urlopen:
        mock_response = MagicMock()
        mock_response.status = 200
        mock_urlopen.return_value.__enter__.return_value = mock_response

        assert post_telemetry("http://localhost:8080/api/v1/sensor-devices/test/readings", {"key": "val"}) is True
        assert post_snapshot("http://localhost:8080/api/v1/sensor-devices/test/snapshots", "token", SAMPLE_JPEG) is True
