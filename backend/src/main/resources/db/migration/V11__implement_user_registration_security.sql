-- Allow the runtime role to create users
GRANT INSERT ON TABLE public.app_users TO ticket_app;

-- Enable row-level security on application users
ALTER TABLE public.app_users
    ENABLE ROW LEVEL SECURITY;

-- Allow user retrieval for authentication
CREATE POLICY app_users_select
ON public.app_users
FOR SELECT
               TO ticket_app
               USING (true);

-- Restrict account creation to external users
CREATE POLICY app_users_external_insert
ON public.app_users
FOR INSERT
TO ticket_app
WITH CHECK (
    role = 'EXTERNAL'
);