package com.budgetproj.project.controllers;

import com.budgetproj.project.dto.PageResponse;
import com.budgetproj.project.dto.TransactionFilter;
import com.budgetproj.project.models.Income;
import com.budgetproj.project.services.IncomeService;
import org.springframework.format.annotation.DateTimeFormat;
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

import java.time.LocalDate;

@RestController
@RequestMapping("/api/incomes")
public class IncomeController {

    private final IncomeService incomeService;

    public IncomeController(IncomeService incomeService) {
        this.incomeService = incomeService;
    }

    @GetMapping
    public ResponseEntity<PageResponse<Income>> list(
            Authentication authentication,
            @RequestParam(name = "month", required = false) String month,
            @RequestParam(name = "from", required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate from,
            @RequestParam(name = "to", required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate to,
            @RequestParam(name = "q", required = false) String keyword,
            @RequestParam(name = "page", defaultValue = "0") int page,
            @RequestParam(name = "size", defaultValue = "10") int size) {
        TransactionFilter filter = TransactionFilter.of(month, from, to, null, keyword);
        return ResponseEntity.ok(incomeService.search(email(authentication), filter, page, size));
    }

    @PostMapping
    public ResponseEntity<Income> create(Authentication authentication, @RequestBody Income income) {
        return ResponseEntity.ok(incomeService.create(email(authentication), income));
    }

    @PutMapping("/{id}")
    public ResponseEntity<Income> update(Authentication authentication, @PathVariable Long id,
                                         @RequestBody Income income) {
        return ResponseEntity.ok(incomeService.update(email(authentication), id, income));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<String> delete(Authentication authentication, @PathVariable Long id) {
        incomeService.delete(email(authentication), id);
        return ResponseEntity.ok("Deleted successfully");
    }

    private static String email(Authentication authentication) {
        return authentication.getPrincipal().toString();
    }
}
