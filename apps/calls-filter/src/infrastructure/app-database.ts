import type {
  INativeSqlStatement,
  TNativeSqlValue,
} from '../../modules/call-screening/src/CallScreening.types';

export type TSqlRow = Readonly<Record<string, TNativeSqlValue>>;

/**
 * The app's one database, owned by the native side: the screening service and the screens share
 * its one connection. Its schema is the SQL files in the module's `assets/database`.
 */
export interface IAppDatabase {
  query(sql: string, args?: readonly string[]): Promise<readonly TSqlRow[]>;
  /** Every statement, in one transaction. */
  run(statements: readonly INativeSqlStatement[]): Promise<void>;
}
