package com.budgetproj.project.services;

import com.budgetproj.project.dto.MonthlySummary;
import com.budgetproj.project.dto.OverviewSummary;
import com.budgetproj.project.repositories.ExpenseRepository;
import com.budgetproj.project.repositories.IncomeRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.YearMonth;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

/** Income / expense / savings figures. Savings = income - expenses, always computed with BigDecimal. */
@Service
public class SummaryService {

    private static final BigDecimal ZERO = BigDecimal.ZERO.setScale(2);

    private final ExpenseRepository expenseRepository;
    private final IncomeRepository incomeRepository;

    public SummaryService(ExpenseRepository expenseRepository, IncomeRepository incomeRepository) {
        this.expenseRepository = expenseRepository;
        this.incomeRepository = incomeRepository;
    }

    @Transactional(readOnly = true)
    public OverviewSummary overview(String email, YearMonth month) {
        BigDecimal totalIncome = orZero(incomeRepository.sumAll(email));
        BigDecimal totalExpenses = orZero(expenseRepository.sumAll(email));
        BigDecimal monthIncome = orZero(incomeRepository.sumBetween(email, month.atDay(1), month.atEndOfMonth()));
        BigDecimal monthExpenses = orZero(expenseRepository.sumBetween(email, month.atDay(1), month.atEndOfMonth()));
        return new OverviewSummary(month.toString(),
                totalIncome, totalExpenses, totalIncome.subtract(totalExpenses),
                monthIncome, monthExpenses, monthIncome.subtract(monthExpenses));
    }

    /** The last {@code months} months (including the current one), newest first, zero-filled. */
    @Transactional(readOnly = true)
    public List<MonthlySummary> monthly(String email, int months) {
        YearMonth current = YearMonth.now();
        YearMonth first = current.minusMonths(months - 1L);
        Map<String, BigDecimal> income = totalsByMonth(incomeRepository.monthlyTotals(email, first.atDay(1)));
        Map<String, BigDecimal> expenses = totalsByMonth(expenseRepository.monthlyTotals(email, first.atDay(1)));

        List<MonthlySummary> result = new ArrayList<>();
        for (YearMonth m = current; !m.isBefore(first); m = m.minusMonths(1)) {
            String key = m.toString();
            BigDecimal in = income.getOrDefault(key, ZERO);
            BigDecimal out = expenses.getOrDefault(key, ZERO);
            result.add(new MonthlySummary(key, in, out, in.subtract(out)));
        }
        return result;
    }

    private static Map<String, BigDecimal> totalsByMonth(List<Object[]> rows) {
        Map<String, BigDecimal> totals = new HashMap<>();
        for (Object[] row : rows) {
            YearMonth month = YearMonth.of(((Number) row[0]).intValue(), ((Number) row[1]).intValue());
            totals.put(month.toString(), row[2] instanceof BigDecimal d ? d : new BigDecimal(row[2].toString()));
        }
        return totals;
    }

    private static BigDecimal orZero(BigDecimal value) {
        return value == null ? ZERO : value;
    }
}
