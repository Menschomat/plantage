package de.menschomat.plantage.sensor;

import jakarta.validation.constraints.NotNull;
import java.util.UUID;

public record DeviceCameraRequest(
    @NotNull(message = "deviceId must not be null")
    UUID deviceId
) {}
