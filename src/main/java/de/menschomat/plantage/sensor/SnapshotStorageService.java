package de.menschomat.plantage.sensor;

import jakarta.enterprise.context.ApplicationScoped;
import jakarta.ws.rs.WebApplicationException;
import jakarta.ws.rs.core.Response;

import java.io.File;
import java.io.FileOutputStream;
import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.util.UUID;

@ApplicationScoped
public class SnapshotStorageService {
    private static final String STORAGE_DIR = "storage/snapshots";

    public SnapshotStorageService() {
        File dir = new File(STORAGE_DIR);
        if (!dir.exists()) {
            dir.mkdirs();
        }
    }

    public void save(UUID snapshotId, byte[] imageBytes) {
        Path path = Paths.get(STORAGE_DIR, snapshotId + ".jpg");
        try (FileOutputStream fos = new FileOutputStream(path.toFile())) {
            fos.write(imageBytes);
        } catch (IOException e) {
            throw new WebApplicationException("Failed to save snapshot file", e, Response.Status.INTERNAL_SERVER_ERROR);
        }
    }

    public byte[] load(UUID snapshotId) {
        Path path = Paths.get(STORAGE_DIR, snapshotId + ".jpg");
        if (!Files.exists(path)) {
            return null;
        }
        try {
            return Files.readAllBytes(path);
        } catch (IOException e) {
            throw new WebApplicationException("Failed to read snapshot file", e, Response.Status.INTERNAL_SERVER_ERROR);
        }
    }
}
