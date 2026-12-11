package com.budgetproj.project.dto;

import com.budgetproj.project.util.Validation;

import java.time.LocalDate;
import java.time.YearMonth;
import java.time.format.DateTimeParseException;

/** Optional filters for expense / income queries. Null means "no restriction". */
public record TransactionFilter(LocalDate from, LocalDate to, String category, String keyword) {

    /** A "yyyy-MM" month, when given, takes precedence over the from/to range. */
    public static TransactionFilter of(String month, LocalDate from, LocalDate to, String category, String keyword) {
        LocalDate start = from;
        LocalDate end = to;
        if (month != null && !month.isBlank()) {
            try {
                YearMonth ym = YearMonth.parse(month.trim());
                start = ym.atDay(1);
                end = ym.atEndOfMonth();
            } catch (DateTimeParseException ex) {
                throw Validation.badRequest("month must use the format yyyy-MM");
            }
        }
        if (start != null && end != null && start.isAfter(end)) {
            throw Validation.badRequest("The 'from' date must not be after the 'to' date");
        }
        return new TransactionFilter(start, end,
                Validation.optional(category, "Category", 50),
                Validation.optional(keyword, "Search text", 100));
    }
}
