/**
 * Relations comparison test — shunshi-bazi-core vs cantian-tymext.
 *
 * Runs both implementations on the 5 shunshi golden cases and diffs the
 * 刑冲合会 output after normalization.
 *
 * NOTE: The on-disk path below still reads `/fatemind/...` because that's
 * the real directory name on the author's machine. `fatemind` is the old
 * internal name for shunshi — the repo was never renamed on disk.
 *
 * Run: npx tsx tests/relations-vs-cantian.test.ts
 *
 * Normalization: relations are reduced to a canonical set keyed by
 *   `${sortedChars}:${relationType}`
 * so that order-variants ("午卯相破" vs "卯午相破") collapse to one entry.
 *
 * Expected differences (documented, not bugs):
 *   - cantian may emit 自刑 (辰辰/午午/酉酉/亥亥) which shunshi does NOT.
 *   - cantian may emit 拱/双合/双冲/伏吟 which shunshi does NOT.
 *   - cantian may emit 半三合 which shunshi does NOT.
 * These show up under "cantian only" and are warnings, not failures.
 */

import { readFileSync } from 'node:fs';
import { calculateRelation, type PillarRelation } from 'cantian-tymext';
import { getBaziChart } from '../src/index.js';

const GOLDEN_PATH =
  '/Users/yingxuegu/Documents/project/fatemind/packages/bazi/tests/merged_test.json';

// ─── types (shared with parity.test.ts) ─────────────────────────────

interface Pillar {
  gan_zhi: string;
  tian_gan: string;
  di_zhi: string;
}
interface Case {
  basic_info: { gender: string; solar_birth: string };
  four_pillars: {
    year_pillar: Pillar; month_pillar: Pillar;
    day_pillar: Pillar; hour_pillar: Pillar;
  };
}

function parseSolarBirth(s: string) {
  const m = s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})\s+(\d{1,2}):(\d{1,2})/);
  if (!m) throw new Error(`Cannot parse: ${s}`);
  return {
    year: +m[1], month: +m[2], day: +m[3], hour: +m[4], minute: +m[5],
  };
}

// ─── normalization ─────────────────────────────────────────────────

/**
 * Canonicalize a pair-wise relation into `${sortedChars}:${type}`.
 * Handles both shunshi format ("午卯相破", "甲克戊") and cantian variants
 * ("午未合火" with trailing element char, "庚丙相尅" with 尅 variant).
 * Returns null for unhandled forms (e.g. cantian "辰子半合水").
 */
function canonicalize(rel: string): string | null {
  // "XX相{合|冲|刑|害|破|尅}" or "XX{合|冲|刑|害|破|尅}[元素?]" or "XX暗合"
  // Cantian sometimes omits 相 and appends the element (e.g. "午未合火").
  const m2 = rel.match(/^(.)(.)(?:相)?(合|冲|刑|害|破|尅|克|暗合)(?:.)?$/);
  if (m2) {
    const a = m2[1];
    const b = m2[2];
    let type = m2[3];
    if (type === '暗合') type = '合';
    if (type === '尅') type = '克';
    const [x, y] = [a, b].sort();
    return `${x}${y}:${type}`;
  }
  // shunshi 天干相克 short form: "甲克戊"
  const m3 = rel.match(/^(.)克(.)$/);
  if (m3) {
    const a = m3[1];
    const b = m3[2];
    const [x, y] = [a, b].sort();
    return `${x}${y}:克`;
  }
  return null;
}

/**
 * Our output: flat arrays `{ 天干: string[], 地支: string[] }`.
 */
function ourRelationSet(
  ours: { 天干: string[]; 地支: string[] },
): { gan: Set<string>; zhi: Set<string> } {
  const gan = new Set<string>();
  const zhi = new Set<string>();
  for (const r of ours.天干) {
    const c = canonicalize(r);
    if (c) gan.add(c);
  }
  for (const r of ours.地支) {
    const c = canonicalize(r);
    if (c) zhi.add(c);
  }
  return { gan, zhi };
}

/**
 * Cantian output: per-pillar nested map, each relation emitted from BOTH
 * pillars (so "午卯相破" appears under 年.破 and "卯午相破" under 月.破).
 * Dedupe via canonical key.
 *
 * Additionally ignore cantian-only extras (拱/双合/双冲/伏吟) since
 * shunshi doesn't compute them.
 */
function cantianRelationSet(
  c: Record<string, PillarRelation>,
): { gan: Set<string>; zhi: Set<string>; extras: string[] } {
  const gan = new Set<string>();
  const zhi = new Set<string>();
  const extras: string[] = [];

  for (const pillar of Object.values(c)) {
    for (const [, items] of Object.entries(pillar.天干)) {
      for (const it of items) {
        const k = canonicalize(it.知识点);
        if (k) gan.add(k);
      }
    }
    for (const [relType, items] of Object.entries(pillar.地支)) {
      for (const it of items) {
        const k = canonicalize(it.知识点);
        if (k) zhi.add(k);
        else if (relType === '半合') extras.push(`半合:${it.知识点}`);
      }
    }
    if (pillar.拱) extras.push(`拱:${pillar.拱.知识点}`);
    if (pillar.双合) extras.push(...pillar.双合.map((x) => `双合:${x.知识点}`));
    if (pillar.双冲) extras.push(...pillar.双冲.map((x) => `双冲:${x.知识点}`));
    if (pillar.伏吟) extras.push(...pillar.伏吟.map((x) => `伏吟:${x.知识点}`));
  }
  return { gan, zhi, extras: [...new Set(extras)] };
}

// ─── diff ──────────────────────────────────────────────────────────

function diffSets(
  label: string,
  ours: Set<string>,
  theirs: Set<string>,
): { missing: string[]; extra: string[]; label: string } {
  const missing = [...theirs].filter((x) => !ours.has(x)).sort();
  const extra = [...ours].filter((x) => !theirs.has(x)).sort();
  return { label, missing, extra };
}

// ─── main ──────────────────────────────────────────────────────────

const cases: Case[] = JSON.parse(readFileSync(GOLDEN_PATH, 'utf-8'));
console.log(
  `刑冲合会 parity: shunshi-bazi-mcp vs cantian-tymext (${cases.length} cases)`,
);
console.log('─'.repeat(70));

let totalCoreDiffs = 0;
let casesPassed = 0;

for (const c of cases) {
  const { year, month, day, hour, minute } = parseSolarBirth(c.basic_info.solar_birth);
  const genderInt: 0 | 1 = c.basic_info.gender === '乾造' ? 1 : 0;

  const result = getBaziChart({
    year, month, day, hour, minute,
    gender: genderInt, useTrueSolarTime: false,
  });

  const fp = c.four_pillars;
  const cantianOut = calculateRelation({
    年: { 天干: fp.year_pillar.tian_gan, 地支: fp.year_pillar.di_zhi },
    月: { 天干: fp.month_pillar.tian_gan, 地支: fp.month_pillar.di_zhi },
    日: { 天干: fp.day_pillar.tian_gan, 地支: fp.day_pillar.di_zhi },
    时: { 天干: fp.hour_pillar.tian_gan, 地支: fp.hour_pillar.di_zhi },
  });

  const ours = ourRelationSet(result.八字.刑冲合会);
  const theirs = cantianRelationSet(cantianOut);

  const label = `${c.basic_info.solar_birth} ${genderInt === 1 ? '男' : '女'}`;
  console.log(`\n▸ ${label}  (${result.八字.四柱})`);

  const ganDiff = diffSets('天干', ours.gan, theirs.gan);
  const zhiDiff = diffSets('地支', ours.zhi, theirs.zhi);

  const coreDiffs = ganDiff.missing.length + zhiDiff.missing.length
                  + ganDiff.extra.length + zhiDiff.extra.length;

  if (coreDiffs === 0) {
    console.log(`  ✅ 天干/地支 relations match (${ours.gan.size} gan + ${ours.zhi.size} zhi)`);
    casesPassed++;
  } else {
    console.log(`  ❌ ${coreDiffs} relation diffs:`);
    for (const d of [ganDiff, zhiDiff]) {
      if (d.missing.length > 0) {
        console.log(`     ${d.label} 我们缺: ${d.missing.join(', ')}`);
      }
      if (d.extra.length > 0) {
        console.log(`     ${d.label} 我们多: ${d.extra.join(', ')}`);
      }
    }
    totalCoreDiffs += coreDiffs;
  }

  if (theirs.extras.length > 0) {
    console.log(`  ⚠  cantian extras (shunshi 不计算): ${theirs.extras.join(', ')}`);
  }
}

console.log('\n' + '─'.repeat(70));
console.log(
  totalCoreDiffs === 0
    ? `✅ ALL ${cases.length} CASES PASSED — 刑冲合会 matches cantian (ignoring cantian-only 拱/双合/双冲/伏吟).`
    : `❌ ${casesPassed}/${cases.length} passed, ${totalCoreDiffs} relation diffs total.`,
);
process.exit(totalCoreDiffs === 0 ? 0 : 1);
