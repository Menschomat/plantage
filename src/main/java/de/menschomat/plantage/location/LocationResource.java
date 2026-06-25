package de.menschomat.plantage.location;

import de.menschomat.plantage.common.ConflictException;
import de.menschomat.plantage.plant.Plant;
import de.menschomat.plantage.plant.PlantResponse;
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

@Path("/api/v1/locations")
@Produces(MediaType.APPLICATION_JSON)
@Consumes(MediaType.APPLICATION_JSON)
public class LocationResource {
    @GET
    @Operation(summary = "List locations")
    public List<LocationResponse> list() {
        return Location.<Location>listAll().stream()
                .map(LocationResponse::from)
                .toList();
    }

    @POST
    @Transactional
    @Operation(summary = "Create a location")
    @APIResponse(responseCode = "201", description = "Location created")
    @APIResponse(responseCode = "400", description = "Invalid request")
    public Response create(@Valid LocationRequest request) {
        Location location = new Location();
        apply(request, location);
        location.persist();
        return Response.created(URI.create("/api/v1/locations/" + location.id))
                .entity(LocationResponse.from(location))
                .build();
    }

    @GET
    @Path("/{id}")
    @Operation(summary = "Get a location")
    @APIResponse(responseCode = "404", description = "Location not found")
    public LocationResponse get(@PathParam("id") UUID id) {
        return LocationResponse.from(findLocation(id));
    }

    @PUT
    @Path("/{id}")
    @Transactional
    @Operation(summary = "Update a location")
    @APIResponse(responseCode = "400", description = "Invalid request")
    @APIResponse(responseCode = "404", description = "Location not found")
    public LocationResponse update(@PathParam("id") UUID id, @Valid LocationRequest request) {
        Location location = findLocation(id);
        apply(request, location);
        return LocationResponse.from(location);
    }

    @DELETE
    @Path("/{id}")
    @Transactional
    @Operation(summary = "Delete a location")
    @APIResponse(responseCode = "204", description = "Location deleted")
    @APIResponse(responseCode = "404", description = "Location not found")
    @APIResponse(responseCode = "409", description = "Location still has plants")
    public Response delete(@PathParam("id") UUID id) {
        Location location = findLocation(id);
        long plantCount = Plant.count("location.id", id);
        if (plantCount > 0) {
            throw new ConflictException("Location cannot be deleted while plants are assigned to it.");
        }
        location.delete();
        return Response.noContent().build();
    }

    @GET
    @Path("/{id}/plants")
    @Operation(summary = "List plants at a location")
    @APIResponse(responseCode = "404", description = "Location not found")
    public List<PlantResponse> listPlants(@PathParam("id") UUID id) {
        findLocation(id);
        return Plant.<Plant>list("location.id", id).stream()
                .map(PlantResponse::from)
                .toList();
    }

    public static Location findLocation(UUID id) {
        Location location = Location.findById(id);
        if (location == null) {
            throw new NotFoundException("Location %s was not found.".formatted(id));
        }
        return location;
    }

    private void apply(LocationRequest request, Location location) {
        location.name = request.name();
        location.description = request.description();
    }
}
