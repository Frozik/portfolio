import type { TranslationOf } from '../../../../shared/i18n/types';
import type { sudokuTranslationsEn } from './en';

export const sudokuTranslationsRu: TranslationOf<typeof sudokuTranslationsEn> = {
  picker: {
    title: 'Судоку',
    subtitle: 'Классическое поле 9×9. Выберите сложность — каждая головоломка генерируется заново.',
  },
  difficulty: {
    easy: { label: 'Лёгкий', hint: 'Много подсказок — хватает простых одиночек.' },
    medium: { label: 'Средний', hint: 'Подсказок меньше, пригодятся пометки-кандидаты.' },
    hard: { label: 'Сложный', hint: 'Редкое поле: ищите пары и цепочки.' },
    expert: { label: 'Эксперт', hint: 'Минимум подсказок. Понадобится терпение.' },
  },
  solved: {
    kicker: 'Головоломка решена',
    title: 'Поздравляем!',
    description: 'В каждой строке, столбце и блоке стоят все девять цифр.',
    stay: 'Остаться на поле',
    close: 'Закрыть',
    pickAnother: 'Выбрать новую',
  },
  nav: {
    backToDifficultyLabel: 'Назад к выбору сложности',
  },
  controls: {
    restartPuzzle: 'Начать заново',
    undoLastMove: 'Отменить последний ход',
    penMode: 'Режим ручки',
    candidateMarks: 'Пометки-кандидаты',
  },
};
