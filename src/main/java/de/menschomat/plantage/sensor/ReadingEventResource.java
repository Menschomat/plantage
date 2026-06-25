package de.menschomat.plantage.sensor;

import io.smallrye.mutiny.Multi;
import jakarta.ws.rs.GET;
import jakarta.ws.rs.Path;
import jakarta.ws.rs.Produces;
import jakarta.ws.rs.core.MediaType;
import org.eclipse.microprofile.openapi.annotations.Operation;
import org.jboss.resteasy.reactive.RestStreamElementType;

/**
 * SSE endpoint that streams {@link MetricReadingResponse} events to
 * connected browser clients in real time.
 *
 * <p>Each event payload is a JSON-serialised {@link MetricReadingResponse}.
 * The browser's native {@code EventSource} API reconnects automatically
 * if the connection is dropped.
 *
 * <p>Multi-tenant note: to scope events per tenant, inject the tenant
 * context here and filter the {@link Multi} before returning it.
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
    public Multi<MetricReadingResponse> stream() {
        return broadcaster.stream();
    }
}
