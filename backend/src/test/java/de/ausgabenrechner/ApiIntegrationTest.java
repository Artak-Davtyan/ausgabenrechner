package de.ausgabenrechner;

import static org.hamcrest.Matchers.contains;
import static org.hamcrest.Matchers.hasItem;
import static org.hamcrest.Matchers.hasSize;
import static org.hamcrest.Matchers.startsWith;
import static org.springframework.http.HttpHeaders.AUTHORIZATION;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.jayway.jsonpath.JsonPath;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.context.annotation.Import;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;

/**
 * Prüft die REST-API von außen, so wie sie z. B. mit Postman genutzt wird.
 */
@SpringBootTest
@AutoConfigureMockMvc
@Import(TestcontainersConfiguration.class)
class ApiIntegrationTest {

    @Autowired
    private MockMvc mvc;

    private String auth;

    @BeforeEach
    void setUp() throws Exception {
        auth = ApiTestSupport.registerNewUser(mvc);
    }

    @Test
    void ausgabeAnlegenAendernAbfragenLoeschen() throws Exception {
        long kategorieId = createCategory("Reisen-" + System.nanoTime());

        String created = mvc.perform(post("/api/expenses").header(AUTHORIZATION, auth).contentType(MediaType.APPLICATION_JSON).content("""
                        {"amountCents": 1299, "description": "Deutsche Bahn", "categoryId": %d, "date": "2026-03-01", "note": "Zugticket"}
                        """.formatted(kategorieId)))
                .andExpect(status().isCreated())
                .andExpect(header().exists("Location"))
                .andExpect(jsonPath("$.amountCents").value(1299))
                .andExpect(jsonPath("$.description").value("Deutsche Bahn"))
                .andExpect(jsonPath("$.date").value("2026-03-01"))
                .andReturn().getResponse().getContentAsString();
        long id = ((Number) JsonPath.read(created, "$.id")).longValue();

        mvc.perform(put("/api/expenses/" + id).header(AUTHORIZATION, auth).contentType(MediaType.APPLICATION_JSON).content("""
                        {"amountCents": 1500, "description": "Test", "categoryId": %d, "date": "2026-03-02"}
                        """.formatted(kategorieId)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.amountCents").value(1500))
                .andExpect(jsonPath("$.note").doesNotExist());

        mvc.perform(get("/api/expenses/" + id).header(AUTHORIZATION, auth))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.date").value("2026-03-02"));

        mvc.perform(get("/api/expenses").header(AUTHORIZATION, auth))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[*].id", hasItem((int) id)));

        mvc.perform(delete("/api/expenses/" + id).header(AUTHORIZATION, auth)).andExpect(status().isNoContent());
        mvc.perform(get("/api/expenses/" + id).header(AUTHORIZATION, auth)).andExpect(status().isNotFound());
    }

    @Test
    void ungueltigeAusgabeLiefertFeldfehler() throws Exception {
        mvc.perform(post("/api/expenses").header(AUTHORIZATION, auth).contentType(MediaType.APPLICATION_JSON).content("""
                        {"amountCents": -5}
                        """))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errors.amountCents").exists())
                .andExpect(jsonPath("$.errors.description").exists())
                .andExpect(jsonPath("$.errors.categoryId").exists())
                .andExpect(jsonPath("$.errors.date").exists());
    }

    @Test
    void unbekannteKategorieLiefert400() throws Exception {
        mvc.perform(post("/api/expenses").header(AUTHORIZATION, auth).contentType(MediaType.APPLICATION_JSON).content("""
                        {"amountCents": 100, "description": "Test", "categoryId": 999999, "date": "2026-03-01"}
                        """))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.detail").value("Kategorie 999999 existiert nicht"));
    }

    @Test
    void kategorienVerwalten() throws Exception {
        mvc.perform(get("/api/categories").header(AUTHORIZATION, auth))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[*].name", hasItem("Lebensmittel")));

        String name = "Hobby-" + System.nanoTime();
        long id = createCategory(name);

        mvc.perform(post("/api/categories").header(AUTHORIZATION, auth).contentType(MediaType.APPLICATION_JSON)
                        .content("{\"name\": \"" + name.toUpperCase() + "\"}"))
                .andExpect(status().isConflict());

        mvc.perform(put("/api/categories/" + id).header(AUTHORIZATION, auth).contentType(MediaType.APPLICATION_JSON)
                        .content("{\"name\": \"" + name + "-neu\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.name").value(name + "-neu"));

        mvc.perform(post("/api/categories").header(AUTHORIZATION, auth).contentType(MediaType.APPLICATION_JSON).content("{\"name\": \"  \"}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errors.name").exists());

        mvc.perform(delete("/api/categories/" + id).header(AUTHORIZATION, auth)).andExpect(status().isNoContent());
        mvc.perform(get("/api/categories/" + id).header(AUTHORIZATION, auth)).andExpect(status().isNotFound());
    }

    @Test
    void verwendeteKategorieKannNichtGeloeschtWerden() throws Exception {
        long kategorieId = createCategory("Belegt-" + System.nanoTime());
        mvc.perform(post("/api/expenses").header(AUTHORIZATION, auth).contentType(MediaType.APPLICATION_JSON).content("""
                        {"amountCents": 100, "description": "Test", "categoryId": %d, "date": "2026-03-01"}
                        """.formatted(kategorieId)))
                .andExpect(status().isCreated());

        mvc.perform(delete("/api/categories/" + kategorieId).header(AUTHORIZATION, auth)).andExpect(status().isConflict());
    }

    @Test
    void ausgabenNachMonatUndKategorieFiltern() throws Exception {
        long essen = createCategory("Essen-" + System.nanoTime());
        long miete = createCategory("Miete-" + System.nanoTime());
        createExpense(essen, 1000, "2026-11-30");
        createExpense(essen, 2000, "2026-12-01");
        createExpense(miete, 90000, "2026-12-03");

        mvc.perform(get("/api/expenses?month=2026-12").header(AUTHORIZATION, auth))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[*].amountCents", contains(90000, 2000)));

        mvc.perform(get("/api/expenses?month=2026-12&categoryId=" + essen).header(AUTHORIZATION, auth))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[*].amountCents", contains(2000)))
                .andExpect(jsonPath("$[0].categoryColor").value("#64748b"));

        mvc.perform(get("/api/expenses?month=Dezember").header(AUTHORIZATION, auth))
                .andExpect(status().isBadRequest());
    }

    @Test
    void kategorieMitFarbeUndIcon() throws Exception {
        mvc.perform(post("/api/categories").header(AUTHORIZATION, auth).contentType(MediaType.APPLICATION_JSON)
                        .content("{\"name\": \"Sport-%d\", \"color\": \"#16A34A\", \"icon\": \"dumbbell\"}".formatted(System.nanoTime())))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.color").value("#16a34a"))
                .andExpect(jsonPath("$.icon").value("dumbbell"));

        mvc.perform(post("/api/categories").header(AUTHORIZATION, auth).contentType(MediaType.APPLICATION_JSON)
                        .content("{\"name\": \"Kaputt\", \"color\": \"rot\", \"icon\": \"Kein Icon!\"}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errors.color").exists())
                .andExpect(jsonPath("$.errors.icon").exists());
    }

    @Test
    void monatsUndJahresauswertung() throws Exception {
        long essen = createCategory("Essen-" + System.nanoTime());
        long miete = createCategory("Miete-" + System.nanoTime());
        createExpense(essen, 1000, "2026-11-30");
        createExpense(essen, 2000, "2026-12-01");
        createExpense(essen, 500, "2026-12-24");
        createExpense(miete, 90000, "2026-12-03");

        mvc.perform(get("/api/stats/month?month=2026-12").header(AUTHORIZATION, auth))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.month").value("2026-12"))
                .andExpect(jsonPath("$.totalCents").value(92500))
                .andExpect(jsonPath("$.previousTotalCents").value(1000))
                .andExpect(jsonPath("$.categories[*].categoryId", contains((int) miete, (int) essen)))
                .andExpect(jsonPath("$.categories[1].totalCents").value(2500))
                .andExpect(jsonPath("$.categories[1].count").value(2))
                .andExpect(jsonPath("$.categories[1].previousTotalCents").value(1000))
                .andExpect(jsonPath("$.categories[1].color").value("#64748b"));

        mvc.perform(get("/api/stats/year?year=2026").header(AUTHORIZATION, auth))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.year").value(2026))
                .andExpect(jsonPath("$.totalCents").value(93500))
                .andExpect(jsonPath("$.monthlyTotalCents.length()").value(12))
                .andExpect(jsonPath("$.monthlyTotalCents[10]").value(1000))
                .andExpect(jsonPath("$.monthlyTotalCents[11]").value(92500))
                .andExpect(jsonPath("$.categories[0].name").value(startsWith("Miete-")))
                .andExpect(jsonPath("$.categories[1].monthlyCents[10]").value(1000));

        mvc.perform(get("/api/stats/year?year=2025").header(AUTHORIZATION, auth))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalCents").value(0))
                .andExpect(jsonPath("$.categories").isEmpty());
    }

    @Test
    void auswertungMitUngueltigenParameternLiefert400() throws Exception {
        mvc.perform(get("/api/stats/month").header(AUTHORIZATION, auth))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.detail").value("Parameter 'month' fehlt"));
        mvc.perform(get("/api/stats/month?month=Dezember").header(AUTHORIZATION, auth)).andExpect(status().isBadRequest());
        mvc.perform(get("/api/stats/year?year=0").header(AUTHORIZATION, auth)).andExpect(status().isBadRequest());
        mvc.perform(get("/api/stats/year?year=2026")).andExpect(status().isUnauthorized());
    }

    @Test
    void unbekannteAusgabeLiefert404() throws Exception {
        mvc.perform(get("/api/expenses/999999").header(AUTHORIZATION, auth))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.status").value(404));
        mvc.perform(get("/api/categories/999999").header(AUTHORIZATION, auth)).andExpect(status().isNotFound());
    }

    @Test
    void alleEigenenAusgabenLoeschenLaesstAndereNutzerUndKategorienUnberuehrt() throws Exception {
        long kategorieId = createCategory("Alles-" + System.nanoTime());
        createExpense(kategorieId, 100, "2026-11-01");
        createExpense(kategorieId, 200, "2026-12-01");

        String andererNutzer = ApiTestSupport.registerNewUser(mvc);
        String andereKategorien = mvc.perform(get("/api/categories").header(AUTHORIZATION, andererNutzer))
                .andReturn().getResponse().getContentAsString();
        long andereKategorie = ((Number) JsonPath.read(andereKategorien, "$[0].id")).longValue();
        mvc.perform(post("/api/expenses").header(AUTHORIZATION, andererNutzer).contentType(MediaType.APPLICATION_JSON).content("""
                        {"amountCents": 300, "description": "Fremd", "categoryId": %d, "date": "2026-12-01"}
                        """.formatted(andereKategorie)))
                .andExpect(status().isCreated());

        mvc.perform(delete("/api/expenses").header(AUTHORIZATION, auth))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.deleted").value(2));

        mvc.perform(get("/api/expenses").header(AUTHORIZATION, auth))
                .andExpect(jsonPath("$", hasSize(0)));
        mvc.perform(get("/api/categories/" + kategorieId).header(AUTHORIZATION, auth))
                .andExpect(status().isOk());
        mvc.perform(get("/api/expenses").header(AUTHORIZATION, andererNutzer))
                .andExpect(jsonPath("$", hasSize(1)));
        mvc.perform(delete("/api/expenses")).andExpect(status().isUnauthorized());
    }

    private void createExpense(long categoryId, long amountCents, String date) throws Exception {
        mvc.perform(post("/api/expenses").header(AUTHORIZATION, auth).contentType(MediaType.APPLICATION_JSON).content("""
                        {"amountCents": %d, "description": "Test", "categoryId": %d, "date": "%s"}
                        """.formatted(amountCents, categoryId, date)))
                .andExpect(status().isCreated());
    }

    private long createCategory(String name) throws Exception {
        String body = mvc.perform(post("/api/categories").header(AUTHORIZATION, auth).contentType(MediaType.APPLICATION_JSON)
                        .content("{\"name\": \"" + name + "\"}"))
                .andExpect(status().isCreated())
                .andReturn().getResponse().getContentAsString();
        return ((Number) JsonPath.read(body, "$.id")).longValue();
    }
}
