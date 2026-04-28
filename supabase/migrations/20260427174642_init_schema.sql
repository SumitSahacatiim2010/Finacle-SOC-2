-- Create custom types
CREATE TYPE review_status AS ENUM ('Pending Review', 'Approved', 'Rejected');
CREATE TYPE control_status AS ENUM ('Compliant', 'Pending Review', 'Non-Compliant', 'Not Implemented', 'Not Started');

-- Create Tables
CREATE TABLE public.control (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    code TEXT NOT NULL UNIQUE,
    title TEXT NOT NULL,
    description TEXT,
    owner TEXT,
    status control_status DEFAULT 'Not Implemented',
    domain TEXT,
    createdat TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE public.evidenceartifact (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    controlid UUID REFERENCES public.control(id) ON DELETE CASCADE,
    filename TEXT NOT NULL,
    storagepath TEXT NOT NULL,
    mimetype TEXT,
    sizebytes BIGINT,
    uploadedby TEXT,
    status review_status DEFAULT 'Pending Review',
    aiconfidencescore INTEGER,
    createdat TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE public.reviewworkflow (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    evidenceid UUID REFERENCES public.evidenceartifact(id) ON DELETE CASCADE,
    reviewerid TEXT NOT NULL,
    action TEXT NOT NULL,
    comments TEXT,
    createdat TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE public.reasoningtoken (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    evidenceid UUID REFERENCES public.evidenceartifact(id) ON DELETE CASCADE,
    modelname TEXT NOT NULL,
    analysis TEXT,
    identifiedentities JSONB,
    createdat TIMESTAMPTZ DEFAULT NOW()
);

-- Seed controls
INSERT INTO public.control (code, title, description, owner, status, domain) VALUES 
('CC1.3', 'Management Philosophy', 'Management establishes, with board oversight, structures, reporting lines, and appropriate authorities and responsibilities in the pursuit of objectives.', 'ciso@finacle.com', 'Not Implemented', 'Security'),
('CC1.4', 'Competence Commitment', 'The entity demonstrates a commitment to attract, develop, and retain competent individuals in alignment with objectives.', 'hr@finacle.com', 'Not Implemented', 'Security'),
('CC2.2', 'Internal Communications', 'The entity internally communicates information, including objectives and responsibilities for internal control.', 'ciso@finacle.com', 'Pending Review', 'Security'),
('CC2.3', 'External Communications', 'The entity communicates with external parties regarding matters affecting the functioning of internal control.', 'compliance@finacle.com', 'Not Implemented', 'Security'),
('CC3.1', 'Risk Identification', 'The entity specifies objectives with sufficient clarity to enable the identification and assessment of risks relating to objectives.', 'risk@finacle.com', 'Compliant', 'Security'),
('CC3.2', 'Risk Assessment', 'The entity identifies risks to the achievement of its objectives across the entity and analyzes risks as a basis for determining how the risks should be managed.', 'risk@finacle.com', 'Compliant', 'Security'),
('CC3.3', 'Fraud Risk', 'The entity considers the potential for fraud in assessing risks to the achievement of objectives.', 'risk@finacle.com', 'Pending Review', 'Security'),
('CC3.4', 'Change Management', 'The entity identifies and assesses changes that could significantly impact the system of internal control.', 'change@finacle.com', 'Not Implemented', 'Security'),
('CC4.1', 'Monitoring Activities', 'The entity selects, develops, and performs ongoing and/or separate evaluations to ascertain whether the components of internal control are present and functioning.', 'audit@finacle.com', 'Compliant', 'Security'),
('CC4.2', 'Deficiency Communication', 'The entity evaluates and communicates internal control deficiencies in a timely manner to those parties responsible for taking corrective action.', 'audit@finacle.com', 'Pending Review', 'Security'),
('CC5.1', 'Logical Access Security', 'The entity selects and develops control activities that contribute to the mitigation of risks to the achievement of objectives to acceptable levels.', 'infosec@finacle.com', 'Compliant', 'Security'),
('CC5.2', 'Technology Controls', 'The entity also selects and develops general control activities over technology to support the achievement of objectives.', 'infosec@finacle.com', 'Compliant', 'Security'),
('CC5.3', 'Policy Deployment', 'The entity deploys control activities through policies that establish what is expected and in procedures that put policies into action.', 'compliance@finacle.com', 'Pending Review', 'Security'),
('CC6.1', 'Access Provisioning', 'The entity implements logical access security software, infrastructure, and architectures over protected information assets.', 'iam@finacle.com', 'Compliant', 'Security'),
('CC6.2', 'User Registration', 'Prior to issuing system credentials and granting system access, the entity registers and authorizes new internal and external users.', 'iam@finacle.com', 'Compliant', 'Security'),
('CC6.3', 'Access Removal', 'The entity authorizes, modifies, or removes access to data, software, functions, and other protected information assets.', 'iam@finacle.com', 'Compliant', 'Security'),
('CC6.4', 'Access Restriction', 'The entity restricts physical access to facilities and protected information assets to authorized personnel.', 'facilities@finacle.com', 'Pending Review', 'Security'),
('CC6.5', 'Data Disposal', 'The entity discontinues logical and physical protections over physical assets only after the ability to read or recover data and software from those assets has been diminished.', 'infosec@finacle.com', 'Not Implemented', 'Security'),
('CC6.6', 'External Threats', 'The entity implements controls to prevent or detect and act upon the introduction of unauthorized or malicious software.', 'soc@finacle.com', 'Compliant', 'Security'),
('CC6.7', 'Transmission Security', 'The entity restricts the transmission, movement, and removal of information to authorized internal and external users and processes.', 'network@finacle.com', 'Compliant', 'Security'),
('CC6.8', 'Vulnerability Management', 'The entity implements controls to prevent or detect and act upon the introduction of unauthorized changes to software and infrastructure components.', 'soc@finacle.com', 'Pending Review', 'Security'),
('CC7.1', 'Anomaly Detection', 'To meet its objectives, the entity uses detection and monitoring procedures to identify changes to configurations that result in the introduction of new vulnerabilities.', 'soc@finacle.com', 'Compliant', 'Security'),
('CC7.2', 'Incident Monitoring', 'The entity monitors system components and the operation of those components for anomalies that are indicative of malicious acts.', 'soc@finacle.com', 'Compliant', 'Security'),
('CC7.3', 'Incident Response', 'The entity evaluates security events to determine whether they could or have resulted in a failure of the entity to meet its objectives.', 'soc@finacle.com', 'Pending Review', 'Security'),
('CC7.4', 'Incident Recovery', 'The entity responds to identified security incidents by executing a defined incident response program.', 'soc@finacle.com', 'Not Implemented', 'Security'),
('CC7.5', 'Post-Incident Review', 'The entity identifies, develops, and implements activities to recover from identified security incidents.', 'soc@finacle.com', 'Not Implemented', 'Security'),
('CC8.1', 'Change Authorization', 'The entity authorizes, designs, develops or acquires, configures, documents, tests, approves, and implements changes to infrastructure, data, software, and procedures.', 'change@finacle.com', 'Compliant', 'Security'),
('CC9.1', 'Vendor Risk Management', 'The entity identifies, selects, and develops risk mitigation activities for risks arising from potential business disruptions.', 'vendor@finacle.com', 'Pending Review', 'Security'),
('CC9.2', 'Vendor Assessments', 'The entity assesses and manages risks associated with vendors and business partners.', 'vendor@finacle.com', 'Not Implemented', 'Security'),
('A1.1', 'Capacity Planning', 'The entity maintains, monitors, and evaluates current processing capacity and use of system components to manage capacity demand.', 'infra@finacle.com', 'Compliant', 'Availability'),
('A1.2', 'Recovery Planning', 'The entity authorizes, designs, develops or acquires, implements, operates, approves, maintains, and monitors environmental protections.', 'infra@finacle.com', 'Compliant', 'Availability'),
('A1.3', 'Backup & Restoration', 'The entity tests recovery plan procedures supporting system recovery to meet its objectives.', 'ops@finacle.com', 'Pending Review', 'Availability'),
('A1.4', 'BCP Testing', 'The entity implements business continuity plan testing procedures to assess the plan''s effectiveness.', 'ops@finacle.com', 'Not Implemented', 'Availability'),
('A1.5', 'Alternate Processing', 'The entity stores backup of data and software at an alternate location to enable recovery.', 'ops@finacle.com', 'Compliant', 'Availability'),
('PI1.1', 'Input Validation', 'The entity implements policies and procedures over system inputs that result in products, services, and reporting to meet the entity''s objectives.', 'dev@finacle.com', 'Compliant', 'Processing Integrity'),
('PI1.2', 'Processing Accuracy', 'The entity implements policies and procedures over system processing to ensure that products, services, and reporting are complete, accurate, and timely.', 'dev@finacle.com', 'Pending Review', 'Processing Integrity'),
('PI1.3', 'Output Review', 'The entity implements policies and procedures over system output to ensure outputs are complete, accurate, and distributed.', 'dev@finacle.com', 'Not Implemented', 'Processing Integrity'),
('PI1.4', 'Error Handling', 'The entity implements policies and procedures to store inputs, items in processing, and outputs completely, accurately, and timely.', 'dev@finacle.com', 'Compliant', 'Processing Integrity'),
('PI1.5', 'Data Retention', 'The entity implements procedures to enable tracing of information inputs from their source to their final disposition.', 'dba@finacle.com', 'Pending Review', 'Processing Integrity'),
('C1.1', 'Data Classification', 'The entity identifies and maintains confidential information to meet the entity''s objectives related to confidentiality.', 'dpo@finacle.com', 'Compliant', 'Confidentiality'),
('C1.2', 'Confidentiality Controls', 'The entity disposes of confidential information to meet the entity''s objectives related to confidentiality.', 'dpo@finacle.com', 'Compliant', 'Confidentiality'),
('C1.3', 'Data Disposal', 'The entity protects confidential information during its lifecycle to meet the entity''s objectives related to confidentiality.', 'dpo@finacle.com', 'Pending Review', 'Confidentiality'),
('C1.4', 'Encryption Standards', 'The entity implements access controls to protect confidential data including data at rest and data in transit.', 'infosec@finacle.com', 'Compliant', 'Confidentiality'),
('C1.5', 'NDA Management', 'The entity obtains confidentiality commitments that are consistent with the entity''s confidentiality requirements.', 'legal@finacle.com', 'Compliant', 'Confidentiality'),
('P1.1', 'Privacy Notice', 'The entity provides notice to data subjects about its privacy practices to meet the entity''s objectives related to privacy.', 'dpo@finacle.com', 'Compliant', 'Privacy'),
('P1.2', 'Consent Management', 'The entity communicates choices available regarding the collection, use, retention, disclosure, and disposal of personal information.', 'dpo@finacle.com', 'Pending Review', 'Privacy'),
('P1.3', 'Data Collection', 'Personal information is collected consistent with the entity''s objectives related to privacy.', 'dpo@finacle.com', 'Compliant', 'Privacy'),
('P1.4', 'Data Use Limitation', 'The entity limits the use of personal information to the purposes identified in the entity''s objectives related to privacy.', 'dpo@finacle.com', 'Not Implemented', 'Privacy'),
('P1.5', 'Data Retention Policy', 'The entity retains personal information consistent with the entity''s objectives related to privacy.', 'legal@finacle.com', 'Pending Review', 'Privacy'),
('P1.6', 'Data Disposal Policy', 'The entity securely disposes of personal information to meet the entity''s objectives related to privacy.', 'dpo@finacle.com', 'Not Implemented', 'Privacy'),
('P1.7', 'Data Quality', 'The entity collects and maintains accurate, up-to-date, complete, and relevant personal information.', 'data@finacle.com', 'Compliant', 'Privacy'),
('P1.8', 'Data Subject Rights', 'The entity provides data subjects with access to their personal information for review and correction.', 'dpo@finacle.com', 'Pending Review', 'Privacy'),
('P1.9', 'Third-Party Disclosure', 'The entity discloses personal information to third parties with the objectives related to privacy.', 'legal@finacle.com', 'Compliant', 'Privacy'),
('P1.10', 'Breach Notification', 'The entity provides notification of breaches and incidents to affected data subjects, regulators, and others.', 'dpo@finacle.com', 'Compliant', 'Privacy');

-- Create storage bucket
INSERT INTO storage.buckets (id, name, public) VALUES ('evidence-vault', 'evidence-vault', true);
-- Add policies to allow public access to storage (for simplicity in local dev)
CREATE POLICY "Public Access" ON storage.objects FOR ALL USING (bucket_id = 'evidence-vault');

-- Add some mock evidence and workflow to populate the dashboard/review queues
DO $$
DECLARE
    control_cc22 UUID;
    control_cc33 UUID;
    control_a13 UUID;
    control_c13 UUID;
    evidence1 UUID;
    evidence2 UUID;
    evidence3 UUID;
    evidence4 UUID;
BEGIN
    SELECT id INTO control_cc22 FROM public.control WHERE code = 'CC2.2';
    SELECT id INTO control_cc33 FROM public.control WHERE code = 'CC3.3';
    SELECT id INTO control_a13 FROM public.control WHERE code = 'A1.3';
    SELECT id INTO control_c13 FROM public.control WHERE code = 'C1.3';

    -- Pending Review Evidence
    INSERT INTO public.evidenceartifact (controlid, filename, storagepath, mimetype, sizebytes, uploadedby, status, aiconfidencescore, createdat) 
    VALUES (control_cc22, 'Q3_Communication_Plan.pdf', 'Q3_Communication_Plan.pdf', 'application/pdf', 1024500, 'admin@finacle.com', 'Pending Review', 85, NOW() - interval '2 days')
    RETURNING id INTO evidence1;

    INSERT INTO public.reasoningtoken (evidenceid, modelname, analysis, identifiedentities)
    VALUES (evidence1, 'Gemini-1.5-Pro', 'The document contains comprehensive communication logs mapping to the requirements of internal communications. It satisfies the objective but lacks a few signatures.', '["Emails", "Newsletters", "All-hands deck"]');

    -- Low Confidence Evidence
    INSERT INTO public.evidenceartifact (controlid, filename, storagepath, mimetype, sizebytes, uploadedby, status, aiconfidencescore, createdat) 
    VALUES (control_cc33, 'fraud_risk_memo_draft.docx', 'fraud_risk_memo_draft.docx', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', 500000, 'risk@finacle.com', 'Pending Review', 45, NOW() - interval '1 day')
    RETURNING id INTO evidence2;

    INSERT INTO public.reasoningtoken (evidenceid, modelname, analysis, identifiedentities)
    VALUES (evidence2, 'Gemini-1.5-Pro', 'The document is a draft memo without formalized risk scoring matrices. Confidence is low regarding whether it satisfies CC3.3 requirements.', '["Draft Memo"]');

    -- Stale Evidence (Approved but old)
    INSERT INTO public.evidenceartifact (controlid, filename, storagepath, mimetype, sizebytes, uploadedby, status, aiconfidencescore, createdat) 
    VALUES (control_a13, 'Backup_Test_Results_2023.pdf', 'Backup_Test_Results_2023.pdf', 'application/pdf', 2500000, 'ops@finacle.com', 'Approved', 95, NOW() - interval '100 days')
    RETURNING id INTO evidence3;

    INSERT INTO public.reviewworkflow (evidenceid, reviewerid, action, comments, createdat)
    VALUES (evidence3, 'admin@finacle.com', 'Approve', 'Approved during last quarter audit.', NOW() - interval '99 days');

    -- Rejected Evidence
    INSERT INTO public.evidenceartifact (controlid, filename, storagepath, mimetype, sizebytes, uploadedby, status, aiconfidencescore, createdat) 
    VALUES (control_c13, 'Disposal_Log_Incomplete.xlsx', 'Disposal_Log_Incomplete.xlsx', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', 45000, 'dpo@finacle.com', 'Rejected', 60, NOW() - interval '5 days')
    RETURNING id INTO evidence4;

    INSERT INTO public.reviewworkflow (evidenceid, reviewerid, action, comments, createdat)
    VALUES (evidence4, 'admin@finacle.com', 'Reject', 'Missing signatures from the physical destruction vendor.', NOW() - interval '4 days');

END $$;
