package de.menschomat.plantage;

import io.quarkus.test.junit.QuarkusTest;
import org.junit.jupiter.api.Test;

import static io.restassured.RestAssured.given;
import static org.hamcrest.Matchers.containsString;

@QuarkusTest
public class OpenApiResourceTest {
    @Test
    void exposesOpenApiDocument() {
        given()
                .when()
                .get("/q/openapi")
                .then()
                .statusCode(200)
                .body(containsString("Plantage API"))
                .body(containsString("/api/v1/plants"))
                .body(containsString("/api/v1/locations"));
    }
}
