package com.applytrack.backend.application;

import com.applytrack.backend.user.User;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.PrePersist;
import jakarta.persistence.PreUpdate;
import jakarta.persistence.Table;
import java.time.Instant;
import java.time.LocalDate;

@Entity
@Table(name = "applications")
public class JobApplication {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "user_id", nullable = false)
    private User user;

    @Column(name = "company_name", nullable = false, length = 150)
    private String companyName;

    @Column(name = "job_title", nullable = false, length = 150)
    private String jobTitle;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private ApplicationStatus status;

    @Column(name = "job_url", length = 2048)
    private String jobUrl;

    @Column(name = "job_description", columnDefinition = "TEXT")
    private String jobDescription;

    @Column(length = 150)
    private String location;

    @Enumerated(EnumType.STRING)
    @Column(name = "employment_type", length = 20)
    private EmploymentType employmentType;

    @Enumerated(EnumType.STRING)
    @Column(name = "work_arrangement", length = 20)
    private WorkArrangement workArrangement;

    @Column(name = "salary_range", length = 100)
    private String salaryRange;

    @Column(name = "applied_date")
    private LocalDate appliedDate;

    @Column(name = "application_deadline")
    private LocalDate applicationDeadline;

    @Column(name = "personal_notes", columnDefinition = "TEXT")
    private String personalNotes;

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;

    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt;

    protected JobApplication() { }

    public JobApplication(User user, String companyName, String jobTitle, ApplicationStatus status,
            String jobUrl, String jobDescription, String location, EmploymentType employmentType,
            WorkArrangement workArrangement, String salaryRange, LocalDate appliedDate,
            LocalDate applicationDeadline, String personalNotes) {
        this.user = user;
        this.companyName = companyName;
        this.jobTitle = jobTitle;
        this.status = status;
        this.jobUrl = jobUrl;
        this.jobDescription = jobDescription;
        this.location = location;
        this.employmentType = employmentType;
        this.workArrangement = workArrangement;
        this.salaryRange = salaryRange;
        this.appliedDate = appliedDate;
        this.applicationDeadline = applicationDeadline;
        this.personalNotes = personalNotes;
    }

    @PrePersist
    void setTimestampsOnCreate() {
        Instant now = Instant.now();
        if (createdAt == null) createdAt = now;
        if (updatedAt == null) updatedAt = now;
    }

    @PreUpdate
    void updateTimestamp() {
        updatedAt = Instant.now();
    }

    public Long getId() { return id; }
    public User getUser() { return user; }
    public String getCompanyName() { return companyName; }
    public String getJobTitle() { return jobTitle; }
    public ApplicationStatus getStatus() { return status; }
    public String getJobUrl() { return jobUrl; }
    public String getJobDescription() { return jobDescription; }
    public String getLocation() { return location; }
    public EmploymentType getEmploymentType() { return employmentType; }
    public WorkArrangement getWorkArrangement() { return workArrangement; }
    public String getSalaryRange() { return salaryRange; }
    public LocalDate getAppliedDate() { return appliedDate; }
    public LocalDate getApplicationDeadline() { return applicationDeadline; }
    public String getPersonalNotes() { return personalNotes; }
    public Instant getCreatedAt() { return createdAt; }
    public Instant getUpdatedAt() { return updatedAt; }

    public void update(String companyName, String jobTitle, ApplicationStatus status, String jobUrl,
            String jobDescription, String location, EmploymentType employmentType,
            WorkArrangement workArrangement, String salaryRange, LocalDate appliedDate,
            LocalDate applicationDeadline, String personalNotes) {
        this.companyName = companyName;
        this.jobTitle = jobTitle;
        this.status = status;
        this.jobUrl = jobUrl;
        this.jobDescription = jobDescription;
        this.location = location;
        this.employmentType = employmentType;
        this.workArrangement = workArrangement;
        this.salaryRange = salaryRange;
        this.appliedDate = appliedDate;
        this.applicationDeadline = applicationDeadline;
        this.personalNotes = personalNotes;
        this.updatedAt = Instant.now();
    }
}
