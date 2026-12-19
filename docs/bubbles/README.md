# Облачка в саду

## Текущая версия

В разделе «Главный экран» можно вернуть имена котят, выключить разговоры во время ожидания и изменить частоту случайных событий. На заставке имена видны всегда. Сюжетные события, звёзды и награды от этих настроек не зависят.

Текст реплик, мыслей, шёпота и восклицаний использует [Irch Regular](../../src/main/fonts/README.md). Вызов `setBubble(text, who, type)` поддерживает `speech` по умолчанию, `thought`, `whisper`, `exclamation` и `sleep`. Для общей мысли используйте `who="both"`. Во сне вместо реплики показывается z-z-z. При системном уменьшении движения анимации отключаются.

| Звёзды за попытку | Настроение | Базовый темп шкатулки |
|---|---|---|
| 0 | Обиженная | 72 |
| 1 | Сонная | 68 |
| 2 | Бодрая | 80 |
| 3 | Влюблённая | 88 |

Реакция появляется на экране результата. В саду настроение сохраняется на 12 секунд. Сюжетная ссора имеет приоритет. Поглаживание обеих кошек подряд вызывает влюблённость, долгое ожидание — сонливость. Правила настроения находятся в [home.js](../../src/main/home.js).

## Архив компактных облачек и наклона телефона (`d9e5c96`)

У [реплики](compact/390x844-night-glass-speech.jpg) и [мысли](compact/390x844-night-glass-thought.jpg) стали меньше поля. На iPhone текст всех трёх типов, включая [шёпот](compact/390x844-night-glass-whisper.jpg), набран шрифтом кнопки «Играть» в размере 15 px. У кнопок ответа сохранена область нажатия от 44 × 44 px.

Включите «Наклон телефона» в настройках игры. На iPhone разрешите доступ к движению, если Safari покажет запрос. При наклоне облачко, хвостик или кружки смещаются вместе с котятами. «Упрощённые эффекты» и системное уменьшение движения отключают этот сдвиг для обоих слоёв.

## Первое обновление облачек (`bb67f0b`)

Слева исходная версия `526e8a7`, справа тот же текст после правок. В исходной версии все три фразы показывались как обычные реплики. В галерее шёпот «Тише, она спит…» служит примером для проверки. В набор игровых фраз он не добавлен.

| До | После |
|---|---|
| ![Старая реплика](before/390x844-night-glass-thought.jpg) | ![Мысль Лапули](after/390x844-night-glass-thought.jpg) |

### Как был устроен диалог

- `setBubble(text, who)` и `setBubble(text, who, callback)` сохраняют обычную речь и кнопки вопроса дня. Реплики, мысли, шёпот и кнопки ответа используют Unbounded 600 из кнопки «Играть». У Алисы золотистая кромка, у Лапули более округлая форма.
- Для мысли вызывается `setBubble(text, who, "thought")`, для шёпота — `setBubble(text, who, "whisper")`. Если в шёпоте больше четырёх слов, появляется обычное облачко. Длинные реплики идут по две строки без сокращения текста.
- В `IDLE.lapula` добавлен один вариант. Лапуля думает «А луна из сыра?». Через 1200 мс после появления текста Алиса отвечает «Лапуль, нет.». Поле `reply` содержит `who`, `text` и `pause` в миллисекундах (1000–1400). Смена реплики, сон и уход с главного экрана отменяют ответ.
- Системное уменьшение движения отключает анимацию. Режим упрощённых эффектов заменяет размытие плотной заливкой. Для реплики и мысли используется один слой с размытием, у шёпота его нет.
- Игра уже загружает [Unbounded](licenses/unbounded.txt). Дополнительные шрифты для облачков не нужны. Имена кошек сохраняют Great Vibes.

## Кадры Playwright до уменьшения облачек

Chromium, 1 пиксель изображения на CSS-пиксель, системное уменьшение движения. Таблица содержит 60 пар исходных JPEG. Проверка анимации запускается отдельно от съёмки.

| Размер | Время | Эффекты | Реплика | Мысль | Шёпот |
|---|---|---|---|---|---|
| 390×844 | Ночь | Стекло | [до](before/390x844-night-glass-speech.jpg) · [после](after/390x844-night-glass-speech.jpg) | [до](before/390x844-night-glass-thought.jpg) · [после](after/390x844-night-glass-thought.jpg) | [до](before/390x844-night-glass-whisper.jpg) · [после](after/390x844-night-glass-whisper.jpg) |
| 390×844 | Ночь | Упрощённые | [до](before/390x844-night-simple-speech.jpg) · [после](after/390x844-night-simple-speech.jpg) | [до](before/390x844-night-simple-thought.jpg) · [после](after/390x844-night-simple-thought.jpg) | [до](before/390x844-night-simple-whisper.jpg) · [после](after/390x844-night-simple-whisper.jpg) |
| 390×844 | День | Стекло | [до](before/390x844-day-glass-speech.jpg) · [после](after/390x844-day-glass-speech.jpg) | [до](before/390x844-day-glass-thought.jpg) · [после](after/390x844-day-glass-thought.jpg) | [до](before/390x844-day-glass-whisper.jpg) · [после](after/390x844-day-glass-whisper.jpg) |
| 390×844 | День | Упрощённые | [до](before/390x844-day-simple-speech.jpg) · [после](after/390x844-day-simple-speech.jpg) | [до](before/390x844-day-simple-thought.jpg) · [после](after/390x844-day-simple-thought.jpg) | [до](before/390x844-day-simple-whisper.jpg) · [после](after/390x844-day-simple-whisper.jpg) |
| 768×1024 | Ночь | Стекло | [до](before/768x1024-night-glass-speech.jpg) · [после](after/768x1024-night-glass-speech.jpg) | [до](before/768x1024-night-glass-thought.jpg) · [после](after/768x1024-night-glass-thought.jpg) | [до](before/768x1024-night-glass-whisper.jpg) · [после](after/768x1024-night-glass-whisper.jpg) |
| 768×1024 | Ночь | Упрощённые | [до](before/768x1024-night-simple-speech.jpg) · [после](after/768x1024-night-simple-speech.jpg) | [до](before/768x1024-night-simple-thought.jpg) · [после](after/768x1024-night-simple-thought.jpg) | [до](before/768x1024-night-simple-whisper.jpg) · [после](after/768x1024-night-simple-whisper.jpg) |
| 768×1024 | День | Стекло | [до](before/768x1024-day-glass-speech.jpg) · [после](after/768x1024-day-glass-speech.jpg) | [до](before/768x1024-day-glass-thought.jpg) · [после](after/768x1024-day-glass-thought.jpg) | [до](before/768x1024-day-glass-whisper.jpg) · [после](after/768x1024-day-glass-whisper.jpg) |
| 768×1024 | День | Упрощённые | [до](before/768x1024-day-simple-speech.jpg) · [после](after/768x1024-day-simple-speech.jpg) | [до](before/768x1024-day-simple-thought.jpg) · [после](after/768x1024-day-simple-thought.jpg) | [до](before/768x1024-day-simple-whisper.jpg) · [после](after/768x1024-day-simple-whisper.jpg) |
| 1280×720 | Ночь | Стекло | [до](before/1280x720-night-glass-speech.jpg) · [после](after/1280x720-night-glass-speech.jpg) | [до](before/1280x720-night-glass-thought.jpg) · [после](after/1280x720-night-glass-thought.jpg) | [до](before/1280x720-night-glass-whisper.jpg) · [после](after/1280x720-night-glass-whisper.jpg) |
| 1280×720 | Ночь | Упрощённые | [до](before/1280x720-night-simple-speech.jpg) · [после](after/1280x720-night-simple-speech.jpg) | [до](before/1280x720-night-simple-thought.jpg) · [после](after/1280x720-night-simple-thought.jpg) | [до](before/1280x720-night-simple-whisper.jpg) · [после](after/1280x720-night-simple-whisper.jpg) |
| 1280×720 | День | Стекло | [до](before/1280x720-day-glass-speech.jpg) · [после](after/1280x720-day-glass-speech.jpg) | [до](before/1280x720-day-glass-thought.jpg) · [после](after/1280x720-day-glass-thought.jpg) | [до](before/1280x720-day-glass-whisper.jpg) · [после](after/1280x720-day-glass-whisper.jpg) |
| 1280×720 | День | Упрощённые | [до](before/1280x720-day-simple-speech.jpg) · [после](after/1280x720-day-simple-speech.jpg) | [до](before/1280x720-day-simple-thought.jpg) · [после](after/1280x720-day-simple-thought.jpg) | [до](before/1280x720-day-simple-whisper.jpg) · [после](after/1280x720-day-simple-whisper.jpg) |
| 1920×1080 | Ночь | Стекло | [до](before/1920x1080-night-glass-speech.jpg) · [после](after/1920x1080-night-glass-speech.jpg) | [до](before/1920x1080-night-glass-thought.jpg) · [после](after/1920x1080-night-glass-thought.jpg) | [до](before/1920x1080-night-glass-whisper.jpg) · [после](after/1920x1080-night-glass-whisper.jpg) |
| 1920×1080 | Ночь | Упрощённые | [до](before/1920x1080-night-simple-speech.jpg) · [после](after/1920x1080-night-simple-speech.jpg) | [до](before/1920x1080-night-simple-thought.jpg) · [после](after/1920x1080-night-simple-thought.jpg) | [до](before/1920x1080-night-simple-whisper.jpg) · [после](after/1920x1080-night-simple-whisper.jpg) |
| 1920×1080 | День | Стекло | [до](before/1920x1080-day-glass-speech.jpg) · [после](after/1920x1080-day-glass-speech.jpg) | [до](before/1920x1080-day-glass-thought.jpg) · [после](after/1920x1080-day-glass-thought.jpg) | [до](before/1920x1080-day-glass-whisper.jpg) · [после](after/1920x1080-day-glass-whisper.jpg) |
| 1920×1080 | День | Упрощённые | [до](before/1920x1080-day-simple-speech.jpg) · [после](after/1920x1080-day-simple-speech.jpg) | [до](before/1920x1080-day-simple-thought.jpg) · [после](after/1920x1080-day-simple-thought.jpg) | [до](before/1920x1080-day-simple-whisper.jpg) · [после](after/1920x1080-day-simple-whisper.jpg) |
| 2560×1440 | Ночь | Стекло | [до](before/2560x1440-night-glass-speech.jpg) · [после](after/2560x1440-night-glass-speech.jpg) | [до](before/2560x1440-night-glass-thought.jpg) · [после](after/2560x1440-night-glass-thought.jpg) | [до](before/2560x1440-night-glass-whisper.jpg) · [после](after/2560x1440-night-glass-whisper.jpg) |
| 2560×1440 | Ночь | Упрощённые | [до](before/2560x1440-night-simple-speech.jpg) · [после](after/2560x1440-night-simple-speech.jpg) | [до](before/2560x1440-night-simple-thought.jpg) · [после](after/2560x1440-night-simple-thought.jpg) | [до](before/2560x1440-night-simple-whisper.jpg) · [после](after/2560x1440-night-simple-whisper.jpg) |
| 2560×1440 | День | Стекло | [до](before/2560x1440-day-glass-speech.jpg) · [после](after/2560x1440-day-glass-speech.jpg) | [до](before/2560x1440-day-glass-thought.jpg) · [после](after/2560x1440-day-glass-thought.jpg) | [до](before/2560x1440-day-glass-whisper.jpg) · [после](after/2560x1440-day-glass-whisper.jpg) |
| 2560×1440 | День | Упрощённые | [до](before/2560x1440-day-simple-speech.jpg) · [после](after/2560x1440-day-simple-speech.jpg) | [до](before/2560x1440-day-simple-thought.jpg) · [после](after/2560x1440-day-simple-thought.jpg) | [до](before/2560x1440-day-simple-whisper.jpg) · [после](after/2560x1440-day-simple-whisper.jpg) |

## Как повторить

В корне репозитория после установки зависимостей и браузеров Playwright выполните следующие команды.

```sh
npm run build:web
node src/tests/bubbles.js --contrast
node src/tests/bubbles.js --webkit --contrast
node src/tests/bubble-tilt.js
node src/tests/bubble-tilt.js --webkit
BUBBLE_SHOTS=docs/bubbles/current node src/tests/bubble-shots.js
```

Переменная `ALISA_TEST_URL` задаёт адрес локальной копии игры вместо открытия файла. Для пересъёмки кадров «до» запустите отдельно локальный сервер с исходной версией `526e8a7` и укажите его адрес в `ALISA_TEST_URL` при запуске `node src/tests/bubble-shots.js --before`. Каталог снимков можно переопределить через `BUBBLE_SHOTS`.

Проверка `--contrast` ставит белый фон под облачко и измеряет яркость под буквами, включая тень шёпота. По маске глифов с покрытием от 50% считается минимальное отношение контраста для цвета текста. Строка проверки «Ёжик, пойдём?» — «Ой!» включает кириллицу и знаки препинания. В Chromium и WebKit худший результат составил 6,20:1 для мысли, 6,89:1 для реплики и 10,19:1 для шёпота.

## Проверка сборки

Перед согласованием дизайна `npm run build:web` и 25 существующих сценариев из [списка тестов](../../src/README.md) прошли. Три мобильных сценария и проверка облачков прошли также в Playwright WebKit. Для тестов Арены и образца в Linux использовались временные копии сценариев с настроенными путями к браузеру и локальному HTTP-серверу. Для загрузки Google Fonts на этом стенде использовалось системное хранилище сертификатов.

После смены шрифта сборка и тесты облачков в Chromium и WebKit пройдены повторно. Тест сравнивает гарнитуру, насыщенность и начертание текста каждого типа с кнопкой «Играть». На ширине 320 px вопрос «гладить или чесать за ушком?» умещается в две строки с обеими кнопками ответа.

В `mobile-keepsakes.js` проверка размеров кнопок теперь дожидается окончания CSS-анимации `popIn`. На исходной версии во время появления панели тест измерял высоту «На главную» в 37,74 px. Порог 44 px сохранён.

Показания встроенного счётчика `?fps=1` записывались в Chromium при 390×844, DPR 1, с включённым движением, без других тестов. В течение 12 секунд каждые три секунды чередовались реплики Алисы «Лапуль, нет.» и Лапули «А луна из сыра?». Обе версии показывали их в режиме речи. Порядок прогонов — исходная версия, новая, новая, исходная. На каждой версии собрано 24 отсчёта.

| Версия | Среднее FPS | Медиана FPS |
|---|---:|---:|
| `526e8a7` | 59,25 | 59 |
| Новые облачка с Unbounded 600 | 59,08 | 60 |

В обеих версиях счётчик показывал от 57 до 60 FPS. Это сравнение двух веб-сборок на одном стенде. Частота кадров и касания на физических iPhone не измерялись.
