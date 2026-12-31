// Настройки Fitora. Всё необязательно: пустые поля — сайт работает без этих функций.
// Пошаговая инструкция — SETUP.md.
window.SHYMYR_CONFIG = {
  // Вход через Google: OAuth Client ID из Google Cloud Console (тип «Web application»).
  googleClientId: '555403399469-5ttdq3svckvmb8sll3qg1n6pcluag1ps.apps.googleusercontent.com',
  // Облачное хранение данных: Supabase → Project Settings → API (Project URL и anon public key).
  // Работает вместе с googleClientId.
  supabaseUrl: 'https://igewidblvihuudesbmwg.supabase.co',
  supabaseKey: 'sb_publishable_aIw9wlKgc-ivUsNs41q30g_y1n4AWR1',
  // Настоящий ИИ-тренер и распознавание еды по фото: адрес своего воркера (server/worker.js).
  aiEndpoint: 'https://fitora-ai.yessengaliyevkarim.workers.dev',
  // Куда приходят сообщения «данные о зале неверные»: номер WhatsApp в формате 77011234567.
  // Пусто — открывается форма задачи на GitHub.
  reportWhatsApp: '77086014380',
};
