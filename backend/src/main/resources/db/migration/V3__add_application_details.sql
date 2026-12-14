ALTER TABLE applications ADD COLUMN job_url VARCHAR(2048);
ALTER TABLE applications ADD COLUMN job_description TEXT;
ALTER TABLE applications ADD COLUMN location VARCHAR(150);
ALTER TABLE applications ADD COLUMN employment_type VARCHAR(20);
ALTER TABLE applications ADD COLUMN work_arrangement VARCHAR(20);
ALTER TABLE applications ADD COLUMN salary_range VARCHAR(100);
ALTER TABLE applications ADD COLUMN applied_date DATE;
ALTER TABLE applications ADD COLUMN application_deadline DATE;
ALTER TABLE applications ADD COLUMN personal_notes TEXT;

ALTER TABLE applications
    ADD CONSTRAINT ck_applications_employment_type
        CHECK (employment_type IS NULL OR employment_type IN ('INTERNSHIP', 'FULL_TIME', 'PART_TIME', 'CONTRACT', 'FREELANCE'));

ALTER TABLE applications
    ADD CONSTRAINT ck_applications_work_arrangement
        CHECK (work_arrangement IS NULL OR work_arrangement IN ('REMOTE', 'HYBRID', 'ON_SITE'));
