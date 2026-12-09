package de.ausgabenrechner.importer;

import jakarta.validation.Valid;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/import")
public class ImportController {

    private final ImportService importService;

    public ImportController(ImportService importService) {
        this.importService = importService;
    }

    /** Prüft Buchungen auf Duplikate und schlägt Beschreibung und Kategorie vor. Speichert nichts. */
    @PostMapping("/preview")
    public ImportPreviewResponse preview(@Valid @RequestBody ImportPreviewRequest request) {
        return importService.preview(request);
    }

    /** Speichert die Buchungen als Ausgaben. Bereits importierte werden übersprungen. */
    @PostMapping
    public ImportResponse importRows(@Valid @RequestBody ImportRequest request) {
        return importService.importRows(request);
    }
}
