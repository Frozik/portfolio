import { isFailValueDescriptor, matchValueDescriptor } from '@frozik/utils/value-descriptors/utils';
import { PAPER_GRID_BACKGROUND_STYLE } from '@frozik/utils/webgpu/paperGrid';
import { isNil } from 'lodash-es';
import { observer } from 'mobx-react-lite';
import { memo, useCallback, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useEventCallback } from 'usehooks-ts';
import { useFeatureAgentTools } from '../../../app/components/TopNavAgentToolsContext';
import { useRegisterTopNavBack } from '../../../app/components/TopNavBackContext';
import { ValueDescriptorFail } from '../../../shared/components/ValueDescriptorFail';
import { useSudokuStore } from '../application/useSudokuStore';
import type { SudokuDifficulty, ToolMode } from '../domain/types';
import type { DifficultyOption } from './components/DifficultyPicker';
import { DifficultyPicker } from './components/DifficultyPicker';
import { SudokuField } from './components/SudokuField';
import { sudokuT } from './translations';

const DIFFICULTY_OPTIONS: readonly DifficultyOption[] = [
  { value: 'easy', ...sudokuT.difficulty.easy, level: 1 },
  { value: 'medium', ...sudokuT.difficulty.medium, level: 2 },
  { value: 'hard', ...sudokuT.difficulty.hard, level: 3 },
  { value: 'expert', ...sudokuT.difficulty.expert, level: 4 },
];

export const Sudoku = observer(() => {
  const store = useSudokuStore();
  const navigate = useNavigate();

  const { puzzle } = useParams<{ puzzle: string | undefined }>();

  useEffect(() => {
    if (isNil(puzzle)) {
      store.resetPuzzle();
    } else {
      store.loadPuzzle(puzzle);
    }
  }, [puzzle, store]);

  const handleClickCell = useEventCallback((row: number, column: number) =>
    store.applyTool(row, column)
  );

  const handleSelectToolValue = useEventCallback((value: number) => store.setToolValue(value));

  const handleSelectToolMode = useEventCallback((mode: ToolMode) => store.setToolMode(mode));

  const handleMarkField = useEventCallback(() => store.markField());

  const openPuzzle = useEventCallback((generatedPuzzle: string) =>
    navigate(`/sudoku/${generatedPuzzle}`)
  );

  const loadAgentTools = useCallback(
    () =>
      import('../application/sudoku-agent-tools').then(module =>
        module.createSudokuAgentTools(store, openPuzzle)
      ),
    [store, openPuzzle]
  );
  useFeatureAgentTools(loadAgentTools);

  const handleSelectPuzzleDifficulty = useEventCallback((difficulty: SudokuDifficulty) =>
    openPuzzle(store.createPuzzle(difficulty))
  );

  const handleRestartGame = useEventCallback(() => navigate('/sudoku'));

  const isSolvingPuzzle = !isNil(puzzle);

  const handleRestorePreviousState = useEventCallback(() => store.restorePreviousState());

  const handleRestartPuzzle = useEventCallback(() => store.restartPuzzle());

  return (
    <div
      className="flex size-full min-h-0 select-none flex-col items-center overflow-auto *:my-auto"
      style={PAPER_GRID_BACKGROUND_STYLE}
    >
      {isSolvingPuzzle && <SudokuBackNav onBack={handleRestartGame} />}
      {matchValueDescriptor(store.field, {
        synced: ({ value: field }) => (
          <SudokuField
            field={field}
            tool={store.tool}
            hasHistory={store.hasHistory}
            onRestorePreviousState={handleRestorePreviousState}
            onClickCell={handleClickCell}
            onSelectToolValue={handleSelectToolValue}
            onSelectToolMode={handleSelectToolMode}
            onMarkField={handleMarkField}
            onExitGame={handleRestartGame}
            onRestartGame={handleRestartPuzzle}
          />
        ),
        unsynced: vd =>
          isFailValueDescriptor(vd) ? (
            <ValueDescriptorFail fail={vd.fail} />
          ) : (
            <DifficultyPicker
              options={DIFFICULTY_OPTIONS}
              onSelect={handleSelectPuzzleDifficulty}
            />
          ),
      })}
    </div>
  );
});

const SudokuBackNav = memo(({ onBack }: { readonly onBack: () => void }) => {
  useRegisterTopNavBack({
    label: sudokuT.nav.backToDifficultyLabel,
    onActivate: onBack,
  });
  return null;
});
