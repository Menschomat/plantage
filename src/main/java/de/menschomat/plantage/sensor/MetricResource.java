package de.menschomat.plantage.sensor;

import de.menschomat.plantage.common.ConflictException;
import jakarta.transaction.Transactional;
import jakarta.validation.Valid;
import jakarta.ws.rs.Consumes;
import jakarta.ws.rs.DELETE;
import jakarta.ws.rs.GET;
import jakarta.ws.rs.NotFoundException;
import jakarta.ws.rs.POST;
import jakarta.ws.rs.PUT;
import jakarta.ws.rs.Path;
import jakarta.ws.rs.PathParam;
import jakarta.ws.rs.Produces;
import jakarta.ws.rs.QueryParam;
import jakarta.ws.rs.core.MediaType;
import jakarta.ws.rs.core.Response;
import org.eclipse.microprofile.openapi.annotations.Operation;
import org.eclipse.microprofile.openapi.annotations.responses.APIResponse;

import java.net.URI;
import java.util.List;
import java.util.UUID;

@Path("/api/v1/metrics")
@Produces(MediaType.APPLICATION_JSON)
@Consumes(MediaType.APPLICATION_JSON)
public class MetricResource {
    @GET
    @Operation(summary = "List metrics")
    public List<MetricResponse> list(@QueryParam("deviceId") UUID deviceId) {
        List<Metric> metrics = deviceId == null
                ? Metric.listAll()
                : Metric.list("device.id", deviceId);
        return metrics.stream().map(MetricResponse::from).toList();
    }

    @POST
    @Transactional
    @Operation(summary = "Create a metric")
    @APIResponse(responseCode = "201", description = "Metric created")
    public Response create(@Valid MetricRequest request) {
        Metric metric = new Metric();
        apply(request, metric);
        ensureUniqueMetricKey(metric.device, request.metricKey(), null);
        metric.persist();
        return Response.created(URI.create("/api/v1/metrics/" + metric.id))
                .entity(MetricResponse.from(metric))
                .build();
    }

    @GET
    @Path("/{id}")
    @Operation(summary = "Get a metric")
    public MetricResponse get(@PathParam("id") UUID id) {
        return MetricResponse.from(findMetric(id));
    }

    @PUT
    @Path("/{id}")
    @Transactional
    @Operation(summary = "Update a metric")
    public MetricResponse update(@PathParam("id") UUID id, @Valid MetricRequest request) {
        Metric metric = findMetric(id);
        apply(request, metric);
        ensureUniqueMetricKey(metric.device, request.metricKey(), id);
        return MetricResponse.from(metric);
    }

    @DELETE
    @Path("/{id}")
    @Transactional
    @Operation(summary = "Delete a metric")
    public Response delete(@PathParam("id") UUID id) {
        Metric metric = findMetric(id);
        metric.delete();
        return Response.noContent().build();
    }

    @GET
    @Path("/{id}/readings")
    @Operation(summary = "List recent metric readings")
    public List<MetricReadingResponse> listReadings(@PathParam("id") UUID id, @QueryParam("limit") Integer limit) {
        findMetric(id);
        int readingLimit = limit == null ? 50 : Math.max(1, Math.min(limit, 500));
        return MetricReading.<MetricReading>find("metric.id = ?1 order by measuredAt desc", id)
                .page(0, readingLimit)
                .list()
                .stream()
                .map(MetricReadingResponse::from)
                .toList();
    }

    @GET
    @Path("/{id}/readings/latest")
    @Operation(summary = "Get latest metric reading")
    public MetricReadingResponse latestReading(@PathParam("id") UUID id) {
        findMetric(id);
        MetricReading reading = MetricReading.<MetricReading>find("metric.id = ?1 order by measuredAt desc", id)
                .firstResult();
        if (reading == null) {
            throw new NotFoundException("No readings were found for metric %s.".formatted(id));
        }
        return MetricReadingResponse.from(reading);
    }

    public static Metric findMetric(UUID id) {
        Metric metric = Metric.findById(id);
        if (metric == null) {
            throw new NotFoundException("Metric %s was not found.".formatted(id));
        }
        return metric;
    }

    private void apply(MetricRequest request, Metric metric) {
        metric.device = SensorDeviceResource.findDevice(request.deviceId());
        metric.metricKey = request.metricKey();
        metric.type = request.type();
        metric.name = request.name();
        metric.unit = request.unit();
    }

    private void ensureUniqueMetricKey(SensorDevice device, String metricKey, UUID currentId) {
        Metric existing = Metric.find("device = ?1 and metricKey = ?2", device, metricKey).firstResult();
        if (existing != null && !existing.id.equals(currentId)) {
            throw new ConflictException("Metric key already exists on this device.");
        }
    }
}
