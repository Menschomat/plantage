package de.menschomat.plantage;

import de.menschomat.plantage.location.Location;
import de.menschomat.plantage.plant.Plant;
import de.menschomat.plantage.sensor.PlantMetric;
import de.menschomat.plantage.sensor.Metric;
import de.menschomat.plantage.sensor.SensorDevice;
import de.menschomat.plantage.sensor.MetricReading;
import de.menschomat.plantage.sensor.DeviceSnapshot;
import io.quarkus.test.junit.QuarkusTest;
import jakarta.transaction.Transactional;
import org.junit.jupiter.api.BeforeEach;

@QuarkusTest
public abstract class ResourceTestSupport {
    @BeforeEach
    @Transactional
    void cleanDatabase() {
        DeviceSnapshot.deleteAll();
        MetricReading.deleteAll();
        PlantMetric.deleteAll();
        Metric.deleteAll();
        SensorDevice.deleteAll();
        Plant.deleteAll();
        Location.deleteAll();
    }
}
