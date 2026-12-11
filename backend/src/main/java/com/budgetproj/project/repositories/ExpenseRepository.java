package com.budgetproj.project.repositories;

import com.budgetproj.project.models.Expenses;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

public interface ExpenseRepository extends JpaRepository<Expenses, Long>, JpaSpecificationExecutor<Expenses> {

    Optional<Expenses> findByIdAndUser_Email(Long id, String email);

    boolean existsByRecurringExpenseIdAndDate(Long recurringExpenseId, LocalDate date);

    @Query("select sum(e.amount) from Expenses e where e.user.email = :email")
    BigDecimal sumAll(@Param("email") String email);

    @Query("select sum(e.amount) from Expenses e "
            + "where e.user.email = :email and e.date >= :fromDate and e.date <= :toDate")
    BigDecimal sumBetween(@Param("email") String email,
                          @Param("fromDate") LocalDate fromDate,
                          @Param("toDate") LocalDate toDate);

    /** Rows of [category, total]. */
    @Query("select e.category, sum(e.amount) from Expenses e "
            + "where e.user.email = :email and e.date >= :fromDate and e.date <= :toDate group by e.category")
    List<Object[]> sumByCategory(@Param("email") String email,
                                 @Param("fromDate") LocalDate fromDate,
                                 @Param("toDate") LocalDate toDate);

    /** Rows of [year, month, total] from the given date onwards. */
    @Query("select year(e.date), month(e.date), sum(e.amount) from Expenses e "
            + "where e.user.email = :email and e.date >= :fromDate group by year(e.date), month(e.date)")
    List<Object[]> monthlyTotals(@Param("email") String email, @Param("fromDate") LocalDate fromDate);
}
