-- Enable row-level security on tickets
ALTER TABLE public.tickets
    ENABLE ROW LEVEL SECURITY;

-- Ticket visibility based on application identity and role
CREATE POLICY tickets_select
ON public.tickets
FOR SELECT
               TO ticket_app
               USING (
               NULLIF(current_setting('app.user_id', true), '')::uuid IS NOT NULL
               AND (
               current_setting('app.user_role', true) = 'INTERNAL'
               OR (
               current_setting('app.user_role', true) = 'EXTERNAL'
               AND creator_id = NULLIF(
               current_setting('app.user_id', true), ''
               )::uuid
               )
               )
               );

-- External users can create their own open, unassigned tickets
CREATE POLICY tickets_external_insert
ON public.tickets
FOR INSERT
TO ticket_app
WITH CHECK (
    current_setting('app.user_role', true) = 'EXTERNAL'
    AND creator_id = NULLIF(
        current_setting('app.user_id', true), ''
    )::uuid
    AND status = 'OPEN'
    AND assignee_id IS NULL
);

-- External users can update their own open, unassigned tickets
CREATE POLICY tickets_external_update
ON public.tickets
FOR UPDATE
                      TO ticket_app
                      USING (
                      current_setting('app.user_role', true) = 'EXTERNAL'
                      AND creator_id = NULLIF(
                      current_setting('app.user_id', true), ''
                      )::uuid
                      AND status = 'OPEN'
                      AND assignee_id IS NULL
                      )
    WITH CHECK (
                      current_setting('app.user_role', true) = 'EXTERNAL'
                      AND creator_id = NULLIF(
                      current_setting('app.user_id', true), ''
                      )::uuid
                      AND status = 'OPEN'
                      AND assignee_id IS NULL
                      );

-- Internal users can claim open, unassigned tickets for themselves
CREATE POLICY tickets_internal_claim
ON public.tickets
FOR UPDATE
               TO ticket_app
               USING (
               current_setting('app.user_role', true) = 'INTERNAL'
               AND NULLIF(
               current_setting('app.user_id', true), ''
               )::uuid IS NOT NULL
               AND status = 'OPEN'
               AND assignee_id IS NULL
               )
    WITH CHECK (
               current_setting('app.user_role', true) = 'INTERNAL'
               AND assignee_id = NULLIF(
               current_setting('app.user_id', true), ''
               )::uuid
               AND status = 'IN_PROGRESS'
               );

-- Internal users can close tickets assigned to themselves
CREATE POLICY tickets_internal_close
ON public.tickets
FOR UPDATE
               TO ticket_app
               USING (
               current_setting('app.user_role', true) = 'INTERNAL'
               AND assignee_id = NULLIF(
               current_setting('app.user_id', true), ''
               )::uuid
               AND status = 'IN_PROGRESS'
               )
    WITH CHECK (
               current_setting('app.user_role', true) = 'INTERNAL'
               AND assignee_id = NULLIF(
               current_setting('app.user_id', true), ''
               )::uuid
               AND status = 'CLOSED'
               );

-- External users can delete their own open, unassigned tickets
CREATE POLICY tickets_external_delete
ON public.tickets
FOR DELETE
TO ticket_app
USING (
    current_setting('app.user_role', true) = 'EXTERNAL'
    AND creator_id = NULLIF(
        current_setting('app.user_id', true), ''
    )::uuid
    AND status = 'OPEN'
    AND assignee_id IS NULL
);

-- Grant runtime privileges on application tables
GRANT SELECT ON TABLE public.app_users TO ticket_app;

GRANT SELECT, INSERT, UPDATE, DELETE
    ON TABLE public.tickets TO ticket_app;