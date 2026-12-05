package de.ausgabenrechner.stats;

import de.ausgabenrechner.category.Category;
import de.ausgabenrechner.category.CategoryRepository;
import de.ausgabenrechner.common.BadRequestException;
import de.ausgabenrechner.expense.CategoryTotal;
import de.ausgabenrechner.expense.ExpenseRepository;
import de.ausgabenrechner.expense.MonthlyCategoryTotal;
import de.ausgabenrechner.user.CurrentUser;
import java.time.LocalDate;
import java.time.YearMonth;
import java.util.Arrays;
import java.util.Comparator;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.function.Function;
import java.util.stream.Collectors;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** Summen pro Kategorie für Monats- und Jahresauswertungen. */
@Service
@Transactional(readOnly = true)
public class StatsService {

    static final int MIN_YEAR = 1900;
    static final int MAX_YEAR = 2999;

    private final ExpenseRepository expenseRepository;
    private final CategoryRepository categoryRepository;
    private final CurrentUser currentUser;

    public StatsService(ExpenseRepository expenseRepository,
                        CategoryRepository categoryRepository,
                        CurrentUser currentUser) {
        this.expenseRepository = expenseRepository;
        this.categoryRepository = categoryRepository;
        this.currentUser = currentUser;
    }

    public MonthStatsResponse month(YearMonth month) {
        long userId = currentUser.id();
        YearMonth previous = month.minusMonths(1);
        List<CategoryTotal> current = expenseRepository.sumByCategory(userId, month.atDay(1), month.atEndOfMonth());
        Map<Long, Long> previousByCategory = expenseRepository
                .sumByCategory(userId, previous.atDay(1), previous.atEndOfMonth()).stream()
                .collect(Collectors.toMap(CategoryTotal::categoryId, CategoryTotal::totalCents));
        Map<Long, Category> categories = categoriesOf(userId);

        List<MonthStatsResponse.Category> result = current.stream()
                .map(total -> {
                    Category category = categories.get(total.categoryId());
                    return new MonthStatsResponse.Category(category.getId(), category.getName(), category.getColor(),
                            category.getIcon(), total.totalCents(), total.count(),
                            previousByCategory.getOrDefault(total.categoryId(), 0L));
                })
                .sorted(Comparator.comparingLong(MonthStatsResponse.Category::totalCents).reversed()
                        .thenComparing(MonthStatsResponse.Category::name, String.CASE_INSENSITIVE_ORDER))
                .toList();

        long total = current.stream().mapToLong(CategoryTotal::totalCents).sum();
        long previousTotal = previousByCategory.values().stream().mapToLong(Long::longValue).sum();
        return new MonthStatsResponse(month.toString(), total, previousTotal, result);
    }

    public YearStatsResponse year(int year) {
        if (year < MIN_YEAR || year > MAX_YEAR) {
            throw new BadRequestException("Ungültiges Jahr " + year);
        }
        long userId = currentUser.id();
        List<MonthlyCategoryTotal> totals = expenseRepository.sumByMonthAndCategory(
                userId, LocalDate.of(year, 1, 1), LocalDate.of(year, 12, 31));
        Map<Long, Category> categories = categoriesOf(userId);

        long[] monthly = new long[12];
        Map<Long, long[]> monthlyByCategory = new HashMap<>();
        for (MonthlyCategoryTotal total : totals) {
            int index = total.month() - 1;
            monthly[index] += total.totalCents();
            monthlyByCategory.computeIfAbsent(total.categoryId(), id -> new long[12])[index] += total.totalCents();
        }

        List<YearStatsResponse.Category> result = monthlyByCategory.entrySet().stream()
                .map(entry -> {
                    Category category = categories.get(entry.getKey());
                    return new YearStatsResponse.Category(category.getId(), category.getName(), category.getColor(),
                            category.getIcon(), Arrays.stream(entry.getValue()).sum(), asList(entry.getValue()));
                })
                .sorted(Comparator.comparingLong(YearStatsResponse.Category::totalCents).reversed()
                        .thenComparing(YearStatsResponse.Category::name, String.CASE_INSENSITIVE_ORDER))
                .toList();

        return new YearStatsResponse(year, Arrays.stream(monthly).sum(), asList(monthly), result);
    }

    private Map<Long, Category> categoriesOf(long userId) {
        return categoryRepository.findByUserIdOrderByNameAsc(userId).stream()
                .collect(Collectors.toMap(Category::getId, Function.identity()));
    }

    private static List<Long> asList(long[] values) {
        return Arrays.stream(values).boxed().toList();
    }
}
