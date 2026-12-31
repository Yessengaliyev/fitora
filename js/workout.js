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
    // ещё варианты — для других версий плана и замен
    squat_front:   { n: 'Фронтальный присед', m: 'Ноги', req: [['barbell', 'squat_rack']] },
    squat_sumo:    { n: 'Присед сумо с гантелью', m: 'Ноги, ягодицы', req: [['dumbbells'], ['kettlebell']] },
    deadlift_sumo: { n: 'Становая тяга сумо', m: 'Ноги, спина', req: [['barbell']] },
    rdl_single:    { n: 'Румынская тяга на одной ноге', m: 'Задняя поверхность бедра', req: [['dumbbells'], ['kettlebell']] },
    walk_lunge:    { n: 'Выпады в ходьбе', m: 'Ноги, ягодицы', req: [['dumbbells'], []] },
    press_floor:   { n: 'Жим гантелей с пола', m: 'Грудь, трицепс', req: [['dumbbells']] },
    fly_low:       { n: 'Сведение рук снизу вверх на блоке', m: 'Грудь (верх)', req: [['cable_crossover'], ['functional_rig']] },
    chinups:       { n: 'Подтягивания обратным хватом', m: 'Спина, бицепс', req: [['pullup_bar'], ['functional_rig']] },
    lat_close:     { n: 'Тяга верхнего блока узким хватом', m: 'Спина', req: [['lat_pulldown'], ['cable_crossover']] },
    pullover:      { n: 'Пуловер на блоке стоя', m: 'Спина', req: [['cable_crossover'], ['lat_pulldown']] },
    row_chest:     { n: 'Тяга гантелей лёжа на наклонной', m: 'Спина', req: [['dumbbells', 'incline_bench']] },
    ohp_arnold:    { n: 'Жим Арнольда', m: 'Плечи', req: [['dumbbells', 'incline_bench'], ['dumbbells', 'bench']] },
    lateral_mach:  { n: 'Махи в тренажёре', m: 'Плечи (средняя дельта)', req: [['machines']] },
    rear_cable:    { n: 'Обратные разведения на блоке', m: 'Задняя дельта', req: [['cable_crossover']] },
    curl_incline:  { n: 'Сгибания на наклонной скамье', m: 'Бицепс', req: [['dumbbells', 'incline_bench']] },
    curl_rope:     { n: 'Молотки с канатом на блоке', m: 'Бицепс, предплечья', req: [['cable_crossover'], ['seated_row']] },
    ext_rope:      { n: 'Разгибание каната из-за головы', m: 'Трицепс', req: [['cable_crossover'], ['functional_rig']] },
    pull_through:  { n: 'Тяга каната между ног', m: 'Ягодицы', req: [['cable_crossover']] },
    side_plank:    { n: 'Боковая планка', m: 'Кор', req: [[]] },
    dead_bug:      { n: 'Мёртвый жук', m: 'Кор', req: [[]] },
    bicycle:       { n: 'Скручивания «велосипед»', m: 'Пресс', req: [[]] },
  };
  // упражнения на время, а не на повторения
  const TIMED = { plank: '30–60 с', side_plank: '20–40 с на сторону', bag: '3×2 мин' };
  // запасные варианты без веса: ставим, только если ничего лучше в зале нет
  const PLAIN = new Set(['bw_squat', 'pushups', 'superman', 'glute_bridge', 'pike_push', 'bench_dips']);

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
  // дополнение к слотам: участвует в вариантах 1, 2, 3… и в заменах (вариант 0 остаётся как был)
  const MORE = {
    legs: ['squat_front', 'squat_sumo'], legs2: ['squat_front', 'walk_lunge', 'step_up'], hinge: ['deadlift_sumo', 'rdl_single', 'pull_through'],
    quad_iso: ['walk_lunge', 'step_up'], ham_iso: ['rdl_single', 'pull_through'],
    chest: ['press_floor', 'dips'], chest2: ['fly_low'], chest_iso: ['fly_low'],
    back: ['chinups', 'lat_close', 'row_lever'], back2: ['row_chest', 'lat_close', 'pullover'],
    shoulders: ['ohp_arnold'], lateral: ['lateral_mach'], rear: ['rear_cable'], glutes: ['pull_through', 'squat_sumo'],
    biceps: ['curl_incline', 'curl_rope'], biceps2: ['curl_rope', 'curl_incline'], triceps: ['ext_rope'],
    core: ['dead_bug', 'side_plank', 'leg_raise', 'bicycle', 'cable_crunch'], core2: ['bicycle', 'side_plank', 'dead_bug', 'hanging_raise'],
  };
  const slotAll = s => SLOT[s].concat(MORE[s] || []);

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
    knee: ['squat_front', 'squat_sumo', 'walk_lunge', 'squat_bb', 'squat_smith', 'hack_lever', 'lunges_db', 'bulgarian', 'leg_ext', 'goblet', 'step_up', 'bw_squat'],
    back: ['deadlift_sumo', 'rdl_single', 'squat_front', 'deadlift', 'rdl_bb', 'row_bb', 'row_tbar', 'squat_bb', 'ohp_bb', 'kb_swing', 'hyperext', 'superman', 'hanging_raise'],
    shoulder: ['ohp_arnold', 'lateral_mach', 'ohp_bb', 'ohp_db', 'ohp_smith', 'ohp_machine', 'pike_push', 'dips', 'bench_bb', 'incline_bb', 'lateral_db', 'lateral_cable'],
  };
  const NO_EX = [
    [/станов/, ['deadlift', 'deadlift_sumo'], 'становая тяга'], [/присед/, ['squat_bb', 'squat_smith', 'goblet', 'bw_squat', 'hack_lever', 'squat_front', 'squat_sumo'], 'приседания'],
    [/выпад/, ['lunges_db', 'bulgarian', 'walk_lunge'], 'выпады'], [/подтяг|турник/, ['pullups', 'chinups'], 'подтягивания'], [/брус/, ['dips'], 'брусья'],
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

  const PER_SET = { mass: 2, strength: 2.8, cut: 1.5, tone: 1.7 }; // минут на подход вместе с отдыхом
  const isBase = slot => /^(legs2?|hinge|chest2?|back2?|shoulders)$/.test(slot);
  const slotNo = Object.fromEntries(Object.keys(SLOT).map((k, i) => [k, i * 5 + 1]));
  // повторения: в вариантах чередуем схемы, чтобы менялась не только картинка
  function repsFor(id, slot, g, goal, v) {
    if (TIMED[id]) return TIMED[id];
    if (slot && slot.startsWith('core')) return '12–20';
    if (v && goal === 'mass') { if (v % 3 === 1) return isBase(slot) ? '6–10' : '10–15'; if (v % 3 === 2) return isBase(slot) ? '8–10' : '12–15'; }
    if (v && goal === 'strength' && !isBase(slot)) return '6–10';
    return g.reps;
  }

  // dur — длительность тренировки, мин (45 / 60 / 90); wish — пожелания текстом; v — номер варианта (0 — классический)
  function buildPlan({ eqList, goal = 'mass', days = 3, level = 'beginner', program = 'auto', dur = 60, wish = '', v = 0 }) {
    v = Math.max(0, Math.floor(+v || 0));
    const W = parseWish(wish);
    const eq = new Set(eqList.filter(x => !W.noEq.includes(x)));
    const g = GOALS[goal] || GOALS.mass;
    const split = (PROGRAMS[program] || PROGRAMS.auto).d[days] || SPLITS[3];
    let sets = g.sets;
    if (level === 'beginner') sets = Math.max(2, sets - 1);
    const minutes = W.dur || dur;
    // минут на подход вместе с отдыхом; 5 минут — разминка
    const perSet = PER_SET[goal] || 2;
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
      if (v) { // базовые упражнения на месте, второстепенные сдвигаем
        const head = slots.slice(0, 3), tail = slots.slice(3), k = v % tail.length;
        slots = head.concat(tail.slice(k), tail.slice(0, k));
      }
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
        let cand = (v ? slotAll(slot) : options).filter(id => !used.has(id) && ok(id));
        if (v) {
          const good = cand.filter(id => !PLAIN.has(id));
          if (good.length) cand = good;
          cand = cand.slice(0, 5);
          const k = cand.length ? (v + slotNo[slot] + i) % cand.length : 0; // вариант сдвигает очередь
          cand = cand.slice(k).concat(cand.slice(0, k));
        } else cand = cand.slice(0, 3);
        if (!cand.length) continue;
        const pick = cand.reduce((a, b) => ((week[b] || 0) < (week[a] || 0) ? b : a));
        used.add(pick); week[pick] = (week[pick] || 0) + 1;
        const best = options[0];
        const isCore = slot.startsWith('core') || slot === 'finisher';
        items.push({
          id: pick, name: EX[pick].n, muscle: EX[pick].m, slot,
          sets: isCore ? 3 : sets,
          reps: isCore ? (TIMED[pick] || '12–20') : repsFor(pick, slot, g, goal, v),
          rest: g.rest,
          swapped: !v && pick !== best && !available(best, eq) ? EX[best].n : null,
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

  // ---------- изменить готовый план ----------
  const low = t => String(t || '').toLowerCase().replace(/ё/g, 'е');
  const slotsOf = id => Object.keys(SLOT).filter(s => slotAll(s).includes(id));
  // чем можно заменить упражнение в этом зале: сначала то же назначение, потом запасные
  function alts(id, eqList, skip = [], avoid = new Set()) {
    const eq = new Set(eqList), out = [];
    for (const s of slotsOf(id)) for (const x of slotAll(s)) if (x !== id && !out.includes(x) && !skip.includes(x) && !avoid.has(x) && available(x, eq)) out.push(x);
    return out.filter(x => !PLAIN.has(x)).concat(out.filter(x => PLAIN.has(x)));
  }
  function item(id, { sets = 3, reps, slot, goal = 'mass', eqList = [] } = {}) {
    const g = GOALS[goal] || GOALS.mass, eq = new Set(eqList), s = slot || slotsOf(id)[0] || 'core';
    return { id, name: EX[id].n, muscle: EX[id].m, slot: s, sets, reps: TIMED[id] || (reps && !/с$|с на|мин/.test(reps) ? reps : repsFor(id, s, g, goal, 0)),
      rest: g.rest, swapped: null, equip: EX[id].req.find(alt => alt.every(x => eq.has(x))) || [] };
  }
  const minutesOf = (items, goal, cardio = 0) => Math.round((5 + items.reduce((a, x) => a + x.sets * (PER_SET[goal] || 2) + 1, 0) + cardio) / 5) * 5;

  // поиск упражнения по словам человека: «становую», «жим лёжа», «махи»
  const STOP = new Set('на для под над или как это мне мой моя что чтобы упражнение упражнения тренировка тренировку тренировке день дня пожалуйста вместо замени поменяй убери добавь удали поставь сделай лежа стоя сидя'.split(' '));
  const stems = t => low(t).split(/[^a-zа-я0-9]+/).filter(w => w.length > 2 && !STOP.has(w)).map(w => w.slice(0, 5));
  function findEx(text, ids) {
    const q = new Set(stems(text)), t = low(text);
    let best = null, bs = 0;
    for (const id of ids) {
      const n = stems(EX[id].n), hit = n.filter(w => q.has(w)).length;
      if (!hit) continue;
      let sc = hit + hit / n.length;
      for (const w of ['лежа', 'стоя', 'сидя']) if (t.includes(w)) sc += low(EX[id].n).includes(w) ? .6 : -.2;
      if (sc > bs + 1e-9) { bs = sc; best = id; }
    }
    return best;
  }
  const MUS_EX = { glutes: /ягод/i, legs: /ног|квадр|бедр|икр/i, chest: /груд/i, back: /спин|поясн/i, arms: /бицепс(?! бедра)|трицепс/i, shoulders: /плеч|дельт/i, core: /пресс|кор/i };
  const ORD = [[/перв/, 1], [/втор/, 2], [/трет/, 3], [/четверт/, 4], [/пят/, 5], [/шест/, 6]];
  const EASY = /полегч|легче|попроще|проще|тяжело|тяжеловат|слишком сложн|сложно(\s|$)|устаю|не вывожу|не успеваю восст/;
  const HARD = /тяжелее|потяжел|сложнее|посложн|жестч|усиль|мало нагруз|слишком легк|легко(\s|$)/;
  const SHORT = /короче|покороч|мало времени|меньше времени|побыстре|быстрее|не успеваю/;
  const LONG = /длинн|дольше|подольше|больше упражнен/;
  const OTHER = /друг(ие|ое|ой|ую|ая)|замени|поменя|измени|обнови|перемеш|разнообраз|надоел|скучн|нов(ые|ую|ое)/;

  // plan — текущий план, text — просьба. Возвращает новые дни и список того, что поменялось.
  function edit(plan, text, { eqList, goal = 'mass', day = null } = {}) {
    const days = plan.map(d => d.items.map(x => ({ ...x }))), log = [], wish = [], opts = {};
    let cardio = null;
    const avoid = new Set(), t0 = low(text).replace(/\s+/g, ' ').trim();
    const usedWeek = () => days.flat().map(x => x.id);
    const put = (d, i, id) => {
      const old = days[d][i];
      days[d][i] = item(id, { sets: old.sets, reps: old.reps, slot: slotsOf(id).includes(old.slot) ? old.slot : undefined, goal, eqList });
      log.push({ d, a: old.name, b: EX[id].n });
    };
    const swap = (d, i, eqs = eqList) => {
      const c = alts(days[d][i].id, eqs, days[d].map(x => x.id), avoid); if (!c.length) return false;
      const wk = usedWeek(); put(d, i, c.find(x => !wk.includes(x) && !PLAIN.has(x)) || c[0]); return true;
    };
    const drop = (d, i) => { log.push({ d, a: days[d][i].name, b: null }); days[d].splice(i, 1); };
    const add = (d, id, sets) => {
      const x = item(id, { sets: sets || (days[d][0] || { sets: 3 }).sets, goal, eqList });
      const at = days[d].findIndex(y => /^core/.test(y.slot)); // пресс остаётся в конце
      if (at < 0 || /^core/.test(x.slot)) days[d].push(x); else days[d].splice(at, 0, x);
      log.push({ d, a: null, b: x.name });
    };
    const barred = (ids, eqs) => days.forEach((it, d) => { for (let i = it.length - 1; i >= 0; i--) if (ids(it[i])) { if (!swap(d, i, eqs) && it.length > 3) drop(d, i); } });

    for (const raw of t0.split(/[,.;!?\n]|\sи\s|\sа\s|\sно\s/)) {
      const cl = raw.trim(); if (!cl) continue;
      // сколько дней в неделю / какая длительность — это настройки всего плана
      const nd = cl.match(/([2-6])\s*(?:дн|раз|трениров)/), whole = /недел|на [2-6] дн|сделай [2-6]/.test(cl);
      if (nd && whole) { opts.days = +nd[1]; continue; }
      let D = days.map((_, i) => i);
      const dn = cl.match(/день\s*№?\s*([1-6])/) || cl.match(/([1-6])(?:-?(?:й|ый|ой|ий|ю|ую))?\s*(?:день|дне|дню|трениров)/);
      const ow = !dn && /ден|дне|трениров/.test(cl) && ORD.find(([re]) => re.test(cl));
      const only = dn ? +dn[1] : ow ? ow[1] : day != null ? day + 1 : 0;
      if (only && only <= days.length) D = [only - 1];

      const pain = /болит|болят|болью|боли(\s|$)|боль(\s|$)|травм|грыж|протруз|операц|беречь|берег/.test(cl);
      if (pain) {
        const keys = [[/колен/, 'knee'], [/спин|поясниц|грыж|протруз/, 'back'], [/плеч/, 'shoulder']].filter(([re]) => re.test(cl)).map(x => x[1]);
        if (keys.length) { keys.forEach(k => AVOID[k].forEach(x => avoid.add(x))); barred(x => avoid.has(x.id)); wish.push(cl); }
        continue;
      }
      // «вместо А — Б», «замени А на Б»
      const two = cl.match(/вместо (.+?) (?:поставь|сделай|дай|хочу|лучше|-|—) ?(.+)/) || cl.match(/(?:замени|поменяй|заменить|поменять) (.+?) на (.+)/);
      if (two) {
        const a = findEx(two[1], usedWeek()), pool = Object.keys(EX).filter(x => available(x, new Set(eqList)) && x !== a), b = findEx(two[2], pool);
        const ghost = a && !b && findEx(two[2], Object.keys(EX));
        if (ghost) { D.forEach(d => { const i = days[d].findIndex(x => x.id === a); if (i >= 0) swap(d, i); }); log.push({ d: null, t: `«${EX[ghost].n}»: в этом зале нет нужного тренажёра, поставил другое` }); continue; }
        if (a && b) { D.forEach(d => { const i = days[d].findIndex(x => x.id === a); if (i >= 0 && !days[d].some(x => x.id === b)) put(d, i, b); }); continue; }
      }
      const no = /(^|\s)без(\s|$)|не хочу|не люблю|не делаю|не могу|не надо|убери|убрать|удали|нельзя|исключи/.test(cl);
      if (no) {
        let hit = false;
        if (/кардио|бег|дорожк/.test(cl)) { cardio = 0; wish.push('без кардио'); hit = true; }
        for (const [re, k] of NO_EQ) if (re.test(cl) && !/присед|станов|жим|тяг|выпад/.test(cl)) {
          const eqs = eqList.filter(x => x !== k); barred(x => !available(x.id, new Set(eqs)), eqs); wish.push(cl); hit = true;
        }
        if (!hit) for (const [re, ids] of NO_EX) if (re.test(cl)) { ids.forEach(x => avoid.add(x)); barred(x => ids.includes(x.id)); wish.push(cl); hit = true; }
        if (!hit) { const a = findEx(cl, usedWeek()); if (a) { D.forEach(d => { const i = days[d].findIndex(x => x.id === a); if (i >= 0) drop(d, i); }); hit = true; } }
        if (hit) continue;
      }
      if (/добав|включи/.test(cl) && /кардио|бег|дорожк/.test(cl)) { cardio = +(cl.match(/(\d{1,2})\s*мин/) || [0, 15])[1]; log.push({ d: null, t: `Кардио ${cardio} мин в конце каждой тренировки` }); continue; }
      const mus = MUS.filter(([, re]) => re.test(cl)).map(x => x[0]);
      if (/добав|включи|поставь|хочу делать/.test(cl)) {
        const id = findEx(cl, Object.keys(EX).filter(x => available(x, new Set(eqList)) && !usedWeek().includes(x)));
        if (id && !(mus.length && /больше|на\s/.test(cl))) {
          // без указания дня — туда, где эта мышца уже работает и упражнений меньше
          const m = Object.keys(MUS_EX).find(k => MUS_EX[k].test(EX[id].m));
          const d = D.length === 1 ? D[0] : D.slice().sort((a, b) => (m ? +days[b].some(x => MUS_EX[m].test(x.muscle)) - +days[a].some(x => MUS_EX[m].test(x.muscle)) : 0) || days[a].length - days[b].length)[0];
          add(d, id); continue;
        }
      }
      if (mus.length && /меньше|поменьше|сократи/.test(cl)) {
        for (const m of mus) D.forEach(d => { const k = days[d].map((x, i) => [x, i]).filter(([x]) => MUS_EX[m].test(x.muscle)); if (k.length > 1) drop(d, k[k.length - 1][1]); else if (k.length && k[0][0].sets > 2) { k[0][0].sets--; log.push({ d, a: k[0][0].name, sets: k[0][0].sets }); } });
        continue;
      }
      if (mus.length && !OTHER.test(cl) && (/больше|добав|акцент|упор|подкач|накач|побольше|усиль|отста/.test(cl) || cl.split(' ').length < 5)) {
        for (const m of mus) {
          let n = 0;
          const order = D.slice().sort((a, b) => days[b].some(x => MUS_EX[m].test(x.muscle)) - days[a].some(x => MUS_EX[m].test(x.muscle)));
          for (const d of order) {
            if (n >= Math.min(2, D.length)) break;
            const wk = usedWeek(), F = FOCUS[m], pool = [...new Set(F.add.concat(F.rel || []).flatMap(slotAll))];
            const c = pool.filter(x => MUS_EX[m].test(EX[x].m) && !days[d].some(y => y.id === x) && !avoid.has(x) && available(x, new Set(eqList)));
            const id = c.find(x => !wk.includes(x) && !PLAIN.has(x)) || c.find(x => !PLAIN.has(x)) || c[0];
            if (id) { add(d, id); n++; }
          }
        }
        continue;
      }
      const mins = +(cl.match(/(\d{2,3})\s*мин/) || [])[1] || 0;
      if (mins >= 30 && mins <= 120 && !only) { opts.dur = mins < 53 ? 45 : mins < 76 ? 60 : 90; continue; }
      if (SHORT.test(cl) || mins) {
        for (const d of D) {
          const now = minutesOf(days[d], goal), goalMin = mins || now - 10;
          while (days[d].length > 3 && minutesOf(days[d], goal) > goalMin + 4) { const k = days[d].map((x, i) => i).reverse().find(i => i >= 3); drop(d, k); }
          if (minutesOf(days[d], goal) > goalMin + 9 && days[d].some(x => x.sets > 2)) { days[d].forEach(x => { if (x.sets > 2) x.sets--; }); log.push({ d, t: 'На подход меньше в каждом упражнении' }); }
        }
        if (SHORT.test(cl) || log.length) continue;
      }
      if (HARD.test(cl) || EASY.test(cl)) {
        const up = HARD.test(cl) && !/слишком сложн/.test(cl);
        for (const d of D) {
          let n = 0; days[d].forEach(x => { if (/^core/.test(x.slot)) return; const s = Math.max(2, Math.min(6, x.sets + (up ? 1 : -1))); if (s !== x.sets) { x.sets = s; n++; } });
          if (n) log.push({ d, t: up ? 'Плюс подход в основных упражнениях' : 'Минус подход в основных упражнениях' });
          else if (!up && days[d].length > 4) drop(d, days[d].length - 1);
        }
        continue;
      }
      if (LONG.test(cl)) {
        for (const d of D) {
          const wk = usedWeek(), pool = days[d].filter(x => !/^core/.test(x.slot)).flatMap(x => alts(x.id, eqList, days[d].map(y => y.id), avoid));
          const id = pool.find(x => !wk.includes(x) && !PLAIN.has(x)) || pool[0]; if (id) add(d, id);
        }
        continue;
      }
      if (OTHER.test(cl)) {
        const a = findEx(cl, usedWeek());
        if (a && !/упражнен/.test(cl)) { D.forEach(d => { const i = days[d].findIndex(x => x.id === a); if (i >= 0) swap(d, i); }); continue; }
        for (const d of D) for (let i = 0; i < days[d].length; i++) if (!mus.length || mus.some(m => MUS_EX[m].test(days[d][i].muscle))) swap(d, i);
        continue;
      }
    }
    return { days, log, wish, opts, cardio, ok: !!(log.length || wish.length || opts.days || opts.dur || cardio != null) };
  }

  // накладываем сохранённые правки на свежий план
  function apply(plan, edits, { eqList, goal = 'mass' }) {
    plan.forEach((d, i) => {
      const it = edits.d && edits.d[i];
      if (Array.isArray(it) && it.length) {
        d.items = it.filter(x => EX[x.id]).map(x => item(x.id, { ...x, goal, eqList }));
        d.min = minutesOf(d.items, goal, edits.cardio != null ? edits.cardio : (d.extra.length ? (GOALS[goal] || {}).cardio || 0 : 0));
      }
      if (edits.cardio) d.extra = [`Кардио ${edits.cardio} мин в конце: дорожка, велосипед или быстрая ходьба`];
      else if (edits.cardio === 0) d.extra = [];
    });
    plan.edited = true;
    return plan;
  }

  // подходы за неделю по группам мышц
  const GROUPS = [['Грудь', /груд/i], ['Спина', /спин|поясн/i], ['Ноги', /ног|квадр|бедр|икр/i], ['Ягодицы', /ягод/i], ['Плечи', /плеч|дельт/i], ['Бицепс', /бицепс(?! бедра)/i], ['Трицепс', /трицепс/i], ['Пресс', /пресс|кор/i]];
  function volume(plan) {
    const r = GROUPS.map(([n, re]) => [n, plan.reduce((a, d) => a + d.items.reduce((s, x) => { const at = x.muscle.search(re); return s + (at < 0 ? 0 : at === 0 ? x.sets : x.sets / 2); }, 0), 0)]);
    return r.map(([n, s]) => [n, Math.round(s)]).filter(x => x[1]);
  }

  window.Workout = { EX, GOALS, PROGRAMS, TYPICAL, buildPlan, available, parseWish, alts, item, edit, apply, volume };
})();
