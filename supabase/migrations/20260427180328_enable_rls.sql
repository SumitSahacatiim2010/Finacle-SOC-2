-- Enable RLS on all tables
ALTER TABLE public.control ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.evidenceartifact ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.reasoningtoken ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.reviewworkflow ENABLE ROW LEVEL SECURITY;

-- Create policies for Authenticated Users (Full Read/Write Access)
CREATE POLICY "Allow authenticated full access to control"
ON public.control FOR ALL TO authenticated USING (true) WITH CHECK (true);

CREATE POLICY "Allow authenticated full access to evidenceartifact"
ON public.evidenceartifact FOR ALL TO authenticated USING (true) WITH CHECK (true);

CREATE POLICY "Allow authenticated full access to reasoningtoken"
ON public.reasoningtoken FOR ALL TO authenticated USING (true) WITH CHECK (true);

CREATE POLICY "Allow authenticated full access to reviewworkflow"
ON public.reviewworkflow FOR ALL TO authenticated USING (true) WITH CHECK (true);

-- Fix storage bucket RLS
-- First, drop the public policy we added in the init schema
DROP POLICY IF EXISTS "Public Access" ON storage.objects;

-- Create policies for storage objects
CREATE POLICY "Allow authenticated users to read storage"
ON storage.objects FOR SELECT TO authenticated USING (bucket_id = 'evidence-vault');

CREATE POLICY "Allow authenticated users to insert storage"
ON storage.objects FOR INSERT TO authenticated WITH CHECK (bucket_id = 'evidence-vault');

CREATE POLICY "Allow authenticated users to update storage"
ON storage.objects FOR UPDATE TO authenticated USING (bucket_id = 'evidence-vault');

CREATE POLICY "Allow authenticated users to delete storage"
ON storage.objects FOR DELETE TO authenticated USING (bucket_id = 'evidence-vault');

-- Seed User: admin@finacle.com / password123
DO $$
DECLARE
  seed_user_id UUID := gen_random_uuid();
  encrypted_pw TEXT := crypt('password123', gen_salt('bf'));
BEGIN
  -- We only insert if the user doesn't already exist
  IF NOT EXISTS (SELECT 1 FROM auth.users WHERE email = 'admin@finacle.com') THEN
    -- Insert into auth.users
    INSERT INTO auth.users (
      instance_id,
      id,
      aud,
      role,
      email,
      encrypted_password,
      email_confirmed_at,
      last_sign_in_at,
      raw_app_meta_data,
      raw_user_meta_data,
      created_at,
      updated_at,
      confirmation_token,
      email_change,
      email_change_token_new,
      recovery_token
    ) VALUES (
      '00000000-0000-0000-0000-000000000000',
      seed_user_id,
      'authenticated',
      'authenticated',
      'admin@finacle.com',
      encrypted_pw,
      now(),
      now(),
      '{"provider":"email","providers":["email"]}',
      '{"full_name":"Admin User"}',
      now(),
      now(),
      '',
      '',
      '',
      ''
    );

    -- Insert into auth.identities
    INSERT INTO auth.identities (
      id,
      user_id,
      provider_id,
      identity_data,
      provider,
      last_sign_in_at,
      created_at,
      updated_at
    ) VALUES (
      gen_random_uuid(),
      seed_user_id,
      seed_user_id::text,
      jsonb_build_object('sub', seed_user_id::text, 'email', 'admin@finacle.com'),
      'email',
      now(),
      now(),
      now()
    );
  END IF;
END $$;
