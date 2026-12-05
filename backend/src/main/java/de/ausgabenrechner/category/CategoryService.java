package de.ausgabenrechner.category;

import de.ausgabenrechner.common.ConflictException;
import de.ausgabenrechner.common.NotFoundException;
import de.ausgabenrechner.expense.ExpenseRepository;
import de.ausgabenrechner.recurring.RecurringExpenseRepository;
import de.ausgabenrechner.user.CurrentUser;
import java.util.List;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@Transactional
public class CategoryService {

    /** Kategorien, die jeder neue Nutzer bei der Registrierung bekommt. */
    public static final List<String> DEFAULT_CATEGORIES = List.of(
            "Lebensmittel", "Abos", "Takeout", "Entertainment", "Wohnen", "Mobilität", "Sonstiges");

    private final CategoryRepository categoryRepository;
    private final ExpenseRepository expenseRepository;
    private final RecurringExpenseRepository recurringExpenseRepository;
    private final CurrentUser currentUser;

    public CategoryService(CategoryRepository categoryRepository,
                           ExpenseRepository expenseRepository,
                           RecurringExpenseRepository recurringExpenseRepository,
                           CurrentUser currentUser) {
        this.categoryRepository = categoryRepository;
        this.expenseRepository = expenseRepository;
        this.recurringExpenseRepository = recurringExpenseRepository;
        this.currentUser = currentUser;
    }

    @Transactional(readOnly = true)
    public List<CategoryResponse> findAll() {
        return categoryRepository.findByUserIdOrderByNameAsc(currentUser.id()).stream()
                .map(CategoryResponse::from)
                .toList();
    }

    @Transactional(readOnly = true)
    public CategoryResponse findById(Long id) {
        return CategoryResponse.from(load(id));
    }

    public CategoryResponse create(CategoryRequest request) {
        long userId = currentUser.id();
        String name = request.name().strip();
        if (categoryRepository.existsByUserIdAndNameIgnoreCase(userId, name)) {
            throw new ConflictException("Kategorie '" + name + "' existiert bereits");
        }
        return CategoryResponse.from(categoryRepository.save(new Category(userId, name)));
    }

    public CategoryResponse update(Long id, CategoryRequest request) {
        Category category = load(id);
        String name = request.name().strip();
        if (categoryRepository.existsByUserIdAndNameIgnoreCaseAndIdNot(currentUser.id(), name, id)) {
            throw new ConflictException("Kategorie '" + name + "' existiert bereits");
        }
        category.setName(name);
        return CategoryResponse.from(category);
    }

    public void delete(Long id) {
        Category category = load(id);
        if (expenseRepository.existsByCategoryId(category.getId())
                || recurringExpenseRepository.existsByCategoryId(category.getId())) {
            throw new ConflictException("Kategorie wird noch verwendet und kann nicht gelöscht werden");
        }
        categoryRepository.delete(category);
    }

    /** Legt die Standardkategorien für einen neu registrierten Nutzer an. */
    public void createDefaultCategories(long userId) {
        categoryRepository.saveAll(DEFAULT_CATEGORIES.stream()
                .map(name -> new Category(userId, name))
                .toList());
    }

    Category load(Long id) {
        return categoryRepository.findByIdAndUserId(id, currentUser.id())
                .orElseThrow(() -> new NotFoundException("Kategorie " + id + " nicht gefunden"));
    }
}
