package com.budgetproj.project.services;

import com.budgetproj.project.dto.PageResponse;
import com.budgetproj.project.dto.TransactionFilter;
import com.budgetproj.project.models.Income;
import com.budgetproj.project.models.User;
import com.budgetproj.project.repositories.IncomeRepository;
import com.budgetproj.project.repositories.UserRepository;
import com.budgetproj.project.util.TransactionSpecs;
import com.budgetproj.project.util.Validation;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.time.LocalDate;

@Service
public class IncomeService {

    private static final int MAX_PAGE_SIZE = 100;
    private static final Sort NEWEST_FIRST = Sort.by(Sort.Order.desc("date"), Sort.Order.desc("id"));

    private final IncomeRepository incomeRepository;
    private final UserRepository userRepository;

    public IncomeService(IncomeRepository incomeRepository, UserRepository userRepository) {
        this.incomeRepository = incomeRepository;
        this.userRepository = userRepository;
    }

    @Transactional(readOnly = true)
    public PageResponse<Income> search(String email, TransactionFilter filter, int page, int size) {
        PageRequest pageable = PageRequest.of(Math.max(page, 0), Math.min(Math.max(size, 1), MAX_PAGE_SIZE), NEWEST_FIRST);
        return PageResponse.of(incomeRepository.findAll(
                TransactionSpecs.<Income>build(email, filter, false, "source", "description"), pageable));
    }

    @Transactional
    public Income create(String email, Income input) {
        User user = userRepository.findById(email)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED, "User not found"));
        Income income = new Income();
        apply(income, input);
        if (income.getDate() == null) {
            income.setDate(LocalDate.now());
        }
        income.setUser(user);
        return incomeRepository.save(income);
    }

    @Transactional
    public Income update(String email, Long id, Income input) {
        Income existing = findOwned(email, id);
        apply(existing, input);
        return incomeRepository.save(existing);
    }

    @Transactional
    public void delete(String email, Long id) {
        incomeRepository.delete(findOwned(email, id));
    }

    private Income findOwned(String email, Long id) {
        return incomeRepository.findByIdAndUser_Email(id, email)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Income not found"));
    }

    private static void apply(Income target, Income input) {
        target.setSource(Validation.required(input.getSource(), "Source", 100));
        target.setDescription(Validation.optional(input.getDescription(), "Description", 255));
        target.setAmount(Validation.amount(input.getAmount(), "Amount"));
        if (input.getDate() != null) {
            target.setDate(input.getDate());
        }
    }
}
