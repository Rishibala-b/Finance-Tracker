package com.budgetproj.project.controllers;

import com.budgetproj.project.dto.MonthlySummary;
import com.budgetproj.project.dto.OverviewSummary;
import com.budgetproj.project.services.RecurringExpenseService;
import com.budgetproj.project.services.SummaryService;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/summary")
public class SummaryController {

    private static final int MAX_MONTHS = 60;

    private final SummaryService summaryService;
    private final RecurringExpenseService recurringService;

    public SummaryController(SummaryService summaryService, RecurringExpenseService recurringService) {
        this.summaryService = summaryService;
        this.recurringService = recurringService;
    }

    /** All-time and per-month income, expenses and savings (month: yyyy-MM, default current). */
    @GetMapping
    public ResponseEntity<OverviewSummary> overview(Authentication authentication,
                                                    @RequestParam(name = "month", required = false) String month) {
        String email = authentication.getPrincipal().toString();
        recurringService.generateDueFor(email);
        return ResponseEntity.ok(summaryService.overview(email, BudgetController.parseMonth(month)));
    }

    /** Month-by-month income, expenses and savings for the last N months (default 12), newest first. */
    @GetMapping("/monthly")
    public ResponseEntity<List<MonthlySummary>> monthly(Authentication authentication,
                                                        @RequestParam(name = "months", defaultValue = "12") int months) {
        String email = authentication.getPrincipal().toString();
        recurringService.generateDueFor(email);
        return ResponseEntity.ok(summaryService.monthly(email, Math.min(Math.max(months, 1), MAX_MONTHS)));
    }
}
