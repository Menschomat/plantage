package de.menschomat.plantage.sensor;

import java.time.OffsetDateTime;
import java.util.UUID;

public record SensorDeviceResponse(
        UUID id,
        String deviceKey,
        String name,
        String mqttUsername,
        String deviceToken,
        OffsetDateTime lastSeenAt,
        OffsetDateTime createdAt,
        OffsetDateTime updatedAt
) {
    public static SensorDeviceResponse from(SensorDevice device) {
        return from(device, null);
    }

    public static SensorDeviceResponse from(SensorDevice device, String deviceToken) {
        return new SensorDeviceResponse(
                device.id,
                device.deviceKey,
                device.name,
                device.mqttUsername,
                deviceToken,
                device.lastSeenAt,
                device.createdAt,
                device.updatedAt
        );
    }
}
