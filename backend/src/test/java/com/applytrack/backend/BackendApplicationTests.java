package com.applytrack.backend;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.MediaType;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.test.web.servlet.MockMvc;
import java.time.Instant;
import java.util.Date;
import java.util.UUID;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.io.Decoders;
import io.jsonwebtoken.security.Keys;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.hamcrest.Matchers.nullValue;

@SpringBootTest
@AutoConfigureMockMvc
class BackendApplicationTests {

	@Autowired
	private MockMvc mockMvc;

	@Value("${app.jwt.secret}")
	private String jwtSecret;

	@Test
	void healthEndpointReturnsUp() throws Exception {
		mockMvc.perform(get("/api/health"))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.status").value("UP"));
	}

	@Test void registrationLoginAndProtectedProfileWorkWithoutExposingHash() throws Exception {
		String body = "{\"name\":\"Ari Example\",\"email\":\"ari@example.com\",\"password\":\"secure-pass-123\"}";
		String response = mockMvc.perform(org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post("/api/auth/register")
				.contentType("application/json").content(body))
			.andExpect(status().isCreated()).andExpect(jsonPath("$.user.email").value("ari@example.com"))
			.andExpect(jsonPath("$.user.passwordHash").doesNotExist()).andReturn().getResponse().getContentAsString();
		String token = com.jayway.jsonpath.JsonPath.read(response, "$.accessToken");
		mockMvc.perform(get("/api/users/me").header("Authorization", "Bearer " + token))
			.andExpect(status().isOk()).andExpect(jsonPath("$.name").value("Ari Example"))
			.andExpect(jsonPath("$.passwordHash").doesNotExist());
		mockMvc.perform(org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post("/api/auth/login")
				.contentType("application/json").content("{\"email\":\"ari@example.com\",\"password\":\"secure-pass-123\"}"))
			.andExpect(status().isOk()).andExpect(jsonPath("$.accessToken").exists());
	}

	@Test void duplicateEmailReturnsConflict() throws Exception {
		String body = "{\"name\":\"Ari\",\"email\":\"duplicate@example.com\",\"password\":\"secure-pass-123\"}";
		var post = org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post("/api/auth/register").contentType("application/json").content(body);
		mockMvc.perform(post).andExpect(status().isCreated());
		mockMvc.perform(post).andExpect(status().isConflict());
	}

	@Test void invalidRegistrationAndWrongPasswordAreRejected() throws Exception {
		mockMvc.perform(org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post("/api/auth/register")
				.contentType("application/json").content("{\"name\":\"\",\"email\":\"bad\",\"password\":\"short\"}"))
			.andExpect(status().isBadRequest());
		mockMvc.perform(org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post("/api/auth/register")
				.contentType("application/json").content("{\"name\":\"Ari\",\"email\":\"wrong-pass@example.com\",\"password\":\"secure-pass-123\"}"))
			.andExpect(status().isCreated());
		mockMvc.perform(org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post("/api/auth/login")
				.contentType("application/json").content("{\"email\":\"wrong-pass@example.com\",\"password\":\"wrong-password\"}"))
			.andExpect(status().isUnauthorized());
	}

	@Test void privateProfileRequiresToken() throws Exception {
		mockMvc.perform(get("/api/users/me"))
			.andExpect(status().isUnauthorized())
			.andExpect(content().contentTypeCompatibleWith(MediaType.APPLICATION_JSON))
			.andExpect(jsonPath("$.status").value(401))
			.andExpect(jsonPath("$.error").value("Authentication required"));
	}

	@Test void malformedAndExpiredTokensAreRejectedWithJsonErrors() throws Exception {
		mockMvc.perform(get("/api/users/me").header("Authorization", "Bearer not-a-jwt"))
			.andExpect(status().isUnauthorized())
			.andExpect(jsonPath("$.error").value("Authentication required"));

		var now = Instant.now();
		var key = Keys.hmacShaKeyFor(Decoders.BASE64.decode(jwtSecret));
		String expiredToken = Jwts.builder()
			.subject("expired@example.com")
			.issuedAt(Date.from(now.minusSeconds(120)))
			.expiration(Date.from(now.minusSeconds(60)))
			.signWith(key)
			.compact();
		mockMvc.perform(get("/api/users/me").header("Authorization", "Bearer " + expiredToken))
			.andExpect(status().isUnauthorized())
			.andExpect(content().contentTypeCompatibleWith(MediaType.APPLICATION_JSON))
			.andExpect(jsonPath("$.status").value(401))
			.andExpect(jsonPath("$.error").value("Authentication required"));
	}

	@Test void applicationCrudIsScopedToTheAuthenticatedOwner() throws Exception {
		String ownerToken = registerAndGetToken("owner-" + UUID.randomUUID() + "@example.com");
		String otherToken = registerAndGetToken("other-" + UUID.randomUUID() + "@example.com");
		String createBody = "{\"companyName\":\"Acme\",\"jobTitle\":\"Engineer\"}";
		String created = mockMvc.perform(org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post("/api/applications")
				.header("Authorization", "Bearer " + ownerToken).contentType("application/json").content(createBody))
			.andExpect(status().isCreated()).andExpect(jsonPath("$.status").value("APPLIED"))
			.andExpect(jsonPath("$.companyName").value("Acme")).andExpect(jsonPath("$.createdAt").exists())
			.andExpect(jsonPath("$.jobUrl").value(nullValue()))
			.andExpect(jsonPath("$.personalNotes").value(nullValue()))
			.andReturn().getResponse().getContentAsString();
		Number idValue = com.jayway.jsonpath.JsonPath.read(created, "$.id");
		long id = idValue.longValue();
		Instant createdAt = Instant.parse(com.jayway.jsonpath.JsonPath.read(created, "$.createdAt"));

		mockMvc.perform(get("/api/applications").header("Authorization", "Bearer " + ownerToken))
			.andExpect(status().isOk()).andExpect(jsonPath("$[0].id").value(id));
		mockMvc.perform(get("/api/applications/" + id).header("Authorization", "Bearer " + ownerToken))
			.andExpect(status().isOk()).andExpect(jsonPath("$.jobTitle").value("Engineer"));

		String updateBody = "{\"companyName\":\"Acme Labs\",\"jobTitle\":\"Senior Engineer\",\"status\":\"INTERVIEW\"}";
		String updated = mockMvc.perform(org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put("/api/applications/" + id)
				.header("Authorization", "Bearer " + ownerToken).contentType("application/json").content(updateBody))
			.andExpect(status().isOk()).andExpect(jsonPath("$.status").value("INTERVIEW"))
			.andExpect(jsonPath("$.companyName").value("Acme Labs"))
			.andReturn().getResponse().getContentAsString();
		Instant updatedAt = Instant.parse(com.jayway.jsonpath.JsonPath.read(updated, "$.updatedAt"));
		assertTrue(updatedAt.isAfter(createdAt));

		mockMvc.perform(get("/api/applications/" + id).header("Authorization", "Bearer " + otherToken))
			.andExpect(status().isNotFound());
		mockMvc.perform(get("/api/applications").header("Authorization", "Bearer " + otherToken))
			.andExpect(status().isOk()).andExpect(jsonPath("$").isEmpty());
		mockMvc.perform(org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put("/api/applications/" + id)
				.header("Authorization", "Bearer " + otherToken).contentType("application/json").content(updateBody))
			.andExpect(status().isNotFound());
		mockMvc.perform(org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete("/api/applications/" + id)
				.header("Authorization", "Bearer " + otherToken)).andExpect(status().isNotFound());

		mockMvc.perform(org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete("/api/applications/" + id)
				.header("Authorization", "Bearer " + ownerToken)).andExpect(status().isNoContent());
		mockMvc.perform(get("/api/applications/" + id).header("Authorization", "Bearer " + ownerToken))
			.andExpect(status().isNotFound());
	}

	@Test void applicationDetailsCanBeCreatedUpdatedAndCleared() throws Exception {
		String token = registerAndGetToken("details-" + UUID.randomUUID() + "@example.com");
		String createBody = """
				{
				  "companyName": " Acme ",
				  "jobTitle": " Platform Engineer ",
				  "status": "INTERVIEW",
				  "jobUrl": " https://example.com/jobs/123 ",
				  "jobDescription": " Build services.\\nWork with the team. ",
				  "location": " Colombo, Sri Lanka ",
				  "employmentType": "FULL_TIME",
				  "workArrangement": "HYBRID",
				  "salaryRange": " LKR 250,000-350,000 per month ",
				  "appliedDate": "2026-12-14",
				  "applicationDeadline": "2026-12-01",
				  "personalNotes": " Referred by a colleague. "
				}
				""";

		String created = mockMvc.perform(org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post("/api/applications")
				.header("Authorization", "Bearer " + token).contentType("application/json").content(createBody))
			.andExpect(status().isCreated())
			.andExpect(jsonPath("$.companyName").value("Acme"))
			.andExpect(jsonPath("$.jobTitle").value("Platform Engineer"))
			.andExpect(jsonPath("$.jobUrl").value("https://example.com/jobs/123"))
			.andExpect(jsonPath("$.jobDescription").value("Build services.\nWork with the team."))
			.andExpect(jsonPath("$.location").value("Colombo, Sri Lanka"))
			.andExpect(jsonPath("$.employmentType").value("FULL_TIME"))
			.andExpect(jsonPath("$.workArrangement").value("HYBRID"))
			.andExpect(jsonPath("$.salaryRange").value("LKR 250,000-350,000 per month"))
			.andExpect(jsonPath("$.appliedDate").value("2026-12-14"))
			.andExpect(jsonPath("$.applicationDeadline").value("2026-12-01"))
			.andExpect(jsonPath("$.personalNotes").value("Referred by a colleague."))
			.andReturn().getResponse().getContentAsString();
		long id = ((Number) com.jayway.jsonpath.JsonPath.read(created, "$.id")).longValue();

		mockMvc.perform(get("/api/applications/" + id).header("Authorization", "Bearer " + token))
			.andExpect(status().isOk()).andExpect(jsonPath("$.employmentType").value("FULL_TIME"));
		mockMvc.perform(get("/api/applications").header("Authorization", "Bearer " + token))
			.andExpect(status().isOk()).andExpect(jsonPath("$[0].workArrangement").value("HYBRID"));

		String clearBody = """
				{
				  "companyName": "Acme Labs",
				  "jobTitle": "Senior Platform Engineer",
				  "status": "OFFER",
				  "jobUrl": "   ",
				  "jobDescription": null,
				  "location": "   ",
				  "employmentType": null,
				  "workArrangement": null,
				  "salaryRange": null,
				  "appliedDate": null,
				  "applicationDeadline": null,
				  "personalNotes": ""
				}
				""";
		mockMvc.perform(org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put("/api/applications/" + id)
				.header("Authorization", "Bearer " + token).contentType("application/json").content(clearBody))
			.andExpect(status().isOk())
			.andExpect(jsonPath("$.companyName").value("Acme Labs"))
			.andExpect(jsonPath("$.status").value("OFFER"))
			.andExpect(jsonPath("$.jobUrl").value(nullValue()))
			.andExpect(jsonPath("$.location").value(nullValue()))
			.andExpect(jsonPath("$.employmentType").value(nullValue()))
			.andExpect(jsonPath("$.applicationDeadline").value(nullValue()))
			.andExpect(jsonPath("$.personalNotes").value(nullValue()));
	}

	@Test void applicationRequestsValidateFieldsAndStatus() throws Exception {
		String token = registerAndGetToken("validation-" + UUID.randomUUID() + "@example.com");
		mockMvc.perform(org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post("/api/applications")
				.header("Authorization", "Bearer " + token).contentType("application/json")
				.content("{\"companyName\":\" \",\"jobTitle\":\"Engineer\"}"))
			.andExpect(status().isBadRequest()).andExpect(jsonPath("$.fieldErrors.companyName").exists());
		mockMvc.perform(org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post("/api/applications")
				.header("Authorization", "Bearer " + token).contentType("application/json")
				.content("{\"companyName\":\"Acme\",\"jobTitle\":\"Engineer\",\"status\":\"PENDING\"}"))
			.andExpect(status().isBadRequest());
		mockMvc.perform(org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post("/api/applications")
				.header("Authorization", "Bearer " + token).contentType("application/json")
				.content("{\"companyName\":\"Acme\",\"jobTitle\":\"Engineer\",\"jobUrl\":\"ftp://example.com/job\"}"))
			.andExpect(status().isBadRequest()).andExpect(jsonPath("$.fieldErrors.jobUrl").exists());
		mockMvc.perform(org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post("/api/applications")
				.header("Authorization", "Bearer " + token).contentType("application/json")
				.content("{\"companyName\":\"Acme\",\"jobTitle\":\"Engineer\",\"employmentType\":\"TEMPORARY\"}"))
			.andExpect(status().isBadRequest());
		mockMvc.perform(org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post("/api/applications")
				.header("Authorization", "Bearer " + token).contentType("application/json")
				.content("{\"companyName\":\"Acme\",\"jobTitle\":\"Engineer\",\"workArrangement\":\"OFFICE\"}"))
			.andExpect(status().isBadRequest());
		mockMvc.perform(org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post("/api/applications")
				.header("Authorization", "Bearer " + token).contentType("application/json")
				.content("{\"companyName\":\"Acme\",\"jobTitle\":\"Engineer\",\"appliedDate\":\"2026-02-30\"}"))
			.andExpect(status().isBadRequest());
		String longLocation = "a".repeat(151);
		mockMvc.perform(org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post("/api/applications")
				.header("Authorization", "Bearer " + token).contentType("application/json")
				.content("{\"companyName\":\"Acme\",\"jobTitle\":\"Engineer\",\"location\":\"" + longLocation + "\"}"))
			.andExpect(status().isBadRequest()).andExpect(jsonPath("$.fieldErrors.location").exists());
	}

	@Test void applicationEndpointsRequireAuthentication() throws Exception {
		mockMvc.perform(get("/api/applications"))
			.andExpect(status().isUnauthorized())
			.andExpect(jsonPath("$.status").value(401));
		mockMvc.perform(org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post("/api/applications")
				.contentType("application/json").content("{}"))
			.andExpect(status().isUnauthorized());
	}

	private String registerAndGetToken(String email) throws Exception {
		String body = "{\"name\":\"Application Tester\",\"email\":\"" + email + "\",\"password\":\"secure-pass-123\"}";
		String response = mockMvc.perform(org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post("/api/auth/register")
				.contentType("application/json").content(body))
			.andExpect(status().isCreated()).andReturn().getResponse().getContentAsString();
		return com.jayway.jsonpath.JsonPath.read(response, "$.accessToken");
	}
}
