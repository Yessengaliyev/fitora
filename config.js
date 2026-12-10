// Настройки Fitora.
// googleClientId — OAuth Client ID из Google Cloud Console (тип «Web application»,
//   Authorized JavaScript origins: https://yessengaliyev.github.io и http://localhost:5180).
// aiEndpoint — адрес своего сервера с нейросетью (POST {messages, profile, gym} → {reply}).
//   Пусто — ИИ-тренер отвечает на встроенной базе знаний.
window.SHYMYR_CONFIG = {
  googleClientId: '',
  aiEndpoint: '',
};
