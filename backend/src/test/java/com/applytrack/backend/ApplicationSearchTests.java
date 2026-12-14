package com.applytrack.backend;

import static org.hamcrest.Matchers.contains;
import static org.hamcrest.Matchers.hasSize;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.net.URLDecoder;
import java.nio.charset.StandardCharsets;
import java.util.UUID;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;

@SpringBootTest
@AutoConfigureMockMvc
class ApplicationSearchTests {

    @Autowired
    private MockMvc mockMvc;

    @Test
    void searchesCompanyAndTitleCaseInsensitivelyAndEscapesWildcards() throws Exception {
        String token = registerAndGetToken("search");
        createApplication(token, "Alpha Systems", "Senior Platform Engineer", null);
        createApplication(token, "Gamma Studio", "Product Designer", null);
        createApplication(token, "100% Quality", "Analyst", null);
        createApplication(token, "Under_score", "Researcher", null);

        list(token, "?search=ALPHA")
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(1)))
                .andExpect(jsonPath("$[0].companyName").value("Alpha Systems"));
        list(token, "?search=platform%20engineer")
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(1)))
                .andExpect(jsonPath("$[0].jobTitle").value("Senior Platform Engineer"));
        list(token, "?search=%25")
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(1)))
                .andExpect(jsonPath("$[0].companyName").value("100% Quality"));
        list(token, "?search=_")
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(1)))
                .andExpect(jsonPath("$[0].companyName").value("Under_score"));
    }

    @Test
    void appliesIndividualAndCombinedFiltersWithInclusiveDates() throws Exception {
        String token = registerAndGetToken("filters");
        createApplication(token, "Atlas", "Engineer", """
                ,"status":"INTERVIEW","employmentType":"FULL_TIME","workArrangement":"HYBRID",
                "location":"Colombo, Sri Lanka","appliedDate":"2026-06-15"
                """);
        createApplication(token, "Remote Co", "Designer", """
                ,"status":"APPLIED","employmentType":"CONTRACT","workArrangement":"REMOTE",
                "location":"Colombo 03","appliedDate":"2026-01-10"
                """);
        createApplication(token, "No Date", "Engineer", """
                ,"status":"INTERVIEW","employmentType":"FULL_TIME","workArrangement":"REMOTE",
                "location":"Kandy"
                """);

        list(token, "?status=INTERVIEW")
                .andExpect(status().isOk()).andExpect(jsonPath("$", hasSize(2)));
        list(token, "?employmentType=CONTRACT")
                .andExpect(status().isOk()).andExpect(jsonPath("$[0].companyName").value("Remote Co"));
        list(token, "?workArrangement=HYBRID")
                .andExpect(status().isOk()).andExpect(jsonPath("$[0].companyName").value("Atlas"));
        list(token, "?location=LOMBO")
                .andExpect(status().isOk()).andExpect(jsonPath("$", hasSize(2)));
        list(token, "?appliedFrom=2026-06-15&appliedTo=2026-06-15")
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(1)))
                .andExpect(jsonPath("$[0].companyName").value("Atlas"));
        list(token, "?search=engineer&status=INTERVIEW&employmentType=FULL_TIME"
                + "&workArrangement=HYBRID&location=colombo&appliedFrom=2026-01-01"
                + "&appliedTo=2026-12-31")
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(1)))
                .andExpect(jsonPath("$[0].companyName").value("Atlas"));
    }

    @Test
    void supportsDeterministicSortingAndEmptyParameters() throws Exception {
        String token = registerAndGetToken("sorting");
        createApplication(token, "Zulu Corp", "Architect", null);
        createApplication(token, "alpha Labs", "Developer", null);
        createApplication(token, "Beta Inc", "Designer", null);

        list(token, "")
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[*].companyName", contains("Beta Inc", "alpha Labs", "Zulu Corp")));
        list(token, "?sort=oldest")
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[*].companyName", contains("Zulu Corp", "alpha Labs", "Beta Inc")));
        list(token, "?sort=company")
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[*].companyName", contains("alpha Labs", "Beta Inc", "Zulu Corp")));
        list(token, "?search=%20%20%20&location=&status=&employmentType=&workArrangement=&sort=")
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(3)))
                .andExpect(jsonPath("$[0].companyName").value("Beta Inc"));
    }

    @Test
    void rejectsInvalidFilterValuesAndRanges() throws Exception {
        String token = registerAndGetToken("invalid");
        list(token, "?status=PENDING").andExpect(status().isBadRequest());
        list(token, "?employmentType=TEMPORARY").andExpect(status().isBadRequest());
        list(token, "?workArrangement=OFFICE").andExpect(status().isBadRequest());
        list(token, "?appliedFrom=2026-02-30").andExpect(status().isBadRequest());
        list(token, "?appliedFrom=2026-12-31&appliedTo=2026-01-01")
                .andExpect(status().isBadRequest());
        list(token, "?sort=recent").andExpect(status().isBadRequest());
        list(token, "?search=" + "a".repeat(151)).andExpect(status().isBadRequest());
        list(token, "?location=" + "a".repeat(151)).andExpect(status().isBadRequest());
    }

    @Test
    void returnsNoMatchesWithoutExposingAnotherUsersApplications() throws Exception {
        String ownerToken = registerAndGetToken("owner");
        String otherToken = registerAndGetToken("other");
        String details = """
                ,"status":"OFFER","employmentType":"FULL_TIME","workArrangement":"REMOTE",
                "location":"Colombo","appliedDate":"2026-12-14"
                """;
        createApplication(ownerToken, "Private Match", "Security Engineer", details);
        createApplication(otherToken, "Private Match", "Security Engineer", details);

        String allFilters = "?search=security&status=OFFER&employmentType=FULL_TIME"
                + "&workArrangement=REMOTE&location=colombo&appliedFrom=2026-12-14"
                + "&appliedTo=2026-12-14&sort=company";
        list(ownerToken, allFilters)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(1)))
                .andExpect(jsonPath("$[0].companyName").value("Private Match"));
        list(ownerToken, "?search=does-not-exist")
                .andExpect(status().isOk())
                .andExpect(jsonPath("$").isEmpty());
    }

    private org.springframework.test.web.servlet.ResultActions list(String token, String query) throws Exception {
        var request = get("/api/applications").header("Authorization", "Bearer " + token);
        if (!query.isEmpty()) {
            for (String pair : query.substring(1).split("&", -1)) {
                String[] parts = pair.split("=", 2);
                String name = URLDecoder.decode(parts[0], StandardCharsets.UTF_8);
                String value = parts.length == 1 ? "" : URLDecoder.decode(parts[1], StandardCharsets.UTF_8);
                request.queryParam(name, value);
            }
        }
        return mockMvc.perform(request);
    }

    private void createApplication(String token, String companyName, String jobTitle, String extraJson)
            throws Exception {
        String body = "{\"companyName\":\"" + companyName + "\",\"jobTitle\":\"" + jobTitle + "\""
                + (extraJson == null ? "" : extraJson) + "}";
        mockMvc.perform(post("/api/applications")
                        .header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(body))
                .andExpect(status().isCreated());
    }

    private String registerAndGetToken(String prefix) throws Exception {
        String email = prefix + "-" + UUID.randomUUID() + "@example.com";
        String body = "{\"name\":\"Search Tester\",\"email\":\"" + email
                + "\",\"password\":\"secure-pass-123\"}";
        String response = mockMvc.perform(post("/api/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(body))
                .andExpect(status().isCreated())
                .andReturn().getResponse().getContentAsString();
        return com.jayway.jsonpath.JsonPath.read(response, "$.accessToken");
    }
}
