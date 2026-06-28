package de.menschomat.plantage.sensor;

import jakarta.ws.rs.Consumes;
import jakarta.ws.rs.GET;
import jakarta.ws.rs.InternalServerErrorException;
import jakarta.ws.rs.Path;
import jakarta.ws.rs.Produces;
import jakarta.ws.rs.core.MediaType;
import org.eclipse.microprofile.openapi.annotations.Operation;

import java.io.File;
import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.util.HashMap;
import java.util.Map;

@Path("/api/v1/firmware")
@Produces(MediaType.APPLICATION_JSON)
@Consumes(MediaType.APPLICATION_JSON)
public class FirmwareResource {

    private static final String[] FIRMWARE_FILES = {
            "boot.py",
            "main.py",
            "camera_setup.py",
            "wifi_setup.py",
            "setup.html.j2"
    };

    @GET
    @Path("/bundle")
    @Operation(summary = "Get latest ESP32 MicroPython firmware bundle")
    public FirmwareBundle getBundle() {
        Map<String, String> files = new HashMap<>();
        File esp32Dir = new File("esp32");

        for (String fileName : FIRMWARE_FILES) {
            File targetFile = new File(esp32Dir, fileName);
            if (!targetFile.exists()) {
                throw new InternalServerErrorException("Firmware file %s not found.".formatted(fileName));
            }
            try {
                String content = Files.readString(targetFile.toPath(), StandardCharsets.UTF_8);
                files.put(fileName, content);
            } catch (IOException e) {
                throw new InternalServerErrorException("Failed to read firmware file %s.".formatted(fileName), e);
            }
        }

        return new FirmwareBundle("1.2.0-rest", files);
    }
}
