package de.menschomat.plantage.plant;

import de.menschomat.plantage.common.ConflictException;
import de.menschomat.plantage.location.Location;
import de.menschomat.plantage.location.LocationResource;
import de.menschomat.plantage.sensor.DeviceCameraRequest;
import de.menschomat.plantage.sensor.DevicePlantCamera;
import de.menschomat.plantage.sensor.DeviceSnapshot;
import de.menschomat.plantage.sensor.DeviceSnapshotResponse;
import de.menschomat.plantage.sensor.PlantMetric;
import de.menschomat.plantage.sensor.SensorDevice;
import de.menschomat.plantage.sensor.SensorDeviceResource;
import de.menschomat.plantage.sensor.SensorDeviceResponse;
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

@Path("/api/v1/plants")
@Produces(MediaType.APPLICATION_JSON)
@Consumes(MediaType.APPLICATION_JSON)
public class PlantResource {
    @GET
    @Operation(summary = "List plants")
    public List<PlantResponse> list() {
        return Plant.<Plant>listAll().stream()
                .map(PlantResponse::from)
                .toList();
    }

    @POST
    @Transactional
    @Operation(summary = "Create a plant")
    @APIResponse(responseCode = "201", description = "Plant created")
    @APIResponse(responseCode = "400", description = "Invalid request")
    @APIResponse(responseCode = "404", description = "Location not found")
    public Response create(@Valid PlantRequest request) {
        Plant plant = new Plant();
        apply(request, plant);
        plant.persist();
        return Response.created(URI.create("/api/v1/plants/" + plant.id))
                .entity(PlantResponse.from(plant))
                .build();
    }

    @GET
    @Path("/{id}")
    @Operation(summary = "Get a plant")
    @APIResponse(responseCode = "404", description = "Plant not found")
    public PlantResponse get(@PathParam("id") UUID id) {
        return PlantResponse.from(findPlant(id));
    }

    @PUT
    @Path("/{id}")
    @Transactional
    @Operation(summary = "Update a plant")
    @APIResponse(responseCode = "400", description = "Invalid request")
    @APIResponse(responseCode = "404", description = "Plant or location not found")
    public PlantResponse update(@PathParam("id") UUID id, @Valid PlantRequest request) {
        Plant plant = findPlant(id);
        apply(request, plant);
        return PlantResponse.from(plant);
    }

    @DELETE
    @Path("/{id}")
    @Transactional
    @Operation(summary = "Delete a plant")
    @APIResponse(responseCode = "204", description = "Plant deleted")
    @APIResponse(responseCode = "404", description = "Plant not found")
    public Response delete(@PathParam("id") UUID id) {
        Plant plant = findPlant(id);
        plant.delete();
        return Response.noContent().build();
    }

    @GET
    @Path("/{id}/cameras")
    @Operation(summary = "List camera devices assigned to a plant")
    public List<SensorDeviceResponse> listCameras(@PathParam("id") UUID id) {
        findPlant(id);
        List<DevicePlantCamera> assignments = DevicePlantCamera.list("plant.id", id);
        return assignments.stream()
                .map(a -> SensorDeviceResponse.from(a.device))
                .toList();
    }

    @POST
    @Path("/{id}/cameras")
    @Transactional
    @Operation(summary = "Assign a camera device to a plant")
    public Response assignCamera(@PathParam("id") UUID id, @Valid DeviceCameraRequest request) {
        Plant plant = findPlant(id);
        SensorDevice device = SensorDeviceResource.findDevice(request.deviceId());

        DevicePlantCamera existing = DevicePlantCamera.find("plant.id = ?1 and device.id = ?2", id, request.deviceId()).firstResult();
        if (existing != null) {
            throw new ConflictException("Camera device is already assigned to this plant.");
        }

        DevicePlantCamera assignment = new DevicePlantCamera();
        assignment.plant = plant;
        assignment.device = device;
        assignment.persist();

        return Response.created(URI.create("/api/v1/plants/" + id + "/cameras/" + device.id))
                .entity(SensorDeviceResponse.from(device))
                .build();
    }

    @DELETE
    @Path("/{id}/cameras/{deviceId}")
    @Transactional
    @Operation(summary = "Unassign a camera device from a plant")
    public Response unassignCamera(@PathParam("id") UUID id, @PathParam("deviceId") UUID deviceId) {
        findPlant(id);
        SensorDeviceResource.findDevice(deviceId);
        DevicePlantCamera assignment = DevicePlantCamera.find("plant.id = ?1 and device.id = ?2", id, deviceId).firstResult();
        if (assignment == null) {
            throw new NotFoundException("Camera assignment not found.");
        }
        assignment.delete();
        return Response.noContent().build();
    }

    @GET
    @Path("/{id}/snapshots")
    @Operation(summary = "List camera snapshots for a plant")
    public List<DeviceSnapshotResponse> listSnapshots(@PathParam("id") UUID id, @QueryParam("limit") Integer limit) {
        findPlant(id);
        int max = limit == null ? 20 : Math.max(1, Math.min(limit, 100));

        List<DevicePlantCamera> cameraAssignments = DevicePlantCamera.list("plant.id", id);
        List<UUID> deviceIds;
        if (!cameraAssignments.isEmpty()) {
            deviceIds = cameraAssignments.stream().map(a -> a.device.id).toList();
        } else {
            List<PlantMetric> metrics = PlantMetric.list("plant.id", id);
            deviceIds = metrics.stream().map(m -> m.metric.device.id).distinct().toList();
        }

        if (deviceIds.isEmpty()) {
            return List.of();
        }

        return DeviceSnapshot.<DeviceSnapshot>find("device.id in ?1 order by capturedAt desc", deviceIds)
                .page(0, max)
                .list()
                .stream()
                .map(DeviceSnapshotResponse::from)
                .toList();
    }

    public static Plant findPlant(UUID id) {
        Plant plant = Plant.findById(id);
        if (plant == null) {
            throw new NotFoundException("Plant %s was not found.".formatted(id));
        }
        return plant;
    }

    private void apply(PlantRequest request, Plant plant) {
        Location location = LocationResource.findLocation(request.locationId());
        plant.name = request.name();
        plant.species = request.species();
        plant.notes = request.notes();
        plant.location = location;
    }
}
