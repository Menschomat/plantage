package de.menschomat.plantage.sensor;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.ObjectMapper;
import jakarta.enterprise.context.ApplicationScoped;
import jakarta.transaction.Transactional;
import jakarta.ws.rs.BadRequestException;
import jakarta.ws.rs.ForbiddenException;
import jakarta.ws.rs.NotFoundException;

import java.time.OffsetDateTime;

@ApplicationScoped
public class MetricReadingIngestor {
    private final ObjectMapper objectMapper;
    private final ReadingEventBroadcaster broadcaster;

    public MetricReadingIngestor(ObjectMapper objectMapper, ReadingEventBroadcaster broadcaster) {
        this.objectMapper = objectMapper;
        this.broadcaster = broadcaster;
    }

    @Transactional
    public MetricReading ingest(MetricReadingPayload payload) {
        validate(payload);

        SensorDevice device = SensorDevice.find("deviceKey", payload.deviceKey()).firstResult();
        if (device == null) {
            throw new NotFoundException("Sensor device %s was not found.".formatted(payload.deviceKey()));
        }

        if (!TokenHasher.matches(payload.token(), device.tokenHash)) {
            throw new ForbiddenException("Invalid sensor device token.");
        }

        Metric metric = Metric.find("device = ?1 and metricKey = ?2", device, payload.sensorKey()).firstResult();
        if (metric == null) {
            metric = new Metric();
            metric.device = device;
            metric.metricKey = payload.sensorKey();
            metric.type = payload.type();
            metric.name = payload.sensorKey();
            metric.unit = payload.unit();
            metric.persist();
        }

        if (!metric.type.equals(payload.type())) {
            throw new BadRequestException("Reading type %s does not match metric type %s."
                    .formatted(payload.type(), metric.type));
        }

        MetricReading reading = new MetricReading();
        reading.metric = metric;
        reading.measuredAt = payload.measuredAt() == null ? OffsetDateTime.now() : payload.measuredAt();
        reading.rawValue = payload.raw();
        reading.numericValue = payload.value();
        reading.unit = payload.unit();
        reading.payload = toJson(payload);
        reading.persist();

        device.lastSeenAt = reading.receivedAt;
        if (payload.ipAddress() != null && !payload.ipAddress().isBlank()) {
            device.ipAddress = payload.ipAddress();
        }
        broadcaster.publish(MetricReadingResponse.from(reading));
        return reading;
    }

    private String toJson(MetricReadingPayload payload) {
        try {
            return objectMapper.writeValueAsString(payload);
        } catch (JsonProcessingException exception) {
            throw new BadRequestException("Unable to serialize reading payload.", exception);
        }
    }

    private void validate(MetricReadingPayload payload) {
        if (payload == null
                || isBlank(payload.deviceKey())
                || isBlank(payload.sensorKey())
                || isBlank(payload.type())
                || payload.value() == null
                || isBlank(payload.unit())
                || isBlank(payload.token())) {
            throw new BadRequestException("Invalid metric reading payload.");
        }
    }

    private boolean isBlank(String value) {
        return value == null || value.isBlank();
    }
}
