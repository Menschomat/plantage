package de.menschomat.plantage;

import io.quarkus.test.junit.QuarkusTest;
import org.junit.jupiter.api.Test;

import static io.restassured.RestAssured.given;
import static org.hamcrest.Matchers.equalTo;
import static org.hamcrest.Matchers.notNullValue;

@QuarkusTest
class FirmwareResourceTest extends ResourceTestSupport {

    @Test
    void testGetFirmwareBundle() {
        given()
                .when()
                .get("/api/v1/firmware/bundle")
                .then()
                .statusCode(200)
                .body("version", notNullValue())
                .body("files.'main.py'", notNullValue())
                .body("files.'wifi_setup.py'", notNullValue())
                .body("files.'camera_setup.py'", notNullValue())
                .body("files.'boot.py'", notNullValue())
                .body("files.'setup.html.j2'", notNullValue());
    }
}
