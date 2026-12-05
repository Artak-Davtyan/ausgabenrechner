package de.ausgabenrechner.expense;

import de.ausgabenrechner.category.Category;
import de.ausgabenrechner.category.CategoryRepository;
import de.ausgabenrechner.common.InvalidReferenceException;
import de.ausgabenrechner.common.NotFoundException;
import de.ausgabenrechner.user.CurrentUser;
import java.util.List;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@Transactional
public class ExpenseService {

    private final ExpenseRepository expenseRepository;
    private final CategoryRepository categoryRepository;
    private final CurrentUser currentUser;

    public ExpenseService(ExpenseRepository expenseRepository,
                          CategoryRepository categoryRepository,
                          CurrentUser currentUser) {
        this.expenseRepository = expenseRepository;
        this.categoryRepository = categoryRepository;
        this.currentUser = currentUser;
    }

    @Transactional(readOnly = true)
    public List<ExpenseResponse> findAll() {
        return expenseRepository.findByUserIdOrderByDateDescIdDesc(currentUser.id()).stream()
                .map(ExpenseResponse::from)
                .toList();
    }

    @Transactional(readOnly = true)
    public ExpenseResponse findById(Long id) {
        return ExpenseResponse.from(load(id));
    }

    public ExpenseResponse create(ExpenseRequest request) {
        long userId = currentUser.id();
        Category category = loadCategory(request.categoryId(), userId);
        Expense expense = new Expense(userId, category, request.amountCents(), request.date(),
                normalizeNote(request.note()));
        return ExpenseResponse.from(expenseRepository.save(expense));
    }

    public ExpenseResponse update(Long id, ExpenseRequest request) {
        Expense expense = load(id);
        Category category = loadCategory(request.categoryId(), currentUser.id());
        expense.update(category, request.amountCents(), request.date(), normalizeNote(request.note()));
        return ExpenseResponse.from(expense);
    }

    public void delete(Long id) {
        expenseRepository.delete(load(id));
    }

    private Expense load(Long id) {
        return expenseRepository.findByIdAndUserId(id, currentUser.id())
                .orElseThrow(() -> new NotFoundException("Ausgabe " + id + " nicht gefunden"));
    }

    private Category loadCategory(Long categoryId, long userId) {
        return categoryRepository.findByIdAndUserId(categoryId, userId)
                .orElseThrow(() -> new InvalidReferenceException("Kategorie " + categoryId + " existiert nicht"));
    }

    private static String normalizeNote(String note) {
        if (note == null || note.isBlank()) {
            return null;
        }
        return note.strip();
    }
}
