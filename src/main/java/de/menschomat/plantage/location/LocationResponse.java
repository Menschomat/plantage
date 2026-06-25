package de.menschomat.plantage.location;

import java.time.OffsetDateTime;
import java.util.UUID;

public record LocationResponse(
        UUID id,
        String name,
        String description,
        OffsetDateTime createdAt,
        OffsetDateTime updatedAt
) {
    public static LocationResponse from(Location location) {
        return new LocationResponse(
                location.id,
                location.name,
                location.description,
                location.createdAt,
                location.updatedAt
        );
    }
}
