-- Phase 2 Audit Readiness Schema Expansion

-- 1. Audit Engagement Table
CREATE TABLE public.audit_engagement (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    name TEXT NOT NULL,
    audit_type TEXT CHECK (audit_type IN ('SOC 2 Type I', 'SOC 2 Type II', 'ISO 27001', 'Internal Audit')),
    start_date TIMESTAMPTZ,
    end_date TIMESTAMPTZ,
    auditor_name TEXT,
    status TEXT CHECK (status IN ('Planning', 'Fieldwork', 'Reporting', 'Completed', 'Archived')) DEFAULT 'Planning',
    createdat TIMESTAMPTZ DEFAULT NOW()
);

-- 2. PBC Request Table
CREATE TABLE public.pbc_request (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    engagementid UUID REFERENCES public.audit_engagement(id) ON DELETE CASCADE,
    controlid UUID REFERENCES public.control(id) ON DELETE SET NULL,
    request_code TEXT NOT NULL,
    description TEXT NOT NULL,
    status TEXT CHECK (status IN ('Open', 'Submitted', 'Under Auditor Review', 'Clarification Requested', 'Accepted', 'Closed')) DEFAULT 'Open',
    due_date TIMESTAMPTZ,
    assigned_to TEXT,
    createdat TIMESTAMPTZ DEFAULT NOW()
);

-- PBC Request to Evidence Link (Many-to-Many)
CREATE TABLE public.pbc_evidence (
    pbcid UUID REFERENCES public.pbc_request(id) ON DELETE CASCADE,
    evidenceid UUID REFERENCES public.evidenceartifact(id) ON DELETE CASCADE,
    createdat TIMESTAMPTZ DEFAULT NOW(),
    PRIMARY KEY (pbcid, evidenceid)
);

-- 3. Asset & Scope Registry
CREATE TABLE public.asset (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    name TEXT NOT NULL,
    description TEXT,
    asset_type TEXT CHECK (asset_type IN ('Application', 'Database', 'Infrastructure', 'Third-Party SaaS', 'Process', 'Hardware')),
    criticality TEXT CHECK (criticality IN ('High', 'Medium', 'Low')),
    environment TEXT CHECK (environment IN ('Production', 'Staging', 'Development', 'Corporate')),
    owner_email TEXT,
    in_scope_flag BOOLEAN DEFAULT true,
    createdat TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE public.control_asset (
    controlid UUID REFERENCES public.control(id) ON DELETE CASCADE,
    assetid UUID REFERENCES public.asset(id) ON DELETE CASCADE,
    createdat TIMESTAMPTZ DEFAULT NOW(),
    PRIMARY KEY (controlid, assetid)
);

-- 4. Policy & Procedure Hub
CREATE TABLE public.policy (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    name TEXT NOT NULL,
    description TEXT,
    version TEXT DEFAULT '1.0',
    status TEXT CHECK (status IN ('Draft', 'Active', 'Under Review', 'Archived')) DEFAULT 'Draft',
    owner_email TEXT,
    last_approved_date TIMESTAMPTZ,
    next_review_date TIMESTAMPTZ,
    document_url TEXT,
    createdat TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE public.control_policy (
    controlid UUID REFERENCES public.control(id) ON DELETE CASCADE,
    policyid UUID REFERENCES public.policy(id) ON DELETE CASCADE,
    createdat TIMESTAMPTZ DEFAULT NOW(),
    PRIMARY KEY (controlid, policyid)
);

-- Enable RLS for all new tables
ALTER TABLE public.audit_engagement ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.pbc_request ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.pbc_evidence ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.asset ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.control_asset ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.policy ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.control_policy ENABLE ROW LEVEL SECURITY;

-- Add basic RLS policies
CREATE POLICY "Allow authenticated full access to audit_engagement" ON public.audit_engagement FOR ALL TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY "Allow authenticated full access to pbc_request" ON public.pbc_request FOR ALL TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY "Allow authenticated full access to pbc_evidence" ON public.pbc_evidence FOR ALL TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY "Allow authenticated full access to asset" ON public.asset FOR ALL TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY "Allow authenticated full access to control_asset" ON public.control_asset FOR ALL TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY "Allow authenticated full access to policy" ON public.policy FOR ALL TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY "Allow authenticated full access to control_policy" ON public.control_policy FOR ALL TO authenticated USING (true) WITH CHECK (true);
