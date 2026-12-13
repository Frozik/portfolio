import type { SaveData } from '../hangar/save-data';

export interface ISaveStorage {
  read(): SaveData;
  write(save: SaveData): void;
}
