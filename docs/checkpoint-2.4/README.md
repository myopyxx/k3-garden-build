# Дневники Алисы · Сад после подэтапа 2.4

Кадры из браузерной сборки `766acd5`. Нажмите на изображение, чтобы открыть его в исходном размере.

| Окно | День | Ночь |
| --- | --- | --- |
| 1280 × 720 | [![День, 1280 × 720](https://raw.githubusercontent.com/myopyxx/k3-garden-build/ff0a0b00980b6a734ba1ee11e9740f54dfeba729/docs/checkpoint-2.4/1280x720-day.png)](https://raw.githubusercontent.com/myopyxx/k3-garden-build/ff0a0b00980b6a734ba1ee11e9740f54dfeba729/docs/checkpoint-2.4/1280x720-day.png) | [![Ночь, 1280 × 720](https://raw.githubusercontent.com/myopyxx/k3-garden-build/ff0a0b00980b6a734ba1ee11e9740f54dfeba729/docs/checkpoint-2.4/1280x720-night.png)](https://raw.githubusercontent.com/myopyxx/k3-garden-build/ff0a0b00980b6a734ba1ee11e9740f54dfeba729/docs/checkpoint-2.4/1280x720-night.png) |
| 1920 × 1080 | [![День, 1920 × 1080](https://raw.githubusercontent.com/myopyxx/k3-garden-build/ff0a0b00980b6a734ba1ee11e9740f54dfeba729/docs/checkpoint-2.4/1920x1080-day.png)](https://raw.githubusercontent.com/myopyxx/k3-garden-build/ff0a0b00980b6a734ba1ee11e9740f54dfeba729/docs/checkpoint-2.4/1920x1080-day.png) | [![Ночь, 1920 × 1080](https://raw.githubusercontent.com/myopyxx/k3-garden-build/ff0a0b00980b6a734ba1ee11e9740f54dfeba729/docs/checkpoint-2.4/1920x1080-night.png)](https://raw.githubusercontent.com/myopyxx/k3-garden-build/ff0a0b00980b6a734ba1ee11e9740f54dfeba729/docs/checkpoint-2.4/1920x1080-night.png) |
| 390 × 844 | [![День, 390 × 844](https://raw.githubusercontent.com/myopyxx/k3-garden-build/ff0a0b00980b6a734ba1ee11e9740f54dfeba729/docs/checkpoint-2.4/390x844-day.png)](https://raw.githubusercontent.com/myopyxx/k3-garden-build/ff0a0b00980b6a734ba1ee11e9740f54dfeba729/docs/checkpoint-2.4/390x844-day.png) | [![Ночь, 390 × 844](https://raw.githubusercontent.com/myopyxx/k3-garden-build/ff0a0b00980b6a734ba1ee11e9740f54dfeba729/docs/checkpoint-2.4/390x844-night.png)](https://raw.githubusercontent.com/myopyxx/k3-garden-build/ff0a0b00980b6a734ba1ee11e9740f54dfeba729/docs/checkpoint-2.4/390x844-night.png) |

## Что проверено

- Сад в обычном режиме занимает примерно 89,9% кадра на 1280 × 720 и 91,5% на 1920 × 1080. Оценка вычитает из окна площадь прямоугольников дока с ушками, двух верхних панелей, реплики, имён, Мурр-шкалы и просьбы дня. Тени и прозрачность отдельно не учитываются.
- На 390 × 844 положение и размеры пары котиков, дома, луны, шкалы и обеих панелей совпадают с `71a5d2d`. Положение лепестков, моргание и другие анимации могут отличаться.
- В широком окне док содержит семь кнопок и один «Гардероб» до и после открытия раздельных нарядов. Проверены возврат в мобильную вёрстку, движение камеры, отключение движения, поглаживание и свет в доме.

## Как повторить

Использованы Chromium 156 на Linux, масштаб 1× и локальные шрифты. Тест создаёт изолированный профиль игрока с 128 каплями и 12 звёздами. Дата в игре — 22 сентября 2026 года, время — 12:30 и 21:30 UTC. Внешние запросы заблокированы.

Из корня проекта с установленными зависимостями и Chromium выполните следующие команды. При необходимости укажите свой путь к браузеру.

```sh
python3 src/main/lint.py
python3 src/main/build.py
export CHROMIUM_PATH=/usr/bin/chromium
node src/tests/garden-checkpoint.js /tmp/garden-2.4
git show 71a5d2d:index.html > /tmp/garden-reference.html
node src/tests/garden-checkpoint.js /tmp/garden-reference /tmp/garden-reference.html mobile
```

Контрольная точка охватывает главный экран. Боковые инспекторы, клавиатурное управление и адаптация уровней остаются на следующих подэтапах.
