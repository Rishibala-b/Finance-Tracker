package com.budgetproj.project.dto;

import java.math.BigDecimal;
import java.util.List;

/** Totals for the expenses matching a filter. */
public record ExpenseSummary(BigDecimal total, long count, List<CategoryTotal> byCategory, List<MonthTotal> byMonth) {

    public record CategoryTotal(String category, BigDecimal total) {
    }

    public record MonthTotal(String month, BigDecimal total) {
    }
}
