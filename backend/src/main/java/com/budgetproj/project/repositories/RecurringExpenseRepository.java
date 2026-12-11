package com.budgetproj.project.repositories;

import com.budgetproj.project.models.RecurringExpense;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

public interface RecurringExpenseRepository extends JpaRepository<RecurringExpense, Long> {

    List<RecurringExpense> findByUser_EmailOrderByIdDesc(String email);

    Optional<RecurringExpense> findByIdAndUser_Email(Long id, String email);

    /** Active rules that are due. Row locks stop two requests generating the same occurrence. */
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select r from RecurringExpense r where r.user.email = :email and r.status = 'ACTIVE' "
            + "and r.nextRunDate <= :today order by r.id")
    List<RecurringExpense> lockDue(@Param("email") String email, @Param("today") LocalDate today);

    @Query("select distinct r.user.email from RecurringExpense r "
            + "where r.status = 'ACTIVE' and r.nextRunDate <= :today")
    List<String> findEmailsWithDue(@Param("today") LocalDate today);
}
