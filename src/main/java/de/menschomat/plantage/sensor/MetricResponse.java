package de.menschomat.plantage.sensor;

import java.time.OffsetDateTime;
import java.util.UUID;

public record MetricResponse(
        UUID id,
        UUID deviceId,
        String deviceKey,
        String metricKey,
        String type,
        String name,
        String unit,
        OffsetDateTime createdAt,
        OffsetDateTime updatedAt
) {
    public static MetricResponse from(Metric metric) {
        return new MetricResponse(
                metric.id,
                metric.device.id,
                metric.device.deviceKey,
                metric.metricKey,
                metric.type,
                metric.name,
                metric.unit,
                metric.createdAt,
                metric.updatedAt
        );
    }
}
