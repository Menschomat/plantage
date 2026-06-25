package de.menschomat.plantage.sensor;

import io.smallrye.mutiny.Multi;
import io.smallrye.mutiny.operators.multi.processors.BroadcastProcessor;
import jakarta.enterprise.context.ApplicationScoped;

/**
 * Application-scoped hot publisher that fans out every newly ingested
 * {@link MetricReadingResponse} to all active SSE subscribers.
 *
 * <p>When multi-tenancy is introduced, the {@link #stream()} call site
 * (in {@link ReadingEventResource}) can filter the returned {@link Multi}
 * by tenant without any changes to this class.
 */
@ApplicationScoped
public class ReadingEventBroadcaster {

    private final BroadcastProcessor<MetricReadingResponse> processor =
            BroadcastProcessor.create();

    /**
     * Publishes a reading to all currently connected SSE clients.
     * Must be called from a non-blocking or worker thread (the ingestor
     * is already called from the MQTT consumer thread-pool).
     */
    public void publish(MetricReadingResponse reading) {
        processor.onNext(reading);
    }

    /**
     * Returns the shared {@link Multi} stream of readings.
     * Each SSE subscription receives events published after it subscribes.
     */
    public Multi<MetricReadingResponse> stream() {
        return processor;
    }
}
