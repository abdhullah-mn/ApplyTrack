package com.applytrack.backend.application;

import jakarta.validation.Valid;
import jakarta.validation.constraints.Size;
import java.net.URI;
import java.time.LocalDate;
import java.util.List;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.servlet.support.ServletUriComponentsBuilder;

@RestController
@RequestMapping("/api/applications")
public class ApplicationController {
    private final ApplicationService service;

    public ApplicationController(ApplicationService service) {
        this.service = service;
    }

    @PostMapping
    public ResponseEntity<ApplicationResponse> create(Authentication authentication,
            @Valid @RequestBody ApplicationRequest request) {
        ApplicationResponse created = service.create(authentication, request);
        URI location = ServletUriComponentsBuilder.fromCurrentRequest().path("/{id}")
                .buildAndExpand(created.id()).toUri();
        return ResponseEntity.created(location).body(created);
    }

    @GetMapping
    public List<ApplicationResponse> list(Authentication authentication,
            @RequestParam(required = false) @Size(max = 150) String search,
            @RequestParam(required = false) ApplicationStatus status,
            @RequestParam(required = false) EmploymentType employmentType,
            @RequestParam(required = false) WorkArrangement workArrangement,
            @RequestParam(required = false) @Size(max = 150) String location,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate appliedFrom,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate appliedTo,
            @RequestParam(defaultValue = "newest") String sort) {
        ApplicationListCriteria criteria = new ApplicationListCriteria(search, status, employmentType,
                workArrangement, location, appliedFrom, appliedTo, ApplicationSort.fromQueryValue(sort));
        return service.list(authentication, criteria);
    }

    @GetMapping("/{id}")
    public ApplicationResponse get(Authentication authentication, @PathVariable Long id) {
        return service.get(authentication, id);
    }

    @PutMapping("/{id}")
    public ApplicationResponse update(Authentication authentication, @PathVariable Long id,
            @Valid @RequestBody ApplicationRequest request) {
        return service.update(authentication, id, request);
    }

    @DeleteMapping("/{id}")
    @org.springframework.web.bind.annotation.ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(Authentication authentication, @PathVariable Long id) {
        service.delete(authentication, id);
    }
}
