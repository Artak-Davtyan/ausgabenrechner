package de.ausgabenrechner.expense;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;
import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface ExpenseRepository extends JpaRepository<Expense, Long>, JpaSpecificationExecutor<Expense> {

    @Override
    @EntityGraph(attributePaths = "category")
    List<Expense> findAll(Specification<Expense> spec, Sort sort);

    @EntityGraph(attributePaths = "category")
    Optional<Expense> findByIdAndUserId(Long id, Long userId);

    boolean existsByCategoryId(Long categoryId);

    /** Summen pro Kategorie im Zeitraum (beide Tage eingeschlossen). */
    @Query("""
            select new de.ausgabenrechner.expense.CategoryTotal(e.category.id, sum(e.amountCents), count(e))
            from Expense e
            where e.userId = :userId and e.date between :from and :to
            group by e.category.id
            """)
    List<CategoryTotal> sumByCategory(@Param("userId") long userId,
                                      @Param("from") LocalDate from,
                                      @Param("to") LocalDate to);

    /** Summen pro Monat und Kategorie im Zeitraum, gedacht für ein Kalenderjahr. */
    @Query("""
            select new de.ausgabenrechner.expense.MonthlyCategoryTotal(extract(month from e.date), e.category.id, sum(e.amountCents))
            from Expense e
            where e.userId = :userId and e.date between :from and :to
            group by extract(month from e.date), e.category.id
            """)
    List<MonthlyCategoryTotal> sumByMonthAndCategory(@Param("userId") long userId,
                                                     @Param("from") LocalDate from,
                                                     @Param("to") LocalDate to);
}
