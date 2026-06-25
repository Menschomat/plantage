package de.menschomat.plantage.common;

import java.util.UUID;
import java.util.concurrent.ThreadLocalRandom;

public final class UuidV7 {
    private UuidV7() {
    }

    public static UUID generate() {
        long millis = System.currentTimeMillis();
        long randomA = ThreadLocalRandom.current().nextLong(0x1000L);
        long randomB = ThreadLocalRandom.current().nextLong() & 0x3fffffffffffffffL;

        long mostSignificantBits = ((millis & 0xffffffffffffL) << 16)
                | 0x7000L
                | randomA;
        long leastSignificantBits = 0x8000000000000000L | randomB;

        return new UUID(mostSignificantBits, leastSignificantBits);
    }
}
