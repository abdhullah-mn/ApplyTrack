package com.applytrack.backend.application;

import java.util.Locale;
import org.springframework.data.domain.Sort;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

public enum ApplicationSort {
    NEWEST,
    OLDEST,
    COMPANY;

    public static ApplicationSort fromQueryValue(String value) {
        if (value == null || value.isBlank()) return NEWEST;
        return switch (value.trim().toLowerCase(Locale.ROOT)) {
            case "newest" -> NEWEST;
            case "oldest" -> OLDEST;
            case "company" -> COMPANY;
            default -> throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    "sort must be one of: newest, oldest, company");
        };
    }

    public Sort toSort() {
        return switch (this) {
            case NEWEST -> Sort.by(Sort.Order.desc("createdAt"), Sort.Order.desc("id"));
            case OLDEST -> Sort.by(Sort.Order.asc("createdAt"), Sort.Order.asc("id"));
            case COMPANY -> Sort.by(
                    Sort.Order.asc("companyName").ignoreCase(),
                    Sort.Order.asc("jobTitle").ignoreCase(),
                    Sort.Order.asc("id"));
        };
    }
}
