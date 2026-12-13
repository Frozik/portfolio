import type { TranslationOf } from '../../../../shared/i18n/types';
import type { transportTranslationsEn } from './en';

export const transportTranslationsRu: TranslationOf<typeof transportTranslationsEn> = {
  kicker: 'transport / http3 · webtransport',
  headlinePrimary: 'Один транспорт:',
  headlineAccent: 'HTTP/3 сначала, WebSocket — когда иначе нельзя.',
  subtitle:
    'Connect RPC поверх WebTransport: JSON для сообщений, бинарный protobuf для байтов, один поток на вызов. Если UDP заблокирован, те же вызовы идут через мультиплексированный WebSocket с тем же управлением потоком.',
  connection: {
    title: 'Подключение',
    states: {
      idle: 'Ещё не подключено',
      connecting: 'Подключение…',
      open: (protocol: string) => `Открыто через ${protocol}`,
      failed: (reason: string) => `Ошибка: ${reason}`,
    },
    protocols: { http3: 'HTTP/3 (WebTransport)', websocket: 'WebSocket' },
    http3Failure: {
      unsupported: 'HTTP/3 не сработал: в этом браузере нет WebTransport.',
      refused: (message: string, afterMs: number) =>
        `HTTP/3 не сработал: браузер отказался от рукопожатия через ${afterMs} мс («${message}»). Почему — странице он не сообщает.`,
      timeout: (afterMs: number) =>
        `HTTP/3 не сработал: по UDP за ${afterMs} мс ничего не вернулось.`,
      noStream: (afterMs: number) =>
        `HTTP/3 не сработал: сессия открылась, но сервер не дал открыть поток за ${afterMs} мс.`,
      culpritsHeading: 'Что обычно мешает HTTP/3 (он идёт по UDP, порт 443):',
      culprits: [
        'блокировщик рекламы или антивирус, фильтрующий трафик браузера (AdGuard и подобные): добавьте этот сайт в его исключения или выключите его для браузера;',
        'VPN или корпоративный фильтр (Cisco Secure Client и подобные): попробуйте без него;',
        'файрвол или сеть, где UDP закрыт (офис, гостиница, мобильный оператор): попробуйте другую сеть;',
        'сервер сейчас не отвечает по HTTP/3.',
      ],
    },
    modes: { auto: 'Авто', http3: 'Только HTTP/3', websocket: 'Только WebSocket' },
    modeHint:
      '«Авто» сначала пробует HTTP/3, а если он не открылся — WebSocket, и пишет почему; остальные режимы задают путь жёстко.',
    wireFormats: { binary: 'BIN', json: 'JSON' },
    wireFormatHint:
      'BIN — protobuf. JSON — для отладки: вызовы без байтов идут в JSON, а в WebSocket каждое сообщение, кроме сырых байтов файла, — читаемый текст в DevTools.',
  },
  plot: {
    title: 'График функции',
    expression: 'f(x) =',
    expressionHint:
      'Одна переменная x; + − * / ^, неявное умножение (2x, 3(x+1)), sin cos tan sqrt abs ln log exp, pi, e.',
    xMin: 'x от',
    xMax: 'до',
    submit: 'Построить',
    inputErrors: {
      'expression-empty': 'Введите функцию от x.',
      'expression-too-long': 'Слишком длинное выражение.',
      'invalid-range': 'Диапазон должен идти от меньшего x к большему.',
    },
    expressionErrors: {
      empty: 'Пустое выражение',
      'too-long': 'Слишком длинное выражение',
      'too-deep': 'Слишком много вложенных скобок',
      'unexpected-character': 'Неожиданный символ',
      'invalid-number': 'Некорректное число',
      'unknown-identifier': 'Неизвестное имя',
      'unexpected-token': 'Здесь это не ожидалось',
      'unexpected-end': 'Выражение обрывается',
      unknown: 'Сервер не смог его прочитать',
    },
    waiting: 'Запрашиваем у сервера видимое окно…',
    lastSample: (points: number, ms: number) =>
      `последнее окно: ${points} точек за ${Math.round(ms)} мс`,
    navigationHint:
      'Колесо или щипок — масштаб, перетаскивание — сдвиг: каждое новое окно сервер считает заново, одна точка на 10 физических пикселей.',
    chartLabel: 'График посчитанной функции',
  },
  echo: {
    title: 'Эхо файла',
    description:
      'Файл уходит на сервер и сразу возвращается в выбранный вами файл. Ничего не хранится: сервер держит один фрагмент за раз, а медленный диск замедляет отправку.',
    pick: 'Файл для эха',
    start: 'Запустить эхо',
    cancel: 'Отменить',
    limits: (maxBytes: string, rate: string) => `До ${maxBytes}, не быстрее ${rate}`,
    sent: 'Отправлено',
    received: 'Получено',
    speed: 'Скорость',
    strategy: {
      'file-system-access': 'сохранение через диалог файла',
      'service-worker-download': 'сохранение потоковой загрузкой',
      'blob-download': 'сохранение загрузкой',
    },
    tooLarge: (size: string, limit: string) => `Файл весит ${size}, а предел — ${limit}.`,
    noStreamingSave:
      'Этот браузер умеет сохранить файл, только целиком держа его в памяти, а эхо так не делает. Попробуйте Chromium или Firefox либо перезагрузите страницу, чтобы её подхватил service worker.',
    cancelled: 'Отменено.',
    results: 'Завершённые прогоны',
    columns: {
      protocol: 'Протокол',
      size: 'Объём файла',
      speed: 'Скорость',
      verdict: 'Проверка',
    },
    verdictShort: {
      intact: 'Целый',
      'size-mismatch': 'Размер не совпал',
      'checksum-mismatch': 'Байты изменились',
    },
    unknownProtocol: 'транспорт неизвестен (сессия уже оборвалась)',
  },
  failures: {
    trace: {
      label: 'Trace ID',
      copy: 'Скопировать trace ID',
      copied: 'Скопировано',
      copyFailed: 'Не удалось скопировать',
    },
    refused: (message: string) => `Отказано: ${message}`,
    quota: (message: string) => `Превышен предел: ${message}`,
    unreachable: (message: string) =>
      message === '' ? 'Нет ответа от сервера.' : `Нет ответа: ${message}`,
  },
};
