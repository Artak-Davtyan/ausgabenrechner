package de.ausgabenrechner.stats;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.when;

import de.ausgabenrechner.category.Category;
import de.ausgabenrechner.category.CategoryRepository;
import de.ausgabenrechner.common.BadRequestException;
import de.ausgabenrechner.expense.CategoryTotal;
import de.ausgabenrechner.expense.ExpenseRepository;
import de.ausgabenrechner.expense.MonthlyCategoryTotal;
import de.ausgabenrechner.user.CurrentUser;
import java.time.LocalDate;
import java.time.YearMonth;
import java.util.List;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.mockito.junit.jupiter.MockitoSettings;
import org.mockito.quality.Strictness;
import org.springframework.test.util.ReflectionTestUtils;

@ExtendWith(MockitoExtension.class)
@MockitoSettings(strictness = Strictness.LENIENT)
class StatsServiceTest {

    private static final long USER_ID = 7L;

    @Mock
    private ExpenseRepository expenseRepository;

    @Mock
    private CategoryRepository categoryRepository;

    @Mock
    private CurrentUser currentUser;

    private StatsService service;

    @BeforeEach
    void setUp() {
        when(currentUser.id()).thenReturn(USER_ID);
        when(categoryRepository.findByUserIdOrderByNameAsc(USER_ID)).thenReturn(List.of(
                category(1L, "Lebensmittel", "#16a34a"),
                category(2L, "Wohnen", "#2563eb"),
                category(3L, "Abos", "#7c3aed")));
        service = new StatsService(expenseRepository, categoryRepository, currentUser);
    }

    @Test
    void monatMitVergleichZumVormonatGroessteKategorieZuerst() {
        when(expenseRepository.sumByCategory(USER_ID, LocalDate.of(2026, 1, 1), LocalDate.of(2026, 1, 31)))
                .thenReturn(List.of(new CategoryTotal(1L, 4500L, 3L), new CategoryTotal(2L, 90000L, 1L)));
        // Vormonat liegt im Vorjahr
        when(expenseRepository.sumByCategory(USER_ID, LocalDate.of(2025, 12, 1), LocalDate.of(2025, 12, 31)))
                .thenReturn(List.of(new CategoryTotal(1L, 3000L, 2L), new CategoryTotal(3L, 999L, 1L)));

        MonthStatsResponse stats = service.month(YearMonth.of(2026, 1));

        assertThat(stats.month()).isEqualTo("2026-01");
        assertThat(stats.totalCents()).isEqualTo(94500);
        assertThat(stats.previousTotalCents()).isEqualTo(3999);
        assertThat(stats.categories()).containsExactly(
                new MonthStatsResponse.Category(2L, "Wohnen", "#2563eb", "tag", 90000, 1, 0),
                new MonthStatsResponse.Category(1L, "Lebensmittel", "#16a34a", "tag", 4500, 3, 3000));
    }

    @Test
    void leererMonat() {
        when(expenseRepository.sumByCategory(eq(USER_ID), any(), any())).thenReturn(List.of());

        MonthStatsResponse stats = service.month(YearMonth.of(2026, 5));

        assertThat(stats.totalCents()).isZero();
        assertThat(stats.previousTotalCents()).isZero();
        assertThat(stats.categories()).isEmpty();
    }

    @Test
    void jahrMitSummenProMonatUndKategorie() {
        when(expenseRepository.sumByMonthAndCategory(USER_ID, LocalDate.of(2026, 1, 1), LocalDate.of(2026, 12, 31)))
                .thenReturn(List.of(
                        new MonthlyCategoryTotal(1, 1L, 4000L),
                        new MonthlyCategoryTotal(1, 2L, 90000L),
                        new MonthlyCategoryTotal(12, 2L, 95000L),
                        new MonthlyCategoryTotal(12, 3L, 999L)));

        YearStatsResponse stats = service.year(2026);

        assertThat(stats.totalCents()).isEqualTo(189999);
        assertThat(stats.monthlyTotalCents()).containsExactly(94000L, 0L, 0L, 0L, 0L, 0L, 0L, 0L, 0L, 0L, 0L, 95999L);
        assertThat(stats.categories()).extracting(YearStatsResponse.Category::name)
                .containsExactly("Wohnen", "Lebensmittel", "Abos");
        assertThat(stats.categories().getFirst().totalCents()).isEqualTo(185000);
        assertThat(stats.categories().getFirst().monthlyCents())
                .containsExactly(90000L, 0L, 0L, 0L, 0L, 0L, 0L, 0L, 0L, 0L, 0L, 95000L);
    }

    @Test
    void lehntUnsinnigesJahrAb() {
        assertThatThrownBy(() -> service.year(0)).isInstanceOf(BadRequestException.class);
        assertThatThrownBy(() -> service.year(12026)).isInstanceOf(BadRequestException.class);
    }

    private static Category category(long id, String name, String color) {
        Category category = new Category(USER_ID, name, color, "tag");
        ReflectionTestUtils.setField(category, "id", id);
        return category;
    }
}
