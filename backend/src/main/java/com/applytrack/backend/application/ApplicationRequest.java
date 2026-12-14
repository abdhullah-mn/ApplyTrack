package com.applytrack.backend.application;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record ApplicationRequest(
    @NotBlank @Size(max = 150) String companyName,
    @NotBlank @Size(max = 150) String jobTitle,
    ApplicationStatus status
) { }
