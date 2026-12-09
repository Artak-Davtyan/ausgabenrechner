package de.ausgabenrechner.importer;

import de.ausgabenrechner.category.Category;
import de.ausgabenrechner.category.CategoryRepository;
import de.ausgabenrechner.common.InvalidReferenceException;
import de.ausgabenrechner.expense.Expense;
import de.ausgabenrechner.expense.ExpenseRepository;
import de.ausgabenrechner.importer.ImportPreviewResponse.Duplicate;
import de.ausgabenrechner.importer.ImportPreviewResponse.Match;
import de.ausgabenrechner.user.CurrentUser;
import java.time.LocalDate;
import java.time.temporal.ChronoUnit;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.HashMap;
import java.util.HashSet;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Optional;
import java.util.Set;
import java.util.function.Function;
import java.util.stream.Collectors;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * Prüft und speichert Buchungen aus einem CSV-Import. Das Lesen der Datei passiert im Browser,
 * hier kommen nur die erkannten Ausgaben an.
 */
@Service
@Transactional
public class ImportService {

    static final int MAX_ROWS = 2000;

    /**
     * Eine PayPal-Zahlung erscheint im Bank-Export oft ein paar Tage später als bei PayPal.
     * Bis zu diesem Abstand gelten gleiche Beträge als dieselbe Zahlung.
     */
    static final int PAYPAL_MATCH_DAYS = 7;

    private final ExpenseRepository expenseRepository;
    private final CategoryRepository categoryRepository;
    private final CurrentUser currentUser;

    public ImportService(ExpenseRepository expenseRepository,
                         CategoryRepository categoryRepository,
                         CurrentUser currentUser) {
        this.expenseRepository = expenseRepository;
        this.categoryRepository = categoryRepository;
        this.currentUser = currentUser;
    }

    @Transactional(readOnly = true)
    public ImportPreviewResponse preview(ImportPreviewRequest request) {
        long userId = currentUser.id();
        List<ImportPreviewRequest.Row> rows = request.rows();
        Set<String> imported = expenseRepository.findImportKeys(userId, rows.stream().map(ImportPreviewRequest.Row::key).toList());
        List<Expense> paypalCandidates = loadPaypalCandidates(userId, rows);
        Set<Long> matched = new HashSet<>();
        Set<String> seen = new HashSet<>();
        Map<String, Suggestion> suggestions = new HashMap<>();

        List<ImportPreviewResponse.Row> result = new ArrayList<>();
        for (ImportPreviewRequest.Row row : rows) {
            Duplicate duplicate = null;
            Match match = null;
            if (imported.contains(row.key()) || !seen.add(row.key())) {
                duplicate = Duplicate.IMPORTED;
            } else if (row.viaPaypal()) {
                Optional<Expense> samePayment = findSamePaypalPayment(row, paypalCandidates, matched);
                if (samePayment.isPresent()) {
                    Expense expense = samePayment.get();
                    matched.add(expense.getId());
                    duplicate = Duplicate.PAYPAL;
                    match = new Match(expense.getId(), expense.getDescription(), expense.getDate());
                }
            }
            Suggestion suggestion = suggestions.computeIfAbsent(row.payee().strip().toLowerCase(Locale.ROOT),
                    payee -> suggest(userId, row.payee().strip()));
            result.add(new ImportPreviewResponse.Row(row.key(), duplicate, match, suggestion.description(), suggestion.categoryId()));
        }
        return new ImportPreviewResponse(result);
    }

    public ImportResponse importRows(ImportRequest request) {
        long userId = currentUser.id();
        Map<Long, Category> categories = categoryRepository.findByUserIdOrderByNameAsc(userId).stream()
                .collect(Collectors.toMap(Category::getId, Function.identity()));
        Set<String> imported = expenseRepository.findImportKeys(userId, request.rows().stream().map(ImportRequest.Row::key).toList());
        Set<String> seen = new HashSet<>();

        List<Expense> expenses = new ArrayList<>();
        int skipped = 0;
        for (ImportRequest.Row row : request.rows()) {
            // Ein zweiter Import derselben Datei legt nichts doppelt an
            if (imported.contains(row.key()) || !seen.add(row.key())) {
                skipped++;
                continue;
            }
            Category category = categories.get(row.categoryId());
            if (category == null) {
                throw new InvalidReferenceException("Kategorie " + row.categoryId() + " existiert nicht");
            }
            expenses.add(Expense.imported(userId, category, row.description().strip(), row.amountCents(), row.date(),
                    normalize(row.note()), row.key(), row.payee().strip(), row.viaPaypal()));
        }
        expenseRepository.saveAll(expenses);
        return new ImportResponse(expenses.size(), skipped);
    }

    private List<Expense> loadPaypalCandidates(long userId, List<ImportPreviewRequest.Row> rows) {
        List<LocalDate> dates = rows.stream().filter(ImportPreviewRequest.Row::viaPaypal).map(ImportPreviewRequest.Row::date).toList();
        if (dates.isEmpty()) {
            return List.of();
        }
        LocalDate from = dates.stream().min(Comparator.naturalOrder()).orElseThrow().minusDays(PAYPAL_MATCH_DAYS);
        LocalDate to = dates.stream().max(Comparator.naturalOrder()).orElseThrow().plusDays(PAYPAL_MATCH_DAYS);
        return expenseRepository.findPaypalExpenses(userId, from, to);
    }

    /**
     * Sucht eine vorhandene PayPal-Ausgabe mit gleichem Betrag aus der jeweils anderen Quelle
     * (Bank statt PayPal oder umgekehrt), zeitlich am nächsten. Jede vorhandene Ausgabe passt höchstens einmal.
     */
    private static Optional<Expense> findSamePaypalPayment(ImportPreviewRequest.Row row, List<Expense> candidates, Set<Long> matched) {
        String source = source(row.key());
        return candidates.stream()
                .filter(e -> !matched.contains(e.getId()))
                .filter(e -> e.getAmountCents() == row.amountCents())
                .filter(e -> !source.equals(source(e.getImportKey())))
                .filter(e -> daysBetween(e.getDate(), row.date()) <= PAYPAL_MATCH_DAYS)
                .min(Comparator.comparingLong((Expense e) -> daysBetween(e.getDate(), row.date())).thenComparing(Expense::getId));
    }

    /** "sparkasse:3f9a" → "sparkasse" */
    static String source(String importKey) {
        if (importKey == null) {
            return "";
        }
        int colon = importKey.indexOf(':');
        return colon < 0 ? importKey : importKey.substring(0, colon);
    }

    private static long daysBetween(LocalDate a, LocalDate b) {
        return Math.abs(ChronoUnit.DAYS.between(a, b));
    }

    private record Suggestion(String description, Long categoryId) {
    }

    /**
     * Schlägt Beschreibung und Kategorie vor: zuerst aus dem letzten Import desselben Zahlungsempfängers
     * (so bleiben Korrekturen erhalten), sonst die Kategorie einer Ausgabe mit gleicher Beschreibung.
     */
    private Suggestion suggest(long userId, String payee) {
        return expenseRepository.findFirstByUserIdAndImportPayeeIgnoreCaseOrderByDateDescIdDesc(userId, payee)
                .map(e -> new Suggestion(e.getDescription(), e.getCategory().getId()))
                .or(() -> expenseRepository.findFirstByUserIdAndDescriptionIgnoreCaseOrderByDateDescIdDesc(userId, payee)
                        .map(e -> new Suggestion(null, e.getCategory().getId())))
                // Empfänger heißt wie eine Kategorie, z. B. "Bargeld"
                .or(() -> categoryRepository.findFirstByUserIdAndNameIgnoreCase(userId, payee)
                        .map(c -> new Suggestion(null, c.getId())))
                .orElse(new Suggestion(null, null));
    }

    private static String normalize(String note) {
        return note == null || note.isBlank() ? null : note.strip();
    }
}
