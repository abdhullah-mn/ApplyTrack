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
