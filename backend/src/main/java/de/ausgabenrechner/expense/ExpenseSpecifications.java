package de.ausgabenrechner.expense;

import java.time.LocalDate;
import org.springframework.data.jpa.domain.Specification;

/** Bausteine für Ausgaben-Abfragen mit optionalen Filtern. */
final class ExpenseSpecifications {

    private ExpenseSpecifications() {
    }

    static Specification<Expense> ofUser(long userId) {
        return (root, query, cb) -> cb.equal(root.get("userId"), userId);
    }

    static Specification<Expense> between(LocalDate from, LocalDate to) {
        return (root, query, cb) -> cb.between(root.get("date"), from, to);
    }

    static Specification<Expense> inCategory(long categoryId) {
        return (root, query, cb) -> cb.equal(root.get("category").get("id"), categoryId);
    }
}
