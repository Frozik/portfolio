import 'fake-indexeddb/auto';

import { getNowISO8601 } from '@frozik/utils/date/now';
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';

import { RootStore } from '../../../app/stores/RootStore';
import { StoreProvider } from '../../../app/stores/StoreContext';
import type { ParticipantId, RoomId } from '../domain/types';
import { createConfRoomIndexRepo } from '../infrastructure/conf-room-index-repo';
import { ConfLobby } from './ConfLobby';

const ROOM_ID = '6f1c2a54-3b7e-4d9a-8c10-2e5f7a9b0c31' as RoomId;
const OWNER_ID = 'owner' as ParticipantId;

function renderLobby(rootStore: RootStore) {
  return render(
    <StoreProvider value={rootStore}>
      <MemoryRouter>
        <ConfLobby />
      </MemoryRouter>
    </StoreProvider>
  );
}

function roomLinks(): readonly HTMLElement[] {
  return screen
    .queryAllByRole('link')
    .filter(link => link.getAttribute('href') === `/conf/${ROOM_ID}`);
}

describe('ConfLobby', () => {
  it('lists the remembered rooms again when the user comes back from a room', async () => {
    const repo = await createConfRoomIndexRepo();
    await repo.add(ROOM_ID, getNowISO8601(), OWNER_ID);
    const rootStore = new RootStore();
    const firstVisit = renderLobby(rootStore);
    await vi.waitFor(() => expect(roomLinks()).toHaveLength(1));
    firstVisit.unmount();

    renderLobby(rootStore);

    expect(roomLinks()).toHaveLength(1);
  });
});
