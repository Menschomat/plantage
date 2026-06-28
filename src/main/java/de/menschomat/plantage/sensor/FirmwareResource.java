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
import java.io.InputStream;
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

        for (String fileName : FIRMWARE_FILES) {
            String content = readFileContent(fileName);
            if (content == null) {
                throw new InternalServerErrorException("Firmware file %s could not be loaded.".formatted(fileName));
            }
            files.put(fileName, content);
        }

        return new FirmwareBundle("1.2.0-rest", files);
    }

    private String readFileContent(String fileName) {
        // 1. Try reading from Classpath Resources (/esp32/fileName or esp32/fileName)
        try (InputStream is = getClass().getResourceAsStream("/esp32/" + fileName)) {
            if (is != null) {
                return new String(is.readAllBytes(), StandardCharsets.UTF_8);
            }
        } catch (IOException ignored) {
        }

        try (InputStream is = getClass().getResourceAsStream("esp32/" + fileName)) {
            if (is != null) {
                return new String(is.readAllBytes(), StandardCharsets.UTF_8);
            }
        } catch (IOException ignored) {
        }

        // 2. Try reading from Working Directory on Disk (esp32/fileName)
        File targetFile = new File("esp32", fileName);
        if (targetFile.exists()) {
            try {
                return Files.readString(targetFile.toPath(), StandardCharsets.UTF_8);
            } catch (IOException ignored) {
            }
        }

        return null;
    }
}
