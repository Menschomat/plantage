package de.menschomat.plantage.location;

import jakarta.validation.constraints.NotBlank;

public record LocationRequest(
        @NotBlank String name,
        String description
) {
}
