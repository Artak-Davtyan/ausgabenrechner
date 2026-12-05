package de.ausgabenrechner.expense;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import de.ausgabenrechner.RepositoryTest;
import de.ausgabenrechner.category.Category;
import de.ausgabenrechner.category.CategoryRepository;
import de.ausgabenrechner.user.User;
import de.ausgabenrechner.user.UserRepository;
import java.time.LocalDate;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.data.domain.Sort;

@RepositoryTest
class ExpenseRepositoryTest {

    @Autowired
    private ExpenseRepository expenseRepository;

    @Autowired
    private CategoryRepository categoryRepository;

    @Autowired
    private UserRepository userRepository;

    private static final Sort NEUESTE_ZUERST = Sort.by(Sort.Order.desc("date"), Sort.Order.desc("id"));

    private User a;
    private User b;
    private Category kategorieA;

    @BeforeEach
    void setUp() {
        a = userRepository.save(new User("a@example.com", "{noop}geheim123"));
        b = userRepository.save(new User("b@example.com", "{noop}geheim123"));
        kategorieA = categoryRepository.save(new Category(a.getId(), "Essen", "#64748b", "tag"));
    }

    @Test
    void speichertBetragInCentUndLaedtKategorie() {
        Expense saved = expenseRepository.saveAndFlush(
                new Expense(a.getId(), kategorieA, "Rewe", 1299, LocalDate.of(2026, 3, 1), "Wocheneinkauf"));

        Expense loaded = expenseRepository.findByIdAndUserId(saved.getId(), a.getId()).orElseThrow();

        assertThat(loaded.getAmountCents()).isEqualTo(1299);
        assertThat(loaded.getDescription()).isEqualTo("Rewe");
        assertThat(loaded.getCategory().getName()).isEqualTo("Essen");
        assertThat(loaded.getCreatedAt()).isNotNull();
    }

    @Test
    void listeEnthaeltNurEigeneAusgabenNeuesteZuerst() {
        Category kategorieB = categoryRepository.save(new Category(b.getId(), "Essen", "#64748b", "tag"));
        Expense alt = expenseRepository.save(new Expense(a.getId(), kategorieA, "Test", 100, LocalDate.of(2026, 1, 1), null));
        Expense neu = expenseRepository.save(new Expense(a.getId(), kategorieA, "Test", 200, LocalDate.of(2026, 2, 1), null));
        Expense fremd = expenseRepository.save(new Expense(b.getId(), kategorieB, "Test", 300, LocalDate.of(2026, 2, 1), null));

        assertThat(expenseRepository.findAll(ExpenseSpecifications.ofUser(a.getId()), NEUESTE_ZUERST))
                .extracting(Expense::getId)
                .containsExactly(neu.getId(), alt.getId());
        assertThat(expenseRepository.findByIdAndUserId(fremd.getId(), a.getId())).isEmpty();
    }

    @Test
    void filtertNachMonatUndKategorie() {
        Category andere = categoryRepository.save(new Category(a.getId(), "Wohnen", "#2563eb", "house"));
        Expense ende = expenseRepository.save(new Expense(a.getId(), kategorieA, "Test", 100, LocalDate.of(2026, 11, 30), null));
        Expense anfang = expenseRepository.save(new Expense(a.getId(), kategorieA, "Test", 200, LocalDate.of(2026, 12, 1), null));
        Expense letzterTag = expenseRepository.save(new Expense(a.getId(), kategorieA, "Test", 300, LocalDate.of(2026, 12, 31), null));
        Expense miete = expenseRepository.save(new Expense(a.getId(), andere, "Test", 90000, LocalDate.of(2026, 12, 3), null));

        var dezember = ExpenseSpecifications.ofUser(a.getId())
                .and(ExpenseSpecifications.between(LocalDate.of(2026, 12, 1), LocalDate.of(2026, 12, 31)));

        assertThat(expenseRepository.findAll(dezember, NEUESTE_ZUERST))
                .extracting(Expense::getId)
                .containsExactly(letzterTag.getId(), miete.getId(), anfang.getId())
                .doesNotContain(ende.getId());
        assertThat(expenseRepository.findAll(dezember.and(ExpenseSpecifications.inCategory(andere.getId())), NEUESTE_ZUERST))
                .extracting(Expense::getId)
                .containsExactly(miete.getId());
    }

    @Test
    void datenbankLehntBetragKleinerGleichNullAb() {
        assertThatThrownBy(() -> expenseRepository.saveAndFlush(
                new Expense(a.getId(), kategorieA, "Test", 0, LocalDate.of(2026, 1, 1), null)))
                .isInstanceOf(DataIntegrityViolationException.class);
    }

    @Test
    void erkenntVerwendeteKategorie() {
        assertThat(expenseRepository.existsByCategoryId(kategorieA.getId())).isFalse();
        expenseRepository.save(new Expense(a.getId(), kategorieA, "Test", 100, LocalDate.of(2026, 1, 1), null));
        assertThat(expenseRepository.existsByCategoryId(kategorieA.getId())).isTrue();
    }

    @Test
    void summiertProKategorieNurImZeitraumUndNurEigene() {
        Category wohnen = categoryRepository.save(new Category(a.getId(), "Wohnen", "#2563eb", "house"));
        Category fremdeKategorie = categoryRepository.save(new Category(b.getId(), "Essen", "#64748b", "tag"));
        expenseRepository.save(new Expense(a.getId(), kategorieA, "Test", 100, LocalDate.of(2026, 11, 30), null));
        expenseRepository.save(new Expense(a.getId(), kategorieA, "Test", 200, LocalDate.of(2026, 12, 1), null));
        expenseRepository.save(new Expense(a.getId(), kategorieA, "Test", 300, LocalDate.of(2026, 12, 31), null));
        expenseRepository.save(new Expense(a.getId(), wohnen, "Test", 90000, LocalDate.of(2026, 12, 3), null));
        expenseRepository.save(new Expense(b.getId(), fremdeKategorie, "Test", 5000, LocalDate.of(2026, 12, 3), null));

        assertThat(expenseRepository.sumByCategory(a.getId(), LocalDate.of(2026, 12, 1), LocalDate.of(2026, 12, 31)))
                .containsExactlyInAnyOrder(
                        new CategoryTotal(kategorieA.getId(), 500L, 2L),
                        new CategoryTotal(wohnen.getId(), 90000L, 1L));
    }

    @Test
    void summiertProMonatUndKategorie() {
        Category wohnen = categoryRepository.save(new Category(a.getId(), "Wohnen", "#2563eb", "house"));
        expenseRepository.save(new Expense(a.getId(), kategorieA, "Test", 100, LocalDate.of(2025, 12, 31), null));
        expenseRepository.save(new Expense(a.getId(), kategorieA, "Test", 200, LocalDate.of(2026, 1, 5), null));
        expenseRepository.save(new Expense(a.getId(), kategorieA, "Test", 300, LocalDate.of(2026, 1, 20), null));
        expenseRepository.save(new Expense(a.getId(), wohnen, "Test", 90000, LocalDate.of(2026, 1, 1), null));
        expenseRepository.save(new Expense(a.getId(), wohnen, "Test", 95000, LocalDate.of(2026, 12, 1), null));

        assertThat(expenseRepository.sumByMonthAndCategory(a.getId(), LocalDate.of(2026, 1, 1), LocalDate.of(2026, 12, 31)))
                .containsExactlyInAnyOrder(
                        new MonthlyCategoryTotal(1, kategorieA.getId(), 500L),
                        new MonthlyCategoryTotal(1, wohnen.getId(), 90000L),
                        new MonthlyCategoryTotal(12, wohnen.getId(), 95000L));
    }
}
