package com.applytrack.backend;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.test.web.servlet.MockMvc;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
class BackendApplicationTests {

	@Autowired
	private MockMvc mockMvc;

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
		mockMvc.perform(get("/api/users/me")).andExpect(status().isUnauthorized());
	}
}
