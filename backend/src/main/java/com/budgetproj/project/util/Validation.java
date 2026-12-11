package com.budgetproj.project.util;

import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

import java.math.BigDecimal;
import java.math.RoundingMode;

/** Input validation helpers shared by all services. Failures become HTTP 400 responses. */
public final class Validation {

    /** Largest value that fits DECIMAL(12,2). */
    private static final BigDecimal MAX_AMOUNT = new BigDecimal("9999999999.99");

    private Validation() {
    }

    public static ResponseStatusException badRequest(String message) {
        return new ResponseStatusException(HttpStatus.BAD_REQUEST, message);
    }

    /** Returns the amount with exactly 2 decimals, or throws if it is missing, not positive, or too precise. */
    public static BigDecimal amount(BigDecimal value, String label) {
        if (value == null) {
            throw badRequest(label + " is required");
        }
        if (value.signum() <= 0) {
            throw badRequest(label + " must be greater than zero");
        }
        if (value.stripTrailingZeros().scale() > 2) {
            throw badRequest(label + " can have at most 2 decimal places");
        }
        if (value.compareTo(MAX_AMOUNT) > 0) {
            throw badRequest(label + " is too large");
        }
        return value.setScale(2, RoundingMode.UNNECESSARY);
    }

    public static String required(String value, String label, int maxLength) {
        if (value == null || value.isBlank()) {
            throw badRequest(label + " is required");
        }
        String trimmed = value.trim();
        if (trimmed.length() > maxLength) {
            throw badRequest(label + " must be at most " + maxLength + " characters");
        }
        return trimmed;
    }

    /** Trimmed value, or null when blank. */
    public static String optional(String value, String label, int maxLength) {
        if (value == null || value.isBlank()) {
            return null;
        }
        String trimmed = value.trim();
        if (trimmed.length() > maxLength) {
            throw badRequest(label + " must be at most " + maxLength + " characters");
        }
        return trimmed;
    }
}
