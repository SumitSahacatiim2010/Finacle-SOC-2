-- Phase 1 MVP Hardening Schema Expansion

-- 1. Control Table Updates
ALTER TABLE public.control 
ADD COLUMN objective TEXT,
ADD COLUMN control_type TEXT CHECK (control_type IN ('Preventive', 'Detective', 'Corrective')),
ADD COLUMN execution_type TEXT CHECK (execution_type IN ('Manual', 'Automated', 'Hybrid')),
ADD COLUMN frequency TEXT CHECK (frequency IN ('Continuous', 'Daily', 'Weekly', 'Monthly', 'Quarterly', 'Annual')),
ADD COLUMN last_tested_date TIMESTAMPTZ,
ADD COLUMN next_due_date TIMESTAMPTZ,
ADD COLUMN maturity_score INTEGER CHECK (maturity_score >= 0 AND maturity_score <= 5);

-- 2. Evidence Artifact Updates
ALTER TABLE public.evidenceartifact
ADD COLUMN period_start TIMESTAMPTZ,
ADD COLUMN period_end TIMESTAMPTZ,
ADD COLUMN expiry_date TIMESTAMPTZ,
ADD COLUMN source_system TEXT,
ADD COLUMN version INTEGER DEFAULT 1;

-- 3. Review Workflow Updates
ALTER TABLE public.reviewworkflow
ADD COLUMN reason_code TEXT CHECK (reason_code IN ('Completeness', 'Wrong Period', 'Inadequate Support', 'Illegible', 'Mapping Incorrect', 'Policy Exception', 'Other')),
ADD COLUMN sla_breached BOOLEAN DEFAULT false;

-- 4. New Issue (Gap Remediation) Table
CREATE TYPE issue_status AS ENUM ('Open', 'Under Assessment', 'Remediation Planned', 'In Progress', 'Pending Validation', 'Closed', 'Accepted Risk', 'Exception Approved');

CREATE TABLE public.issue (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    controlid UUID REFERENCES public.control(id) ON DELETE CASCADE,
    title TEXT NOT NULL,
    description TEXT,
    severity TEXT CHECK (severity IN ('Critical', 'High', 'Medium', 'Low')),
    root_cause TEXT,
    discovery_date TIMESTAMPTZ DEFAULT NOW(),
    remediation_owner TEXT,
    target_closure_date TIMESTAMPTZ,
    status issue_status DEFAULT 'Open',
    createdat TIMESTAMPTZ DEFAULT NOW()
);

-- Enable RLS and add policies for the new table
ALTER TABLE public.issue ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Allow authenticated full access to issue"
ON public.issue FOR ALL TO authenticated USING (true) WITH CHECK (true);
