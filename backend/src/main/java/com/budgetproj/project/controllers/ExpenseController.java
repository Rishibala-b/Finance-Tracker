package com.budgetproj.project.controllers;

import com.budgetproj.project.dto.ExpenseSummary;
import com.budgetproj.project.dto.PageResponse;
import com.budgetproj.project.dto.TransactionFilter;
import com.budgetproj.project.models.Expenses;
import com.budgetproj.project.services.ExpenseService;
import com.budgetproj.project.services.RecurringExpenseService;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.nio.charset.StandardCharsets;
import java.time.LocalDate;

/**
 * Expense endpoints for the authenticated user (the JWT filter stores the email as the principal).
 * list / summary / export share the same optional filters: month (yyyy-MM), from, to, category, q.
 */
@RestController
@RequestMapping("/api/expenses")
public class ExpenseController {

    private final ExpenseService expenseService;
    private final RecurringExpenseService recurringService;

    public ExpenseController(ExpenseService expenseService, RecurringExpenseService recurringService) {
        this.expenseService = expenseService;
        this.recurringService = recurringService;
    }

    @GetMapping
    public ResponseEntity<PageResponse<Expenses>> list(
            Authentication authentication,
            @RequestParam(name = "month", required = false) String month,
            @RequestParam(name = "from", required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate from,
            @RequestParam(name = "to", required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate to,
            @RequestParam(name = "category", required = false) String category,
            @RequestParam(name = "q", required = false) String keyword,
            @RequestParam(name = "page", defaultValue = "0") int page,
            @RequestParam(name = "size", defaultValue = "10") int size) {
        String email = email(authentication);
        TransactionFilter filter = TransactionFilter.of(month, from, to, category, keyword);
        recurringService.generateDueFor(email);
        return ResponseEntity.ok(expenseService.search(email, filter, page, size));
    }

    @GetMapping("/summary")
    public ResponseEntity<ExpenseSummary> summary(
            Authentication authentication,
            @RequestParam(name = "month", required = false) String month,
            @RequestParam(name = "from", required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate from,
            @RequestParam(name = "to", required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate to,
            @RequestParam(name = "category", required = false) String category,
            @RequestParam(name = "q", required = false) String keyword) {
        String email = email(authentication);
        TransactionFilter filter = TransactionFilter.of(month, from, to, category, keyword);
        recurringService.generateDueFor(email);
        return ResponseEntity.ok(expenseService.summarize(email, filter));
    }

    @GetMapping("/export")
    public ResponseEntity<byte[]> export(
            Authentication authentication,
            @RequestParam(name = "month", required = false) String month,
            @RequestParam(name = "from", required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate from,
            @RequestParam(name = "to", required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate to,
            @RequestParam(name = "category", required = false) String category,
            @RequestParam(name = "q", required = false) String keyword) {
        String email = email(authentication);
        TransactionFilter filter = TransactionFilter.of(month, from, to, category, keyword);
        recurringService.generateDueFor(email);
        return ResponseEntity.ok()
                .header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=\"expenses.csv\"")
                .contentType(new MediaType("text", "csv", StandardCharsets.UTF_8))
                .body(expenseService.exportCsv(email, filter));
    }

    @GetMapping("/{id}")
    public ResponseEntity<Expenses> getOne(Authentication authentication, @PathVariable Long id) {
        return ResponseEntity.ok(expenseService.getExpense(email(authentication), id));
    }

    @PostMapping
    public ResponseEntity<Expenses> create(Authentication authentication, @RequestBody Expenses expense) {
        return ResponseEntity.ok(expenseService.createExpense(email(authentication), expense));
    }

    @PutMapping("/{id}")
    public ResponseEntity<Expenses> update(Authentication authentication,
                                           @PathVariable Long id,
                                           @RequestBody Expenses expense) {
        return ResponseEntity.ok(expenseService.updateExpense(email(authentication), id, expense));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<String> delete(Authentication authentication, @PathVariable Long id) {
        expenseService.deleteExpense(email(authentication), id);
        return ResponseEntity.ok("Deleted successfully");
    }

    private static String email(Authentication authentication) {
        return authentication.getPrincipal().toString();
    }
}
