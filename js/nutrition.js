// Расчёт нормы калорий/БЖУ и план питания на бюджет.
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

  // цена за грамм
  const ppg = f => f.price / f.pack;
  const proteinPer100tg = f => (f.p * 100) / (ppg(f) * 100) * 1; // г белка за 100 ₸

  // Подбор порций под бюджет на день: 1) белок, 2) овощи/фрукты, 3) добор калорий.
  function budgetPlan(foods, t, budget) {
    const count = {};
    let spent = 0, k = 0, P = 0, F = 0, C = 0;
    const list = [];
    const usable = f => f.kcal > 0 && f.id !== 'gainer' && f.id !== 'protein_bar' && f.id !== 'protein_pudding' && f.id !== 'casein';
    const add = f => {
      const g = f.portion;
      count[f.id] = (count[f.id] || 0) + 1;
      spent += ppg(f) * g; k += f.kcal * g / 100; P += f.p * g / 100; F += f.f * g / 100; C += f.c * g / 100;
    };
    const fits = (f, limit = budget) => spent + ppg(f) * f.portion <= limit && F + f.f * f.portion / 100 <= t.fat * 1.2;

    // 1) белок: самые выгодные белковые продукты, сначала по одной порции (разнообразие), потом ещё.
    // На белок тратим не больше 65% бюджета, чтобы осталось на калории.
    const proteinFoods = foods.filter(f => usable(f) && f.p * 4 / f.kcal >= 0.25)
      .sort((a, b) => proteinPer100tg(b) - proteinPer100tg(a));
    const pLimit = budget * 0.65;
    for (const cap of [1, 2, 3]) {
      for (const f of proteinFoods) {
        if (P >= t.protein * 0.95) break;
        if ((count[f.id] || 0) < cap && fits(f, pLimit)) add(f);
      }
    }
    // 2) овощи (дешёвые)
    for (const id of ['cabbage', 'carrot']) {
      const f = foods.find(x => x.id === id);
      if (f && fits(f) && k < t.kcal) add(f);
    }
    // 3) калории: крупы и хлеб, самые дешёвые за 100 ккал
    const carbFoods = foods.filter(f => usable(f) && (f.cat === 'grain' || f.id === 'peanuts'))
      .sort((a, b) => ppg(a) / a.kcal - ppg(b) / b.kcal);
    for (const cap of [1, 2, 3]) {
      for (const f of carbFoods) {
        if (k >= t.kcal * 0.97) break;
        if ((count[f.id] || 0) < cap && fits(f)) add(f);
      }
    }
    // 4) фрукты, если остались деньги
    for (const id of ['banana', 'apple']) {
      const f = foods.find(x => x.id === id);
      if (f && fits(f)) add(f);
    }
    for (const id in count) {
      const f = foods.find(x => x.id === id);
      const g = f.portion * count[id];
      list.push({ f, grams: g, cost: Math.round(ppg(f) * g) });
    }
    list.sort((a, b) => b.cost - a.cost);
    return { list, spent: Math.round(spent), kcal: Math.round(k), p: Math.round(P), f: Math.round(F), c: Math.round(C) };
  }

  window.Nutrition = { targets, budgetPlan, ppg, proteinPer100tg };
})();
