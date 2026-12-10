// База упражнений и генератор плана под оборудование зала.
// req — варианты оборудования: упражнение доступно, если в зале есть ВСЁ из хотя бы одного варианта.
(function () {
  const EX = {
    // грудь
    bench_bb:      { n: 'Жим штанги лёжа', m: 'Грудь', req: [['barbell', 'bench'], ['barbell', 'squat_rack']] },
    bench_smith:   { n: 'Жим лёжа в Смите', m: 'Грудь', req: [['smith', 'bench'], ['smith']] },
    bench_db:      { n: 'Жим гантелей лёжа', m: 'Грудь', req: [['dumbbells', 'bench'], ['dumbbells', 'incline_bench']] },
    incline_db:    { n: 'Жим гантелей на наклонной', m: 'Грудь (верх)', req: [['dumbbells', 'incline_bench']] },
    incline_bb:    { n: 'Жим штанги на наклонной', m: 'Грудь (верх)', req: [['barbell', 'incline_bench'], ['smith', 'incline_bench']] },
    chest_lever:   { n: 'Жим в рычажном тренажёре', m: 'Грудь', req: [['plate_loaded'], ['chest_press']] },
    chest_machine: { n: 'Жим от груди в тренажёре', m: 'Грудь', req: [['chest_press'], ['machines']] },
    fly_cable:     { n: 'Сведение рук в кроссовере', m: 'Грудь', req: [['cable_crossover'], ['functional_rig']] },
    fly_db:        { n: 'Разводка гантелей лёжа', m: 'Грудь', req: [['dumbbells', 'bench']] },
    pec_deck:      { n: 'Бабочка', m: 'Грудь', req: [['pec_deck']] },
    dips:          { n: 'Отжимания на брусьях', m: 'Грудь, трицепс', req: [['dip']] },
    pushups:       { n: 'Отжимания от пола', m: 'Грудь', req: [[]] },
    // спина
    pullups:       { n: 'Подтягивания', m: 'Спина', req: [['pullup_bar'], ['functional_rig']] },
    lat_pulldown:  { n: 'Тяга верхнего блока', m: 'Спина', req: [['lat_pulldown'], ['cable_crossover'], ['functional_rig']] },
    row_bb:        { n: 'Тяга штанги в наклоне', m: 'Спина', req: [['barbell']] },
    row_tbar:      { n: 'Тяга Т-грифа', m: 'Спина', req: [['tbar_row'], ['barbell']] },
    row_db:        { n: 'Тяга гантели одной рукой', m: 'Спина', req: [['dumbbells', 'bench'], ['dumbbells']] },
    row_cable:     { n: 'Тяга нижнего блока', m: 'Спина', req: [['seated_row'], ['cable_crossover']] },
    row_lever:     { n: 'Тяга в рычажном тренажёре', m: 'Спина', req: [['plate_loaded']] },
    row_machine:   { n: 'Тяга в грузоблочном тренажёре', m: 'Спина', req: [['machines']] },
    deadlift:      { n: 'Становая тяга', m: 'Спина, ноги', req: [['barbell']] },
    hyperext:      { n: 'Гиперэкстензия', m: 'Поясница', req: [['hyperext']] },
    superman:      { n: 'Супермен на полу', m: 'Поясница', req: [[]] },
    // ноги
    squat_bb:      { n: 'Присед со штангой', m: 'Ноги', req: [['barbell', 'squat_rack']] },
    squat_smith:   { n: 'Присед в Смите', m: 'Ноги', req: [['smith']] },
    leg_press:     { n: 'Жим ногами', m: 'Ноги', req: [['leg_press']] },
    hack_lever:    { n: 'Присед в рычажном тренажёре', m: 'Ноги', req: [['plate_loaded']] },
    goblet:        { n: 'Гоблет-присед', m: 'Ноги', req: [['dumbbells'], ['kettlebell']] },
    lunges_db:     { n: 'Выпады с гантелями', m: 'Ноги, ягодицы', req: [['dumbbells']] },
    bulgarian:     { n: 'Болгарские сплит-приседания', m: 'Ноги, ягодицы', req: [['dumbbells', 'bench']] },
    rdl_bb:        { n: 'Румынская тяга со штангой', m: 'Задняя поверхность бедра', req: [['barbell']] },
    rdl_db:        { n: 'Румынская тяга с гантелями', m: 'Задняя поверхность бедра', req: [['dumbbells']] },
    kb_swing:      { n: 'Махи гирей', m: 'Ягодицы, бёдра', req: [['kettlebell']] },
    leg_ext:       { n: 'Разгибание ног в тренажёре', m: 'Квадрицепс', req: [['leg_ext'], ['machines']] },
    leg_curl:      { n: 'Сгибание ног в тренажёре', m: 'Бицепс бедра', req: [['leg_curl'], ['machines']] },
    calf_smith:    { n: 'Подъём на носки в Смите', m: 'Икры', req: [['smith']] },
    calf_press:    { n: 'Подъём на носки в жиме ногами', m: 'Икры', req: [['leg_press']] },
    calf_db:       { n: 'Подъём на носки с гантелями', m: 'Икры', req: [['dumbbells']] },
    bw_squat:      { n: 'Приседания без веса', m: 'Ноги', req: [[]] },
    // плечи
    ohp_bb:        { n: 'Жим штанги стоя', m: 'Плечи', req: [['barbell']] },
    ohp_db:        { n: 'Жим гантелей сидя', m: 'Плечи', req: [['dumbbells', 'incline_bench'], ['dumbbells', 'bench']] },
    ohp_smith:     { n: 'Жим сидя в Смите', m: 'Плечи', req: [['smith', 'bench'], ['smith', 'incline_bench']] },
    ohp_machine:   { n: 'Жим вверх в тренажёре', m: 'Плечи', req: [['shoulder_press'], ['plate_loaded'], ['machines']] },
    lateral_db:    { n: 'Махи гантелями в стороны', m: 'Плечи (средняя дельта)', req: [['dumbbells']] },
    lateral_cable: { n: 'Махи в сторону на блоке', m: 'Плечи (средняя дельта)', req: [['cable_crossover']] },
    face_pull:     { n: 'Тяга каната к лицу', m: 'Задняя дельта', req: [['cable_crossover'], ['functional_rig']] },
    rear_db:       { n: 'Разведения в наклоне', m: 'Задняя дельта', req: [['dumbbells']] },
    pike_push:     { n: 'Отжимания уголком', m: 'Плечи', req: [[]] },
    // руки
    curl_bb:       { n: 'Подъём штанги на бицепс', m: 'Бицепс', req: [['ez_bar'], ['barbell']] },
    curl_preacher: { n: 'Сгибания на скамье Скотта', m: 'Бицепс', req: [['preacher', 'ez_bar'], ['preacher', 'barbell'], ['preacher', 'dumbbells']] },
    curl_db:       { n: 'Сгибания с гантелями', m: 'Бицепс', req: [['dumbbells']] },
    hammer:        { n: 'Молотки', m: 'Бицепс, предплечья', req: [['dumbbells']] },
    curl_cable:    { n: 'Сгибания на нижнем блоке', m: 'Бицепс', req: [['cable_crossover'], ['seated_row']] },
    pushdown:      { n: 'Разгибания на верхнем блоке', m: 'Трицепс', req: [['cable_crossover'], ['lat_pulldown'], ['functional_rig']] },
    french:        { n: 'Французский жим', m: 'Трицепс', req: [['ez_bar', 'bench'], ['barbell', 'bench'], ['dumbbells', 'bench']] },
    oh_ext_db:     { n: 'Разгибание гантели из-за головы', m: 'Трицепс', req: [['dumbbells']] },
    close_bench:   { n: 'Жим узким хватом', m: 'Трицепс', req: [['barbell', 'bench'], ['smith', 'bench']] },
    bench_dips:    { n: 'Обратные отжимания от скамьи', m: 'Трицепс', req: [['bench'], []] },
    // пресс
    hanging_raise: { n: 'Подъём ног в висе', m: 'Пресс', req: [['pullup_bar'], ['functional_rig']] },
    crunch:        { n: 'Скручивания', m: 'Пресс', req: [[]] },
    plank:         { n: 'Планка', m: 'Кор', req: [[]] },
    bag:           { n: 'Работа на груше, 3×2 мин', m: 'Выносливость', req: [['boxing_bag']] },
  };

  // Слоты: порядок — от лучшего к запасному
  const SLOT = {
    legs:      ['squat_bb', 'squat_smith', 'leg_press', 'hack_lever', 'goblet', 'bw_squat'],
    legs2:     ['leg_press', 'hack_lever', 'bulgarian', 'lunges_db', 'squat_smith', 'goblet', 'bw_squat'],
    hinge:     ['rdl_bb', 'deadlift', 'rdl_db', 'kb_swing', 'hyperext', 'superman'],
    quad_iso:  ['leg_ext', 'lunges_db', 'bulgarian', 'goblet', 'bw_squat'],
    ham_iso:   ['leg_curl', 'rdl_db', 'kb_swing', 'hyperext', 'superman'],
    calves:    ['calf_smith', 'calf_press', 'calf_db'],
    chest:     ['bench_bb', 'bench_smith', 'bench_db', 'chest_lever', 'chest_machine', 'pushups'],
    chest2:    ['incline_db', 'incline_bb', 'chest_lever', 'chest_machine', 'dips', 'bench_db', 'pushups'],
    chest_iso: ['fly_cable', 'pec_deck', 'fly_db', 'dips', 'pushups'],
    back:      ['pullups', 'lat_pulldown', 'row_machine', 'row_db', 'row_bb'],
    back2:     ['row_bb', 'row_tbar', 'row_cable', 'row_lever', 'row_db', 'row_machine', 'superman'],
    shoulders: ['ohp_bb', 'ohp_db', 'ohp_smith', 'ohp_machine', 'pike_push'],
    lateral:   ['lateral_db', 'lateral_cable'],
    rear:      ['face_pull', 'rear_db'],
    biceps:    ['curl_bb', 'curl_preacher', 'curl_db', 'curl_cable', 'hammer'],
    biceps2:   ['hammer', 'curl_db', 'curl_cable'],
    triceps:   ['pushdown', 'close_bench', 'french', 'dips', 'oh_ext_db', 'bench_dips'],
    core:      ['hanging_raise', 'plank', 'crunch'],
    finisher:  ['bag', 'plank'],
  };

  const TEMPLATES = {
    full_a:  { t: 'Всё тело А', s: ['legs', 'chest', 'back', 'shoulders', 'biceps', 'core'] },
    full_b:  { t: 'Всё тело Б', s: ['hinge', 'chest2', 'back2', 'lateral', 'triceps', 'core'] },
    full_c:  { t: 'Всё тело В', s: ['legs2', 'chest', 'back', 'rear', 'biceps2', 'core'] },
    upper_a: { t: 'Верх тела А', s: ['chest', 'back', 'shoulders', 'back2', 'biceps', 'triceps'] },
    upper_b: { t: 'Верх тела Б', s: ['chest2', 'back2', 'chest_iso', 'back', 'lateral', 'rear'] },
    lower_a: { t: 'Низ тела А', s: ['legs', 'hinge', 'quad_iso', 'ham_iso', 'calves', 'core'] },
    lower_b: { t: 'Низ тела Б', s: ['legs2', 'hinge', 'ham_iso', 'quad_iso', 'calves', 'core'] },
    push:    { t: 'Жим: грудь, плечи, трицепс', s: ['chest', 'chest2', 'shoulders', 'lateral', 'chest_iso', 'triceps'] },
    pull:    { t: 'Тяга: спина, бицепс', s: ['back', 'back2', 'hinge', 'rear', 'biceps', 'biceps2'] },
    legs:    { t: 'Ноги и пресс', s: ['legs', 'legs2', 'ham_iso', 'quad_iso', 'calves', 'core'] },
    // классический сплит («бро-сплит»)
    chest_tri: { t: 'Грудь и трицепс', s: ['chest', 'chest2', 'chest_iso', 'triceps', 'triceps', 'core'] },
    back_bi:   { t: 'Спина и бицепс', s: ['back', 'back2', 'hinge', 'biceps', 'biceps2', 'rear'] },
    legs_sh:   { t: 'Ноги и плечи', s: ['legs', 'hinge', 'legs2', 'shoulders', 'lateral', 'calves'] },
    shoulders_arms: { t: 'Плечи и руки', s: ['shoulders', 'lateral', 'rear', 'biceps', 'triceps', 'biceps2'] },
    chest_d:   { t: 'Грудь', s: ['chest', 'chest2', 'chest_iso', 'chest', 'core'] },
    back_d:    { t: 'Спина', s: ['back', 'back2', 'hinge', 'back2', 'rear', 'core'] },
    shoulders_d: { t: 'Плечи', s: ['shoulders', 'lateral', 'rear', 'shoulders', 'lateral', 'core'] },
    arms_d:    { t: 'Руки', s: ['biceps', 'triceps', 'biceps2', 'triceps', 'biceps', 'core'] },
  };

  // auto — подбор по числу дней; остальные — программы, которые можно выбрать
  const PROGRAMS = {
    auto: { name: 'Подобрать автоматически', d: {
      2: ['full_a', 'full_b'], 3: ['full_a', 'full_b', 'full_c'], 4: ['upper_a', 'lower_a', 'upper_b', 'lower_b'],
      5: ['push', 'pull', 'legs', 'upper_a', 'lower_b'], 6: ['push', 'pull', 'legs', 'push', 'pull', 'legs'] } },
    full: { name: 'Фулбоди (всё тело)', d: {
      2: ['full_a', 'full_b'], 3: ['full_a', 'full_b', 'full_c'], 4: ['full_a', 'full_b', 'full_c', 'full_a'],
      5: ['full_a', 'full_b', 'full_c', 'full_a', 'full_b'], 6: ['full_a', 'full_b', 'full_c', 'full_a', 'full_b', 'full_c'] } },
    ul: { name: 'Верх / низ', d: {
      2: ['upper_a', 'lower_a'], 3: ['upper_a', 'lower_a', 'upper_b'], 4: ['upper_a', 'lower_a', 'upper_b', 'lower_b'],
      5: ['upper_a', 'lower_a', 'upper_b', 'lower_b', 'full_a'], 6: ['upper_a', 'lower_a', 'upper_b', 'lower_b', 'upper_a', 'lower_b'] } },
    ppl: { name: 'Пуш / пул / ноги', d: {
      2: ['full_a', 'full_b'], 3: ['push', 'pull', 'legs'], 4: ['push', 'pull', 'legs', 'upper_a'],
      5: ['push', 'pull', 'legs', 'upper_a', 'lower_b'], 6: ['push', 'pull', 'legs', 'push', 'pull', 'legs'] } },
    split: { name: 'Сплит по группам мышц', d: {
      2: ['upper_a', 'lower_a'], 3: ['chest_tri', 'back_bi', 'legs_sh'], 4: ['chest_tri', 'back_bi', 'legs', 'shoulders_arms'],
      5: ['chest_d', 'back_d', 'legs', 'shoulders_d', 'arms_d'], 6: ['chest_d', 'back_d', 'legs', 'shoulders_d', 'arms_d', 'lower_b'] } },
  };
  const SPLITS = PROGRAMS.auto.d;

  // Если тренажёры зала неизвестны — считаем, что там типичный набор качалки
  const TYPICAL = ['dumbbells', 'barbell', 'bench', 'incline_bench', 'squat_rack', 'smith', 'lat_pulldown', 'seated_row',
    'cable_crossover', 'leg_press', 'leg_ext', 'leg_curl', 'pullup_bar', 'dip', 'machines', 'treadmill', 'bike'];

  const GOALS = {
    mass:   { name: 'Набор массы', sets: 4, reps: '8–12', rest: '90 с', cardio: 0 },
    strength: { name: 'Сила', sets: 5, reps: '4–6', rest: '2–3 мин', cardio: 0 },
    cut:    { name: 'Похудение', sets: 3, reps: '12–15', rest: '45–60 с', cardio: 20 },
    tone:   { name: 'Тонус и здоровье', sets: 3, reps: '10–15', rest: '60 с', cardio: 10 },
  };

  function available(exId, eq) {
    return EX[exId].req.some(alt => alt.every(x => eq.has(x)));
  }

  const CARDIO_ORDER = [['treadmill', 'Беговая дорожка'], ['elliptical', 'Эллипсоид'], ['bike', 'Велотренажёр'], ['spin', 'Сайкл'], ['rower', 'Гребной тренажёр'], ['airbike', 'Эйр-байк']];

  function buildPlan({ eqList, goal = 'mass', days = 3, level = 'beginner', program = 'auto' }) {
    const eq = new Set(eqList);
    const g = GOALS[goal] || GOALS.mass;
    const split = (PROGRAMS[program] || PROGRAMS.auto).d[days] || SPLITS[3];
    let sets = g.sets;
    if (level === 'beginner') sets = Math.max(2, sets - 1);
    const perDay = level === 'beginner' ? 5 : 6;
    const cardio = CARDIO_ORDER.find(([k]) => eq.has(k));

    return split.map((tk, i) => {
      const tpl = TEMPLATES[tk];
      const used = new Set();
      const items = [];
      for (const slot of tpl.s) {
        if (items.length >= perDay) break;
        const options = SLOT[slot];
        const pick = options.find(id => !used.has(id) && available(id, eq));
        if (!pick) continue;
        used.add(pick);
        const best = options[0];
        const isCore = slot === 'core' || slot === 'finisher';
        items.push({
          id: pick, name: EX[pick].n, muscle: EX[pick].m,
          sets: isCore ? 3 : sets,
          reps: isCore ? (pick === 'plank' ? '30–60 с' : '12–20') : g.reps,
          rest: g.rest,
          swapped: pick !== best && !available(best, eq) ? EX[best].n : null,
          equip: EX[pick].req.find(alt => alt.every(x => eq.has(x))) || [],
        });
      }
      const extra = [];
      if (g.cardio && cardio) extra.push(`${cardio[1]}: ${g.cardio} мин в конце`);
      else if (g.cardio) extra.push(`Кардио ${g.cardio} мин: быстрая ходьба или скакалка`);
      return { day: i + 1, title: tpl.t, items, extra };
    });
  }

  window.Workout = { EX, GOALS, PROGRAMS, TYPICAL, buildPlan, available };
})();
