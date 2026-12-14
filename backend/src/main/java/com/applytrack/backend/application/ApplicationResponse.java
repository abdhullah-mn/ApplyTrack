package com.applytrack.backend.application;

import java.time.Instant;

public record ApplicationResponse(
    Long id,
    String companyName,
    String jobTitle,
    ApplicationStatus status,
    Instant createdAt,
    Instant updatedAt
) {
    public static ApplicationResponse from(JobApplication application) {
        return new ApplicationResponse(
            application.getId(),
            application.getCompanyName(),
            application.getJobTitle(),
            application.getStatus(),
            application.getCreatedAt(),
            application.getUpdatedAt()
        );
    }
}
