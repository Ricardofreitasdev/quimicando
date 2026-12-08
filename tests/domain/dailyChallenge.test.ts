import { describe, expect, it } from 'vitest';
import { listDailyCandidates, pickDailyTarget } from '../../src/domain/daily/dailyChallenge';

const levelTargets = [
  { targetSymbol: 'H', targetMassNumber: 1 },
  { targetSymbol: 'C', targetMassNumber: 12 },
  { targetSymbol: 'C', targetMassNumber: 12 },
  { targetSymbol: 'C', targetMassNumber: 14 },
];

describe('dailyChallenge', () => {
  it('remove alvos repetidos', () => {
    expect(listDailyCandidates(levelTargets)).toHaveLength(3);
  });

  it('sorteia sempre o mesmo alvo para o mesmo dia', () => {
    const candidates = listDailyCandidates(levelTargets);
    expect(pickDailyTarget('2026-12-08', candidates)).toEqual(
      pickDailyTarget('2026-12-08', candidates),
    );
  });

  it('varia ao longo dos dias', () => {
    const candidates = listDailyCandidates(levelTargets);
    const pickedKeys = new Set(
      Array.from({ length: 14 }, (_, dayIndex) => {
        const day = `2026-12-${String(dayIndex + 1).padStart(2, '0')}`;
        const target = pickDailyTarget(day, candidates);
        return `${target.targetSymbol}-${target.targetMassNumber}`;
      }),
    );
    expect(pickedKeys.size).toBeGreaterThan(1);
  });
});
