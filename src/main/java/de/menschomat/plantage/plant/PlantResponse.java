package de.menschomat.plantage.plant;

import java.time.OffsetDateTime;
import java.util.UUID;

public record PlantResponse(
        UUID id,
        String name,
        String species,
        String notes,
        UUID locationId,
        String locationName,
        OffsetDateTime createdAt,
        OffsetDateTime updatedAt
) {
    public static PlantResponse from(Plant plant) {
        return new PlantResponse(
                plant.id,
                plant.name,
                plant.species,
                plant.notes,
                plant.location.id,
                plant.location.name,
                plant.createdAt,
                plant.updatedAt
        );
    }
}
