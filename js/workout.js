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
    cable_crunch:  { n: 'Скручивания на блоке', m: 'Пресс', req: [['cable_crossover'], ['lat_pulldown']] },
    leg_raise:     { n: 'Подъём ног лёжа', m: 'Пресс (низ)', req: [[]] },
    // ягодицы
    hip_thrust:    { n: 'Ягодичный мост со штангой', m: 'Ягодицы', req: [['barbell', 'bench'], ['smith', 'bench'], ['plate_loaded']] },
    kickback:      { n: 'Отведение ноги назад на блоке', m: 'Ягодицы', req: [['cable_crossover']] },
    abductor:      { n: 'Разведение ног в тренажёре', m: 'Ягодицы (средняя)', req: [['abductor'], ['machines']] },
    step_up:       { n: 'Зашагивания на скамью с гантелями', m: 'Ноги, ягодицы', req: [['dumbbells', 'bench']] },
    glute_bridge:  { n: 'Ягодичный мостик на полу', m: 'Ягодицы', req: [[]] },
    rear_machine:  { n: 'Обратная бабочка', m: 'Задняя дельта', req: [['pec_deck']] },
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
    rear:      ['face_pull', 'rear_machine', 'rear_db'],
    glutes:    ['hip_thrust', 'kickback', 'abductor', 'step_up', 'glute_bridge'],
    core2:     ['cable_crunch', 'leg_raise', 'crunch', 'plank'],
    biceps:    ['curl_bb', 'curl_preacher', 'curl_db', 'curl_cable', 'hammer'],
    biceps2:   ['hammer', 'curl_db', 'curl_cable'],
    triceps:   ['pushdown', 'close_bench', 'french', 'dips', 'oh_ext_db', 'bench_dips'],
    core:      ['hanging_raise', 'plank', 'crunch'],
    finisher:  ['bag', 'plank'],
  };

  // Шаблоны дня: слоты по важности. Сколько из них взять — зависит от длительности тренировки.
  const TEMPLATES = {
    full_a:  { t: 'Всё тело А', s: ['legs', 'chest', 'back', 'shoulders', 'hinge', 'biceps', 'triceps', 'lateral', 'core'] },
    full_b:  { t: 'Всё тело Б', s: ['hinge', 'chest2', 'back2', 'lateral', 'legs2', 'triceps', 'rear', 'biceps2', 'core2'] },
    full_c:  { t: 'Всё тело В', s: ['legs2', 'chest', 'back', 'rear', 'glutes', 'biceps2', 'triceps', 'lateral', 'core'] },
    upper_a: { t: 'Верх тела А', s: ['chest', 'back', 'shoulders', 'back2', 'chest_iso', 'biceps', 'triceps', 'lateral', 'rear'] },
    upper_b: { t: 'Верх тела Б', s: ['chest2', 'back2', 'chest_iso', 'back', 'lateral', 'rear', 'biceps2', 'triceps', 'core2'] },
    lower_a: { t: 'Низ тела А', s: ['legs', 'hinge', 'quad_iso', 'ham_iso', 'glutes', 'calves', 'core', 'core2'] },
    lower_b: { t: 'Низ тела Б', s: ['legs2', 'hinge', 'glutes', 'ham_iso', 'quad_iso', 'calves', 'core2', 'core'] },
    push:    { t: 'Жим: грудь, плечи, трицепс', s: ['chest', 'shoulders', 'chest2', 'lateral', 'chest_iso', 'triceps', 'triceps', 'core'] },
    pull:    { t: 'Тяга: спина, бицепс', s: ['back', 'back2', 'hinge', 'rear', 'biceps', 'biceps2', 'back2', 'core2'] },
    legs:    { t: 'Ноги и пресс', s: ['legs', 'legs2', 'ham_iso', 'quad_iso', 'glutes', 'calves', 'core', 'core2'] },
    // классический сплит («бро-сплит»)
    chest_tri: { t: 'Грудь и трицепс', s: ['chest', 'chest2', 'chest_iso', 'triceps', 'triceps', 'chest2', 'core', 'triceps'] },
    back_bi:   { t: 'Спина и бицепс', s: ['back', 'back2', 'hinge', 'biceps', 'biceps2', 'rear', 'back2', 'biceps'] },
    legs_sh:   { t: 'Ноги и плечи', s: ['legs', 'hinge', 'legs2', 'shoulders', 'lateral', 'glutes', 'calves', 'rear'] },
    shoulders_arms: { t: 'Плечи и руки', s: ['shoulders', 'lateral', 'rear', 'biceps', 'triceps', 'biceps2', 'triceps', 'lateral'] },
    chest_d:   { t: 'Грудь', s: ['chest', 'chest2', 'chest_iso', 'chest', 'chest_iso', 'chest2', 'core', 'core2'] },
    back_d:    { t: 'Спина', s: ['back', 'back2', 'hinge', 'back2', 'back', 'rear', 'back2', 'core2'] },
    shoulders_d: { t: 'Плечи', s: ['shoulders', 'lateral', 'rear', 'shoulders', 'lateral', 'rear', 'core', 'core2'] },
    arms_d:    { t: 'Руки', s: ['biceps', 'triceps', 'biceps2', 'triceps', 'biceps', 'triceps', 'core2', 'core'] },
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

  // ---------- пожелания клиента (свободный текст) ----------
  const MUS = [
    ['glutes', /ягодиц|ягодичн|попу|попа|попе/, 'ягодицы'],
    ['legs', /ног|бедр|квадри|икр/, 'ноги'],
    ['chest', /груд/, 'грудь'],
    ['back', /спин|широчайш/, 'спина'],
    ['arms', /рук|бицепс|трицепс/, 'руки'],
    ['shoulders', /плеч|дельт/, 'плечи'],
    ['core', /пресс|живот|кубик|талии|талия/, 'пресс'],
  ];
  const AVOID = {
    knee: ['squat_bb', 'squat_smith', 'hack_lever', 'lunges_db', 'bulgarian', 'leg_ext', 'goblet', 'step_up', 'bw_squat'],
    back: ['deadlift', 'rdl_bb', 'row_bb', 'row_tbar', 'squat_bb', 'ohp_bb', 'kb_swing', 'hyperext', 'superman', 'hanging_raise'],
    shoulder: ['ohp_bb', 'ohp_db', 'ohp_smith', 'ohp_machine', 'pike_push', 'dips', 'bench_bb', 'incline_bb', 'lateral_db', 'lateral_cable'],
  };
  const NO_EX = [
    [/станов/, ['deadlift'], 'становая тяга'], [/присед/, ['squat_bb', 'squat_smith', 'goblet', 'bw_squat', 'hack_lever'], 'приседания'],
    [/выпад/, ['lunges_db', 'bulgarian'], 'выпады'], [/подтяг|турник/, ['pullups'], 'подтягивания'], [/брус/, ['dips'], 'брусья'],
    [/отжим/, ['pushups', 'dips', 'bench_dips', 'pike_push'], 'отжимания'], [/груш|бокс/, ['bag'], 'груша'],
  ];
  const NO_EQ = [[/штанг/, 'barbell', 'штанга'], [/гантел/, 'dumbbells', 'гантели'], [/смит/, 'smith', 'Смит'], [/гир/, 'kettlebell', 'гири']];
  function parseWish(text) {
    const w = { focus: [], avoid: new Set(), noEq: [], noCardio: false, dur: 0, got: [] };
    const t = String(text || '').toLowerCase().replace(/ё/g, 'е');
    if (!t.trim()) return w;
    for (const cl of t.split(/[,.;!\n]|\sи\s|\sа\s|\sно\s/)) {
      if (!cl.trim()) continue;
      const pain = /болит|болят|болью|боли(\s|$)|боль(\s|$)|болезн|травм|грыж|протруз|операц|беречь|берег/.test(cl);
      const no = /(^|\s)без(\s|$)|не хочу|не люблю|не делаю|не могу|не надо|убери|нельзя/.test(cl);
      if (pain || (no && /колен|поясниц|спин|плеч/.test(cl) && !NO_EX.some(([re]) => re.test(cl)))) {
        if (/колен/.test(cl)) { AVOID.knee.forEach(x => w.avoid.add(x)); w.got.push('бережём колени'); }
        if (/спин|поясниц|грыж|протруз/.test(cl)) { AVOID.back.forEach(x => w.avoid.add(x)); w.got.push('бережём спину'); }
        if (/плеч/.test(cl)) { AVOID.shoulder.forEach(x => w.avoid.add(x)); w.got.push('бережём плечи'); }
        continue;
      }
      if (no) {
        for (const [re, ids, n] of NO_EX) if (re.test(cl)) { ids.forEach(x => w.avoid.add(x)); w.got.push('без: ' + n); }
        for (const [re, k, n] of NO_EQ) if (re.test(cl)) { w.noEq.push(k); w.got.push('без: ' + n); }
        if (/кардио|бег|дорожк/.test(cl)) { w.noCardio = true; w.got.push('без кардио'); }
        continue;
      }
      for (const [k, re, n] of MUS) if (re.test(cl) && !w.focus.includes(k)) { w.focus.push(k); w.got.push('больше на ' + n); }
    }
    const m = t.match(/(\d{2,3})\s*мин/);
    w.dur = m ? +m[1] : /полтора час/.test(t) ? 90 : /(^|\s)час(\s|$|а)/.test(t) ? 60 : 0;
    if (w.dur) w.got.push(`тренировка ~${w.dur} мин`);
    return w;
  }
  // куда добавлять упражнение на «отстающую» мышцу
  const FOCUS = {
    glutes: { add: ['glutes'], rel: ['legs', 'legs2', 'hinge', 'glutes'] },
    legs: { add: ['legs2', 'quad_iso'], rel: ['legs', 'legs2', 'hinge'] },
    chest: { add: ['chest_iso', 'chest2'], rel: ['chest', 'chest2'] },
    back: { add: ['back2', 'back'], rel: ['back', 'back2'] },
    arms: { add: ['biceps2', 'triceps'], rel: ['biceps', 'triceps', 'biceps2'] },
    shoulders: { add: ['lateral', 'rear'], rel: ['shoulders', 'lateral'] },
    core: { add: ['core2'], rel: null },
  };

  // dur — длительность тренировки, мин (45 / 60 / 90); wish — пожелания текстом
  function buildPlan({ eqList, goal = 'mass', days = 3, level = 'beginner', program = 'auto', dur = 60, wish = '' }) {
    const W = parseWish(wish);
    const eq = new Set(eqList.filter(x => !W.noEq.includes(x)));
    const g = GOALS[goal] || GOALS.mass;
    const split = (PROGRAMS[program] || PROGRAMS.auto).d[days] || SPLITS[3];
    let sets = g.sets;
    if (level === 'beginner') sets = Math.max(2, sets - 1);
    const minutes = W.dur || dur;
    // минут на подход вместе с отдыхом; 5 минут — разминка
    const perSet = { mass: 2, strength: 2.8, cut: 1.5, tone: 1.7 }[goal] || 2;
    const cardioMin = g.cardio && !W.noCardio ? g.cardio : 0;
    const perEx = sets * perSet + 1;
    const perDay = Math.max(4, Math.min(level === 'beginner' ? 6 : 9, Math.round((minutes - 5 - cardioMin) / perEx)));
    const cardio = CARDIO_ORDER.find(([k]) => eq.has(k));
    const ok = id => available(id, eq) && !W.avoid.has(id);
    const week = {}; // сколько раз упражнение уже было на этой неделе — чтобы дни не повторялись

    // в какие дни добавлять упражнения на «отстающие» мышцы
    const focusDays = W.focus.map(f => {
      const F = FOCUS[f], hit = split.map(tk => !F.rel || TEMPLATES[tk].s.some(x => F.rel.includes(x)) || tk.startsWith('full'));
      return { f, days: hit.some(Boolean) ? hit : split.map(() => true) };
    });

    const plan = split.map((tk, i) => {
      const tpl = TEMPLATES[tk];
      let slots = tpl.s.slice();
      let extraN = 0;
      for (const fd of focusDays) if (fd.days[i] && extraN < Math.max(1, perDay - 4)) { // базовые упражнения дня не вытесняем
        const add = FOCUS[fd.f].add[(i + extraN) % FOCUS[fd.f].add.length];
        slots.splice(Math.min(2, slots.length), 0, add); extraN++;
      }
      slots = slots.slice(0, perDay); // упражнения на «отстающие» мышцы вытесняют менее важные, время не растёт
      // пресс — в конец
      slots = slots.filter(x => !x.startsWith('core')).concat(slots.filter(x => x.startsWith('core')));
      const used = new Set(), items = [];
      for (const slot of slots) {
        const options = SLOT[slot];
        // из трёх лучших доступных вариантов берём тот, что реже был на неделе
        const cand = options.filter(id => !used.has(id) && ok(id)).slice(0, 3);
        if (!cand.length) continue;
        const pick = cand.reduce((a, b) => ((week[b] || 0) < (week[a] || 0) ? b : a));
        used.add(pick); week[pick] = (week[pick] || 0) + 1;
        const best = options[0];
        const isCore = slot.startsWith('core') || slot === 'finisher';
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
      if (g.cardio && !W.noCardio) extra.push(cardio ? `${cardio[1]}: ${g.cardio} мин в конце` : `Кардио ${g.cardio} мин: быстрая ходьба или скакалка`);
      return { day: i + 1, title: tpl.t, items, extra, min: Math.round((5 + items.length * perEx + cardioMin) / 5) * 5 };
    });
    plan.wish = W.got;
    return plan;
  }

  window.Workout = { EX, GOALS, PROGRAMS, TYPICAL, buildPlan, available, parseWish };
})();
