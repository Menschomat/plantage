package de.menschomat.plantage;

import io.quarkus.test.junit.QuarkusTest;
import io.restassured.http.ContentType;
import org.junit.jupiter.api.Test;

import static io.restassured.RestAssured.given;
import static org.hamcrest.Matchers.equalTo;
import static org.hamcrest.Matchers.hasSize;
import static org.hamcrest.Matchers.matchesPattern;
import static org.hamcrest.Matchers.notNullValue;

@QuarkusTest
public class LocationResourceTest extends ResourceTestSupport {
    @Test
    void createsListsGetsAndUpdatesLocation() {
        String id = given()
                .contentType(ContentType.JSON)
                .body("""
                        {"name":"Living room","description":"South-facing window"}
                        """)
                .when()
                .post("/api/v1/locations")
                .then()
                .statusCode(201)
                .header("Location", matchesPattern(".*/api/v1/locations/[0-9a-fA-F-]{36}$"))
                .body("id", notNullValue())
                .body("name", equalTo("Living room"))
                .body("description", equalTo("South-facing window"))
                .extract()
                .path("id");

        given()
                .when()
                .get("/api/v1/locations")
                .then()
                .statusCode(200)
                .body("", hasSize(1))
                .body("[0].id", equalTo(id));

        given()
                .when()
                .get("/api/v1/locations/{id}", id)
                .then()
                .statusCode(200)
                .body("name", equalTo("Living room"));

        given()
                .contentType(ContentType.JSON)
                .body("""
                        {"name":"Kitchen","description":"Near sink"}
                        """)
                .when()
                .put("/api/v1/locations/{id}", id)
                .then()
                .statusCode(200)
                .body("name", equalTo("Kitchen"))
                .body("description", equalTo("Near sink"));
    }

    @Test
    void deletesEmptyLocation() {
        String id = createLocation("Balcony");

        given()
                .when()
                .delete("/api/v1/locations/{id}", id)
                .then()
                .statusCode(204);

        given()
                .when()
                .get("/api/v1/locations/{id}", id)
                .then()
                .statusCode(404)
                .body("status", equalTo(404));
    }

    @Test
    void rejectsBlankLocationName() {
        given()
                .contentType(ContentType.JSON)
                .body("""
                        {"name":"   ","description":"Invalid"}
                        """)
                .when()
                .post("/api/v1/locations")
                .then()
                .statusCode(400)
                .body("status", equalTo(400));
    }

    static String createLocation(String name) {
        return given()
                .contentType(ContentType.JSON)
                .body("""
                        {"name":"%s","description":"Test location"}
                        """.formatted(name))
                .when()
                .post("/api/v1/locations")
                .then()
                .statusCode(201)
                .extract()
                .path("id");
    }

}
