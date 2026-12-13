export const sudokuTranslationsEn = {
  picker: {
    title: 'Sudoku',
    subtitle: 'The classic 9×9. Pick a difficulty — every puzzle is generated fresh.',
  },
  difficulty: {
    easy: { label: 'Easy', hint: 'Plenty of givens — singles carry you through.' },
    medium: { label: 'Medium', hint: 'Fewer givens; candidate marks start to matter.' },
    hard: { label: 'Hard', hint: 'A sparse board: look for pairs and chains.' },
    expert: { label: 'Expert', hint: 'The bare minimum of givens. Bring patience.' },
  },
  solved: {
    kicker: 'Puzzle solved',
    title: 'Congratulations!',
    description: 'Every row, column and box holds all nine digits.',
    stay: 'Stay on the board',
    close: 'Close',
    pickAnother: 'Choose a new puzzle',
  },
  nav: {
    backToDifficultyLabel: 'Back to difficulty',
  },
  controls: {
    restartPuzzle: 'Restart puzzle',
    undoLastMove: 'Undo last move',
    penMode: 'Pen mode',
    candidateMarks: 'Candidate marks',
  },
} as const;
