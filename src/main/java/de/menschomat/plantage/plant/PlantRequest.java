package de.menschomat.plantage.plant;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;

import java.util.UUID;

public record PlantRequest(
        @NotBlank String name,
        String species,
        String notes,
        @NotNull UUID locationId
) {
}
