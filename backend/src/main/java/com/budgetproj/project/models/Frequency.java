package com.budgetproj.project.models;

import java.time.LocalDate;

public enum Frequency {
    DAILY, WEEKLY, MONTHLY, YEARLY;

    /**
     * The n-th occurrence counted from the start date (n = 0 is the start date itself).
     * Always counting from the start keeps "31st of the month" rules on the 31st where possible.
     */
    public LocalDate occurrence(LocalDate start, int n) {
        return switch (this) {
            case DAILY -> start.plusDays(n);
            case WEEKLY -> start.plusWeeks(n);
            case MONTHLY -> start.plusMonths(n);
            case YEARLY -> start.plusYears(n);
        };
    }
}
