package com.budgetproj.project.dto;

import java.math.BigDecimal;
import java.time.LocalDate;

/** Create/update payload. On update, frequency and startDate are ignored (they cannot change). */
public record RecurringRequest(String title, String description, String category, BigDecimal amount,
                               String frequency, LocalDate startDate, LocalDate endDate, String status) {
}
