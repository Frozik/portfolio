import { fireEvent, render, screen } from '@testing-library/react';

import { SunStore } from '../../application/SunStore';
import { BenchmarkPanel } from './BenchmarkPanel';

describe('BenchmarkPanel', () => {
  it('folds the results away and back, keeping its buttons in reach', () => {
    render(<BenchmarkPanel store={new SunStore()} />);
    const panel = screen.getByTestId('benchmark-panel');
    const toggle = screen.getByTestId('benchmark-panel-toggle');

    fireEvent.click(toggle);

    expect(panel.getAttribute('data-state')).toBe('collapsed');
    expect(toggle.getAttribute('aria-expanded')).toBe('false');
    expect(screen.queryByTestId('benchmark-panel-results')).toBeNull();
    expect(screen.getAllByRole('button')).toHaveLength(3);

    fireEvent.click(toggle);

    expect(panel.getAttribute('data-state')).toBe('expanded');
    expect(toggle.getAttribute('aria-expanded')).toBe('true');
    expect(screen.getByTestId('benchmark-panel-results')).toBeTruthy();
  });
});
