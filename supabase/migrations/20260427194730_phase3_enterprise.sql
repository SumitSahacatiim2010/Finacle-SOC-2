-- Phase 3 Enterprise Differentiation Schema Expansion

-- 1. Risk Register Table
CREATE TABLE public.risk (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    title TEXT NOT NULL,
    description TEXT,
    category TEXT CHECK (category IN ('Security', 'Availability', 'Confidentiality', 'Privacy', 'Processing Integrity', 'Operational', 'Financial', 'Compliance')),
    inherent_likelihood TEXT CHECK (inherent_likelihood IN ('High', 'Medium', 'Low')),
    inherent_impact TEXT CHECK (inherent_impact IN ('High', 'Medium', 'Low')),
    residual_likelihood TEXT CHECK (residual_likelihood IN ('High', 'Medium', 'Low')),
    residual_impact TEXT CHECK (residual_impact IN ('High', 'Medium', 'Low')),
    status TEXT CHECK (status IN ('Open', 'Mitigated', 'Accepted', 'Closed')) DEFAULT 'Open',
    owner_email TEXT,
    createdat TIMESTAMPTZ DEFAULT NOW()
);

-- Risk to Control Link (Many-to-Many)
CREATE TABLE public.risk_control (
    riskid UUID REFERENCES public.risk(id) ON DELETE CASCADE,
    controlid UUID REFERENCES public.control(id) ON DELETE CASCADE,
    createdat TIMESTAMPTZ DEFAULT NOW(),
    PRIMARY KEY (riskid, controlid)
);

-- 2. Automated Continuous Monitoring Check Table
CREATE TABLE public.automated_check (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    controlid UUID REFERENCES public.control(id) ON DELETE CASCADE,
    check_name TEXT NOT NULL,
    connector_name TEXT NOT NULL, -- e.g., 'AWS Security Hub', 'GitHub Dependabot', 'Okta API'
    status TEXT CHECK (status IN ('Pass', 'Fail', 'Warning', 'Error', 'Pending')) DEFAULT 'Pending',
    last_run_date TIMESTAMPTZ DEFAULT NOW(),
    message TEXT,
    raw_data JSONB,
    createdat TIMESTAMPTZ DEFAULT NOW()
);

-- Enable RLS for all new tables
ALTER TABLE public.risk ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.risk_control ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.automated_check ENABLE ROW LEVEL SECURITY;

-- Add basic RLS policies
CREATE POLICY "Allow authenticated full access to risk" ON public.risk FOR ALL TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY "Allow authenticated full access to risk_control" ON public.risk_control FOR ALL TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY "Allow authenticated full access to automated_check" ON public.automated_check FOR ALL TO authenticated USING (true) WITH CHECK (true);
