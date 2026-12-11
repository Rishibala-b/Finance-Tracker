package com.budgetproj.project.services;

import com.budgetproj.project.dto.ExpenseSummary;
import com.budgetproj.project.dto.PageResponse;
import com.budgetproj.project.dto.TransactionFilter;
import com.budgetproj.project.models.Expenses;
import com.budgetproj.project.models.User;
import com.budgetproj.project.repositories.ExpenseRepository;
import com.budgetproj.project.repositories.UserRepository;
import com.budgetproj.project.util.CsvWriter;
import com.budgetproj.project.util.TransactionSpecs;
import com.budgetproj.project.util.Validation;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.YearMonth;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.TreeMap;

@Service
public class ExpenseService {

    private static final int MAX_PAGE_SIZE = 100;
    private static final Sort NEWEST_FIRST = Sort.by(Sort.Order.desc("date"), Sort.Order.desc("id"));

    private final ExpenseRepository expenseRepository;
    private final UserRepository userRepository;

    public ExpenseService(ExpenseRepository expenseRepository, UserRepository userRepository) {
        this.expenseRepository = expenseRepository;
        this.userRepository = userRepository;
    }

    @Transactional(readOnly = true)
    public PageResponse<Expenses> search(String email, TransactionFilter filter, int page, int size) {
        PageRequest pageable = PageRequest.of(Math.max(page, 0), Math.min(Math.max(size, 1), MAX_PAGE_SIZE), NEWEST_FIRST);
        return PageResponse.of(expenseRepository.findAll(spec(email, filter), pageable));
    }

    @Transactional(readOnly = true)
    public Expenses getExpense(String email, Long id) {
        return findOwned(email, id);
    }

    @Transactional
    public Expenses createExpense(String email, Expenses input) {
        User user = userRepository.findById(email)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED, "User not found"));
        Expenses expense = new Expenses();
        apply(expense, input);
        if (expense.getDate() == null) {
            expense.setDate(LocalDate.now());
        }
        expense.setUser(user);
        return expenseRepository.save(expense);
    }

    @Transactional
    public Expenses updateExpense(String email, Long id, Expenses input) {
        Expenses existing = findOwned(email, id);
        apply(existing, input);
        return expenseRepository.save(existing);
    }

    @Transactional
    public void deleteExpense(String email, Long id) {
        expenseRepository.delete(findOwned(email, id));
    }

    /** Totals, per-category totals and per-month totals for the expenses matching the filter. */
    @Transactional(readOnly = true)
    public ExpenseSummary summarize(String email, TransactionFilter filter) {
        List<Expenses> rows = expenseRepository.findAll(spec(email, filter));
        BigDecimal total = BigDecimal.ZERO.setScale(2);
        Map<String, BigDecimal> byCategory = new HashMap<>();
        Map<String, BigDecimal> byMonth = new TreeMap<>(); // "yyyy-MM" sorts chronologically
        for (Expenses e : rows) {
            total = total.add(e.getAmount());
            byCategory.merge(e.getCategory(), e.getAmount(), BigDecimal::add);
            byMonth.merge(YearMonth.from(e.getDate()).toString(), e.getAmount(), BigDecimal::add);
        }
        List<ExpenseSummary.CategoryTotal> categories = byCategory.entrySet().stream()
                .sorted(Map.Entry.<String, BigDecimal>comparingByValue().reversed())
                .map(entry -> new ExpenseSummary.CategoryTotal(entry.getKey(), entry.getValue()))
                .toList();
        List<ExpenseSummary.MonthTotal> months = byMonth.entrySet().stream()
                .map(entry -> new ExpenseSummary.MonthTotal(entry.getKey(), entry.getValue()))
                .toList();
        return new ExpenseSummary(total, rows.size(), categories, months);
    }

    /** CSV of every expense matching the filter, newest first. */
    @Transactional(readOnly = true)
    public byte[] exportCsv(String email, TransactionFilter filter) {
        CsvWriter csv = new CsvWriter().row(List.of("Date", "Title", "Category", "Amount", "Description", "Recurring"));
        for (Expenses e : expenseRepository.findAll(spec(email, filter), NEWEST_FIRST)) {
            csv.row(List.of(
                    e.getDate().toString(),
                    e.getTitle(),
                    e.getCategory(),
                    e.getAmount().toPlainString(),
                    e.getDescription() == null ? "" : e.getDescription(),
                    e.getRecurringExpenseId() == null ? "No" : "Yes"));
        }
        return csv.toBytes();
    }

    private static Specification<Expenses> spec(String email, TransactionFilter filter) {
        return TransactionSpecs.build(email, filter, true, "title", "description");
    }

    /** Returns the expense only if it belongs to the user; otherwise 404 (does not reveal other users' ids). */
    private Expenses findOwned(String email, Long id) {
        return expenseRepository.findByIdAndUser_Email(id, email)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Expense not found"));
    }

    /** Validates the client payload and copies only the editable fields. A missing date keeps the current one. */
    private static void apply(Expenses target, Expenses input) {
        target.setTitle(Validation.required(input.getTitle(), "Title", 255));
        target.setDescription(Validation.optional(input.getDescription(), "Description", 255));
        target.setCategory(Validation.required(input.getCategory(), "Category", 50));
        target.setAmount(Validation.amount(input.getAmount(), "Amount"));
        if (input.getDate() != null) {
            target.setDate(input.getDate());
        }
    }
}
