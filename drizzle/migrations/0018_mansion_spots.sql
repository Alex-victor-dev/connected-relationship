ALTER TABLE public.couple_room_state DROP CONSTRAINT couple_room_state_spot_check;
ALTER TABLE public.couple_room_state ADD CONSTRAINT couple_room_state_spot_check CHECK (spot = ANY (ARRAY['bed','desk','sofa','kitchen','shelf','hammock','telescope','moon_table','garden','grill','swing','pool','pet_house','big_pool','sunbed','pool_bar','mansion_door']));
ALTER TABLE public.couple_room_events DROP CONSTRAINT couple_room_events_spot_check;
ALTER TABLE public.couple_room_events ADD CONSTRAINT couple_room_events_spot_check CHECK (spot IS NULL OR spot = ANY (ARRAY['bed','desk','sofa','kitchen','shelf','hammock','telescope','moon_table','garden','grill','swing','pool','pet_house','big_pool','sunbed','pool_bar','mansion_door']));
CREATE OR REPLACE FUNCTION public.guard_locked_room_spot() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NEW.spot IN ('grill','swing','pool','pet_house') AND NOT EXISTS (
    SELECT 1 FROM public.couple_purchases WHERE relationship_id = NEW.relationship_id AND item_key = 'quintal' AND status = 'owned') THEN
    RAISE EXCEPTION 'O Quintal ainda não foi liberado';
  END IF;
  IF NEW.spot IN ('big_pool','sunbed','pool_bar','mansion_door') AND NOT EXISTS (
    SELECT 1 FROM public.couple_purchases WHERE relationship_id = NEW.relationship_id AND item_key = 'casa_grande' AND status = 'owned') THEN
    RAISE EXCEPTION 'A Casa grande ainda não foi liberada';
  END IF;
  RETURN NEW;
END $$;