CREATE OR REPLACE FUNCTION public.shop_item_cost(_item text) RETURNS int LANGUAGE sql IMMUTABLE SET search_path = public AS $$
  SELECT CASE _item WHEN 'quintal' THEN 150 WHEN 'pet_dog' THEN 120 WHEN 'pet_cat' THEN 120 WHEN 'pet_bunny' THEN 90 WHEN 'casa_grande' THEN 10000 ELSE NULL END
$$;