package de.ausgabenrechner.importer;

import static org.hamcrest.Matchers.contains;
import static org.hamcrest.Matchers.nullValue;
import static org.springframework.http.HttpHeaders.AUTHORIZATION;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.jayway.jsonpath.JsonPath;
import de.ausgabenrechner.ApiTestSupport;
import de.ausgabenrechner.TestcontainersConfiguration;
import java.util.List;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.context.annotation.Import;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;

@SpringBootTest
@AutoConfigureMockMvc
@Import(TestcontainersConfiguration.class)
class ImportIntegrationTest {

    @Autowired
    private MockMvc mvc;

    private String auth;
    private long lebensmittel;
    private long abos;
    private long bargeld;

    @BeforeEach
    void setUp() throws Exception {
        auth = ApiTestSupport.registerNewUser(mvc);
        String categories = mvc.perform(get("/api/categories").header(AUTHORIZATION, auth)).andReturn().getResponse().getContentAsString();
        lebensmittel = id(categories, "Lebensmittel");
        abos = id(categories, "Abos");
        bargeld = id(categories, "Bargeld");
    }

    @Test
    void importiertUndUeberspringtBeimZweitenMal() throws Exception {
        String body = """
                {"rows": [
                  {"key": "sparkasse:a1", "date": "2026-12-02", "amountCents": 3588, "description": "Rewe", "payee": "Rewe", "categoryId": %d, "note": "Wocheneinkauf", "viaPaypal": false},
                  {"key": "sparkasse:a2", "date": "2026-12-03", "amountCents": 999, "description": "Netflix", "payee": "Netflix Services Germany", "categoryId": %d, "viaPaypal": true}
                ]}
                """.formatted(lebensmittel, abos);

        importRows(body).andExpect(status().isOk())
                .andExpect(jsonPath("$.imported").value(2))
                .andExpect(jsonPath("$.skipped").value(0));
        importRows(body).andExpect(status().isOk())
                .andExpect(jsonPath("$.imported").value(0))
                .andExpect(jsonPath("$.skipped").value(2));

        mvc.perform(get("/api/expenses?month=2026-12").header(AUTHORIZATION, auth))
                .andExpect(jsonPath("$[*].description", contains("Netflix", "Rewe")))
                .andExpect(jsonPath("$[1].note").value("Wocheneinkauf"));

        preview("""
                {"rows": [{"key": "sparkasse:a1", "date": "2026-12-02", "amountCents": 3588, "payee": "Rewe", "viaPaypal": false},
                          {"key": "sparkasse:neu", "date": "2026-12-09", "amountCents": 1234, "payee": "Rewe", "viaPaypal": false}]}
                """)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.rows[0].duplicate").value("IMPORTED"))
                .andExpect(jsonPath("$.rows[1].duplicate").value(nullValue()));
    }

    @Test
    void merktSichBeschreibungUndKategorieProZahlungsempfaenger() throws Exception {
        // Beim ersten Import wurde "Erika Muster" in "Miete" umbenannt
        importRows("""
                {"rows": [{"key": "sparkasse:m1", "date": "2026-11-02", "amountCents": 64000, "description": "Miete", "payee": "Erika Muster", "categoryId": %d, "viaPaypal": false}]}
                """.formatted(abos)).andExpect(status().isOk());
        // Eine manuell erfasste Ausgabe "Rewe" liefert die Kategorie für den Zahlungsempfänger "Rewe"
        mvc.perform(post("/api/expenses").header(AUTHORIZATION, auth).contentType(MediaType.APPLICATION_JSON).content("""
                {"amountCents": 500, "description": "Rewe", "categoryId": %d, "date": "2026-11-05"}
                """.formatted(lebensmittel))).andExpect(status().isCreated());

        preview("""
                {"rows": [
                  {"key": "sparkasse:m2", "date": "2026-12-02", "amountCents": 64000, "payee": "erika muster", "viaPaypal": false},
                  {"key": "sparkasse:r1", "date": "2026-12-03", "amountCents": 1500, "payee": "Rewe", "viaPaypal": false},
                  {"key": "sparkasse:x1", "date": "2026-12-03", "amountCents": 1999, "payee": "OBI", "viaPaypal": false},
                  {"key": "sparkasse:c1-bargeld", "date": "2026-12-03", "amountCents": 1000, "payee": "Bargeld", "viaPaypal": false}
                ]}
                """)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.rows[0].description").value("Miete"))
                .andExpect(jsonPath("$.rows[0].categoryId").value(abos))
                .andExpect(jsonPath("$.rows[1].description").value(nullValue()))
                .andExpect(jsonPath("$.rows[1].categoryId").value(lebensmittel))
                .andExpect(jsonPath("$.rows[2].categoryId").value(nullValue()))
                // Empfänger "Bargeld" landet ohne Vorgeschichte in der gleichnamigen Standardkategorie
                .andExpect(jsonPath("$.rows[3].categoryId").value(bargeld));
    }

    @Test
    void erkenntDieselbePaypalZahlungAusBankUndPaypalExport() throws Exception {
        // Aus dem Sparkassen-Export: Lastschrift von PayPal, 4 Tage nach dem Kauf
        importRows("""
                {"rows": [
                  {"key": "sparkasse:p1", "date": "2026-12-07", "amountCents": 5921, "description": "Spieleladen", "payee": "Spieleladen", "categoryId": %1$d, "viaPaypal": true},
                  {"key": "sparkasse:p2", "date": "2026-12-09", "amountCents": 699, "description": "Netflix", "payee": "Netflix", "categoryId": %1$d, "viaPaypal": true}
                ]}
                """.formatted(abos)).andExpect(status().isOk());

        // Aus dem PayPal-Export
        preview("""
                {"rows": [
                  {"key": "paypal:89337787W", "date": "2026-12-03", "amountCents": 5921, "payee": "Spieleladen", "viaPaypal": true},
                  {"key": "paypal:593449056", "date": "2026-12-08", "amountCents": 699, "payee": "Netflix.com", "viaPaypal": true},
                  {"key": "paypal:zweites", "date": "2026-12-08", "amountCents": 699, "payee": "Netflix.com", "viaPaypal": true},
                  {"key": "paypal:zufrueh", "date": "2026-11-20", "amountCents": 5921, "payee": "Spieleladen", "viaPaypal": true},
                  {"key": "paypal:4R036149", "date": "2026-12-07", "amountCents": 300, "payee": "Kleinhandel", "viaPaypal": true}
                ]}
                """)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.rows[*].duplicate", contains("PAYPAL", "PAYPAL", null, null, null)))
                .andExpect(jsonPath("$.rows[0].match.description").value("Spieleladen"))
                .andExpect(jsonPath("$.rows[0].match.date").value("2026-12-07"))
                .andExpect(jsonPath("$.rows[1].match.description").value("Netflix"));

        // Aus derselben Quelle gilt ein gleicher Betrag nicht als Duplikat (z. B. zweimal derselbe Preis)
        preview("""
                {"rows": [{"key": "sparkasse:p3", "date": "2026-12-08", "amountCents": 699, "payee": "Netflix", "viaPaypal": true}]}
                """)
                .andExpect(jsonPath("$.rows[0].duplicate").value(nullValue()));
    }

    @Test
    void lehntUngueltigeImporteAb() throws Exception {
        importRows("""
                {"rows": [{"key": "sparkasse:k1", "date": "2026-12-02", "amountCents": 100, "description": "Test", "payee": "Test", "categoryId": 999999, "viaPaypal": false}]}
                """).andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.detail").value("Kategorie 999999 existiert nicht"));

        importRows("""
                {"rows": [{"key": "sparkasse:k2", "date": "2026-12-02", "amountCents": -100, "description": " ", "payee": "Test", "viaPaypal": false}]}
                """).andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errors['rows[0].amountCents']").exists())
                .andExpect(jsonPath("$.errors['rows[0].description']").value("Beschreibung fehlt"))
                .andExpect(jsonPath("$.errors['rows[0].categoryId']").value("Kategorie fehlt"));

        importRows("""
                {"rows": []}
                """).andExpect(status().isBadRequest());

        mvc.perform(post("/api/import/preview").contentType(MediaType.APPLICATION_JSON).content("{\"rows\": []}"))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void importierteKennungenGeltenNurProNutzer() throws Exception {
        String body = """
                {"rows": [{"key": "sparkasse:geteilt", "date": "2026-12-02", "amountCents": 100, "description": "Test", "payee": "Test", "categoryId": %d, "viaPaypal": false}]}
                """;
        importRows(body.formatted(lebensmittel)).andExpect(jsonPath("$.imported").value(1));

        auth = ApiTestSupport.registerNewUser(mvc);
        String categories = mvc.perform(get("/api/categories").header(AUTHORIZATION, auth)).andReturn().getResponse().getContentAsString();
        importRows(body.formatted(id(categories, "Lebensmittel"))).andExpect(jsonPath("$.imported").value(1));
    }

    private ResultActions importRows(String body) throws Exception {
        return mvc.perform(post("/api/import").header(AUTHORIZATION, auth).contentType(MediaType.APPLICATION_JSON).content(body));
    }

    private ResultActions preview(String body) throws Exception {
        return mvc.perform(post("/api/import/preview").header(AUTHORIZATION, auth).contentType(MediaType.APPLICATION_JSON).content(body));
    }

    private static long id(String categoriesJson, String name) {
        List<Number> ids = JsonPath.read(categoriesJson, "$[?(@.name == '" + name + "')].id");
        return ids.getFirst().longValue();
    }
}
