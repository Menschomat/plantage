package de.menschomat.plantage;

import de.menschomat.plantage.sensor.MetricReadingIngestor;
import de.menschomat.plantage.sensor.MetricReadingPayload;
import io.quarkus.test.junit.QuarkusTest;
import io.restassured.http.ContentType;
import jakarta.inject.Inject;
import org.junit.jupiter.api.Test;

import java.time.OffsetDateTime;

import static io.restassured.RestAssured.given;
import static org.hamcrest.Matchers.equalTo;
import static org.hamcrest.Matchers.hasSize;
import static org.hamcrest.Matchers.not;
import static org.hamcrest.Matchers.notNullValue;

@QuarkusTest
public class MetricResourceTest extends ResourceTestSupport {
    @Inject
    MetricReadingIngestor ingestor;

    @Test
    void createsDeviceWithGeneratedTokenAndDoesNotExposeTokenLater() {
        String deviceId = given()
                .contentType(ContentType.JSON)
                .body("""
                        {"deviceKey":"esp32-token","name":"Token ESP32","mqttUsername":"plantage"}
                        """)
                .when()
                .post("/api/v1/sensor-devices")
                .then()
                .statusCode(201)
                .body("deviceToken", notNullValue())
                .body("deviceToken.length()", equalTo(64))
                .extract()
                .path("id");

        given()
                .when()
                .get("/api/v1/sensor-devices/{id}", deviceId)
                .then()
                .statusCode(200)
                .body("deviceToken", equalTo(null));
    }

    @Test
    void rotatesDeviceTokenAndInvalidatesOldToken() {
        CreatedDevice device = createDevice("esp32-rotate", "Rotate ESP32");
        String oldToken = device.token();

        String metricId = createMetric(device.id(), "soil-1", "soil_moisture", "Rotate soil", "percent");
        String newToken = given()
                .when()
                .post("/api/v1/sensor-devices/{id}/token", device.id())
                .then()
                .statusCode(200)
                .body("deviceToken", notNullValue())
                .body("deviceToken", not(equalTo(oldToken)))
                .extract()
                .path("deviceToken");

        try {
            ingestor.ingest(new MetricReadingPayload(
                    "esp32-rotate",
                    "soil-1",
                    "soil_moisture",
                    1800,
                    52.5,
                    "percent",
                    OffsetDateTime.parse("2026-06-24T12:00:00Z"),
                    oldToken
            ));
            throw new AssertionError("Expected ingestion to reject old token.");
        } catch (jakarta.ws.rs.ForbiddenException expected) {
            // Expected.
        }

        ingestor.ingest(new MetricReadingPayload(
                "esp32-rotate",
                "soil-1",
                "soil_moisture",
                1800,
                52.5,
                "percent",
                OffsetDateTime.parse("2026-06-24T12:00:00Z"),
                newToken
        ));

        given()
                .when()
                .get("/api/v1/metrics/{id}/readings/latest", metricId)
                .then()
                .statusCode(200)
                .body("numericValue", equalTo(52.5F));
    }

    @Test
    void createsDeviceSensorAndPlantAssignment() {
        CreatedDevice device = createDevice("esp32-office", "Office ESP32");
        String metricId = createMetric(device.id(), "soil-1", "soil_moisture", "Office soil", "percent");
        String locationId = LocationResourceTest.createLocation("Office");
        String plantId = PlantResourceTest.createPlant("Monstera", locationId);

        given()
                .contentType(ContentType.JSON)
                .body("""
                        {"metricId":"%s"}
                        """.formatted(metricId))
                .when()
                .post("/api/v1/plants/{plantId}/metrics", plantId)
                .then()
                .statusCode(201)
                .body("id", notNullValue())
                .body("plantId", equalTo(plantId))
                .body("metricId", equalTo(metricId))
                .body("metricType", equalTo("soil_moisture"));

        given()
                .when()
                .get("/api/v1/plants/{plantId}/metrics", plantId)
                .then()
                .statusCode(200)
                .body("", hasSize(1))
                .body("[0].deviceKey", equalTo("esp32-office"));
    }

    @Test
    void ingestsReadingAndListsLatest() {
        CreatedDevice device = createDevice("esp32-balcony", "Balcony ESP32");
        String metricId = createMetric(device.id(), "soil-1", "soil_moisture", "Balcony soil", "percent");

        ingestor.ingest(new MetricReadingPayload(
                "esp32-balcony",
                "soil-1",
                "soil_moisture",
                1800,
                52.5,
                "percent",
                OffsetDateTime.parse("2026-06-24T12:00:00Z"),
                device.token()
        ));

        given()
                .when()
                .get("/api/v1/metrics/{id}/readings/latest", metricId)
                .then()
                .statusCode(200)
                .body("metricId", equalTo(metricId))
                .body("rawValue", equalTo(1800))
                .body("numericValue", equalTo(52.5F))
                .body("unit", equalTo("percent"));

        given()
                .when()
                .get("/api/v1/metrics/{id}/readings?limit=10", metricId)
                .then()
                .statusCode(200)
                .body("", hasSize(1));
    }

    @Test
    void rejectsReadingWithInvalidToken() {
        CreatedDevice device = createDevice("esp32-kitchen", "Kitchen ESP32");
        createMetric(device.id(), "soil-1", "soil_moisture", "Kitchen soil", "percent");

        try {
            ingestor.ingest(new MetricReadingPayload(
                    "esp32-kitchen",
                    "soil-1",
                    "soil_moisture",
                    1900,
                    48.0,
                    "percent",
                    OffsetDateTime.parse("2026-06-24T12:00:00Z"),
                    "wrong"
            ));
            throw new AssertionError("Expected ingestion to reject invalid token.");
        } catch (jakarta.ws.rs.ForbiddenException expected) {
            // Expected.
        }
    }

    static CreatedDevice createDevice(String deviceKey, String name) {
        var response = given()
                .contentType(ContentType.JSON)
                .body("""
                        {"deviceKey":"%s","name":"%s","mqttUsername":"plantage"}
                        """.formatted(deviceKey, name))
                .when()
                .post("/api/v1/sensor-devices")
                .then()
                .statusCode(201)
                .body("deviceToken", notNullValue())
                .extract();

        return new CreatedDevice(response.path("id"), response.path("deviceToken"));
    }

    record CreatedDevice(String id, String token) {
    }

    static String createMetric(String deviceId, String metricKey, String type, String name, String unit) {
        return given()
                .contentType(ContentType.JSON)
                .body("""
                        {"deviceId":"%s","metricKey":"%s","type":"%s","name":"%s","unit":"%s"}
                        """.formatted(deviceId, metricKey, type, name, unit))
                .when()
                .post("/api/v1/metrics")
                .then()
                .statusCode(201)
                .extract()
                .path("id");
    }

    @Test
    void autodiscoversAndCreatesMetricOnIngestion() {
        CreatedDevice device = createDevice("esp32-auto", "Auto ESP32");

        ingestor.ingest(new MetricReadingPayload(
                "esp32-auto",
                "soil-2",
                "soil_moisture",
                1500,
                75.0,
                "percent",
                OffsetDateTime.parse("2026-06-24T12:00:00Z"),
                device.token()
        ));

        // Verify the metric was auto-created and has the ingested reading
        String metricId = given()
                .when()
                .queryParam("deviceId", device.id())
                .get("/api/v1/metrics")
                .then()
                .statusCode(200)
                .body("", hasSize(1))
                .body("[0].metricKey", equalTo("soil-2"))
                .body("[0].name", equalTo("soil-2"))
                .body("[0].type", equalTo("soil_moisture"))
                .body("[0].unit", equalTo("percent"))
                .extract()
                .path("[0].id");

        given()
                .when()
                .get("/api/v1/metrics/{id}/readings/latest", metricId)
                .then()
                .statusCode(200)
                .body("rawValue", equalTo(1500))
                .body("numericValue", equalTo(75.0F));
    }
}
