package de.menschomat.plantage.sensor;

import java.time.OffsetDateTime;
import java.util.UUID;

public record MetricReadingResponse(
        UUID id,
        UUID metricId,
        String metricKey,
        String metricType,
        OffsetDateTime measuredAt,
        OffsetDateTime receivedAt,
        Integer rawValue,
        Double numericValue,
        String unit
) {
    public static MetricReadingResponse from(MetricReading reading) {
        return new MetricReadingResponse(
                reading.id,
                reading.metric.id,
                reading.metric.metricKey,
                reading.metric.type,
                reading.measuredAt,
                reading.receivedAt,
                reading.rawValue,
                reading.numericValue,
                reading.unit
        );
    }
}
