package com.applytrack.backend.application;

import jakarta.persistence.criteria.Predicate;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;
import org.springframework.data.jpa.domain.Specification;

final class ApplicationSpecifications {
    private ApplicationSpecifications() { }

    static Specification<JobApplication> forOwner(Long ownerId, ApplicationListCriteria criteria) {
        return (root, query, builder) -> {
            List<Predicate> predicates = new ArrayList<>();
            predicates.add(builder.equal(root.get("user").get("id"), ownerId));

            if (criteria.search() != null) {
                String pattern = containsPattern(criteria.search());
                predicates.add(builder.or(
                        builder.like(builder.lower(root.get("companyName")), pattern, '\\'),
                        builder.like(builder.lower(root.get("jobTitle")), pattern, '\\')));
            }
            if (criteria.status() != null) {
                predicates.add(builder.equal(root.get("status"), criteria.status()));
            }
            if (criteria.employmentType() != null) {
                predicates.add(builder.equal(root.get("employmentType"), criteria.employmentType()));
            }
            if (criteria.workArrangement() != null) {
                predicates.add(builder.equal(root.get("workArrangement"), criteria.workArrangement()));
            }
            if (criteria.location() != null) {
                predicates.add(builder.like(builder.lower(root.get("location")),
                        containsPattern(criteria.location()), '\\'));
            }
            if (criteria.appliedFrom() != null) {
                predicates.add(builder.greaterThanOrEqualTo(root.get("appliedDate"), criteria.appliedFrom()));
            }
            if (criteria.appliedTo() != null) {
                predicates.add(builder.lessThanOrEqualTo(root.get("appliedDate"), criteria.appliedTo()));
            }

            return builder.and(predicates.toArray(Predicate[]::new));
        };
    }

    private static String containsPattern(String value) {
        String escaped = value.toLowerCase(Locale.ROOT)
                .replace("\\", "\\\\")
                .replace("%", "\\%")
                .replace("_", "\\_");
        return "%" + escaped + "%";
    }
}
