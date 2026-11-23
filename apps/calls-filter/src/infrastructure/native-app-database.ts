import { CALL_SCREENING } from '../../modules/call-screening/src/CallScreeningModule';
import type { IAppDatabase } from './app-database';

/** The native side fills the catalogue from the table the APK ships, without crossing the bridge. */
export const NATIVE_NUMBERING_SEED = (): Promise<void> => CALL_SCREENING.numberingPrepare();

export const NATIVE_APP_DATABASE: IAppDatabase = {
  query: (sql, args = []) => CALL_SCREENING.databaseQuery(sql, args),
  run: statements => CALL_SCREENING.databaseRun(statements),
};
