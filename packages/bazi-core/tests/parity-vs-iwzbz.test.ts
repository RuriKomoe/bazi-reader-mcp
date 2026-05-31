/**
 * Parity test — shunshi-bazi-core vs iwzbz 八字 API (ground truth).
 *
 * Reuses the cache built by the fatemind Python regression test:
 *   fatemind/tests/bazi/iwzbz_cache.json  (100 cases, seed=20260414)
 *
 * Compares 20 fields per case: 四柱(8) + 主星(3) + 藏干(4) + 藏干十神(4) +
 * 大运(前缀) + 日柱空亡.
 *
 * Uses CLOCK TIME (useTrueSolarTime: false) since iwzbz does not apply
 * true-solar-time correction — this isolates the lunar→bazi algorithm.
 *
 * Run: npx tsx tests/parity-vs-iwzbz.test.ts
 *      npx tsx tests/parity-vs-iwzbz.test.ts --verbose
 */

import { readFileSync } from 'node:fs';
import { getBaziChart } from '../src/index.js';

const CACHE_PATH =
  '/Users/yingxuegu/Documents/project/fatemind/packages/bazi/tests/iwzbz_cache.json';

// ─── iwzbz 响应结构 (只列用到的字段) ────────────────────────────────

interface IwzbzCase {
  bz: Record<string, string>;         // "0".."7" = 年干/年支/月干/月支/日干/日支/时干/时支
  ss: string[];                        // [年主星, 月主星, 日主(元男/元女), 时主星]
  cg: string[];                        // 4 pillars, each a string like "戊壬庚"
  cgss: string[];                      // 4 pillars, 藏干十神 string
  dayun: string[];                     // 12 大运干支
  kongwang: string;                    // 日柱空亡, e.g. "申酉"
}

// ─── 对齐后的 schema ────────────────────────────────────────────────

interface Fields {
  year_gan: string; year_zhi: string;
  month_gan: string; month_zhi: string;
  day_gan: string; day_zhi: string;
  hour_gan: string; hour_zhi: string;
  ss_year: string; ss_month: string; ss_hour: string;
  cg_year: string[]; cg_month: string[]; cg_day: string[]; cg_hour: string[];
  cgss_year: string[]; cgss_month: string[]; cgss_day: string[]; cgss_hour: string[];
  dayun: string[];
  kongwang_day: string;
}

function extractIwzbz(api: IwzbzCase): Fields {
  const bz = api.bz;
  return {
    year_gan: bz['0'], year_zhi: bz['1'],
    month_gan: bz['2'], month_zhi: bz['3'],
    day_gan: bz['4'], day_zhi: bz['5'],
    hour_gan: bz['6'], hour_zhi: bz['7'],
    ss_year: api.ss[0],
    ss_month: api.ss[1],
    ss_hour: api.ss[3],
    cg_year: [...api.cg[0]],
    cg_month: [...api.cg[1]],
    cg_day: [...api.cg[2]],
    cg_hour: [...api.cg[3]],
    cgss_year: [...api.cgss[0]],
    cgss_month: [...api.cgss[1]],
    cgss_day: [...api.cgss[2]],
    cgss_hour: [...api.cgss[3]],
    dayun: api.dayun.slice(0, 12),
    kongwang_day: api.kongwang,
  };
}

function extractOurs(
  year: number, month: number, day: number, hour: number, minute: number,
  gender: 0 | 1,
): Fields {
  const r = getBaziChart({
    year, month, day, hour, minute,
    gender,
    useTrueSolarTime: false,
  });
  const p = r.八字.柱位详细;
  return {
    year_gan: p.年柱.天干, year_zhi: p.年柱.地支,
    month_gan: p.月柱.天干, month_zhi: p.月柱.地支,
    day_gan: p.日柱.天干, day_zhi: p.日柱.地支,
    hour_gan: p.时柱.天干, hour_zhi: p.时柱.地支,
    ss_year: p.年柱.主星,
    ss_month: p.月柱.主星,
    ss_hour: p.时柱.主星,
    cg_year: [...p.年柱.藏干],
    cg_month: [...p.月柱.藏干],
    cg_day: [...p.日柱.藏干],
    cg_hour: [...p.时柱.藏干],
    cgss_year: [...p.年柱.副星],
    cgss_month: [...p.月柱.副星],
    cgss_day: [...p.日柱.副星],
    cgss_hour: [...p.时柱.副星],
    dayun: r.八字.大运.map((d) => d.干支),
    kongwang_day: p.日柱.空亡,
  };
}

// ─── 比对 ──────────────────────────────────────────────────────────

const COMPARE_KEYS: Array<keyof Fields> = [
  'year_gan', 'year_zhi', 'month_gan', 'month_zhi',
  'day_gan', 'day_zhi', 'hour_gan', 'hour_zhi',
  'ss_year', 'ss_month', 'ss_hour',
  'cg_year', 'cg_month', 'cg_day', 'cg_hour',
  'cgss_year', 'cgss_month', 'cgss_day', 'cgss_hour',
  'dayun',
  'kongwang_day',
];

type Diff = { field: string; ours: unknown; truth: unknown };

function diffCase(ours: Fields, truth: Fields): Diff[] {
  const diffs: Diff[] = [];
  for (const k of COMPARE_KEYS) {
    const o = ours[k];
    const t = truth[k];
    if (k === 'dayun' && Array.isArray(o) && Array.isArray(t)) {
      // TS side 生成 9 个, iwzbz 给 12 个; 比对重叠前缀
      const n = Math.min(o.length, t.length);
      if (n === 0 || JSON.stringify(o.slice(0, n)) !== JSON.stringify(t.slice(0, n))) {
        diffs.push({ field: k, ours: o, truth: t });
      }
      continue;
    }
    if (JSON.stringify(o) !== JSON.stringify(t)) {
      diffs.push({ field: k, ours: o, truth: t });
    }
  }
  return diffs;
}

// ─── key 解析 ──────────────────────────────────────────────────────

function parseKey(key: string): {
  year: number; month: number; day: number;
  hour: number; minute: number; gender: 0 | 1;
} {
  // "1985-03-16 15:45:00_0"
  const m = key.match(
    /^(\d{4})-(\d{1,2})-(\d{1,2})\s+(\d{1,2}):(\d{1,2}):(\d{1,2})_(\d)$/,
  );
  if (!m) throw new Error(`Bad cache key: ${key}`);
  return {
    year: +m[1], month: +m[2], day: +m[3],
    hour: +m[4], minute: +m[5],
    gender: (+m[7]) as 0 | 1,
  };
}

// ─── 主流程 ────────────────────────────────────────────────────────

function main(): number {
  const verbose = process.argv.includes('--verbose');
  const cache = JSON.parse(readFileSync(CACHE_PATH, 'utf-8')) as Record<string, IwzbzCase>;
  const keys = Object.keys(cache);
  console.log(`Loaded ${keys.length} iwzbz cases from ${CACHE_PATH}`);
  console.log('─'.repeat(70));

  let pass = 0, fail = 0;
  const failByField = new Map<string, number>();
  const failures: Array<{ i: number; key: string; diffs: Diff[] }> = [];

  keys.forEach((key, idx) => {
    const i = idx + 1;
    const { year, month, day, hour, minute, gender } = parseKey(key);
    let truth: Fields, ours: Fields;
    try {
      truth = extractIwzbz(cache[key]);
    } catch (e) {
      console.log(`[${i.toString().padStart(3)}/${keys.length}] ${key} TRUTH-ERR: ${(e as Error).message}`);
      return;
    }
    try {
      ours = extractOurs(year, month, day, hour, minute, gender);
    } catch (e) {
      console.log(`[${i.toString().padStart(3)}/${keys.length}] ${key} CALC-ERR: ${(e as Error).message}`);
      fail++;
      return;
    }

    const diffs = diffCase(ours, truth);
    if (diffs.length === 0) {
      pass++;
      console.log(`[${i.toString().padStart(3)}/${keys.length}] ${key} PASS`);
    } else {
      fail++;
      for (const d of diffs) failByField.set(d.field, (failByField.get(d.field) ?? 0) + 1);
      failures.push({ i, key, diffs });
      const tag = diffs.slice(0, 3).map((d) => d.field).join(' ');
      console.log(`[${i.toString().padStart(3)}/${keys.length}] ${key} FAIL  ${tag}`);
    }
  });

  console.log('\n' + '='.repeat(60));
  console.log(`PASS: ${pass}/${keys.length}  FAIL: ${fail}/${keys.length}`);
  if (failByField.size > 0) {
    console.log('\n失败字段分布:');
    [...failByField.entries()]
      .sort((a, b) => b[1] - a[1])
      .forEach(([k, c]) => console.log(`  ${k.padEnd(16)} ${c}`));
  }

  if (failures.length > 0) {
    if (verbose) {
      console.log('\n详细 diff (前 20 个失败):');
      for (const f of failures.slice(0, 20)) {
        console.log(`\n--- [${f.i}] ${f.key} ---`);
        for (const d of f.diffs) {
          console.log(`  ${d.field}: ours=${JSON.stringify(d.ours)}  iwzbz=${JSON.stringify(d.truth)}`);
        }
      }
    } else {
      console.log('\n(失败的前 5 个简要)');
      for (const f of failures.slice(0, 5)) {
        const ks = f.diffs.slice(0, 3).map((d) => d.field).join(',');
        console.log(`  [${f.i}] ${f.key}: ${ks}`);
      }
      console.log('  (--verbose 可看完整 diff)');
    }
  }

  return fail === 0 ? 0 : 1;
}

process.exit(main());
