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
        @NotBlank String token,
        String ipAddress
) {
    public MetricReadingPayload(
            String deviceKey,
            String sensorKey,
            String type,
            Integer raw,
            Double value,
            String unit,
            OffsetDateTime measuredAt,
            String token
    ) {
        this(deviceKey, sensorKey, type, raw, value, unit, measuredAt, token, null);
    }
}
