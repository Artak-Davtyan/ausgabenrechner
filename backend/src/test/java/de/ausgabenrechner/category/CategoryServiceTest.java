package de.ausgabenrechner.category;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import de.ausgabenrechner.common.ConflictException;
import de.ausgabenrechner.common.NotFoundException;
import de.ausgabenrechner.expense.ExpenseRepository;
import de.ausgabenrechner.recurring.RecurringExpenseRepository;
import de.ausgabenrechner.user.CurrentUser;
import java.util.List;
import java.util.Optional;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.mockito.junit.jupiter.MockitoSettings;
import org.mockito.quality.Strictness;

@ExtendWith(MockitoExtension.class)
@MockitoSettings(strictness = Strictness.LENIENT)
class CategoryServiceTest {

    private static final long USER_ID = 7L;

    @Mock
    private CategoryRepository categoryRepository;

    @Mock
    private ExpenseRepository expenseRepository;

    @Mock
    private RecurringExpenseRepository recurringExpenseRepository;

    @Mock
    private CurrentUser currentUser;

    private CategoryService service;

    @BeforeEach
    void setUp() {
        when(currentUser.id()).thenReturn(USER_ID);
        service = new CategoryService(categoryRepository, expenseRepository, recurringExpenseRepository, currentUser);
    }

    @Test
    void legtKategorieMitBereinigtemNamenAn() {
        when(categoryRepository.save(any(Category.class))).thenAnswer(inv -> inv.getArgument(0));

        CategoryResponse response = service.create(new CategoryRequest("  Hobby "));

        assertThat(response.name()).isEqualTo("Hobby");
    }

    @Test
    void doppelterNameErgibtKonflikt() {
        when(categoryRepository.existsByUserIdAndNameIgnoreCase(USER_ID, "Abos")).thenReturn(true);

        assertThatThrownBy(() -> service.create(new CategoryRequest("Abos"))).isInstanceOf(ConflictException.class);
        verify(categoryRepository, never()).save(any());
    }

    @Test
    void umbenennenAufVorhandenenNamenErgibtKonflikt() {
        when(categoryRepository.findByIdAndUserId(1L, USER_ID)).thenReturn(Optional.of(new Category(USER_ID, "Alt")));
        when(categoryRepository.existsByUserIdAndNameIgnoreCaseAndIdNot(USER_ID, "Abos", 1L)).thenReturn(true);

        assertThatThrownBy(() -> service.update(1L, new CategoryRequest("Abos"))).isInstanceOf(ConflictException.class);
    }

    @Test
    void verwendeteKategorieKannNichtGeloeschtWerden() {
        Category category = new Category(USER_ID, "Abos");
        when(categoryRepository.findByIdAndUserId(1L, USER_ID)).thenReturn(Optional.of(category));
        when(expenseRepository.existsByCategoryId(any())).thenReturn(true);

        assertThatThrownBy(() -> service.delete(1L)).isInstanceOf(ConflictException.class);
        verify(categoryRepository, never()).delete(any());
    }

    @Test
    void unbenutzteKategorieWirdGeloescht() {
        Category category = new Category(USER_ID, "Hobby");
        when(categoryRepository.findByIdAndUserId(1L, USER_ID)).thenReturn(Optional.of(category));

        service.delete(1L);

        verify(categoryRepository).delete(category);
    }

    @Test
    @SuppressWarnings("unchecked")
    void legtStandardkategorienFuerNeuenNutzerAn() {
        service.createDefaultCategories(42L);

        ArgumentCaptor<List<Category>> captor = ArgumentCaptor.forClass(List.class);
        verify(categoryRepository).saveAll(captor.capture());
        assertThat(captor.getValue()).extracting(Category::getName)
                .containsExactlyElementsOf(CategoryService.DEFAULT_CATEGORIES);
        assertThat(captor.getValue()).extracting(Category::getUserId).containsOnly(42L);
    }

    @Test
    void fremdeKategorieErgibtNotFound() {
        when(categoryRepository.findByIdAndUserId(1L, USER_ID)).thenReturn(Optional.empty());

        assertThatThrownBy(() -> service.findById(1L)).isInstanceOf(NotFoundException.class);
    }
}
