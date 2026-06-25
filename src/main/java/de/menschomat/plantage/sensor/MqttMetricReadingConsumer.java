package de.menschomat.plantage.sensor;

import com.fasterxml.jackson.databind.ObjectMapper;
import jakarta.enterprise.context.ApplicationScoped;
import org.eclipse.microprofile.reactive.messaging.Incoming;
import org.jboss.logging.Logger;

@ApplicationScoped
public class MqttMetricReadingConsumer {
    private static final Logger LOG = Logger.getLogger(MqttMetricReadingConsumer.class);

    private final ObjectMapper objectMapper;
    private final MetricReadingIngestor ingestor;

    public MqttMetricReadingConsumer(ObjectMapper objectMapper, MetricReadingIngestor ingestor) {
        this.objectMapper = objectMapper;
        this.ingestor = ingestor;
    }

    @Incoming("sensor-readings")
    public void consume(String message) {
        try {
            MetricReadingPayload payload = objectMapper.readValue(message, MetricReadingPayload.class);
            MetricReading reading = ingestor.ingest(payload);
            LOG.debugf("Stored metric reading %s for metric %s", reading.id, reading.metric.id);
        } catch (Exception exception) {
            LOG.warnf(exception, "Rejected MQTT metric reading: %s", message);
        }
    }
}
