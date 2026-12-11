package com.budgetproj.project.dto;

import java.math.BigDecimal;

/** Income, expenses and savings (income minus expenses), all-time and for one month. */
public record OverviewSummary(String month,
                              BigDecimal totalIncome, BigDecimal totalExpenses, BigDecimal savings,
                              BigDecimal monthIncome, BigDecimal monthExpenses, BigDecimal monthSavings) {
}
