package de.menschomat.plantage.sensor;

public record MqttConfigResponse(
        String mqttHost,
        String mqttPort,
        String mqttUsername,
        String mqttPassword
) {
}
