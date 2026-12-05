package de.ausgabenrechner.stats;

import java.time.YearMonth;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/stats")
public class StatsController {

    private final StatsService statsService;

    public StatsController(StatsService statsService) {
        this.statsService = statsService;
    }

    /** @param month z. B. "2026-12" */
    @GetMapping("/month")
    public MonthStatsResponse month(@RequestParam YearMonth month) {
        return statsService.month(month);
    }

    /** @param year z. B. 2026 */
    @GetMapping("/year")
    public YearStatsResponse year(@RequestParam int year) {
        return statsService.year(year);
    }
}
