import { PROJECT_ROUTES } from './contentData';
import { PROJECT_CARD_ORDER, projectsOf } from './projectGroups';

describe('project subsections', () => {
  it('list every project of the landing exactly once', () => {
    expect(PROJECT_CARD_ORDER.toSorted((left, right) => left.id.localeCompare(right.id))).toEqual(
      PROJECT_ROUTES.toSorted((left, right) => left.id.localeCompare(right.id))
    );
  });

  it('gather the games under killing time on a flight', () => {
    expect(projectsOf('inFlight').map(entry => entry.id)).toEqual([
      'sudoku',
      'stereometry',
      'tanks',
      'space-golf',
      'space-shooter',
    ]);
  });
});
