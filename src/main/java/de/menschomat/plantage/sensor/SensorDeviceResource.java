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

import java.net.URI;
import java.util.List;
import java.util.UUID;

@Path("/api/v1/sensor-devices")
@Produces(MediaType.APPLICATION_JSON)
@Consumes(MediaType.APPLICATION_JSON)
public class SensorDeviceResource {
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
