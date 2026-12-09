package de.ausgabenrechner.expense;

import de.ausgabenrechner.category.Category;
import de.ausgabenrechner.category.CategoryRepository;
import de.ausgabenrechner.common.InvalidReferenceException;
import de.ausgabenrechner.common.NotFoundException;
import de.ausgabenrechner.user.CurrentUser;
import java.time.YearMonth;
import java.util.List;
import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@Transactional
public class ExpenseService {

    private static final Sort NEWEST_FIRST = Sort.by(Sort.Order.desc("date"), Sort.Order.desc("id"));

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

    /**
     * Ausgaben des Nutzers, neueste zuerst.
     *
     * @param month      optional, nur Ausgaben dieses Monats
     * @param categoryId optional, nur Ausgaben dieser Kategorie
     */
    @Transactional(readOnly = true)
    public List<ExpenseResponse> findAll(YearMonth month, Long categoryId) {
        Specification<Expense> spec = ExpenseSpecifications.ofUser(currentUser.id());
        if (month != null) {
            spec = spec.and(ExpenseSpecifications.between(month.atDay(1), month.atEndOfMonth()));
        }
        if (categoryId != null) {
            spec = spec.and(ExpenseSpecifications.inCategory(categoryId));
        }
        return expenseRepository.findAll(spec, NEWEST_FIRST).stream()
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
        Expense expense = new Expense(userId, category, request.description().strip(), request.amountCents(),
                request.date(), normalizeNote(request.note()));
        return ExpenseResponse.from(expenseRepository.save(expense));
    }

    public ExpenseResponse update(Long id, ExpenseRequest request) {
        Expense expense = load(id);
        Category category = loadCategory(request.categoryId(), currentUser.id());
        expense.update(category, request.description().strip(), request.amountCents(), request.date(),
                normalizeNote(request.note()));
        return ExpenseResponse.from(expense);
    }

    public void delete(Long id) {
        expenseRepository.delete(load(id));
    }

    /** Löscht alle Ausgaben des angemeldeten Nutzers, auch die importierten. Kategorien und Konto bleiben. */
    public DeleteAllResponse deleteAll() {
        return new DeleteAllResponse(expenseRepository.deleteAllByUserId(currentUser.id()));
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
