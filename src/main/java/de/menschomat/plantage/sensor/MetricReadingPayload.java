package de.menschomat.plantage.sensor;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;

import java.time.OffsetDateTime;

public record MetricReadingPayload(
        @NotBlank String deviceKey,
        @NotBlank String sensorKey, // Kept as sensorKey to preserve ESP32 compatibility
        @NotBlank String type,
        Integer raw,
        @NotNull Double value,
        @NotBlank String unit,
        OffsetDateTime measuredAt,
        @NotBlank String token
) {
}
