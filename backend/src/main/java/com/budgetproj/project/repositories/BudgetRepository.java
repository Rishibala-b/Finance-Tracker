package com.budgetproj.project.repositories;

import com.budgetproj.project.models.Budget;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface BudgetRepository extends JpaRepository<Budget, Long> {

    List<Budget> findByUser_EmailOrderByCategoryAsc(String email);

    Optional<Budget> findByUser_EmailAndCategory(String email, String category);

    Optional<Budget> findByIdAndUser_Email(Long id, String email);
}
