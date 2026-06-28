package de.menschomat.plantage;

import io.quarkus.test.junit.QuarkusTest;
import io.restassured.http.ContentType;
import org.junit.jupiter.api.Test;

import static io.restassured.RestAssured.given;
import static org.hamcrest.Matchers.equalTo;
import static org.hamcrest.Matchers.hasSize;
import static org.hamcrest.Matchers.notNullValue;

@QuarkusTest
public class PlantResourceTest extends ResourceTestSupport {
    @Test
    void createsListsGetsAndUpdatesPlant() {
        String locationId = LocationResourceTest.createLocation("Office");

        String plantId = given()
                .contentType(ContentType.JSON)
                .body("""
                        {"name":"Monstera","species":"Monstera deliciosa","notes":"Needs moss pole","locationId":"%s"}
                        """.formatted(locationId))
                .when()
                .post("/api/v1/plants")
                .then()
                .statusCode(201)
                .body("id", notNullValue())
                .body("name", equalTo("Monstera"))
                .body("species", equalTo("Monstera deliciosa"))
                .body("locationId", equalTo(locationId))
                .body("locationName", equalTo("Office"))
                .extract()
                .path("id");

        given()
                .when()
                .get("/api/v1/plants")
                .then()
                .statusCode(200)
                .body("", hasSize(1))
                .body("[0].id", equalTo(plantId));

        given()
                .when()
                .get("/api/v1/plants/{id}", plantId)
                .then()
                .statusCode(200)
                .body("name", equalTo("Monstera"));

        given()
                .contentType(ContentType.JSON)
                .body("""
                        {"name":"Monstera Thai","species":"Monstera deliciosa","notes":"Variegated","locationId":"%s"}
                        """.formatted(locationId))
                .when()
                .put("/api/v1/plants/{id}", plantId)
                .then()
                .statusCode(200)
                .body("name", equalTo("Monstera Thai"))
                .body("notes", equalTo("Variegated"));
    }

    @Test
    void listsPlantsByLocation() {
        String locationId = LocationResourceTest.createLocation("Bedroom");
        createPlant("Pothos", locationId);

        given()
                .when()
                .get("/api/v1/locations/{id}/plants", locationId)
                .then()
                .statusCode(200)
                .body("", hasSize(1))
                .body("[0].name", equalTo("Pothos"));
    }

    @Test
    void deletesPlant() {
        String locationId = LocationResourceTest.createLocation("Hallway");
        String plantId = createPlant("Snake Plant", locationId);

        given()
                .when()
                .delete("/api/v1/plants/{id}", plantId)
                .then()
                .statusCode(204);

        given()
                .when()
                .get("/api/v1/plants/{id}", plantId)
                .then()
                .statusCode(404)
                .body("status", equalTo(404));
    }

    @Test
    void rejectsPlantForMissingLocation() {
        given()
                .contentType(ContentType.JSON)
                .body("""
                        {"name":"Fern","species":"Nephrolepis","notes":null,"locationId":"00000000-0000-7000-8000-000000000000"}
                        """)
                .when()
                .post("/api/v1/plants")
                .then()
                .statusCode(404)
                .body("status", equalTo(404));
    }

    @Test
    void rejectsBlankPlantName() {
        String locationId = LocationResourceTest.createLocation("Shelf");

        given()
                .contentType(ContentType.JSON)
                .body("""
                        {"name":"","species":"Unknown","notes":null,"locationId":"%s"}
                        """.formatted(locationId))
                .when()
                .post("/api/v1/plants")
                .then()
                .statusCode(400)
                .body("status", equalTo(400));
    }

    @Test
    void preventsDeletingLocationWithPlants() {
        String locationId = LocationResourceTest.createLocation("Winter garden");
        createPlant("Ficus", locationId);

        given()
                .when()
                .delete("/api/v1/locations/{id}", locationId)
                .then()
                .statusCode(409)
                .body("status", equalTo(409));
    }

    @Test
    void assignsAndUnassignsCameraToPlant() {
        String locationId = LocationResourceTest.createLocation("Balcony");
        String plantId = createPlant("Tomato", locationId);

        String deviceId = given()
                .contentType(ContentType.JSON)
                .body("""
                        {"deviceKey":"cam-esp32","name":"Camera ESP32","mqttUsername":null}
                        """)
                .when()
                .post("/api/v1/sensor-devices")
                .then()
                .statusCode(201)
                .extract()
                .path("id");

        given()
                .contentType(ContentType.JSON)
                .body("""
                        {"deviceId":"%s"}
                        """.formatted(deviceId))
                .when()
                .post("/api/v1/plants/{id}/cameras", plantId)
                .then()
                .statusCode(201)
                .body("id", equalTo(deviceId));

        given()
                .when()
                .get("/api/v1/plants/{id}/cameras", plantId)
                .then()
                .statusCode(200)
                .body("", hasSize(1))
                .body("[0].id", equalTo(deviceId));

        given()
                .when()
                .delete("/api/v1/plants/{id}/cameras/{deviceId}", plantId, deviceId)
                .then()
                .statusCode(204);

        given()
                .when()
                .get("/api/v1/plants/{id}/cameras", plantId)
                .then()
                .statusCode(200)
                .body("", hasSize(0));
    }

    static String createPlant(String name, String locationId) {
        return given()
                .contentType(ContentType.JSON)
                .body("""
                        {"name":"%s","species":"Test species","notes":"Test notes","locationId":"%s"}
                        """.formatted(name, locationId))
                .when()
                .post("/api/v1/plants")
                .then()
                .statusCode(201)
                .extract()
                .path("id");
    }
}
