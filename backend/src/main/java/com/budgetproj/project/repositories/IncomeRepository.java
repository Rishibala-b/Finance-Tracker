package com.budgetproj.project.repositories;

import com.budgetproj.project.models.Income;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

public interface IncomeRepository extends JpaRepository<Income, Long>, JpaSpecificationExecutor<Income> {

    Optional<Income> findByIdAndUser_Email(Long id, String email);

    @Query("select sum(i.amount) from Income i where i.user.email = :email")
    BigDecimal sumAll(@Param("email") String email);

    @Query("select sum(i.amount) from Income i "
            + "where i.user.email = :email and i.date >= :fromDate and i.date <= :toDate")
    BigDecimal sumBetween(@Param("email") String email,
                          @Param("fromDate") LocalDate fromDate,
                          @Param("toDate") LocalDate toDate);

    /** Rows of [year, month, total] from the given date onwards. */
    @Query("select year(i.date), month(i.date), sum(i.amount) from Income i "
            + "where i.user.email = :email and i.date >= :fromDate group by year(i.date), month(i.date)")
    List<Object[]> monthlyTotals(@Param("email") String email, @Param("fromDate") LocalDate fromDate);
}
