// Расчёт нормы калорий/БЖУ и меню на бюджет (с аллергиями, вкусами и несколькими днями).
(function () {
  const ACT = { low: 1.2, light: 1.375, mid: 1.55, high: 1.725 };

  function targets(p) {
    if (!p || !p.weight || !p.height || !p.age) return null;
    // Миффлин — Сан-Жеор
    const bmr = 10 * p.weight + 6.25 * p.height - 5 * p.age + (p.sex === 'f' ? -161 : 5);
    let kcal = bmr * (ACT[p.activity] || 1.375);
    if (p.goal === 'cut') kcal *= 0.85;
    else if (p.goal === 'mass') kcal *= 1.1;
    kcal = Math.round(kcal / 10) * 10;
    const protein = Math.round(p.weight * (p.goal === 'cut' ? 2.0 : p.goal === 'mass' ? 1.8 : 1.6));
    const fat = Math.round(p.weight * 0.9);
    const carbs = Math.max(0, Math.round((kcal - protein * 4 - fat * 9) / 4));
    return { bmr: Math.round(bmr), kcal, protein, fat, carbs };
  }

  const ppg = f => f.price / f.pack;           // цена за грамм
  const proteinPer100tg = f => f.p / ppg(f);    // г белка за 100 ₸

  // В меню не берём готовые блюда, порошки и масла
  const MENU_OK = f => f.kcal > 0 && f.cat !== 'dish' && f.meal !== 'x' && f.cat !== 'sport';

  // Подбор продуктов на один день.
  // opts: { exclude:Set<id>, like:Set<id>, prev:Map<id> — что было вчера, для разнообразия }
  function dayPlan(foods, t, budget, opts = {}) {
    const ex = opts.exclude || new Set(), like = opts.like || new Set(), prev = opts.prev || new Map();
    const pool = foods.filter(f => MENU_OK(f) && !ex.has(f.id));
    const count = {};
    let spent = 0, k = 0, P = 0, F = 0, C = 0;
    const add = f => {
      const g = f.portion;
      count[f.id] = (count[f.id] || 0) + 1;
      spent += ppg(f) * g; k += f.kcal * g / 100; P += f.p * g / 100; F += f.f * g / 100; C += f.c * g / 100;
    };
    const fits = (f, limit = budget) => spent + ppg(f) * f.portion <= limit && F + f.f * f.portion / 100 <= t.fat * 1.25;
    // любимое — выше, вчерашнее — ниже
    const bonus = f => (like.has(f.id) ? 1.8 : 1) * (prev.has(f.id) ? 0.55 : 1);

    // 1) белок: не больше 65% бюджета
    const proteinFoods = pool.filter(f => f.p * 4 / f.kcal >= 0.25)
      .sort((a, b) => proteinPer100tg(b) * bonus(b) - proteinPer100tg(a) * bonus(a));
    // не больше 3 разных белковых продуктов в день — так проще готовить
    const pTop = proteinFoods.slice(0, 3);
    for (let round = 0; round < 6 && P < t.protein * 0.95; round++) {
      let added = false;
      for (const f of pTop) {
        if (P >= t.protein * 0.95) break;
        if ((count[f.id] || 0) < 3 && fits(f, budget * 0.65)) { add(f); added = true; }
      }
      if (!added) break;
    }
    // 2) овощи: две самые выгодные (с учётом вкусов)
    const veg = pool.filter(f => f.cat === 'veg').sort((a, b) => ppg(a) / bonus(a) - ppg(b) / bonus(b));
    for (const f of veg.slice(0, 2)) if (fits(f) && k < t.kcal) add(f);
    // 3) калории: крупы, хлеб, орехи — самые дешёвые за 100 ккал
    const carbFoods = pool.filter(f => f.cat === 'grain' || f.cat === 'nuts')
      .sort((a, b) => ppg(a) / a.kcal / bonus(a) - ppg(b) / b.kcal / bonus(b));
    // 1–2 гарнира нормальными порциями, а не по ложке шести круп
    const grains = carbFoods.filter(f => f.cat === 'grain').slice(0, 2);
    const extras = carbFoods.filter(f => f.cat === 'nuts').slice(0, 1);
    for (let round = 0; round < 8 && k < t.kcal * 0.97; round++) {
      let added = false;
      for (const f of grains) {
        if (k >= t.kcal * 0.97) break;
        if ((count[f.id] || 0) < (f.meal === 'b' ? 3 : 4) && fits(f)) { add(f); added = true; }
      }
      if (!added) break;
    }
    for (const f of extras) if (k < t.kcal * 0.9 && fits(f)) add(f);
    // 4) фрукт, если остались деньги
    const fruit = pool.filter(f => f.cat === 'fruit').sort((a, b) => ppg(a) / bonus(a) - ppg(b) / bonus(b));
    for (const f of fruit.slice(0, 1)) if (fits(f)) add(f);

    const list = Object.entries(count).map(([id, n]) => {
      const f = foods.find(x => x.id === id), g = f.portion * n;
      return { f, grams: g, cost: Math.round(ppg(f) * g) };
    }).sort((a, b) => b.cost - a.cost);
    return { list, spent: Math.round(spent), kcal: Math.round(k), p: Math.round(P), f: Math.round(F), c: Math.round(C) };
  }

  // Раскладываем продукты дня по приёмам пищи
  const MEAL_NAMES = { 3: ['Завтрак', 'Обед', 'Ужин'], 4: ['Завтрак', 'Обед', 'Перекус', 'Ужин'], 5: ['Завтрак', 'Перекус', 'Обед', 'Перекус', 'Ужин'] };
  function splitMeals(list, n) {
    const names = MEAL_NAMES[n] || MEAL_NAMES[3];
    const meals = names.map(name => ({ name, items: [] }));
    const at = name => names.indexOf(name);
    const snacks = names.map((x, i) => (x === 'Перекус' ? i : -1)).filter(i => i >= 0);
    const mains = [at('Обед'), at('Ужин')];
    let si = 0;
    for (const it of list) {
      const m = it.f.meal;
      if (m === 'm' || m === 's' || m === 'v') {
        // одного продукта типа «основное/гарнир/овощи» — делим пополам; несколько — по очереди в обед и ужин
        const same = list.filter(x => x.f.meal === m);
        if (same.length === 1) {
          const half = Math.round(it.grams / 2 / 5) * 5;
          meals[mains[0]].items.push({ f: it.f, grams: it.grams - half });
          meals[mains[1]].items.push({ f: it.f, grams: half });
        } else {
          meals[mains[same.indexOf(it) % 2]].items.push({ f: it.f, grams: it.grams });
        }
      } else if (m === 'f') {
        meals[snacks.length ? snacks[si++ % snacks.length] : at('Завтрак')].items.push({ f: it.f, grams: it.grams });
      } else {
        meals[at('Завтрак')].items.push({ f: it.f, grams: it.grams });
      }
    }
    return meals.filter(x => x.items.length);
  }

  // Меню на несколько дней + общий список покупок
  function menuPlan(foods, t, budget, { days = 1, meals = 3, exclude = new Set(), like = new Set() } = {}) {
    const out = [];
    let prev = new Map();
    for (let d = 0; d < days; d++) {
      const r = dayPlan(foods, t, budget, { exclude, like, prev });
      r.meals = splitMeals(r.list, meals);
      out.push(r);
      prev = new Map(r.list.map(x => [x.f.id, 1]));
    }
    const shop = {};
    for (const r of out) for (const x of r.list) {
      shop[x.f.id] = shop[x.f.id] || { f: x.f, grams: 0 };
      shop[x.f.id].grams += x.grams;
    }
    const shopping = Object.values(shop).map(x => {
      const packs = Math.max(1, Math.ceil(x.grams / x.f.pack - 0.05));
      return { ...x, packs, cost: packs * x.f.price };
    }).sort((a, b) => b.cost - a.cost);
    return { days: out, shopping, total: shopping.reduce((a, x) => a + x.cost, 0) };
  }

  const budgetPlan = (foods, t, budget) => dayPlan(foods, t, budget);

  window.Nutrition = { targets, budgetPlan, dayPlan, menuPlan, ppg, proteinPer100tg };
})();
