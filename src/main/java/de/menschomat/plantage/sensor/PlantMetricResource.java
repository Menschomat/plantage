package de.menschomat.plantage.sensor;

import de.menschomat.plantage.common.ConflictException;
import de.menschomat.plantage.plant.Plant;
import de.menschomat.plantage.plant.PlantResource;
import jakarta.transaction.Transactional;
import jakarta.validation.Valid;
import jakarta.ws.rs.Consumes;
import jakarta.ws.rs.DELETE;
import jakarta.ws.rs.GET;
import jakarta.ws.rs.POST;
import jakarta.ws.rs.Path;
import jakarta.ws.rs.PathParam;
import jakarta.ws.rs.Produces;
import jakarta.ws.rs.core.MediaType;
import jakarta.ws.rs.core.Response;
import org.eclipse.microprofile.openapi.annotations.Operation;

import java.net.URI;
import java.util.List;
import java.util.UUID;

@Path("/api/v1/plants/{plantId}/metrics")
@Produces(MediaType.APPLICATION_JSON)
@Consumes(MediaType.APPLICATION_JSON)
public class PlantMetricResource {
    @GET
    @Operation(summary = "List metrics assigned to a plant")
    public List<PlantMetricResponse> list(@PathParam("plantId") UUID plantId) {
        PlantResource.findPlant(plantId);
        return PlantMetric.<PlantMetric>list("plant.id", plantId).stream()
                .map(PlantMetricResponse::from)
                .toList();
    }

    @POST
    @Transactional
    @Operation(summary = "Assign a metric to a plant")
    public Response assign(@PathParam("plantId") UUID plantId, @Valid PlantMetricRequest request) {
        Plant plant = PlantResource.findPlant(plantId);
        Metric metric = MetricResource.findMetric(request.metricId());

        long existing = PlantMetric.count("plant = ?1 and metric = ?2", plant, metric);
        if (existing > 0) {
            throw new ConflictException("Metric is already assigned to this plant.");
        }

        PlantMetric assignment = new PlantMetric();
        assignment.plant = plant;
        assignment.metric = metric;
        assignment.persist();

        return Response.created(URI.create("/api/v1/plants/" + plantId + "/metrics/" + assignment.id))
                .entity(PlantMetricResponse.from(assignment))
                .build();
    }

    @DELETE
    @Path("/{assignmentId}")
    @Transactional
    @Operation(summary = "Remove a metric assignment from a plant")
    public Response unassign(@PathParam("plantId") UUID plantId, @PathParam("assignmentId") UUID assignmentId) {
        PlantResource.findPlant(plantId);
        PlantMetric assignment = PlantMetric.find("id = ?1 and plant.id = ?2", assignmentId, plantId).firstResult();
        if (assignment != null) {
            assignment.delete();
        }
        return Response.noContent().build();
    }
}
