package de.menschomat.plantage.common;

public record ApiError(int status, String error, String message) {
}
