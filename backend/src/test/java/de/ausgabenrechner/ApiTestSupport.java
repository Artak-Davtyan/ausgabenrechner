package de.ausgabenrechner;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.jayway.jsonpath.JsonPath;
import java.util.UUID;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;

/** Hilfsmethoden für API-Tests. */
public final class ApiTestSupport {

    private ApiTestSupport() {
    }

    /** Registriert einen neuen Nutzer mit zufälliger E-Mail und liefert den Authorization-Header-Wert. */
    public static String registerNewUser(MockMvc mvc) throws Exception {
        String email = "nutzer-" + UUID.randomUUID() + "@example.com";
        String body = mvc.perform(post("/api/auth/register").contentType(MediaType.APPLICATION_JSON)
                        .content("{\"email\": \"" + email + "\", \"password\": \"geheim123\"}"))
                .andExpect(status().isCreated())
                .andReturn().getResponse().getContentAsString();
        return "Bearer " + JsonPath.read(body, "$.token");
    }
}
