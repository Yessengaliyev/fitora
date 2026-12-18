// Каталог полезной еды. КБЖУ на 100 г (средние табличные значения).
// price — примерная цена в Актобе за упаковку pack (г), ₸. Ориентир, декабрь 2026.
// portion — обычная порция, г. img — аватар (Fluent Emoji 3D, MIT). al — аллергены.
// meal — где уместно в меню: b завтрак, m основное блюдо, s гарнир, v овощи, f перекус.
window.FOODS = [
  // Мясо и птица
  { id: 'chicken', name: 'Куриное филе', cat: 'meat', img: 'Poultry leg', kcal: 113, p: 23.6, f: 1.9, c: 0.4, pack: 1000, price: 2300, portion: 150, meal: 'm', where: 'Magnum, Small, рынок' },
  { id: 'chicken_thigh', name: 'Куриное бедро без кожи', cat: 'meat', img: 'Poultry leg', kcal: 185, p: 19, f: 12, c: 0, pack: 1000, price: 1900, portion: 150, meal: 'm', where: 'Magnum, рынок' },
  { id: 'turkey', name: 'Филе индейки', cat: 'meat', img: 'Poultry leg', kcal: 115, p: 24, f: 2, c: 0, pack: 1000, price: 3600, portion: 150, meal: 'm', where: 'Magnum, Small' },
  { id: 'beef', name: 'Говядина (вырезка)', cat: 'meat', img: 'Cut of meat', kcal: 158, p: 22.2, f: 7.1, c: 0, pack: 1000, price: 4800, portion: 150, meal: 'm', where: 'рынок, Magnum' },
  { id: 'beef_mince', name: 'Фарш говяжий', cat: 'meat', img: 'Cut of meat', kcal: 220, p: 18, f: 16, c: 0, pack: 1000, price: 3600, portion: 150, meal: 'm', where: 'рынок, Magnum' },
  { id: 'horse', name: 'Конина', cat: 'meat', img: 'Meat on bone', kcal: 187, p: 20, f: 12, c: 0, pack: 1000, price: 4500, portion: 150, meal: 'm', where: 'рынок' },
  { id: 'liver', name: 'Печень говяжья', cat: 'meat', img: 'Cut of meat', kcal: 127, p: 17.9, f: 3.7, c: 5.3, pack: 1000, price: 2200, portion: 150, meal: 'm', where: 'рынок' },
  { id: 'ham_chicken', name: 'Ветчина куриная', cat: 'meat', img: 'Bacon', kcal: 140, p: 16, f: 8, c: 1, pack: 400, price: 1300, portion: 50, meal: 'b', where: 'любой магазин' },
  // Рыба
  { id: 'pollock', name: 'Минтай (филе, замор.)', cat: 'fish', img: 'Fish', kcal: 72, p: 15.9, f: 0.9, c: 0, pack: 1000, price: 2600, portion: 200, meal: 'm', al: ['fish'], where: 'Magnum' },
  { id: 'hake', name: 'Хек (замор.)', cat: 'fish', img: 'Fish', kcal: 86, p: 16.6, f: 2.2, c: 0, pack: 1000, price: 2400, portion: 200, meal: 'm', al: ['fish'], where: 'Magnum' },
  { id: 'tuna', name: 'Тунец консервированный', cat: 'fish', img: 'Canned food', kcal: 96, p: 21, f: 1, c: 0, pack: 185, price: 1100, portion: 185, meal: 'm', al: ['fish'], where: 'Magnum, Small' },
  { id: 'mackerel', name: 'Скумбрия (с/м)', cat: 'fish', img: 'Fish', kcal: 191, p: 18, f: 13.2, c: 0, pack: 1000, price: 2400, portion: 150, meal: 'm', al: ['fish'], where: 'Magnum, рынок' },
  { id: 'salmon', name: 'Сёмга (филе)', cat: 'fish', img: 'Fish', kcal: 202, p: 22, f: 13, c: 0, pack: 1000, price: 9500, portion: 150, meal: 'm', al: ['fish'], where: 'Magnum' },
  { id: 'shrimp', name: 'Креветки варёно-мороженые', cat: 'fish', img: 'Shrimp', kcal: 95, p: 20, f: 1.5, c: 0, pack: 500, price: 3200, portion: 150, meal: 'm', al: ['fish'], where: 'Magnum' },
  // Молочные и яйца
  { id: 'eggs', name: 'Яйца куриные (10 шт)', cat: 'dairy', img: 'Egg', kcal: 157, p: 12.7, f: 11.5, c: 0.7, pack: 550, price: 800, portion: 110, meal: 'b', al: ['egg'], where: 'любой магазин' },
  { id: 'cottage5', name: 'Творог 5%', cat: 'dairy', img: 'Custard', kcal: 121, p: 17.2, f: 5, c: 1.8, pack: 400, price: 1100, portion: 200, meal: 'b', al: ['milk'], where: 'Magnum, Small' },
  { id: 'cottage0', name: 'Творог обезжиренный', cat: 'dairy', img: 'Custard', kcal: 85, p: 18, f: 0.6, c: 1.8, pack: 400, price: 1050, portion: 200, meal: 'b', al: ['milk'], where: 'Magnum' },
  { id: 'kefir', name: 'Кефир 1%', cat: 'dairy', img: 'Glass of milk', kcal: 40, p: 3, f: 1, c: 4, pack: 900, price: 600, portion: 250, meal: 'f', al: ['milk'], where: 'любой магазин' },
  { id: 'milk', name: 'Молоко 2,5%', cat: 'dairy', img: 'Glass of milk', kcal: 52, p: 2.8, f: 2.5, c: 4.7, pack: 900, price: 550, portion: 250, meal: 'b', al: ['milk'], where: 'любой магазин' },
  { id: 'greek', name: 'Греческий йогурт 2%', cat: 'dairy', img: 'Custard', kcal: 66, p: 8, f: 2, c: 4, pack: 400, price: 1200, portion: 150, meal: 'f', al: ['milk'], where: 'Magnum' },
  { id: 'ayran', name: 'Айран', cat: 'dairy', img: 'Glass of milk', kcal: 25, p: 1.1, f: 1.5, c: 1.4, pack: 1000, price: 550, portion: 250, meal: 'f', al: ['milk'], where: 'любой магазин' },
  { id: 'cheese', name: 'Сыр твёрдый', cat: 'dairy', img: 'Cheese wedge', kcal: 350, p: 25, f: 27, c: 0, pack: 300, price: 1900, portion: 30, meal: 'b', al: ['milk'], where: 'любой магазин' },
  { id: 'brynza', name: 'Брынза', cat: 'dairy', img: 'Cheese wedge', kcal: 260, p: 18, f: 20, c: 0, pack: 300, price: 1400, portion: 40, meal: 'b', al: ['milk'], where: 'рынок, Magnum' },
  { id: 'kurt', name: 'Курт', cat: 'dairy', img: 'Cheese wedge', kcal: 300, p: 30, f: 12, c: 15, pack: 200, price: 1000, portion: 30, meal: 'f', al: ['milk'], where: 'рынок' },
  { id: 'butter', name: 'Масло сливочное 82%', cat: 'dairy', img: 'Butter', kcal: 748, p: 0.5, f: 82.5, c: 0.8, pack: 180, price: 1200, portion: 10, meal: 'b', al: ['milk'], where: 'любой магазин' },
  // Крупы и хлеб
  { id: 'buckwheat', name: 'Гречка', cat: 'grain', img: 'Bowl with spoon', kcal: 313, p: 12.6, f: 3.3, c: 62.1, pack: 900, price: 650, portion: 70, meal: 's', where: 'любой магазин' },
  { id: 'rice', name: 'Рис', cat: 'grain', img: 'Cooked rice', kcal: 344, p: 6.7, f: 0.7, c: 78.9, pack: 900, price: 700, portion: 70, meal: 's', where: 'любой магазин' },
  { id: 'oats', name: 'Овсяные хлопья', cat: 'grain', img: 'Bowl with spoon', kcal: 352, p: 12.3, f: 6.2, c: 61.8, pack: 800, price: 550, portion: 60, meal: 'b', al: ['gluten'], where: 'любой магазин' },
  { id: 'pasta', name: 'Макароны (твёрдые сорта)', cat: 'grain', img: 'Spaghetti', kcal: 344, p: 12, f: 1.5, c: 70, pack: 450, price: 450, portion: 80, meal: 's', al: ['gluten'], where: 'любой магазин' },
  { id: 'bulgur', name: 'Булгур', cat: 'grain', img: 'Bowl with spoon', kcal: 342, p: 12.3, f: 1.3, c: 63.4, pack: 800, price: 800, portion: 70, meal: 's', al: ['gluten'], where: 'Magnum' },
  { id: 'lentils', name: 'Чечевица красная', cat: 'grain', img: 'Beans', kcal: 314, p: 24, f: 1.5, c: 49, pack: 800, price: 750, portion: 60, meal: 's', where: 'Magnum, рынок' },
  { id: 'chickpeas', name: 'Нут', cat: 'grain', img: 'Beans', kcal: 309, p: 19, f: 6, c: 46, pack: 800, price: 900, portion: 60, meal: 's', where: 'Magnum, рынок' },
  { id: 'beans', name: 'Фасоль консерв.', cat: 'grain', img: 'Beans', kcal: 99, p: 6.7, f: 0.3, c: 17.4, pack: 400, price: 500, portion: 200, meal: 's', where: 'любой магазин' },
  { id: 'bread', name: 'Хлеб цельнозерновой', cat: 'grain', img: 'Bread', kcal: 230, p: 9, f: 3, c: 42, pack: 400, price: 450, portion: 60, meal: 'b', al: ['gluten'], where: 'любой магазин' },
  { id: 'lavash', name: 'Лаваш тонкий', cat: 'grain', img: 'Stuffed flatbread', kcal: 275, p: 9, f: 1.2, c: 56, pack: 300, price: 350, portion: 60, meal: 's', al: ['gluten'], where: 'любой магазин' },
  { id: 'potato', name: 'Картофель', cat: 'grain', img: 'Potato', kcal: 77, p: 2, f: 0.4, c: 16.3, pack: 1000, price: 250, portion: 250, meal: 's', where: 'рынок' },
  { id: 'corn', name: 'Кукуруза консерв.', cat: 'grain', img: 'Ear of corn', kcal: 98, p: 3, f: 1, c: 19, pack: 340, price: 550, portion: 100, meal: 'v', where: 'любой магазин' },
  // Овощи
  { id: 'cabbage', name: 'Капуста белокочанная', cat: 'veg', img: 'Leafy green', kcal: 27, p: 1.8, f: 0.1, c: 4.7, pack: 1000, price: 200, portion: 200, meal: 'v', where: 'рынок' },
  { id: 'carrot', name: 'Морковь', cat: 'veg', img: 'Carrot', kcal: 35, p: 1.3, f: 0.1, c: 6.9, pack: 1000, price: 200, portion: 100, meal: 'v', where: 'рынок' },
  { id: 'cucumber', name: 'Огурцы', cat: 'veg', img: 'Cucumber', kcal: 15, p: 0.8, f: 0.1, c: 2.8, pack: 1000, price: 900, portion: 150, meal: 'v', where: 'рынок' },
  { id: 'tomato', name: 'Помидоры', cat: 'veg', img: 'Tomato', kcal: 20, p: 0.9, f: 0.2, c: 3.9, pack: 1000, price: 1100, portion: 150, meal: 'v', where: 'рынок' },
  { id: 'broccoli', name: 'Брокколи (замор.)', cat: 'veg', img: 'Broccoli', kcal: 34, p: 2.8, f: 0.4, c: 6.6, pack: 400, price: 900, portion: 200, meal: 'v', where: 'Magnum' },
  { id: 'pepper', name: 'Перец болгарский', cat: 'veg', img: 'Bell pepper', kcal: 27, p: 1.3, f: 0.1, c: 5.3, pack: 1000, price: 1300, portion: 150, meal: 'v', where: 'рынок' },
  { id: 'onion', name: 'Лук репчатый', cat: 'veg', img: 'Onion', kcal: 41, p: 1.4, f: 0.2, c: 8.2, pack: 1000, price: 180, portion: 50, meal: 'v', where: 'рынок' },
  { id: 'frozen_veg', name: 'Овощная смесь (замор.)', cat: 'veg', img: 'Green salad', kcal: 45, p: 2.5, f: 0.3, c: 7, pack: 400, price: 700, portion: 200, meal: 'v', where: 'Magnum' },
  { id: 'mushrooms', name: 'Шампиньоны', cat: 'veg', img: 'Mushroom', kcal: 27, p: 4.3, f: 1, c: 0.1, pack: 400, price: 900, portion: 150, meal: 'v', where: 'Magnum' },
  // Фрукты и ягоды
  { id: 'banana', name: 'Бананы', cat: 'fruit', img: 'Banana', kcal: 96, p: 1.5, f: 0.2, c: 21.8, pack: 1000, price: 900, portion: 120, meal: 'f', where: 'любой магазин' },
  { id: 'apple', name: 'Яблоки', cat: 'fruit', img: 'Red apple', kcal: 52, p: 0.3, f: 0.2, c: 13.8, pack: 1000, price: 700, portion: 180, meal: 'f', where: 'рынок' },
  { id: 'orange', name: 'Мандарины', cat: 'fruit', img: 'Tangerine', kcal: 53, p: 0.8, f: 0.3, c: 13.3, pack: 1000, price: 1100, portion: 150, meal: 'f', where: 'рынок' },
  { id: 'pear', name: 'Груши', cat: 'fruit', img: 'Pear', kcal: 57, p: 0.4, f: 0.1, c: 15, pack: 1000, price: 1000, portion: 170, meal: 'f', where: 'рынок' },
  { id: 'kiwi', name: 'Киви', cat: 'fruit', img: 'Kiwi fruit', kcal: 61, p: 1.1, f: 0.5, c: 14.7, pack: 1000, price: 1400, portion: 100, meal: 'f', where: 'Magnum, рынок' },
  { id: 'berries', name: 'Ягодная смесь (замор.)', cat: 'fruit', img: 'Blueberries', kcal: 45, p: 0.9, f: 0.4, c: 9, pack: 300, price: 1100, portion: 100, meal: 'b', where: 'Magnum' },
  { id: 'dates', name: 'Финики', cat: 'fruit', img: 'Chestnut', kcal: 282, p: 2.5, f: 0.4, c: 75, pack: 500, price: 1500, portion: 30, meal: 'f', where: 'рынок' },
  // Орехи и масла
  { id: 'peanut_butter', name: 'Арахисовая паста', cat: 'nuts', img: 'Jar', kcal: 588, p: 25, f: 50, c: 20, pack: 340, price: 1600, portion: 20, meal: 'b', al: ['peanut'], where: 'Magnum, спортпит' },
  { id: 'peanuts', name: 'Арахис жареный', cat: 'nuts', img: 'Peanuts', kcal: 567, p: 26, f: 49, c: 16, pack: 200, price: 600, portion: 30, meal: 'f', al: ['peanut'], where: 'любой магазин' },
  { id: 'walnuts', name: 'Грецкий орех', cat: 'nuts', img: 'Chestnut', kcal: 654, p: 15, f: 65, c: 14, pack: 200, price: 1300, portion: 25, meal: 'f', al: ['nuts'], where: 'рынок' },
  { id: 'almonds', name: 'Миндаль', cat: 'nuts', img: 'Chestnut', kcal: 579, p: 21, f: 50, c: 22, pack: 200, price: 1800, portion: 25, meal: 'f', al: ['nuts'], where: 'рынок, Magnum' },
  { id: 'sunflower_oil', name: 'Масло подсолнечное', cat: 'nuts', img: 'Olive', kcal: 899, p: 0, f: 99.9, c: 0, pack: 900, price: 900, portion: 10, meal: 'x', where: 'любой магазин' },
  { id: 'olive_oil', name: 'Масло оливковое', cat: 'nuts', img: 'Olive', kcal: 898, p: 0, f: 99.8, c: 0, pack: 500, price: 3200, portion: 10, meal: 'x', where: 'Magnum' },
  { id: 'honey', name: 'Мёд', cat: 'nuts', img: 'Honey pot', kcal: 304, p: 0.3, f: 0, c: 82, pack: 500, price: 2500, portion: 15, meal: 'x', where: 'рынок' },
  // Батончики
  { id: 'protein_bar', name: 'Протеиновый батончик (30% белка)', cat: 'bars', img: 'Chocolate bar', kcal: 350, p: 30, f: 11, c: 30, pack: 60, price: 900, portion: 60, meal: 'f', al: ['milk'], where: 'спортпит, Magnum' },
  { id: 'protein_bar_lite', name: 'Протеиновый батончик без сахара', cat: 'bars', img: 'Chocolate bar', kcal: 300, p: 33, f: 9, c: 20, pack: 50, price: 950, portion: 50, meal: 'f', al: ['milk', 'nuts'], where: 'спортпит, Kaspi' },
  { id: 'muesli_bar', name: 'Батончик мюсли', cat: 'bars', img: 'Cookie', kcal: 410, p: 6, f: 14, c: 64, pack: 30, price: 300, portion: 30, meal: 'f', al: ['gluten'], where: 'любой магазин' },
  { id: 'nut_bar', name: 'Ореховый батончик', cat: 'bars', img: 'Chocolate bar', kcal: 500, p: 14, f: 33, c: 38, pack: 40, price: 500, portion: 40, meal: 'f', al: ['nuts', 'peanut'], where: 'Magnum, спортпит' },
  { id: 'fruit_bar', name: 'Фруктовый батончик без сахара', cat: 'bars', img: 'Cookie', kcal: 330, p: 4, f: 8, c: 60, pack: 30, price: 350, portion: 30, meal: 'f', where: 'Magnum' },
  // Коктейли и протеин
  { id: 'whey', name: 'Сывороточный протеин', cat: 'shakes', img: 'Cup with straw', kcal: 380, p: 75, f: 5, c: 8, pack: 900, price: 15000, portion: 30, meal: 'x', al: ['milk'], where: 'магазины спортпита, Kaspi' },
  { id: 'protein_shake', name: 'Протеиновый коктейль готовый', cat: 'shakes', img: 'Bubble tea', kcal: 60, p: 8, f: 1, c: 5, pack: 330, price: 900, portion: 330, meal: 'f', al: ['milk'], where: 'Magnum, спортпит' },
  { id: 'milkshake_protein', name: 'Молочный протеиновый напиток', cat: 'shakes', img: 'Beverage box', kcal: 70, p: 6, f: 1.5, c: 8, pack: 250, price: 650, portion: 250, meal: 'f', al: ['milk'], where: 'Magnum, Small' },
  { id: 'casein', name: 'Казеин', cat: 'shakes', img: 'Cup with straw', kcal: 360, p: 78, f: 2, c: 6, pack: 900, price: 17000, portion: 30, meal: 'x', al: ['milk'], where: 'магазины спортпита' },
  { id: 'vegan_protein', name: 'Растительный протеин (горох)', cat: 'shakes', img: 'Cup with straw', kcal: 370, p: 72, f: 6, c: 5, pack: 900, price: 16000, portion: 30, meal: 'x', where: 'Kaspi, спортпит' },
  { id: 'protein_pudding', name: 'Протеиновый пудинг', cat: 'shakes', img: 'Custard', kcal: 75, p: 10, f: 1.5, c: 5, pack: 200, price: 750, portion: 200, meal: 'f', al: ['milk'], where: 'Magnum' },
  // Спортпит
  { id: 'gainer', name: 'Гейнер', cat: 'sport', img: 'Cup with straw', kcal: 380, p: 20, f: 3, c: 68, pack: 3000, price: 18000, portion: 100, meal: 'x', al: ['milk', 'gluten'], where: 'магазины спортпита, Kaspi' },
  { id: 'creatine', name: 'Креатин моногидрат', cat: 'sport', img: 'Pill', kcal: 0, p: 0, f: 0, c: 0, pack: 300, price: 9000, portion: 5, meal: 'x', where: 'магазины спортпита, Kaspi' },
  { id: 'omega3', name: 'Омега-3 (капсулы)', cat: 'sport', img: 'Pill', kcal: 900, p: 0, f: 100, c: 0, pack: 100, price: 6000, portion: 2, meal: 'x', al: ['fish'], where: 'аптеки, Kaspi' },
  // Готовые блюда (для дневника и камеры)
  { id: 'plov', name: 'Плов', cat: 'dish', img: 'Curry rice', kcal: 190, p: 6, f: 9, c: 21, pack: 350, price: 1800, portion: 350, meal: 'd', where: 'столовые, кафе' },
  { id: 'beshbarmak', name: 'Бешбармак', cat: 'dish', img: 'Pot of food', kcal: 210, p: 12, f: 11, c: 16, pack: 400, price: 2500, portion: 400, meal: 'd', al: ['gluten'], where: 'кафе' },
  { id: 'manty', name: 'Манты (4 шт)', cat: 'dish', img: 'Dumpling', kcal: 230, p: 10, f: 12, c: 21, pack: 280, price: 1600, portion: 280, meal: 'd', al: ['gluten'], where: 'кафе, столовые' },
  { id: 'lagman', name: 'Лагман', cat: 'dish', img: 'Steaming bowl', kcal: 130, p: 6, f: 5, c: 15, pack: 450, price: 1800, portion: 450, meal: 'd', al: ['gluten'], where: 'кафе' },
  { id: 'borsch', name: 'Борщ', cat: 'dish', img: 'Pot of food', kcal: 55, p: 2.5, f: 2.5, c: 5.5, pack: 350, price: 1100, portion: 350, meal: 'd', where: 'столовые' },
  { id: 'shawarma', name: 'Шаурма с курицей', cat: 'dish', img: 'Burrito', kcal: 220, p: 11, f: 10, c: 21, pack: 350, price: 1700, portion: 350, meal: 'd', al: ['gluten'], where: 'кафе' },
  { id: 'samsa', name: 'Самса с мясом', cat: 'dish', img: 'Stuffed flatbread', kcal: 330, p: 11, f: 18, c: 31, pack: 150, price: 600, portion: 150, meal: 'd', al: ['gluten'], where: 'пекарни, кафе' },
  { id: 'chicken_rice', name: 'Курица с рисом (ланч-бокс)', cat: 'dish', img: 'Bento box', kcal: 150, p: 12, f: 3.5, c: 17, pack: 400, price: 1900, portion: 400, meal: 'd', where: 'кафе, доставка' },
  { id: 'salad_veg', name: 'Салат овощной с маслом', cat: 'dish', img: 'Green salad', kcal: 70, p: 1.2, f: 5, c: 4.5, pack: 200, price: 900, portion: 200, meal: 'd', where: 'столовые' },
  { id: 'omelette', name: 'Омлет из 3 яиц', cat: 'dish', img: 'Shallow pan of food', kcal: 155, p: 11, f: 12, c: 1.5, pack: 200, price: 900, portion: 200, meal: 'd', al: ['egg', 'milk'], where: 'дома, кафе' },
  { id: 'syrniki', name: 'Сырники', cat: 'dish', img: 'Pancakes', kcal: 220, p: 14, f: 9, c: 20, pack: 200, price: 1300, portion: 200, meal: 'd', al: ['milk', 'egg', 'gluten'], where: 'кафе' },
  { id: 'pizza', name: 'Пицца', cat: 'dish', img: 'Pizza', kcal: 260, p: 11, f: 10, c: 31, pack: 480, price: 2800, portion: 240, meal: 'd', al: ['gluten', 'milk'], where: 'кафе, доставка' },
];

window.FOOD_CATS = {
  all: 'Всё', meat: 'Мясо и птица', fish: 'Рыба', dairy: 'Молочные и яйца', grain: 'Крупы и хлеб',
  veg: 'Овощи', fruit: 'Фрукты', nuts: 'Орехи и масла', bars: 'Батончики', shakes: 'Коктейли и протеин',
  sport: 'Спортпит', dish: 'Готовые блюда',
};

window.ALLERGENS = {
  milk: 'Молоко / лактоза', gluten: 'Глютен', egg: 'Яйца', fish: 'Рыба и морепродукты', nuts: 'Орехи', peanut: 'Арахис',
};

window.foodImg = f => 'https://cdn.jsdelivr.net/gh/microsoft/fluentui-emoji@main/assets/' +
  encodeURIComponent(f.img) + '/3D/' + f.img.toLowerCase().replace(/ /g, '_') + '_3d.png';
