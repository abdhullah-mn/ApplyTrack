package com.applytrack.backend.application;

import java.time.LocalDate;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

public record ApplicationListCriteria(
        String search,
        ApplicationStatus status,
        EmploymentType employmentType,
        WorkArrangement workArrangement,
        String location,
        LocalDate appliedFrom,
        LocalDate appliedTo,
        ApplicationSort sort
) {
    public ApplicationListCriteria {
        search = normalize(search);
        location = normalize(location);
        sort = sort == null ? ApplicationSort.NEWEST : sort;

        if (search != null && search.length() > 150) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "search must be at most 150 characters");
        }
        if (location != null && location.length() > 150) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "location must be at most 150 characters");
        }
        if (appliedFrom != null && appliedTo != null && appliedFrom.isAfter(appliedTo)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    "appliedFrom must be on or before appliedTo");
        }
    }

    private static String normalize(String value) {
        if (value == null) return null;
        String normalized = value.trim();
        return normalized.isEmpty() ? null : normalized;
    }
}
