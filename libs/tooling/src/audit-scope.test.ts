import type { IAuditReport } from './audit-scope.ts';
import { blockingAdvisories } from './audit-scope.ts';

const ANDROID = ['apps/calls-filter', 'apps/vault-native'];

function advisory(
  severity: 'moderate' | 'high' | 'critical',
  packageName: string,
  paths: readonly string[]
) {
  return {
    module_name: packageName,
    severity,
    github_advisory_id: `GHSA-${packageName}`,
    title: `${packageName} is vulnerable`,
    url: `https://github.com/advisories/GHSA-${packageName}`,
    findings: [{ version: '1.0.0', paths }],
  };
}

const report: IAuditReport = {
  advisories: {
    '1': advisory('critical', 'cross-spawn', [
      'apps__calls-filter>expo>@expo/cli>cross-spawn',
      'apps__vault-native>expo>@expo/cli>cross-spawn',
    ]),
    '2': advisory('high', 'react-router', ['apps__portfolio>react-router-dom>react-router']),
    '3': advisory('high', 'ws', [
      'apps__calls-filter>react-native>ws',
      'apps__communication>socket.io>engine.io>ws',
    ]),
    '4': advisory('moderate', 'nanoid', ['apps__portfolio>nanoid']),
  },
};

describe('blockingAdvisories', () => {
  it("keeps an advisory only the Android apps ship out of the site's audit", () => {
    const blocking = blockingAdvisories(report, 'high', { kind: 'except', folders: ANDROID });

    expect(blocking.map(entry => entry.packageName)).toEqual(['react-router', 'ws']);
  });

  it("fails the Android apps' audit on what they ship, naming the apps that reach it", () => {
    const blocking = blockingAdvisories(report, 'high', { kind: 'only', folders: ANDROID });

    expect(blocking.map(entry => [entry.packageName, entry.reachedFrom])).toEqual([
      ['cross-spawn', ['apps/calls-filter', 'apps/vault-native']],
      ['ws', ['apps/calls-filter']],
    ]);
  });

  it('lets an advisory below the level pass', () => {
    const blocking = blockingAdvisories(report, 'critical', { kind: 'except', folders: ANDROID });

    expect(blocking).toEqual([]);
  });

  it('finds nothing in a report without advisories', () => {
    expect(blockingAdvisories({}, 'high', { kind: 'only', folders: ANDROID })).toEqual([]);
  });
});
