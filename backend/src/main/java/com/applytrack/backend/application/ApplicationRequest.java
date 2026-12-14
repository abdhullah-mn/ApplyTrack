package com.applytrack.backend.application;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import java.time.LocalDate;

public record ApplicationRequest(
    @NotBlank @Size(max = 150) String companyName,
    @NotBlank @Size(max = 150) String jobTitle,
    ApplicationStatus status,
    @Size(max = 2048)
    @Pattern(regexp = "^(?:\\s*|\\s*(?i:https?)://\\S+\\s*)$", message = "must be an absolute HTTP or HTTPS URL")
    String jobUrl,
    @Size(max = 10000) String jobDescription,
    @Size(max = 150) String location,
    EmploymentType employmentType,
    WorkArrangement workArrangement,
    @Size(max = 100) String salaryRange,
    LocalDate appliedDate,
    LocalDate applicationDeadline,
    @Size(max = 5000) String personalNotes
) { }
