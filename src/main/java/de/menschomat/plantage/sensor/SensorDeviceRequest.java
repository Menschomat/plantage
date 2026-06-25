package de.menschomat.plantage.sensor;

import jakarta.validation.constraints.NotBlank;

public record SensorDeviceRequest(
        @NotBlank String deviceKey,
        @NotBlank String name,
        String mqttUsername
) {
}
