package de.menschomat.plantage.sensor;

import java.time.OffsetDateTime;
import java.util.UUID;

public record DeviceSnapshotResponse(
        UUID id,
        UUID deviceId,
        String deviceKey,
        String imageUrl,
        OffsetDateTime capturedAt,
        OffsetDateTime createdAt
) {
    public static DeviceSnapshotResponse from(DeviceSnapshot snapshot) {
        return new DeviceSnapshotResponse(
                snapshot.id,
                snapshot.device.id,
                snapshot.device.deviceKey,
                "/api/v1/snapshots/" + snapshot.id + ".jpg",
                snapshot.capturedAt,
                snapshot.createdAt
        );
    }
}
