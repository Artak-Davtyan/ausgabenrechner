package de.ausgabenrechner.expense;

import java.time.LocalDate;
import java.util.Collection;
import java.util.List;
import java.util.Optional;
import java.util.Set;
import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface ExpenseRepository extends JpaRepository<Expense, Long>, JpaSpecificationExecutor<Expense> {

    @Override
    @EntityGraph(attributePaths = "category")
    List<Expense> findAll(Specification<Expense> spec, Sort sort);

    @EntityGraph(attributePaths = "category")
    Optional<Expense> findByIdAndUserId(Long id, Long userId);

    /** Löscht alle Ausgaben eines Nutzers in einer Anweisung und liefert die Anzahl */
    @Modifying(clearAutomatically = true)
    @Query("delete from Expense e where e.userId = :userId")
    int deleteAllByUserId(@Param("userId") long userId);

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

    /** Welche dieser Import-Kennungen der Nutzer schon importiert hat. */
    @Query("select e.importKey from Expense e where e.userId = :userId and e.importKey in :keys")
    Set<String> findImportKeys(@Param("userId") long userId, @Param("keys") Collection<String> keys);

    /** Über PayPal bezahlte Ausgaben im Zeitraum, um doppelte PayPal-Zahlungen zu erkennen. */
    @Query("select e from Expense e where e.userId = :userId and e.viaPaypal = true and e.date between :from and :to")
    List<Expense> findPaypalExpenses(@Param("userId") long userId,
                                     @Param("from") LocalDate from,
                                     @Param("to") LocalDate to);

    /** Zuletzt importierte Ausgabe dieses Zahlungsempfängers. */
    @EntityGraph(attributePaths = "category")
    Optional<Expense> findFirstByUserIdAndImportPayeeIgnoreCaseOrderByDateDescIdDesc(Long userId, String importPayee);

    /** Zuletzt erfasste Ausgabe mit dieser Beschreibung. */
    @EntityGraph(attributePaths = "category")
    Optional<Expense> findFirstByUserIdAndDescriptionIgnoreCaseOrderByDateDescIdDesc(Long userId, String description);
}
