package com.budgetproj.project.dto;

import java.math.BigDecimal;

public record MonthlySummary(String month, BigDecimal income, BigDecimal expenses, BigDecimal savings) {
}
