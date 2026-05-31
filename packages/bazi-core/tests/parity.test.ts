/**
 * Parity test — compare shunshi-bazi-core output against the shunshi Python
 * backend's golden data (问真八字 reference screenshots, hand-labeled into
 * merged_test.json).
 *
 * NOTE: The on-disk path below still reads `/fatemind/...` because that's the
 * real directory name on the author's machine. `fatemind` is the old internal
 * name for shunshi — the repo was never renamed on disk.
 *
 * Run: npx tsx tests/parity.test.ts
 *
 * Uses CLOCK TIME (not true solar time) because the 问真 reference uses clock time.
 * Default sect=1 matches the shunshi backend's ec.setSect(1).
 */

import { readFileSync } from 'node:fs';
import { getBaziChart } from '../src/index.js';

const GOLDEN_PATH =
  '/Users/yingxuegu/Documents/project/fatemind/packages/bazi/tests/merged_test.json';

interface Pillar {
  gan_zhi: string;
  tian_gan: string;
  di_zhi: string;
  na_yin: string;
  cang_gan: string[];
}

interface Case {
  file_path: string;
  basic_info: {
    gender: string; // "乾造" / "坤造"
    solar_birth: string; // "YYYY-MM-DD HH:MM:SS"
    lunar_birth: string;
  };
  four_pillars: {
    year_pillar: Pillar;
    month_pillar: Pillar;
    day_pillar: Pillar & { rizhu?: string };
    hour_pillar: Pillar;
  };
  shi_shen: {
    year: string;
    month: string;
    day: string; // 元男/元女
    hour: string;
  };
  other_info: {
    xun_kong: string; // "年柱：戌亥，月柱：申酉，..."
    shen_sha: Record<string, string[]>;
  };
}

function parseSolarBirth(s: string): {
  year: number; month: number; day: number; hour: number; minute: number;
} {
  // "1990-03-24 10:28:48"
  const m = s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})\s+(\d{1,2}):(\d{1,2})(?::(\d{1,2}))?$/);
  if (!m) throw new Error(`Cannot parse solar_birth: ${s}`);
  return {
    year: parseInt(m[1], 10),
    month: parseInt(m[2], 10),
    day: parseInt(m[3], 10),
    hour: parseInt(m[4], 10),
    minute: parseInt(m[5], 10),
  };
}

function parseXunKong(s: string): Record<string, string> {
  // "年柱：戌亥，月柱：申酉，日柱：午未，时柱：子丑"
  const out: Record<string, string> = {};
  for (const part of s.split('，')) {
    const [k, v] = part.split('：');
    if (k && v) out[k.trim()] = v.trim();
  }
  return out;
}

interface Diff {
  field: string;
  expected: string;
  actual: string;
}

function runCase(c: Case): { name: string; diffs: Diff[]; warnings: string[] } {
  const { solar_birth, gender } = c.basic_info;
  const { year, month, day, hour, minute } = parseSolarBirth(solar_birth);
  const genderInt: 0 | 1 = gender === '乾造' ? 1 : 0;

  const result = getBaziChart({
    year, month, day, hour, minute,
    gender: genderInt,
    useTrueSolarTime: false, // 问真用钟表时间
  });

  const diffs: Diff[] = [];
  const warnings: string[] = [];

  // 四柱
  const fp = c.four_pillars;
  const expectedSz = [
    fp.year_pillar.gan_zhi,
    fp.month_pillar.gan_zhi,
    fp.day_pillar.gan_zhi,
    fp.hour_pillar.gan_zhi,
  ].join(' ');
  if (result.八字.四柱 !== expectedSz) {
    diffs.push({ field: '四柱', expected: expectedSz, actual: result.八字.四柱 });
  }

  // 十神 (主星)
  const ssExpect: Record<string, string> = {
    年柱: c.shi_shen.year,
    月柱: c.shi_shen.month,
    日柱: c.shi_shen.day,
    时柱: c.shi_shen.hour,
  };
  for (const pillar of ['年柱', '月柱', '日柱', '时柱'] as const) {
    const actual = result.八字.柱位详细[pillar].主星;
    const expected = ssExpect[pillar];
    if (actual !== expected) {
      diffs.push({ field: `${pillar}.主星`, expected, actual });
    }
  }

  // 空亡
  const kw = parseXunKong(c.other_info.xun_kong);
  for (const pillar of ['年柱', '月柱', '日柱', '时柱'] as const) {
    const actual = result.八字.柱位详细[pillar].空亡;
    const expected = kw[pillar];
    if (expected && actual !== expected) {
      diffs.push({ field: `${pillar}.空亡`, expected, actual });
    }
  }

  // 纳音 & 藏干
  const pillarMap: Array<[keyof typeof fp, '年柱' | '月柱' | '日柱' | '时柱']> = [
    ['year_pillar', '年柱'],
    ['month_pillar', '月柱'],
    ['day_pillar', '日柱'],
    ['hour_pillar', '时柱'],
  ];
  for (const [exKey, cnKey] of pillarMap) {
    const exp = fp[exKey] as Pillar;
    const act = result.八字.柱位详细[cnKey];
    if (act.纳音 !== exp.na_yin) {
      diffs.push({ field: `${cnKey}.纳音`, expected: exp.na_yin, actual: act.纳音 });
    }
    if (JSON.stringify(act.藏干) !== JSON.stringify(exp.cang_gan)) {
      diffs.push({
        field: `${cnKey}.藏干`,
        expected: JSON.stringify(exp.cang_gan),
        actual: JSON.stringify(act.藏干),
      });
    }
  }

  // 神煞 (port of shensha.py). 问真截图叫"飞刀", 我们统一叫"飞刃"。
  const aliases: Record<string, string> = { 飞刀: '飞刃' };
  for (const [jsKey, cnKey] of [
    ['year', '年柱'], ['month', '月柱'], ['day', '日柱'], ['hour', '时柱'],
  ] as const) {
    const expected = new Set(
      (c.other_info.shen_sha?.[jsKey] ?? []).map((s) => aliases[s] ?? s),
    );
    const actual = new Set(result.八字.柱位详细[cnKey].神煞);
    const missing = [...expected].filter((s) => !actual.has(s)).sort();
    const extra = [...actual].filter((s) => !expected.has(s)).sort();
    if (missing.length > 0) {
      diffs.push({
        field: `${cnKey}.神煞缺`,
        expected: missing.join(','),
        actual: [...actual].sort().join(','),
      });
    }
    if (extra.length > 0) {
      warnings.push(`${cnKey}.神煞多: ${extra.join(',')}`);
    }
  }

  return { name: `${solar_birth} ${genderInt === 1 ? '男' : '女'}`, diffs, warnings };
}

// ─── main ──────────────────────────────────────────────────────────

const cases: Case[] = JSON.parse(readFileSync(GOLDEN_PATH, 'utf-8'));
let totalDiffs = 0;
let casesPassed = 0;

console.log(`Loaded ${cases.length} golden cases from shunshi merged_test.json`);
console.log('─'.repeat(70));

for (const c of cases) {
  const r = runCase(c);
  console.log(`\n▸ ${r.name}`);
  if (r.diffs.length === 0) {
    console.log('  ✅ core fields match (四柱/十神/空亡/纳音/藏干)');
    casesPassed++;
  } else {
    console.log(`  ❌ ${r.diffs.length} mismatches:`);
    for (const d of r.diffs) {
      console.log(`     ${d.field}: expected=${d.expected}  actual=${d.actual}`);
    }
    totalDiffs += r.diffs.length;
  }
  if (r.warnings.length > 0) {
    console.log(`  ⚠  ${r.warnings.length} extra 神煞 (我们多算出):`);
    for (const w of r.warnings) {
      console.log(`     ${w}`);
    }
  }
}

console.log('\n' + '─'.repeat(70));
console.log(
  totalDiffs === 0
    ? `✅ ALL ${cases.length} CASES PASSED — core fields match shunshi backend.`
    : `❌ ${casesPassed}/${cases.length} cases passed, ${totalDiffs} field mismatches total.`,
);
process.exit(totalDiffs === 0 ? 0 : 1);
