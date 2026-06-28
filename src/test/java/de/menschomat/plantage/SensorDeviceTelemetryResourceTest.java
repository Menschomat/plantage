package de.menschomat.plantage;

import de.menschomat.plantage.sensor.SensorDevice;
import de.menschomat.plantage.sensor.TokenHasher;
import io.quarkus.test.junit.QuarkusTest;
import io.restassured.http.ContentType;
import jakarta.transaction.Transactional;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

import static io.restassured.RestAssured.given;
import static org.hamcrest.Matchers.equalTo;
import static org.hamcrest.Matchers.notNullValue;

@QuarkusTest
class SensorDeviceTelemetryResourceTest extends ResourceTestSupport {
    private SensorDevice device;
    private final String rawToken = "test-device-secret-token";

    @BeforeEach
    @Transactional
    void setUp() {
        device = new SensorDevice();
        device.deviceKey = "esp32-test";
        device.name = "Test ESP32";
        device.tokenHash = TokenHasher.hash(rawToken);
        device.persist();
    }

    @Test
    void testIngestTelemetryOverRest() {
        String payload = """
                {
                    "deviceKey": "esp32-test",
                    "sensorKey": "soil-1",
                    "type": "soil_moisture",
                    "raw": 2000,
                    "value": 60.0,
                    "unit": "percent",
                    "token": "%s"
                }
                """.formatted(rawToken);

        given()
                .contentType(ContentType.JSON)
                .body(payload)
                .when()
                .post("/api/v1/sensor-devices/esp32-test/readings")
                .then()
                .statusCode(200)
                .body("metricKey", equalTo("soil-1"))
                .body("numericValue", equalTo(60.0f));
    }

    @Test
    void testIngestTelemetryWithIpAddress() {
        String payload = """
                {
                    "deviceKey": "esp32-test",
                    "sensorKey": "soil-1",
                    "type": "soil_moisture",
                    "raw": 2000,
                    "value": 60.0,
                    "unit": "percent",
                    "token": "%s",
                    "ipAddress": "192.168.1.105"
                }
                """.formatted(rawToken);

        given()
                .contentType(ContentType.JSON)
                .body(payload)
                .when()
                .post("/api/v1/sensor-devices/esp32-test/readings")
                .then()
                .statusCode(200);

        given()
                .when()
                .get("/api/v1/sensor-devices/" + device.id)
                .then()
                .statusCode(200)
                .body("ipAddress", equalTo("192.168.1.105"));
    }

    @Test
    void testUploadSnapshot() {
        byte[] fakeJpeg = new byte[]{1, 2, 3, 4, 5};

        String responseJson = given()
                .contentType("image/jpeg")
                .header("X-Device-Token", rawToken)
                .body(fakeJpeg)
                .when()
                .post("/api/v1/sensor-devices/esp32-test/snapshots")
                .then()
                .statusCode(200)
                .body("deviceKey", equalTo("esp32-test"))
                .body("imageUrl", notNullValue())
                .extract().asString();

        given()
                .when()
                .get("/api/v1/sensor-devices/" + device.id + "/snapshots")
                .then()
                .statusCode(200)
                .body("size()", equalTo(1));
    }
}
