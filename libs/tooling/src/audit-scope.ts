const SEVERITY_RANK = { info: 0, low: 1, moderate: 2, high: 3, critical: 4 } as const;

export type TSeverity = keyof typeof SEVERITY_RANK;

interface IAuditFinding {
  readonly version: string;
  readonly paths: readonly string[];
}

interface IAuditAdvisory {
  readonly module_name: string;
  readonly severity: TSeverity;
  readonly github_advisory_id: string;
  readonly title: string;
  readonly url: string;
  readonly findings: readonly IAuditFinding[];
}

export interface IAuditReport {
  readonly advisories?: Readonly<Record<string, IAuditAdvisory>>;
}

/** Workspace folders the audit answers for: only these, or everything but these. */
export type TAuditScope =
  | { readonly kind: 'only'; readonly folders: readonly string[] }
  | { readonly kind: 'except'; readonly folders: readonly string[] };

export interface IBlockingAdvisory {
  readonly id: string;
  readonly packageName: string;
  readonly severity: TSeverity;
  readonly title: string;
  readonly url: string;
  /** The workspace folders that reach the vulnerable package. */
  readonly reachedFrom: readonly string[];
}

/** `pnpm audit` names a workspace folder by its path with `/` spelled `__`. */
function importerFolder(path: string): string {
  const [importer = ''] = path.split('>');
  return importer.replaceAll('__', '/');
}

function inScope(folder: string, scope: TAuditScope): boolean {
  return scope.folders.includes(folder) === (scope.kind === 'only');
}

/**
 * The advisories at or above `level` that reach a production dependency of a
 * folder in scope — so a vulnerability only the Android apps ship fails their
 * checks, not the site's deploy, and the other way round.
 */
export function blockingAdvisories(
  report: IAuditReport,
  level: TSeverity,
  scope: TAuditScope
): readonly IBlockingAdvisory[] {
  return Object.values(report.advisories ?? {})
    .filter(advisory => SEVERITY_RANK[advisory.severity] >= SEVERITY_RANK[level])
    .map(advisory => ({
      id: advisory.github_advisory_id,
      packageName: advisory.module_name,
      severity: advisory.severity,
      title: advisory.title,
      url: advisory.url,
      reachedFrom: [
        ...new Set(
          advisory.findings
            .flatMap(finding => finding.paths)
            .map(importerFolder)
            .filter(folder => inScope(folder, scope))
        ),
      ].sort(),
    }))
    .filter(advisory => advisory.reachedFrom.length > 0);
}

export function isSeverity(value: string): value is TSeverity {
  return Object.hasOwn(SEVERITY_RANK, value);
}
