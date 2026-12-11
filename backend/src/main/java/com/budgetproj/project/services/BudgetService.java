package com.budgetproj.project.services;

import com.budgetproj.project.dto.BudgetProgress;
import com.budgetproj.project.dto.BudgetRequest;
import com.budgetproj.project.models.Budget;
import com.budgetproj.project.models.User;
import com.budgetproj.project.repositories.BudgetRepository;
import com.budgetproj.project.repositories.ExpenseRepository;
import com.budgetproj.project.repositories.UserRepository;
import com.budgetproj.project.util.Validation;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.YearMonth;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

@Service
public class BudgetService {

    public static final String OK = "OK";
    public static final String WARNING = "WARNING";
    public static final String EXCEEDED = "EXCEEDED";

    private static final BigDecimal WARNING_RATIO = new BigDecimal("0.8");
    private static final BigDecimal HUNDRED = new BigDecimal("100");

    private final BudgetRepository budgetRepository;
    private final ExpenseRepository expenseRepository;
    private final UserRepository userRepository;

    public BudgetService(BudgetRepository budgetRepository, ExpenseRepository expenseRepository,
                         UserRepository userRepository) {
        this.budgetRepository = budgetRepository;
        this.expenseRepository = expenseRepository;
        this.userRepository = userRepository;
    }

    @Transactional(readOnly = true)
    public List<Budget> list(String email) {
        return budgetRepository.findByUser_EmailOrderByCategoryAsc(email);
    }

    /** Creates the budget for the category, or changes its limit if one already exists. */
    @Transactional
    public Budget upsert(String email, BudgetRequest request) {
        String category = Validation.required(request.category(), "Category", 50);
        BigDecimal limit = Validation.amount(request.monthlyLimit(), "Monthly limit");
        User user = userRepository.findById(email)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED, "User not found"));

        Budget budget = budgetRepository.findByUser_EmailAndCategory(email, category).orElseGet(Budget::new);
        budget.setUser(user);
        budget.setCategory(category);
        budget.setMonthlyLimit(limit);
        return budgetRepository.save(budget);
    }

    @Transactional
    public void delete(String email, Long id) {
        Budget budget = budgetRepository.findByIdAndUser_Email(id, email)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Budget not found"));
        budgetRepository.delete(budget);
    }

    /** Spending against each budget for the given month. */
    @Transactional(readOnly = true)
    public List<BudgetProgress> progress(String email, YearMonth month) {
        Map<String, BigDecimal> spentByCategory = new HashMap<>();
        for (Object[] row : expenseRepository.sumByCategory(email, month.atDay(1), month.atEndOfMonth())) {
            spentByCategory.put((String) row[0], toBigDecimal(row[1]));
        }
        return budgetRepository.findByUser_EmailOrderByCategoryAsc(email).stream()
                .map(budget -> toProgress(budget, spentByCategory.getOrDefault(budget.getCategory(), BigDecimal.ZERO)))
                .toList();
    }

    private static BudgetProgress toProgress(Budget budget, BigDecimal spentRaw) {
        BigDecimal limit = budget.getMonthlyLimit();
        BigDecimal spent = spentRaw.setScale(2, RoundingMode.HALF_UP);
        BigDecimal percent = spent.multiply(HUNDRED).divide(limit, 1, RoundingMode.HALF_UP);
        String status = OK;
        if (spent.compareTo(limit) > 0) {
            status = EXCEEDED;
        } else if (spent.compareTo(limit.multiply(WARNING_RATIO)) >= 0) {
            status = WARNING;
        }
        return new BudgetProgress(budget.getId(), budget.getCategory(), limit, spent,
                limit.subtract(spent), percent, status);
    }

    private static BigDecimal toBigDecimal(Object value) {
        return value instanceof BigDecimal decimal ? decimal : new BigDecimal(value.toString());
    }
}
