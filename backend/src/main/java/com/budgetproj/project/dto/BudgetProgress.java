package com.budgetproj.project.dto;

import java.math.BigDecimal;

/** Spending against one category budget. status is OK, WARNING (80% or more used) or EXCEEDED. */
public record BudgetProgress(Long id, String category, BigDecimal monthlyLimit, BigDecimal spent,
                             BigDecimal remaining, BigDecimal percentUsed, String status) {
}
