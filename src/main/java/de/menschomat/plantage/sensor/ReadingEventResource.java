package de.menschomat.plantage.sensor;

import io.smallrye.mutiny.Multi;
import jakarta.ws.rs.GET;
import jakarta.ws.rs.Path;
import jakarta.ws.rs.Produces;
import jakarta.ws.rs.core.MediaType;
import org.eclipse.microprofile.openapi.annotations.Operation;
import org.jboss.resteasy.reactive.RestStreamElementType;

import java.time.Duration;

/**
 * SSE endpoint that streams {@link SseMessage} events to connected browser clients.
 *
 * <p>Two event types are emitted:
 * <ul>
 *   <li>{@code reading} — a new {@link MetricReadingResponse} was ingested.</li>
 *   <li>{@code heartbeat} — sent every 15 seconds so that proxy buffers are
 *       flushed immediately on connect, keeping the {@code EventSource} in the
 *       {@code OPEN} state even when no sensor data is flowing.</li>
 * </ul>
 *
 * <p>Multi-tenant note: to scope events per tenant, filter the readings
 * {@link Multi} by tenant context before merging.
 */
@Path("/api/v1/events")
public class ReadingEventResource {

    private final ReadingEventBroadcaster broadcaster;

    public ReadingEventResource(ReadingEventBroadcaster broadcaster) {
        this.broadcaster = broadcaster;
    }

    @GET
    @Path("/readings")
    @Produces(MediaType.SERVER_SENT_EVENTS)
    @RestStreamElementType(MediaType.APPLICATION_JSON)
    @Operation(summary = "Stream live metric readings via SSE")
    public Multi<SseMessage> stream() {
        Multi<SseMessage> readings = broadcaster.stream()
                .map(SseMessage::reading);

        Multi<SseMessage> heartbeats = Multi.createFrom().ticks()
                .every(Duration.ofSeconds(15))
                .map(ignored -> SseMessage.heartbeat());

        return Multi.createBy().merging().streams(heartbeats, readings);
    }
}
