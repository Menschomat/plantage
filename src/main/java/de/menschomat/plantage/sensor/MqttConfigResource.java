package de.menschomat.plantage.sensor;

import jakarta.ws.rs.GET;
import jakarta.ws.rs.Path;
import jakarta.ws.rs.Produces;
import jakarta.ws.rs.core.MediaType;
import org.eclipse.microprofile.config.inject.ConfigProperty;
import org.eclipse.microprofile.openapi.annotations.Operation;

@Path("/api/v1/config/mqtt")
@Produces(MediaType.APPLICATION_JSON)
public class MqttConfigResource {

    @ConfigProperty(name = "mp.messaging.incoming.sensor-readings.host", defaultValue = "localhost")
    String host;

    @ConfigProperty(name = "mp.messaging.incoming.sensor-readings.port", defaultValue = "1883")
    String port;

    @ConfigProperty(name = "mp.messaging.incoming.sensor-readings.username", defaultValue = "plantage")
    String username;

    @ConfigProperty(name = "mp.messaging.incoming.sensor-readings.password", defaultValue = "plantage")
    String password;

    @GET
    @Operation(summary = "Get default MQTT connection config for device onboarding")
    public MqttConfigResponse getMqttConfig() {
        return new MqttConfigResponse(host, port, username, password);
    }
}
