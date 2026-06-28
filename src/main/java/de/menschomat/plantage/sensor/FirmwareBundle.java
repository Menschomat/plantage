package de.menschomat.plantage.sensor;

import java.util.Map;

public record FirmwareBundle(
        String version,
        Map<String, String> files
) {
}
