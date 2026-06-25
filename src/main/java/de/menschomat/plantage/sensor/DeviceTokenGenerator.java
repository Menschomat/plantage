package de.menschomat.plantage.sensor;

import java.security.SecureRandom;

public final class DeviceTokenGenerator {
    private static final SecureRandom RANDOM = new SecureRandom();

    private DeviceTokenGenerator() {
    }

    public static String generate() {
        byte[] bytes = new byte[32];
        RANDOM.nextBytes(bytes);
        StringBuilder token = new StringBuilder(bytes.length * 2);
        for (byte value : bytes) {
            token.append("%02x".formatted(value));
        }
        return token.toString();
    }
}
