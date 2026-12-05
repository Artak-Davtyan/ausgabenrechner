package de.ausgabenrechner.auth;

import static org.hamcrest.Matchers.hasItem;
import static org.hamcrest.Matchers.hasSize;
import static org.hamcrest.Matchers.not;
import static org.springframework.http.HttpHeaders.AUTHORIZATION;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.jayway.jsonpath.JsonPath;
import de.ausgabenrechner.ApiTestSupport;
import de.ausgabenrechner.TestcontainersConfiguration;
import java.util.UUID;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.context.annotation.Import;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;

/**
 * Prüft die "Fertig, wenn"-Bedingungen von Etappe 2: Endpunkte ohne Token sind
 * gesperrt, und Nutzer A sieht keine Daten von Nutzer B.
 */
@SpringBootTest
@AutoConfigureMockMvc
@Import(TestcontainersConfiguration.class)
class AuthIntegrationTest {

    @Autowired
    private MockMvc mvc;

    @Test
    void endpunkteOhneTokenSindGesperrt() throws Exception {
        mvc.perform(get("/api/expenses")).andExpect(status().isUnauthorized());
        mvc.perform(get("/api/expenses/1")).andExpect(status().isUnauthorized());
        mvc.perform(post("/api/expenses").contentType(MediaType.APPLICATION_JSON).content("{}"))
                .andExpect(status().isUnauthorized());
        mvc.perform(delete("/api/expenses/1")).andExpect(status().isUnauthorized());
        mvc.perform(get("/api/categories")).andExpect(status().isUnauthorized());
        mvc.perform(get("/api/auth/me")).andExpect(status().isUnauthorized());
    }

    @Test
    void ungueltigesTokenWirdAbgelehnt() throws Exception {
        mvc.perform(get("/api/expenses").header(AUTHORIZATION, "Bearer kein.gueltiges.token"))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void registrierenEinloggenUndEigeneDatenAbrufen() throws Exception {
        String email = "anna-" + UUID.randomUUID() + "@example.com";

        mvc.perform(post("/api/auth/register").contentType(MediaType.APPLICATION_JSON)
                        .content(credentials(email, "geheim123")))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.token").isNotEmpty())
                .andExpect(jsonPath("$.tokenType").value("Bearer"));

        String login = mvc.perform(post("/api/auth/login").contentType(MediaType.APPLICATION_JSON)
                        .content(credentials(email.toUpperCase(), "geheim123")))
                .andExpect(status().isOk())
                .andReturn().getResponse().getContentAsString();
        String auth = "Bearer " + JsonPath.read(login, "$.token");

        mvc.perform(get("/api/auth/me").header(AUTHORIZATION, auth))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.email").value(email));

        mvc.perform(get("/api/categories").header(AUTHORIZATION, auth))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(7)))
                .andExpect(jsonPath("$[*].name", hasItem("Lebensmittel")))
                .andExpect(jsonPath("$[?(@.name == 'Lebensmittel')].icon", hasItem("shopping-cart")));
    }

    @Test
    void falschesPasswortErgibt401() throws Exception {
        String email = "bob-" + UUID.randomUUID() + "@example.com";
        mvc.perform(post("/api/auth/register").contentType(MediaType.APPLICATION_JSON)
                        .content(credentials(email, "geheim123")))
                .andExpect(status().isCreated());

        mvc.perform(post("/api/auth/login").contentType(MediaType.APPLICATION_JSON)
                        .content(credentials(email, "falsch123")))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.detail").value("E-Mail oder Passwort falsch"));
    }

    @Test
    void doppelteRegistrierungErgibt409() throws Exception {
        String email = "doppelt-" + UUID.randomUUID() + "@example.com";
        mvc.perform(post("/api/auth/register").contentType(MediaType.APPLICATION_JSON)
                        .content(credentials(email, "geheim123")))
                .andExpect(status().isCreated());

        mvc.perform(post("/api/auth/register").contentType(MediaType.APPLICATION_JSON)
                        .content(credentials(email.toUpperCase(), "anderes123")))
                .andExpect(status().isConflict());
    }

    @Test
    void ungueltigeRegistrierungLiefertFeldfehler() throws Exception {
        mvc.perform(post("/api/auth/register").contentType(MediaType.APPLICATION_JSON)
                        .content(credentials("keine-email", "kurz")))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errors.email").exists())
                .andExpect(jsonPath("$.errors.password").exists());
    }

    @Test
    void kaputterJsonBodyLiefert400StattDurchSecurityVerdeckt() throws Exception {
        mvc.perform(post("/api/auth/login").contentType(MediaType.APPLICATION_JSON).content("{kaputt"))
                .andExpect(status().isBadRequest());
    }

    @Test
    void nutzerASiehtKeineDatenVonNutzerB() throws Exception {
        String a = ApiTestSupport.registerNewUser(mvc);
        String b = ApiTestSupport.registerNewUser(mvc);

        long kategorieVonB = firstCategoryId(b);
        String expense = mvc.perform(post("/api/expenses").header(AUTHORIZATION, b)
                        .contentType(MediaType.APPLICATION_JSON).content("""
                                {"amountCents": 4200, "description": "Test", "categoryId": %d, "date": "2026-12-01", "note": "geheim"}
                                """.formatted(kategorieVonB)))
                .andExpect(status().isCreated())
                .andReturn().getResponse().getContentAsString();
        long ausgabeVonB = ((Number) JsonPath.read(expense, "$.id")).longValue();

        // A sieht weder die Ausgabe noch die Kategorien von B
        mvc.perform(get("/api/expenses").header(AUTHORIZATION, a))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[*].id", not(hasItem((int) ausgabeVonB))));
        mvc.perform(get("/api/expenses/" + ausgabeVonB).header(AUTHORIZATION, a))
                .andExpect(status().isNotFound());
        mvc.perform(get("/api/categories/" + kategorieVonB).header(AUTHORIZATION, a))
                .andExpect(status().isNotFound());
        mvc.perform(get("/api/categories").header(AUTHORIZATION, a))
                .andExpect(jsonPath("$[*].id", not(hasItem((int) kategorieVonB))));

        // A kann Daten von B weder ändern noch löschen noch mitbenutzen
        mvc.perform(put("/api/expenses/" + ausgabeVonB).header(AUTHORIZATION, a)
                        .contentType(MediaType.APPLICATION_JSON).content("""
                                {"amountCents": 1, "description": "Test", "categoryId": %d, "date": "2026-12-01"}
                                """.formatted(firstCategoryId(a))))
                .andExpect(status().isNotFound());
        mvc.perform(delete("/api/expenses/" + ausgabeVonB).header(AUTHORIZATION, a))
                .andExpect(status().isNotFound());
        mvc.perform(put("/api/categories/" + kategorieVonB).header(AUTHORIZATION, a)
                        .contentType(MediaType.APPLICATION_JSON).content("{\"name\": \"gekapert\"}"))
                .andExpect(status().isNotFound());
        mvc.perform(delete("/api/categories/" + kategorieVonB).header(AUTHORIZATION, a))
                .andExpect(status().isNotFound());
        mvc.perform(post("/api/expenses").header(AUTHORIZATION, a)
                        .contentType(MediaType.APPLICATION_JSON).content("""
                                {"amountCents": 100, "description": "Test", "categoryId": %d, "date": "2026-12-01"}
                                """.formatted(kategorieVonB)))
                .andExpect(status().isBadRequest());

        // Bei B ist alles unverändert
        mvc.perform(get("/api/expenses/" + ausgabeVonB).header(AUTHORIZATION, b))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.amountCents").value(4200))
                .andExpect(jsonPath("$.note").value("geheim"));
    }

    private long firstCategoryId(String auth) throws Exception {
        String body = mvc.perform(get("/api/categories").header(AUTHORIZATION, auth))
                .andExpect(status().isOk())
                .andReturn().getResponse().getContentAsString();
        return ((Number) JsonPath.read(body, "$[0].id")).longValue();
    }

    private static String credentials(String email, String password) {
        return "{\"email\": \"" + email + "\", \"password\": \"" + password + "\"}";
    }
}
