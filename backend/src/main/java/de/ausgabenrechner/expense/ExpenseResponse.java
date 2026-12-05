package de.ausgabenrechner.expense;

import java.time.LocalDate;

public record ExpenseResponse(
        Long id,
        long amountCents,
        String description,
        Long categoryId,
        String categoryName,
        String categoryColor,
        String categoryIcon,
        LocalDate date,
        String note) {

    static ExpenseResponse from(Expense expense) {
        return new ExpenseResponse(
                expense.getId(),
                expense.getAmountCents(),
                expense.getDescription(),
                expense.getCategory().getId(),
                expense.getCategory().getName(),
                expense.getCategory().getColor(),
                expense.getCategory().getIcon(),
                expense.getDate(),
                expense.getNote());
    }
}
