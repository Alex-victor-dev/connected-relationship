CREATE OR REPLACE FUNCTION public.shop_item_cost(_item text) RETURNS int LANGUAGE sql IMMUTABLE SET search_path = public AS $$
  SELECT CASE _item WHEN 'quintal' THEN 150 WHEN 'pet_dog' THEN 120 WHEN 'pet_cat' THEN 120 WHEN 'pet_bunny' THEN 90 WHEN 'casa_grande' THEN 10000
    WHEN 'decor_plant' THEN 30 WHEN 'decor_frame' THEN 40 WHEN 'decor_lamp' THEN 45 WHEN 'decor_flowers' THEN 25 WHEN 'decor_guitar' THEN 80
    WHEN 'decor_aquarium' THEN 120 WHEN 'decor_lights' THEN 60 WHEN 'decor_flamingo' THEN 50 WHEN 'decor_gnome' THEN 35 ELSE NULL END
$$;