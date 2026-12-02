-- The route-schedule weekday CHECK constraint calls this immutable validator.
-- The seed worker uses the service_role for controlled fixture inserts; grant only
-- EXECUTE on this pure helper, without broadening table or schema privileges.
grant execute on function private.is_unique_smallint_array(smallint[]) to service_role;
