package com.budgetproj.project.dto;

import java.math.BigDecimal;

public record BudgetRequest(String category, BigDecimal monthlyLimit) {
}
