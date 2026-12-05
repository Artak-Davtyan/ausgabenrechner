package de.ausgabenrechner.recurring;

import org.springframework.data.jpa.repository.JpaRepository;

public interface RecurringExpenseRepository extends JpaRepository<RecurringExpense, Long> {

    boolean existsByCategoryId(Long categoryId);
}
