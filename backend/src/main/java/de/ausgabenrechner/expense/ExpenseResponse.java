package de.ausgabenrechner.expense;

import java.time.LocalDate;

public record ExpenseResponse(
        Long id,
        long amountCents,
        Long categoryId,
        String categoryName,
        LocalDate date,
        String note) {

    static ExpenseResponse from(Expense expense) {
        return new ExpenseResponse(
                expense.getId(),
                expense.getAmountCents(),
                expense.getCategory().getId(),
                expense.getCategory().getName(),
                expense.getDate(),
                expense.getNote());
    }
}
