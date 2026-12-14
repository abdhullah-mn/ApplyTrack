package com.applytrack.backend.application;

import com.applytrack.backend.auth.CurrentUserService;
import com.applytrack.backend.user.User;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

@Service
public class ApplicationService {
    private final ApplicationRepository applications;
    private final CurrentUserService currentUser;

    public ApplicationService(ApplicationRepository applications, CurrentUserService currentUser) {
        this.applications = applications;
        this.currentUser = currentUser;
    }

    @Transactional
    public ApplicationResponse create(Authentication authentication, ApplicationRequest request) {
        User owner = currentUser.requireUser(authentication);
        ApplicationStatus status = request.status() == null ? ApplicationStatus.APPLIED : request.status();
        return ApplicationResponse.from(applications.save(new JobApplication(owner, request.companyName().trim(),
                request.jobTitle().trim(), status, normalize(request.jobUrl()), normalize(request.jobDescription()),
                normalize(request.location()), request.employmentType(), request.workArrangement(),
                normalize(request.salaryRange()), request.appliedDate(), request.applicationDeadline(),
                normalize(request.personalNotes()))));
    }

    @Transactional(readOnly = true)
    public List<ApplicationResponse> list(Authentication authentication, ApplicationListCriteria criteria) {
        User owner = currentUser.requireUser(authentication);
        return applications.findAll(ApplicationSpecifications.forOwner(owner.getId(), criteria), criteria.sort().toSort())
                .stream()
                .map(ApplicationResponse::from).toList();
    }

    @Transactional(readOnly = true)
    public ApplicationResponse get(Authentication authentication, Long id) {
        return ApplicationResponse.from(findOwned(authentication, id));
    }

    @Transactional
    public ApplicationResponse update(Authentication authentication, Long id, ApplicationRequest request) {
        JobApplication application = findOwned(authentication, id);
        ApplicationStatus status = request.status() == null ? application.getStatus() : request.status();
        application.update(request.companyName().trim(), request.jobTitle().trim(), status,
                normalize(request.jobUrl()), normalize(request.jobDescription()), normalize(request.location()),
                request.employmentType(), request.workArrangement(), normalize(request.salaryRange()),
                request.appliedDate(), request.applicationDeadline(), normalize(request.personalNotes()));
        return ApplicationResponse.from(application);
    }

    @Transactional
    public void delete(Authentication authentication, Long id) {
        applications.delete(findOwned(authentication, id));
    }

    private JobApplication findOwned(Authentication authentication, Long id) {
        User owner = currentUser.requireUser(authentication);
        return applications.findByIdAndUserId(id, owner.getId())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Application not found"));
    }

    private String normalize(String value) {
        if (value == null) return null;
        String normalized = value.trim();
        return normalized.isEmpty() ? null : normalized;
    }
}
