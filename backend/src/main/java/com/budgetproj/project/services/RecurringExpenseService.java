package com.budgetproj.project.services;

import com.budgetproj.project.dto.RecurringRequest;
import com.budgetproj.project.models.Expenses;
import com.budgetproj.project.models.Frequency;
import com.budgetproj.project.models.RecurringExpense;
import com.budgetproj.project.models.User;
import com.budgetproj.project.repositories.ExpenseRepository;
import com.budgetproj.project.repositories.RecurringExpenseRepository;
import com.budgetproj.project.repositories.UserRepository;
import com.budgetproj.project.util.Validation;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.time.LocalDate;
import java.util.List;
import java.util.Locale;

/**
 * Recurring expense rules and the generation of their entries.
 * Duplicates are prevented three ways: due rules are row-locked while processing, each occurrence is
 * checked before insert, and the database has a unique key on (recurring_expense_id, date).
 */
@Service
public class RecurringExpenseService {

    /** Upper bound of entries created per rule per run, so a very old start date cannot flood the table. */
    private static final int MAX_CATCH_UP = 366;
    private static final int MAX_SKIP = 200_000;

    private final RecurringExpenseRepository recurringRepository;
    private final ExpenseRepository expenseRepository;
    private final UserRepository userRepository;

    public RecurringExpenseService(RecurringExpenseRepository recurringRepository,
                                   ExpenseRepository expenseRepository, UserRepository userRepository) {
        this.recurringRepository = recurringRepository;
        this.expenseRepository = expenseRepository;
        this.userRepository = userRepository;
    }

    @Transactional(readOnly = true)
    public List<RecurringExpense> list(String email) {
        return recurringRepository.findByUser_EmailOrderByIdDesc(email);
    }

    @Transactional
    public RecurringExpense create(String email, RecurringRequest request) {
        User user = userRepository.findById(email)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED, "User not found"));
        LocalDate start = request.startDate() == null ? LocalDate.now() : request.startDate();
        LocalDate end = request.endDate();
        if (end != null && end.isBefore(start)) {
            throw Validation.badRequest("End date must not be before the start date");
        }

        RecurringExpense rule = new RecurringExpense();
        rule.setUser(user);
        applyDetails(rule, request);
        rule.setFrequency(parseFrequency(request.frequency()).name());
        rule.setStartDate(start);
        rule.setEndDate(end);
        rule.setRunCount(0);
        rule.setNextRunDate(start);
        rule.setStatus(RecurringExpense.ACTIVE);
        rule = recurringRepository.save(rule);

        generate(rule, LocalDate.now()); // a rule that starts today (or earlier) takes effect immediately
        return recurringRepository.save(rule);
    }

    @Transactional
    public RecurringExpense update(String email, Long id, RecurringRequest request) {
        RecurringExpense rule = findOwned(email, id);
        applyDetails(rule, request);

        LocalDate end = request.endDate();
        if (end != null && end.isBefore(rule.getStartDate())) {
            throw Validation.badRequest("End date must not be before the start date");
        }
        rule.setEndDate(end);

        boolean wasActive = RecurringExpense.ACTIVE.equals(rule.getStatus());
        String requested = request.status() == null ? null : request.status().trim().toUpperCase(Locale.ROOT);
        if (requested != null && !RecurringExpense.ACTIVE.equals(requested) && !RecurringExpense.PAUSED.equals(requested)) {
            throw Validation.badRequest("Status must be ACTIVE or PAUSED");
        }
        if (requested != null) {
            rule.setStatus(requested);
        } else if (RecurringExpense.ENDED.equals(rule.getStatus())) {
            rule.setStatus(RecurringExpense.ACTIVE); // end date edited: re-evaluated below
        }
        if (RecurringExpense.ACTIVE.equals(rule.getStatus()) && !wasActive) {
            skipMissedOccurrences(rule); // resuming never back-fills the paused period
        }
        markEndedIfFinished(rule);
        return recurringRepository.save(rule);
    }

    @Transactional
    public void delete(String email, Long id) {
        recurringRepository.delete(findOwned(email, id)); // generated expenses stay (FK is ON DELETE SET NULL)
    }

    /** Creates every due occurrence for the user's active rules. Returns how many expenses were created. */
    @Transactional
    public int generateDueFor(String email) {
        LocalDate today = LocalDate.now();
        int created = 0;
        for (RecurringExpense rule : recurringRepository.lockDue(email, today)) {
            created += generate(rule, today);
            recurringRepository.save(rule);
        }
        return created;
    }

    @Transactional(readOnly = true)
    public List<String> emailsWithDueRules() {
        return recurringRepository.findEmailsWithDue(LocalDate.now());
    }

    private int generate(RecurringExpense rule, LocalDate today) {
        Frequency frequency = Frequency.valueOf(rule.getFrequency());
        int created = 0;
        int processed = 0;
        LocalDate date = rule.getNextRunDate();
        while (!date.isAfter(today) && processed < MAX_CATCH_UP
                && (rule.getEndDate() == null || !date.isAfter(rule.getEndDate()))) {
            if (!expenseRepository.existsByRecurringExpenseIdAndDate(rule.getId(), date)) {
                Expenses expense = new Expenses();
                expense.setUser(rule.getUser());
                expense.setTitle(rule.getTitle());
                expense.setDescription(rule.getDescription());
                expense.setCategory(rule.getCategory());
                expense.setAmount(rule.getAmount());
                expense.setDate(date);
                expense.setRecurringExpenseId(rule.getId());
                expenseRepository.save(expense);
                created++;
            }
            rule.setRunCount(rule.getRunCount() + 1);
            date = frequency.occurrence(rule.getStartDate(), rule.getRunCount());
            processed++;
        }
        rule.setNextRunDate(date);
        markEndedIfFinished(rule);
        return created;
    }

    /** Moves the rule forward to its first occurrence on or after today without creating entries. */
    private void skipMissedOccurrences(RecurringExpense rule) {
        Frequency frequency = Frequency.valueOf(rule.getFrequency());
        LocalDate today = LocalDate.now();
        LocalDate next = rule.getNextRunDate();
        for (int i = 0; next.isBefore(today) && i < MAX_SKIP; i++) {
            rule.setRunCount(rule.getRunCount() + 1);
            next = frequency.occurrence(rule.getStartDate(), rule.getRunCount());
        }
        rule.setNextRunDate(next);
    }

    private static void markEndedIfFinished(RecurringExpense rule) {
        if (RecurringExpense.ACTIVE.equals(rule.getStatus()) && rule.getEndDate() != null
                && rule.getNextRunDate().isAfter(rule.getEndDate())) {
            rule.setStatus(RecurringExpense.ENDED);
        }
    }

    private RecurringExpense findOwned(String email, Long id) {
        return recurringRepository.findByIdAndUser_Email(id, email)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Recurring expense not found"));
    }

    private static void applyDetails(RecurringExpense rule, RecurringRequest request) {
        rule.setTitle(Validation.required(request.title(), "Title", 255));
        rule.setDescription(Validation.optional(request.description(), "Description", 255));
        rule.setCategory(Validation.required(request.category(), "Category", 50));
        rule.setAmount(Validation.amount(request.amount(), "Amount"));
    }

    private static Frequency parseFrequency(String value) {
        if (value == null || value.isBlank()) {
            throw Validation.badRequest("Frequency is required");
        }
        try {
            return Frequency.valueOf(value.trim().toUpperCase(Locale.ROOT));
        } catch (IllegalArgumentException ex) {
            throw Validation.badRequest("Frequency must be DAILY, WEEKLY, MONTHLY or YEARLY");
        }
    }
}
