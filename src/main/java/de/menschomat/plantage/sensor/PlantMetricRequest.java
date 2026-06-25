package de.menschomat.plantage.sensor;

import jakarta.validation.constraints.NotNull;

import java.util.UUID;

public record PlantMetricRequest(@NotNull UUID metricId) {
}
