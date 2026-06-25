package de.menschomat.plantage.sensor;

import java.time.OffsetDateTime;
import java.util.UUID;

public record PlantMetricResponse(
        UUID id,
        UUID plantId,
        UUID metricId,
        String metricName,
        String metricType,
        String deviceKey,
        OffsetDateTime createdAt
) {
    public static PlantMetricResponse from(PlantMetric assignment) {
        return new PlantMetricResponse(
                assignment.id,
                assignment.plant.id,
                assignment.metric.id,
                assignment.metric.name,
                assignment.metric.type,
                assignment.metric.device.deviceKey,
                assignment.createdAt
        );
    }
}
