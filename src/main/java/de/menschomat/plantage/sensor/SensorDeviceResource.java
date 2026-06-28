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
import jakarta.ws.rs.core.MediaType;
import jakarta.ws.rs.core.Response;
import org.eclipse.microprofile.openapi.annotations.Operation;
import org.eclipse.microprofile.openapi.annotations.responses.APIResponse;

import jakarta.ws.rs.ForbiddenException;
import jakarta.ws.rs.HeaderParam;
import jakarta.ws.rs.QueryParam;
import java.net.URI;
import java.time.OffsetDateTime;
import java.util.List;
import java.util.UUID;

@Path("/api/v1/sensor-devices")
@Produces(MediaType.APPLICATION_JSON)
@Consumes(MediaType.APPLICATION_JSON)
public class SensorDeviceResource {
    private final MetricReadingIngestor ingestor;
    private final SnapshotStorageService storageService;

    public SensorDeviceResource(MetricReadingIngestor ingestor, SnapshotStorageService storageService) {
        this.ingestor = ingestor;
        this.storageService = storageService;
    }

    @POST
    @Path("/{deviceKey}/readings")
    @Operation(summary = "Ingest sensor reading over REST HTTP")
    @APIResponse(responseCode = "200", description = "Reading ingested successfully")
    public Response ingestTelemetry(@PathParam("deviceKey") String deviceKey, @Valid MetricReadingPayload payload) {
        MetricReading reading = ingestor.ingest(payload);
        return Response.ok(MetricReadingResponse.from(reading)).build();
    }

    @POST
    @Path("/{deviceKey}/snapshots")
    @Consumes(MediaType.WILDCARD)
    @Transactional
    @Operation(summary = "Upload camera snapshot for a sensor device")
    public Response uploadSnapshot(
            @PathParam("deviceKey") String deviceKey,
            @HeaderParam("X-Device-Token") String tokenHeader,
            @QueryParam("token") String tokenQuery,
            byte[] imageBytes
    ) {
        String token = tokenHeader != null ? tokenHeader : tokenQuery;
        SensorDevice device = SensorDevice.find("deviceKey", deviceKey).firstResult();
        if (device == null) {
            throw new NotFoundException("Sensor device %s was not found.".formatted(deviceKey));
        }

        if (token == null || !TokenHasher.matches(token, device.tokenHash)) {
            throw new ForbiddenException("Invalid sensor device token.");
        }

        UUID snapshotId = UUID.randomUUID();
        storageService.save(snapshotId, imageBytes);

        DeviceSnapshot snapshot = new DeviceSnapshot();
        snapshot.id = snapshotId;
        snapshot.device = device;
        snapshot.capturedAt = OffsetDateTime.now();
        snapshot.persist();

        device.lastSeenAt = snapshot.capturedAt;

        return Response.ok(DeviceSnapshotResponse.from(snapshot)).build();
    }

    @GET
    @Path("/{id}/snapshots")
    @Operation(summary = "List snapshots for a sensor device")
    public List<DeviceSnapshotResponse> listSnapshots(@PathParam("id") UUID id, @QueryParam("limit") Integer limit) {
        findDevice(id);
        int max = limit == null ? 20 : Math.max(1, Math.min(limit, 100));
        return DeviceSnapshot.<DeviceSnapshot>find("device.id = ?1 order by capturedAt desc", id)
                .page(0, max)
                .list()
                .stream()
                .map(DeviceSnapshotResponse::from)
                .toList();
    }

    @GET
    @Operation(summary = "List sensor devices")
    public List<SensorDeviceResponse> list() {
        return SensorDevice.<SensorDevice>listAll().stream()
                .map(SensorDeviceResponse::from)
                .toList();
    }

    @POST
    @Transactional
    @Operation(summary = "Create a sensor device")
    @APIResponse(responseCode = "201", description = "Sensor device created")
    public Response create(@Valid SensorDeviceRequest request) {
        ensureUniqueDeviceKey(request.deviceKey(), null);

        String deviceToken = DeviceTokenGenerator.generate();
        SensorDevice device = new SensorDevice();
        apply(request, device);
        device.tokenHash = TokenHasher.hash(deviceToken);
        device.persist();

        return Response.created(URI.create("/api/v1/sensor-devices/" + device.id))
                .entity(SensorDeviceResponse.from(device, deviceToken))
                .build();
    }

    @GET
    @Path("/{id}")
    @Operation(summary = "Get a sensor device")
    public SensorDeviceResponse get(@PathParam("id") UUID id) {
        return SensorDeviceResponse.from(findDevice(id));
    }

    @PUT
    @Path("/{id}")
    @Transactional
    @Operation(summary = "Update a sensor device")
    public SensorDeviceResponse update(@PathParam("id") UUID id, @Valid SensorDeviceRequest request) {
        SensorDevice device = findDevice(id);
        ensureUniqueDeviceKey(request.deviceKey(), id);
        apply(request, device);
        return SensorDeviceResponse.from(device);
    }

    @POST
    @Path("/{id}/token")
    @Consumes(MediaType.WILDCARD)
    @Transactional
    @Operation(summary = "Rotate a sensor device token")
    public SensorDeviceResponse rotateToken(@PathParam("id") UUID id) {
        SensorDevice device = findDevice(id);
        String deviceToken = DeviceTokenGenerator.generate();
        device.tokenHash = TokenHasher.hash(deviceToken);
        return SensorDeviceResponse.from(device, deviceToken);
    }

    @DELETE
    @Path("/{id}")
    @Transactional
    @Operation(summary = "Delete a sensor device")
    public Response delete(@PathParam("id") UUID id) {
        SensorDevice device = findDevice(id);
        device.delete();
        return Response.noContent().build();
    }

    public static SensorDevice findDevice(UUID id) {
        SensorDevice device = SensorDevice.findById(id);
        if (device == null) {
            throw new NotFoundException("Sensor device %s was not found.".formatted(id));
        }
        return device;
    }

    private void apply(SensorDeviceRequest request, SensorDevice device) {
        device.deviceKey = request.deviceKey();
        device.name = request.name();
        device.mqttUsername = request.mqttUsername();
    }

    private void ensureUniqueDeviceKey(String deviceKey, UUID currentId) {
        SensorDevice existing = SensorDevice.find("deviceKey", deviceKey).firstResult();
        if (existing != null && !existing.id.equals(currentId)) {
            throw new ConflictException("Sensor device key already exists.");
        }
    }
}
