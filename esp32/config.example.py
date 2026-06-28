WIFI_TIMEOUT_MS = 15000

# Used when no saved Wi-Fi credentials work.
AP_SSID = "plantage-setup"
AP_PASSWORD = "plantage"

# Long-press BOOT button (GPIO0) for 3 seconds to reset saved Wi-Fi & device credentials
RESET_BUTTON_PIN = 0
RESET_BUTTON_HOLD_S = 3

# ESP32-S3 GPIO4 is ADC1_CH3. It is suitable for analog reads while Wi-Fi is active.
SENSOR_PIN = 4
SAMPLE_INTERVAL_MS = 5000
SAMPLES_PER_READING = 8
SENSOR_TYPE = "soil_moisture"
SENSOR_UNIT = "percent"

# Replace these with values measured from your own sensor.
# Capacitive moisture sensors commonly read higher when dry and lower when wet,
# but the conversion also works if your sensor behaves the other way around.
DRY_RAW = 3200
WET_RAW = 1200
