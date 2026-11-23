import type { ITexts } from './texts';

/** The words of updating the number ranges from a site, in Russian. */
export const RU_NUMBERING_UPDATE: ITexts['numberingUpdate'] = {
  title: 'База номеров',
  what: 'Какому оператору и региону принадлежит номер и из какого он диапазона — пула, с которого звонит колл-центр. Каждый сайт отвечает за свою часть номеров; приложение читает его по странице раз в две секунды, загрузку можно поставить на паузу и продолжить, а эта часть базы меняется, только когда прочитаны все страницы.',
  scope: (source, prefixes) => `${source} · ${prefixes.map(prefix => `+${prefix}…`).join(', ')}`,
  updated: moment => `Обновлена ${moment}`,
  never: 'Как в поставке приложения',
  update: 'Обновить',
  pause: 'Пауза',
  resume: 'Продолжить',
  discard: 'Отменить загрузку',
  listing: 'Запрашиваю список кодов…',
  running: (done, total) => `Страница ${done} из ${total}`,
  paused: (done, total) => `Пауза на странице ${done} из ${total}`,
  failure: {
    offline: 'Нет сети — продолжите, когда она появится',
    http: status => `Сайт ответил ${status} — продолжите чуть позже`,
    unreadable: source => `${source} изменил страницы; чтобы их читать, нужно обновить приложение`,
  },
};
