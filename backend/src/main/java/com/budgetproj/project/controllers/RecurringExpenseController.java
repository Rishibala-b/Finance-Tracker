package com.budgetproj.project.controllers;

import com.budgetproj.project.dto.RecurringRequest;
import com.budgetproj.project.models.RecurringExpense;
import com.budgetproj.project.services.RecurringExpenseService;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/recurring")
public class RecurringExpenseController {

    private final RecurringExpenseService recurringService;

    public RecurringExpenseController(RecurringExpenseService recurringService) {
        this.recurringService = recurringService;
    }

    @GetMapping
    public ResponseEntity<List<RecurringExpense>> list(Authentication authentication) {
        String email = email(authentication);
        recurringService.generateDueFor(email);
        return ResponseEntity.ok(recurringService.list(email));
    }

    @PostMapping
    public ResponseEntity<RecurringExpense> create(Authentication authentication,
                                                   @RequestBody RecurringRequest request) {
        return ResponseEntity.ok(recurringService.create(email(authentication), request));
    }

    @PutMapping("/{id}")
    public ResponseEntity<RecurringExpense> update(Authentication authentication, @PathVariable Long id,
                                                   @RequestBody RecurringRequest request) {
        return ResponseEntity.ok(recurringService.update(email(authentication), id, request));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<String> delete(Authentication authentication, @PathVariable Long id) {
        recurringService.delete(email(authentication), id);
        return ResponseEntity.ok("Deleted successfully");
    }

    private static String email(Authentication authentication) {
        return authentication.getPrincipal().toString();
    }
}
