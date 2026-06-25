package de.menschomat.plantage.sensor;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;

import java.util.UUID;

public record MetricRequest(
        @NotNull UUID deviceId,
        @NotBlank String metricKey,
        @NotBlank String type,
        @NotBlank String name,
        @NotBlank String unit
) {
}
