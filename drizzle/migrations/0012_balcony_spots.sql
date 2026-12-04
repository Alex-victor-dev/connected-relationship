DO $$ DECLARE c record; BEGIN
FOR c IN SELECT conname, conrelid::regclass AS t FROM pg_constraint WHERE contype='c' AND conrelid IN ('public.couple_room_state'::regclass,'public.couple_room_events'::regclass) AND pg_get_constraintdef(oid) LIKE '%''shelf''%' LOOP
 EXECUTE format('ALTER TABLE %s DROP CONSTRAINT %I', c.t, c.conname);
END LOOP; END $$;
ALTER TABLE public.couple_room_state ADD CONSTRAINT couple_room_state_spot_check CHECK (spot = ANY (ARRAY['bed','desk','sofa','kitchen','shelf','hammock','telescope','moon_table','garden']));
ALTER TABLE public.couple_room_events ADD CONSTRAINT couple_room_events_spot_check CHECK (spot IS NULL OR spot = ANY (ARRAY['bed','desk','sofa','kitchen','shelf','hammock','telescope','moon_table','garden']));