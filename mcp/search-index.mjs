// Uses the Riff UI catalog ranking, translations and keyboard layout fallback.
// Keep assignments separate from the TSX files so searching never runs UI code.
const labelOf = name => name.replace(/([A-Z])([A-Z][a-z])/g,'$1 $2').replace(/([a-z])([A-Z])/g,'$1 $2')
const categories = {
  "Controls": "Управление",
  "Analytics": "Аналитика",
  "Identity": "Вход и тарифы",
  "Display": "Данные",
  "Finance": "Финансы",
  "Workspace": "Команда",
  "Agents": "Агенты",
  "Actions": "Действия",
  "Commerce": "Магазин",
  "Operations": "Процессы",
  "Date & time": "Дата и время",
  "AI": "ИИ",
  "Travel": "Путешествия",
  "Media": "Медиа",
  "Feedback": "Отклик",
  "Home": "Дом",
  "Menus": "Меню",
  "Social": "Общение",
  "Navigation": "Навигация",
  "Charts": "Графики",
  "Loading": "Загрузка",
  "Voice": "Звук",
  "Inputs": "Ввод",
  "Wellness": "Привычки и спорт",
  "Layout": "Макет",
  "Colors": "Цвета",
  "Glass": "Стекло",
  "Telegram": "Telegram"
}

const keywords = {
  GooglePlayButton: "googleplay play market play store android гугл гуглплей плей маркет андроид скачать приложение",
  AppStoreButton: "appstore ios apple эпл аппстор апстор апп стор айфон скачать приложение",
  StoreChooser: "app store apple google play playmarket ios android выбор магазина скачать приложение",
  SocialAuthButton: "google github oauth sign in login войти вход авторизация гитхаб гугл",
  MicrosoftSignIn: "вход войти майкрософт авторизация microsoft oauth login",
  TelegramLoginButton: "log in sign in auth oauth oidc авторизация авторизоваться вход войти логин аккаунт",
  TelegramBotStart: "start бот боты бота боту ботов чатбот bots запуск запустить открыть deep link",
  TelegramBotCommands: "бот боты бота боту ботов bots меню команды команд menu slash",
  TelegramInlineKeyboard: "bot bots бот боты бота боту ботов клавиатура кнопки кнопка сообщение сообщением инлайн callback",
  TelegramMiniApp: "miniapp mini apps webapp web app мини приложение приложения миниапп запуск открыть",
  TelegramShare: "share send forward отправить переслать поделиться ссылка шаринг",
  TelegramChannel: "подписка подписаться канал каналы subscribe join",
  TelegramStars: "звезды звезда звезд старс оплата платеж пакеты купить xtr",
  BottomSheet: "sheet drawer шторка нижняя панель свайп снизу выдвижная",
  InputOTP: "pin code sms verification код смс подтверждение пароля одноразовый",
  Rating: "stars звезды звездочки оценка рейтинг отзыв",
  SearchField: "поиск найти строка",
  Dropdown: "select меню выпадающий выпадающее список выбор",
  DatePicker: "календарь выбор даты дата",
  Calendar: "calendar date календарь дата даты",
  Switch: "toggle переключатель тумблер",
  Avatar: "profile photo аватарка аватар фото профиль",
  FocusDial: "timer pomodoro таймер фокус помодоро",
  ActivityChart: "bars bar chart активность статистика полоски",
  MusicPlayer: "музыка плеер проигрыватель аудио",
  HoloCard: "перелив голограмма голографическая"
};
const synonyms = {
  telegram: "tg телеграм телеграмм тг телега телегу телеграме телеги",
  glass: "liquidglass liquid стекло стеклянный стеклянная жидкое ликвид гласс глас",
  card: "карта карточка",
  button: "кнопка кнопки кнопку",
  login: "вход логин",
  bot: "бот бота боты ботов",
  sign: "вход авторизация login",
  input: "поле ввод инпут",
  loader: "загрузка загрузчик спиннер прелоадер",
  audio: "аудио звук",
  player: "плеер проигрыватель",
  voice: "голос аудио",
  chat: "чат сообщение",
  tabs: "вкладки табы",
  slider: "ползунок слайдер",
  avatar: "аватар аватарка",
  carousel: "карусель",
  chart: "график диаграмма",
  progress: "прогресс",
  modal: "модалка диалог окно",
  toast: "уведомление",
  menu: "меню",
  search: "поиск найти",
  color: "цвет",
  password: "пароль",
  price: "цена",
  checkbox: "флажок чекбокс",
  payment: "оплата платеж",
  pay: "оплата платить",
  share: "поделиться отправка"
};
const clean = (s) => s.toLowerCase().normalize("NFKC").replaceAll("ё", "е").replace(/[à-ž]/g, (c) => c.normalize("NFD")[0]).replace(/[^\p{L}\p{N}]+/gu, " ").trim();
const stop = new Set("a an the with via for by in to of and on через по в с под на для из и".split(" "));
function parts(text) {
  const words = text.split(" ").filter(Boolean);
  const significant = words.filter((w) => !stop.has(w));
  return significant.length ? significant : words;
}
const latin = "qwertyuiop[]asdfghjkl;'zxcvbnm,.";
const cyrillic = "йцукенгшщзхъфывапролджэячсмитьбю";
function swapKeyboard(text) {
  const [from, to] = /[а-я]/.test(text) ? [cyrillic, latin] : [latin, cyrillic];
  return [...text].map((c) => to[from.indexOf(c)] || c).join("");
}
function near(a, b) {
  if (Math.abs(a.length - b.length) > 1) return false;
  let i = 0;
  while (i < a.length && a[i] === b[i]) i++;
  if (a.length !== b.length) return a.length > b.length ? a.slice(i + 1) === b.slice(i) : a.slice(i) === b.slice(i + 1);
  return a.slice(i + 1) === b.slice(i + 1) || a[i] === b[i + 1] && a[i + 1] === b[i] && a.slice(i + 2) === b.slice(i + 2);
}
function index(entry, category, description) {
  const title = clean(labelOf(entry.name)), name = title.replaceAll(" ", "");
  const labels = title.split(" ");
  const aliases = clean([keywords[entry.name], ...labels.map((word) => synonyms[word])].join(" "));
  const extra = clean(entry.category + " " + category + " " + entry.description + " " + description);
  return { entry, name, labels: labels, aliases: aliases.split(" "), extra };
}
function score(r, needle, terms, fuzzy) {
  if (r.name === needle) return 500;
  if (r.name.startsWith(needle)) return 400;
  if (needle.length > 2 && r.name.includes(needle)) return 300;
  let sum = 0;
  for (const word of terms) {
    if (r.labels.includes(word)) sum += 95;
    else if (r.aliases.includes(word)) sum += 85;
    else if (r.labels.some((s) => s.startsWith(word))) sum += 70;
    else if (word.length >= 3 && r.aliases.some((s) => s.startsWith(word))) sum += 55;
    else if (word.length > 2 && r.name.includes(word)) sum += 45;
    else if ((word.length >= 3 || /[^\x00-\x7F]/.test(word)) && r.extra.includes(word)) sum += 24;
    else if (fuzzy && word.length >= 4 && [r.name, ...r.labels, ...r.aliases].some((s) => near(word, s))) sum += 10;
    else return 0;
  }
  return sum / terms.length;
}
export function createSearch(entries) {
  let rows;
  return (value) => {
    const text = clean(value.trim().replace(/\.tsx?$/i, "").slice(0, 160));
    if (!text) return [];
    rows ??= entries.map((e) => index(e, categories[e.category] || e.category, e.ru || ""));
    function find(query, fuzzy = false) {
      const needle = query.replaceAll(" ", ""), terms = parts(query);
      if (!needle) return [];
      return rows.map((r) => ({ item: r.entry, score: score(r, needle, terms, fuzzy) })).filter((m) => m.score > 0).sort((a, b) => b.score - a.score || a.item.name.length - b.item.name.length);
    }
    const matches = find(text);
    if (matches.length || text.length < 3) return matches;
    const swapped = clean(swapKeyboard(text)), other = swapped === text ? [] : find(swapped);
    return other.length ? other : find(text, true);
  };
}
