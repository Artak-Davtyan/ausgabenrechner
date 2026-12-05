package de.ausgabenrechner.expense;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import de.ausgabenrechner.category.Category;
import de.ausgabenrechner.category.CategoryRepository;
import de.ausgabenrechner.common.InvalidReferenceException;
import de.ausgabenrechner.common.NotFoundException;
import de.ausgabenrechner.user.CurrentUser;
import java.time.LocalDate;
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
class ExpenseServiceTest {

    private static final long USER_ID = 7L;

    @Mock
    private ExpenseRepository expenseRepository;

    @Mock
    private CategoryRepository categoryRepository;

    @Mock
    private CurrentUser currentUser;

    private ExpenseService service;

    @BeforeEach
    void setUp() {
        when(currentUser.id()).thenReturn(USER_ID);
        service = new ExpenseService(expenseRepository, categoryRepository, currentUser);
    }

    @Test
    void legtAusgabeFuerAktuellenNutzerAnUndBereinigtNotiz() {
        Category category = new Category(USER_ID, "Lebensmittel", "#64748b", "tag");
        when(categoryRepository.findByIdAndUserId(3L, USER_ID)).thenReturn(Optional.of(category));
        when(expenseRepository.save(any(Expense.class))).thenAnswer(inv -> inv.getArgument(0));

        ExpenseResponse response = service.create(new ExpenseRequest(1299L, "  Rewe ", 3L, LocalDate.of(2026, 3, 1), "  Markt  "));

        ArgumentCaptor<Expense> captor = ArgumentCaptor.forClass(Expense.class);
        verify(expenseRepository).save(captor.capture());
        assertThat(captor.getValue().getUserId()).isEqualTo(USER_ID);
        assertThat(captor.getValue().getNote()).isEqualTo("Markt");
        assertThat(captor.getValue().getDescription()).isEqualTo("Rewe");
        assertThat(response.amountCents()).isEqualTo(1299);
        assertThat(response.categoryName()).isEqualTo("Lebensmittel");
    }

    @Test
    void leereNotizWirdZuNull() {
        when(categoryRepository.findByIdAndUserId(3L, USER_ID)).thenReturn(Optional.of(new Category(USER_ID, "X", "#64748b", "tag")));
        when(expenseRepository.save(any(Expense.class))).thenAnswer(inv -> inv.getArgument(0));

        ExpenseResponse response = service.create(new ExpenseRequest(100L, "Test", 3L, LocalDate.of(2026, 3, 1), "   "));

        assertThat(response.note()).isNull();
    }

    @Test
    void fremdeOderUnbekannteKategorieWirdAbgelehnt() {
        when(categoryRepository.findByIdAndUserId(99L, USER_ID)).thenReturn(Optional.empty());

        assertThatThrownBy(() -> service.create(new ExpenseRequest(100L, "Test", 99L, LocalDate.of(2026, 3, 1), null)))
                .isInstanceOf(InvalidReferenceException.class);
        verify(expenseRepository, never()).save(any());
    }

    @Test
    void unbekannteAusgabeErgibtNotFound() {
        when(expenseRepository.findByIdAndUserId(5L, USER_ID)).thenReturn(Optional.empty());

        assertThatThrownBy(() -> service.findById(5L)).isInstanceOf(NotFoundException.class);
        assertThatThrownBy(() -> service.delete(5L)).isInstanceOf(NotFoundException.class);
    }

    @Test
    void aktualisiertAlleFelder() {
        Category alt = new Category(USER_ID, "Alt", "#64748b", "tag");
        Category neu = new Category(USER_ID, "Neu", "#64748b", "tag");
        Expense expense = new Expense(USER_ID, alt, "Rewe", 100, LocalDate.of(2026, 1, 1), "vorher");
        when(expenseRepository.findByIdAndUserId(5L, USER_ID)).thenReturn(Optional.of(expense));
        when(categoryRepository.findByIdAndUserId(4L, USER_ID)).thenReturn(Optional.of(neu));

        ExpenseResponse response = service.update(5L, new ExpenseRequest(250L, "Lidl", 4L, LocalDate.of(2026, 2, 2), "nachher"));

        assertThat(response.amountCents()).isEqualTo(250);
        assertThat(response.categoryName()).isEqualTo("Neu");
        assertThat(response.date()).isEqualTo(LocalDate.of(2026, 2, 2));
        assertThat(response.note()).isEqualTo("nachher");
        assertThat(response.description()).isEqualTo("Lidl");
    }
}
