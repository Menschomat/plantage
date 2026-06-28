package de.menschomat.plantage.sensor;

import jakarta.ws.rs.GET;
import jakarta.ws.rs.NotFoundException;
import jakarta.ws.rs.Path;
import jakarta.ws.rs.PathParam;
import jakarta.ws.rs.Produces;
import jakarta.ws.rs.core.MediaType;
import jakarta.ws.rs.core.Response;
import org.eclipse.microprofile.openapi.annotations.Operation;

import java.util.UUID;

@Path("/api/v1/snapshots")
@Produces(MediaType.APPLICATION_JSON)
public class SnapshotResource {
    private final SnapshotStorageService storageService;

    public SnapshotResource(SnapshotStorageService storageService) {
        this.storageService = storageService;
    }

    @GET
    @Path("/{id}.jpg")
    @Produces("image/jpeg")
    @Operation(summary = "Serve raw JPEG image for a snapshot")
    public Response serveImage(@PathParam("id") UUID id) {
        byte[] bytes = storageService.load(id);
        if (bytes == null) {
            throw new NotFoundException("Image not found");
        }
        return Response.ok(bytes).build();
    }
}
