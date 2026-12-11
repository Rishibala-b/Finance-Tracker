package com.budgetproj.project.controllers;

import com.budgetproj.project.dto.BudgetProgress;
import com.budgetproj.project.dto.BudgetRequest;
import com.budgetproj.project.models.Budget;
import com.budgetproj.project.services.BudgetService;
import com.budgetproj.project.util.Validation;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.time.YearMonth;
import java.time.format.DateTimeParseException;
import java.util.List;

@RestController
@RequestMapping("/api/budgets")
public class BudgetController {

    private final BudgetService budgetService;

    public BudgetController(BudgetService budgetService) {
        this.budgetService = budgetService;
    }

    @GetMapping
    public ResponseEntity<List<Budget>> list(Authentication authentication) {
        return ResponseEntity.ok(budgetService.list(email(authentication)));
    }

    /** Sets the monthly limit for a category (creates it, or updates the existing one). */
    @PostMapping
    public ResponseEntity<Budget> upsert(Authentication authentication, @RequestBody BudgetRequest request) {
        return ResponseEntity.ok(budgetService.upsert(email(authentication), request));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<String> delete(Authentication authentication, @PathVariable Long id) {
        budgetService.delete(email(authentication), id);
        return ResponseEntity.ok("Deleted successfully");
    }

    /** Spending vs. budget for a month (yyyy-MM, default: current month). */
    @GetMapping("/progress")
    public ResponseEntity<List<BudgetProgress>> progress(Authentication authentication,
                                                         @RequestParam(name = "month", required = false) String month) {
        return ResponseEntity.ok(budgetService.progress(email(authentication), parseMonth(month)));
    }

    static YearMonth parseMonth(String month) {
        if (month == null || month.isBlank()) {
            return YearMonth.now();
        }
        try {
            return YearMonth.parse(month.trim());
        } catch (DateTimeParseException ex) {
            throw Validation.badRequest("month must use the format yyyy-MM");
        }
    }

    private static String email(Authentication authentication) {
        return authentication.getPrincipal().toString();
    }
}
