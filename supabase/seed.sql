-- ============================================================================
--  Ella Kitchen Café — sample menu seed
--
--  Optional: run this after supabase/schema.sql if you only want the menu data,
--  or re-run it to restore the sample categories and dishes. Re-running updates
--  the seeded rows by id, so edits to those sample items are overwritten.
--
--  Photos live in public/images/menu/ so the menu renders without a storage
--  upload.
-- ============================================================================

insert into public.categories (id, name, description, image_url, sort_order, is_featured) values
  ('c1000000-0000-4000-8000-000000000001', 'Traditional Ethiopian', 'Slow-cooked stews, injera and spice-forward classics.', '/images/menu/traditional-ethiopian.jpg', 1, true),
  ('c1000000-0000-4000-8000-000000000002', 'Breakfast & Omelettes', 'Eggs, toast and pancakes to start the morning right.', '/images/menu/special-omelette.jpg', 2, true),
  ('c1000000-0000-4000-8000-000000000003', 'Fast Food & Pizza', 'Burgers, sandwiches, pizzas and grilled favourites.', '/images/menu/fast-food.jpg', 3, true),
  ('c1000000-0000-4000-8000-000000000004', 'Juices & Shakes', 'Fresh Ethiopian fruit juices, spris and thick shakes.', '/images/menu/special-juice.jpg', 4, true)
on conflict (id) do update set
  name = excluded.name,
  description = excluded.description,
  image_url = excluded.image_url,
  sort_order = excluded.sort_order,
  is_featured = excluded.is_featured;

insert into public.foods (id, category_id, name, description, price, image_url, is_available, is_featured) values
  ('f1000000-0000-4000-8000-000000000001', 'c1000000-0000-4000-8000-000000000001', 'Kitfo', 'Minced beef with mitmita and niter kibbeh, served rare with injera.', 520, '/images/menu/kitfo.jpg', true, true),
  ('f1000000-0000-4000-8000-000000000002', 'c1000000-0000-4000-8000-000000000001', 'Shiro', 'Silky chickpea stew simmered with garlic and berbere.', 260, '/images/menu/shiro.jpg', true, false),
  ('f1000000-0000-4000-8000-000000000003', 'c1000000-0000-4000-8000-000000000001', 'Shiro Tegabino', 'Shiro served bubbling in a clay pot with injera and greens.', 280, '/images/menu/shiro-tegabino.jpg', true, false),
  ('f1000000-0000-4000-8000-000000000004', 'c1000000-0000-4000-8000-000000000001', 'Tibs Firfir', 'Sautéed beef tibs tossed with torn injera, onions and rosemary.', 380, '/images/menu/tibs-firfir.jpg', true, true),
  ('f1000000-0000-4000-8000-000000000005', 'c1000000-0000-4000-8000-000000000001', 'Quanta Firfir', 'Dried beef with injera, berbere and clarified butter.', 360, '/images/menu/quanta-firfir.jpg', true, false),
  ('f1000000-0000-4000-8000-000000000006', 'c1000000-0000-4000-8000-000000000001', 'Injera with Migib', 'A generous plate of injera with two house stews of the day.', 300, '/images/menu/injera-migib.jpg', true, false),
  ('f1000000-0000-4000-8000-000000000007', 'c1000000-0000-4000-8000-000000000001', 'Chechebsa', 'Shredded flatbread with berbere and spiced butter, served warm.', 220, '/images/menu/chechebsa.jpg', true, true),
  ('f1000000-0000-4000-8000-000000000008', 'c1000000-0000-4000-8000-000000000001', 'Fetira', 'Flaky layered flatbread with egg and honey on the side.', 200, '/images/menu/fetira.jpg', true, false),
  ('f1000000-0000-4000-8000-000000000009', 'c1000000-0000-4000-8000-000000000001', 'Fish Goulash', 'Fresh fish simmered in a rich tomato and pepper sauce.', 420, '/images/menu/fish-goulash.jpg', true, false),
  ('f1000000-0000-4000-8000-000000000010', 'c1000000-0000-4000-8000-000000000001', 'Beef Goulash', 'Tender beef slow-cooked with onions, tomato and spices.', 450, '/images/menu/beef-goulash.jpg', true, false),
  ('f1000000-0000-4000-8000-000000000011', 'c1000000-0000-4000-8000-000000000002', 'Cheese Omelette', 'Three-egg omelette folded with melted cheese and herbs.', 180, '/images/menu/cheese-omelette.jpg', true, false),
  ('f1000000-0000-4000-8000-000000000012', 'c1000000-0000-4000-8000-000000000002', 'Special Omelette', 'Eggs with tomato, onion, pepper and minced meat.', 220, '/images/menu/special-omelette.jpg', true, true),
  ('f1000000-0000-4000-8000-000000000013', 'c1000000-0000-4000-8000-000000000002', 'Scrambled Eggs', 'Soft scrambled eggs with toast and a side salad.', 150, '/images/menu/scrambled-eggs.jpg', true, false),
  ('f1000000-0000-4000-8000-000000000014', 'c1000000-0000-4000-8000-000000000002', 'Egg with Meat', 'Fried eggs over seasoned minced beef, served with bread.', 240, '/images/menu/egg-with-meat.jpg', true, false),
  ('f1000000-0000-4000-8000-000000000015', 'c1000000-0000-4000-8000-000000000002', 'French Toast', 'Thick-cut toast with cinnamon, egg and honey.', 190, '/images/menu/french-toast.jpg', true, false),
  ('f1000000-0000-4000-8000-000000000016', 'c1000000-0000-4000-8000-000000000002', 'Pancakes', 'Fluffy pancakes with butter and a drizzle of honey.', 170, '/images/menu/pancakes.jpg', true, false),
  ('f1000000-0000-4000-8000-000000000017', 'c1000000-0000-4000-8000-000000000003', 'Classic Cheeseburger', 'Beef patty, cheddar, pickles and our house sauce.', 320, '/images/menu/cheeseburger.jpg', true, false),
  ('f1000000-0000-4000-8000-000000000018', 'c1000000-0000-4000-8000-000000000003', 'Ella Special Burger', 'Double patty, cheese, caramelised onion and garlic mayo.', 380, '/images/menu/ella-special-burger.jpg', true, true),
  ('f1000000-0000-4000-8000-000000000019', 'c1000000-0000-4000-8000-000000000003', 'Chicken Burger', 'Grilled chicken breast, lettuce, tomato and mild sauce.', 340, '/images/menu/chicken-burger.jpg', true, false),
  ('f1000000-0000-4000-8000-000000000020', 'c1000000-0000-4000-8000-000000000003', 'Margherita Pizza', 'Tomato, mozzarella and basil on a hand-stretched base.', 420, '/images/menu/margherita-pizza.jpg', true, false),
  ('f1000000-0000-4000-8000-000000000021', 'c1000000-0000-4000-8000-000000000003', 'Chicken Pizza', 'Roast chicken, peppers, mozzarella and tomato.', 480, '/images/menu/chicken-pizza.jpg', true, true),
  ('f1000000-0000-4000-8000-000000000022', 'c1000000-0000-4000-8000-000000000003', 'Vegetable Pizza', 'Seasonal vegetables, olives and mozzarella.', 400, '/images/menu/vegetable-pizza.jpg', true, false),
  ('f1000000-0000-4000-8000-000000000023', 'c1000000-0000-4000-8000-000000000003', 'Calzone', 'Folded pizza stuffed with cheese, beef and peppers.', 450, '/images/menu/calzone.jpg', true, false),
  ('f1000000-0000-4000-8000-000000000024', 'c1000000-0000-4000-8000-000000000003', 'Club Sandwich', 'Triple-decker chicken, egg, lettuce and tomato.', 280, '/images/menu/club-sandwich.jpg', true, false),
  ('f1000000-0000-4000-8000-000000000025', 'c1000000-0000-4000-8000-000000000003', 'Egg Sandwich', 'Fried egg, cheese and fresh salad on toasted bread.', 180, '/images/menu/egg-sandwich.jpg', true, false),
  ('f1000000-0000-4000-8000-000000000026', 'c1000000-0000-4000-8000-000000000003', 'Fish Sandwich', 'Crispy fish fillet, slaw and tartar sauce.', 260, '/images/menu/fish-sandwich.jpg', true, false),
  ('f1000000-0000-4000-8000-000000000027', 'c1000000-0000-4000-8000-000000000003', 'Chicken Fajita', 'Chicken strips with peppers and onions, served with tortillas.', 360, '/images/menu/chicken-fajita.jpg', true, false),
  ('f1000000-0000-4000-8000-000000000028', 'c1000000-0000-4000-8000-000000000003', 'Grilled Chicken Leg', 'Marinated chicken leg with rice and salad.', 300, '/images/menu/grilled-chicken-leg.jpg', true, false),
  ('f1000000-0000-4000-8000-000000000029', 'c1000000-0000-4000-8000-000000000003', 'Grilled Chicken Breast', 'Herb-grilled breast with vegetables and lemon butter.', 340, '/images/menu/grilled-chicken-breast.jpg', true, false),
  ('f1000000-0000-4000-8000-000000000030', 'c1000000-0000-4000-8000-000000000004', 'Avocado Juice', 'Thick, creamy avocado blended with lime and honey.', 120, '/images/menu/avocado-juice.jpg', true, true),
  ('f1000000-0000-4000-8000-000000000031', 'c1000000-0000-4000-8000-000000000004', 'Mango Juice', 'Ripe mango blended fresh, no added sugar.', 110, '/images/menu/mango-juice.jpg', true, false),
  ('f1000000-0000-4000-8000-000000000032', 'c1000000-0000-4000-8000-000000000004', 'Papaya Juice', 'Sweet papaya juice with a squeeze of lime.', 110, '/images/menu/papaya-juice.jpg', true, false),
  ('f1000000-0000-4000-8000-000000000033', 'c1000000-0000-4000-8000-000000000004', 'Special Juice', 'The house layered fruit juice with avocado and mango.', 140, '/images/menu/special-juice.jpg', true, false),
  ('f1000000-0000-4000-8000-000000000034', 'c1000000-0000-4000-8000-000000000004', 'Spris', 'Layered avocado, mango and papaya juice.', 130, '/images/menu/spris-juice.jpg', true, true),
  ('f1000000-0000-4000-8000-000000000035', 'c1000000-0000-4000-8000-000000000004', 'Banana Shake', 'Banana blended with milk and a touch of honey.', 120, '/images/menu/banana-shake.jpg', true, false)
on conflict (id) do update set
  category_id = excluded.category_id,
  name = excluded.name,
  description = excluded.description,
  price = excluded.price,
  image_url = excluded.image_url,
  is_available = excluded.is_available,
  is_featured = excluded.is_featured;
