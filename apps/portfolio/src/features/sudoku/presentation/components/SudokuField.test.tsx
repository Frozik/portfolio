import { matchValueDescriptor } from '@frozik/utils/value-descriptors/utils';
import { act, fireEvent, render, screen } from '@testing-library/react';

import { applyToolToFieldReducer, loadField } from '../../domain/services';
import type { IField, ITool } from '../../domain/types';
import { sudokuT } from '../translations';
import { SudokuField } from './SudokuField';

const ONE_CELL_LEFT =
  '034678912672195348198342567859761423426853791713924856961537284287419635345286179';
const PEN_FIVE: ITool = { mode: 'pen', value: 5 };

function fieldOf(data: string): IField {
  return matchValueDescriptor(loadField(data), {
    synced: ({ value }) => value,
    unsynced: () => {
      throw new Error('the test puzzle must load');
    },
  });
}

function renderField(field: IField, onExitGame: VoidFunction = vi.fn()) {
  const props = {
    tool: PEN_FIVE,
    hasHistory: true,
    onRestorePreviousState: vi.fn(),
    onClickCell: vi.fn(),
    onSelectToolValue: vi.fn(),
    onSelectToolMode: vi.fn(),
    onMarkField: vi.fn(),
    onExitGame,
    onRestartGame: vi.fn(),
  };
  const view = render(<SudokuField field={field} {...props} />);
  return {
    solve: () =>
      view.rerender(
        <SudokuField field={applyToolToFieldReducer(field, PEN_FIVE, 0, 0)} {...props} />
      ),
  };
}

describe('SudokuField', () => {
  it('stays quiet while the puzzle is unsolved', () => {
    renderField(fieldOf(ONE_CELL_LEFT));

    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('congratulates the player once the last digit lands, and lets them stay on the board', () => {
    const { solve } = renderField(fieldOf(ONE_CELL_LEFT));

    solve();
    expect(screen.getByRole('dialog')).toBeDefined();

    act(() => fireEvent.click(screen.getByRole('button', { name: sudokuT.solved.stay })));
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('takes the player back to the difficulty picker from the congratulation', () => {
    const onExitGame = vi.fn();
    const { solve } = renderField(fieldOf(ONE_CELL_LEFT), onExitGame);

    solve();
    act(() => fireEvent.click(screen.getByRole('button', { name: sudokuT.solved.pickAnother })));

    expect(onExitGame).toHaveBeenCalledOnce();
  });
});
