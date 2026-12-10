// Каталог полезной еды. КБЖУ на 100 г (средние табличные значения).
// price — примерная цена в Актобе за упаковку pack (г), ₸. Цены ориентировочные, декабрь 2026.
// portion — обычная порция, г.
window.FOODS = [
  // Мясо, рыба, яйца
  { id: 'chicken', name: 'Куриное филе', cat: 'meat', kcal: 113, p: 23.6, f: 1.9, c: 0.4, pack: 1000, price: 2300, portion: 150, where: 'Magnum, Small, рынок' },
  { id: 'turkey', name: 'Филе индейки', cat: 'meat', kcal: 115, p: 24, f: 2, c: 0, pack: 1000, price: 3600, portion: 150, where: 'Magnum, Small' },
  { id: 'beef', name: 'Говядина (вырезка)', cat: 'meat', kcal: 158, p: 22.2, f: 7.1, c: 0, pack: 1000, price: 4800, portion: 150, where: 'рынок, Magnum' },
  { id: 'liver', name: 'Печень говяжья', cat: 'meat', kcal: 127, p: 17.9, f: 3.7, c: 5.3, pack: 1000, price: 2200, portion: 150, where: 'рынок' },
  { id: 'eggs', name: 'Яйца куриные (10 шт)', cat: 'meat', kcal: 157, p: 12.7, f: 11.5, c: 0.7, pack: 550, price: 800, portion: 110, where: 'любой магазин' },
  { id: 'pollock', name: 'Минтай (филе, замор.)', cat: 'meat', kcal: 72, p: 15.9, f: 0.9, c: 0, pack: 1000, price: 2600, portion: 200, where: 'Magnum' },
  { id: 'tuna', name: 'Тунец консервированный', cat: 'meat', kcal: 96, p: 21, f: 1, c: 0, pack: 185, price: 1100, portion: 185, where: 'Magnum, Small' },
  { id: 'mackerel', name: 'Скумбрия (с/м)', cat: 'meat', kcal: 191, p: 18, f: 13.2, c: 0, pack: 1000, price: 2400, portion: 150, where: 'Magnum, рынок' },
  // Молочное
  { id: 'cottage5', name: 'Творог 5%', cat: 'dairy', kcal: 121, p: 17.2, f: 5, c: 1.8, pack: 400, price: 1100, portion: 200, where: 'Magnum, Small' },
  { id: 'cottage0', name: 'Творог обезжиренный', cat: 'dairy', kcal: 85, p: 18, f: 0.6, c: 1.8, pack: 400, price: 1050, portion: 200, where: 'Magnum' },
  { id: 'kefir', name: 'Кефир 1%', cat: 'dairy', kcal: 40, p: 3, f: 1, c: 4, pack: 900, price: 600, portion: 250, where: 'любой магазин' },
  { id: 'milk', name: 'Молоко 2,5%', cat: 'dairy', kcal: 52, p: 2.8, f: 2.5, c: 4.7, pack: 900, price: 550, portion: 250, where: 'любой магазин' },
  { id: 'greek', name: 'Греческий йогурт 2%', cat: 'dairy', kcal: 66, p: 8, f: 2, c: 4, pack: 400, price: 1200, portion: 150, where: 'Magnum' },
  { id: 'cheese', name: 'Сыр твёрдый', cat: 'dairy', kcal: 350, p: 25, f: 27, c: 0, pack: 300, price: 1900, portion: 30, where: 'любой магазин' },
  { id: 'kurt', name: 'Курт', cat: 'dairy', kcal: 300, p: 30, f: 12, c: 15, pack: 200, price: 1000, portion: 30, where: 'рынок' },
  // Крупы и гарниры
  { id: 'buckwheat', name: 'Гречка', cat: 'grain', kcal: 313, p: 12.6, f: 3.3, c: 62.1, pack: 900, price: 650, portion: 70, where: 'любой магазин' },
  { id: 'rice', name: 'Рис', cat: 'grain', kcal: 344, p: 6.7, f: 0.7, c: 78.9, pack: 900, price: 700, portion: 70, where: 'любой магазин' },
  { id: 'oats', name: 'Овсяные хлопья', cat: 'grain', kcal: 352, p: 12.3, f: 6.2, c: 61.8, pack: 800, price: 550, portion: 60, where: 'любой магазин' },
  { id: 'pasta', name: 'Макароны (твёрдые сорта)', cat: 'grain', kcal: 344, p: 12, f: 1.5, c: 70, pack: 450, price: 450, portion: 80, where: 'любой магазин' },
  { id: 'lentils', name: 'Чечевица красная', cat: 'grain', kcal: 314, p: 24, f: 1.5, c: 49, pack: 800, price: 750, portion: 60, where: 'Magnum, рынок' },
  { id: 'beans', name: 'Фасоль консерв.', cat: 'grain', kcal: 99, p: 6.7, f: 0.3, c: 17.4, pack: 400, price: 500, portion: 200, where: 'любой магазин' },
  { id: 'bread', name: 'Хлеб цельнозерновой', cat: 'grain', kcal: 230, p: 9, f: 3, c: 42, pack: 400, price: 450, portion: 60, where: 'любой магазин' },
  { id: 'potato', name: 'Картофель', cat: 'grain', kcal: 77, p: 2, f: 0.4, c: 16.3, pack: 1000, price: 250, portion: 250, where: 'рынок' },
  // Овощи и фрукты
  { id: 'banana', name: 'Бананы', cat: 'veg', kcal: 96, p: 1.5, f: 0.2, c: 21.8, pack: 1000, price: 900, portion: 120, where: 'любой магазин' },
  { id: 'apple', name: 'Яблоки', cat: 'veg', kcal: 52, p: 0.3, f: 0.2, c: 13.8, pack: 1000, price: 700, portion: 180, where: 'рынок' },
  { id: 'cabbage', name: 'Капуста белокочанная', cat: 'veg', kcal: 27, p: 1.8, f: 0.1, c: 4.7, pack: 1000, price: 200, portion: 200, where: 'рынок' },
  { id: 'carrot', name: 'Морковь', cat: 'veg', kcal: 35, p: 1.3, f: 0.1, c: 6.9, pack: 1000, price: 200, portion: 100, where: 'рынок' },
  { id: 'cucumber', name: 'Огурцы', cat: 'veg', kcal: 15, p: 0.8, f: 0.1, c: 2.8, pack: 1000, price: 900, portion: 150, where: 'рынок' },
  { id: 'frozen_veg', name: 'Овощная смесь (замор.)', cat: 'veg', kcal: 45, p: 2.5, f: 0.3, c: 7, pack: 400, price: 700, portion: 200, where: 'Magnum' },
  // Орехи, масла
  { id: 'peanut_butter', name: 'Арахисовая паста', cat: 'fat', kcal: 588, p: 25, f: 50, c: 20, pack: 340, price: 1600, portion: 20, where: 'Magnum, спортпит' },
  { id: 'peanuts', name: 'Арахис жареный', cat: 'fat', kcal: 567, p: 26, f: 49, c: 16, pack: 200, price: 600, portion: 30, where: 'любой магазин' },
  { id: 'sunflower_oil', name: 'Масло подсолнечное', cat: 'fat', kcal: 899, p: 0, f: 99.9, c: 0, pack: 900, price: 900, portion: 10, where: 'любой магазин' },
  // Спортпит
  { id: 'whey', name: 'Сывороточный протеин', cat: 'sport', kcal: 380, p: 75, f: 5, c: 8, pack: 900, price: 15000, portion: 30, where: 'магазины спортпита, Kaspi' },
  { id: 'gainer', name: 'Гейнер', cat: 'sport', kcal: 380, p: 20, f: 3, c: 68, pack: 3000, price: 18000, portion: 100, where: 'магазины спортпита, Kaspi' },
  { id: 'protein_bar', name: 'Протеиновый батончик', cat: 'sport', kcal: 350, p: 30, f: 11, c: 30, pack: 60, price: 900, portion: 60, where: 'спортпит, Magnum' },
  { id: 'casein', name: 'Казеин', cat: 'sport', kcal: 360, p: 78, f: 2, c: 6, pack: 900, price: 17000, portion: 30, where: 'магазины спортпита' },
  { id: 'creatine', name: 'Креатин моногидрат', cat: 'sport', kcal: 0, p: 0, f: 0, c: 0, pack: 300, price: 9000, portion: 5, where: 'магазины спортпита, Kaspi' },
  { id: 'protein_pudding', name: 'Протеиновый пудинг', cat: 'sport', kcal: 75, p: 10, f: 1.5, c: 5, pack: 200, price: 750, portion: 200, where: 'Magnum' },
];

window.FOOD_CATS = {
  all: 'Всё', meat: 'Мясо и рыба', dairy: 'Молочное', grain: 'Крупы', veg: 'Овощи и фрукты', fat: 'Орехи и масла', sport: 'Спортпит',
};
