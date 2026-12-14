package com.applytrack.backend.application;

import java.time.Instant;
import java.time.LocalDate;

public record ApplicationResponse(
    Long id,
    String companyName,
    String jobTitle,
    ApplicationStatus status,
    String jobUrl,
    String jobDescription,
    String location,
    EmploymentType employmentType,
    WorkArrangement workArrangement,
    String salaryRange,
    LocalDate appliedDate,
    LocalDate applicationDeadline,
    String personalNotes,
    Instant createdAt,
    Instant updatedAt
) {
    public static ApplicationResponse from(JobApplication application) {
        return new ApplicationResponse(
            application.getId(),
            application.getCompanyName(),
            application.getJobTitle(),
            application.getStatus(),
            application.getJobUrl(),
            application.getJobDescription(),
            application.getLocation(),
            application.getEmploymentType(),
            application.getWorkArrangement(),
            application.getSalaryRange(),
            application.getAppliedDate(),
            application.getApplicationDeadline(),
            application.getPersonalNotes(),
            application.getCreatedAt(),
            application.getUpdatedAt()
        );
    }
}
