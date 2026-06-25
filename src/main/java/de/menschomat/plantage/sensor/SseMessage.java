package de.menschomat.plantage.sensor;

import com.fasterxml.jackson.annotation.JsonInclude;

/**
 * Envelope for all SSE events sent to the frontend.
 *
 * <ul>
 *   <li>{@code type = "reading"} — a new metric reading was ingested.</li>
 *   <li>{@code type = "heartbeat"} — a periodic keep-alive to flush
 *       proxy buffers and let the client confirm the connection is live.</li>
 * </ul>
 */
@JsonInclude(JsonInclude.Include.NON_NULL)
public record SseMessage(String type, MetricReadingResponse reading) {

    public static SseMessage reading(MetricReadingResponse reading) {
        return new SseMessage("reading", reading);
    }

    public static SseMessage heartbeat() {
        return new SseMessage("heartbeat", null);
    }
}
