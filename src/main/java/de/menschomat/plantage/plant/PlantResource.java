package de.menschomat.plantage.plant;

import de.menschomat.plantage.location.Location;
import de.menschomat.plantage.location.LocationResource;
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
