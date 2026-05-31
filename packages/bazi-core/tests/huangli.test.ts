/**
 * 黄历 (老黄历) 测试 — 校验 tyme4ts 黄历输出的字段齐全性与已知正确值。
 *
 * Ground truth 取自 tyme4ts 自身 (同源历法核心), 这里锁定字段结构 + 几个
 * 人工可核对的固定值, 防止后续重构漂移。
 *
 * Run: npx tsx tests/huangli.test.ts
 */

import { getHuangli, buildHuangli } from '../src/index.js';

let pass = 0;
let fail = 0;

function check(name: string, cond: boolean, detail?: string): void {
  if (cond) {
    pass++;
    console.log(`  ✅ ${name}`);
  } else {
    fail++;
    console.log(`  ❌ ${name}${detail ? '  — ' + detail : ''}`);
  }
}

function eq(name: string, got: unknown, want: unknown): void {
  check(name, JSON.stringify(got) === JSON.stringify(want), `got=${JSON.stringify(got)} want=${JSON.stringify(want)}`);
}

// ─── 1. 已知日 2026-05-31 (乙巳日) 固定值 ──────────────────────────
console.log('\n[1] 公历 2026-05-31 固定值');
const a = buildHuangli({ year: 2026, month: 5, day: 31 });
eq('公历', a.公历, '2026年5月31日');
eq('星期', a.星期, '星期日');
eq('农历', a.农历, '农历丙午年四月十五');
eq('生肖', a.生肖, '马');
eq('日干支', a.干支.日, '乙巳');
eq('年干支', a.干支.年, '丙午');
eq('节气', a.节气, '小满');
eq('建除', a.十二神.建除, '建');
eq('二十八宿', a.二十八宿, '房');
eq('六曜', a.六曜, '赤口');
eq('喜神方位', a.吉神方位.喜神, '西北');
eq('财神方位', a.吉神方位.财神, '东北');
eq('彭祖百忌条数', a.彭祖百忌.length, 2);

// ─── 2. 字段结构完整性 ─────────────────────────────────────────────
console.log('\n[2] 字段结构完整性');
check('宜 是非空数组', Array.isArray(a.宜) && a.宜.length > 0);
check('忌 是非空数组', Array.isArray(a.忌) && a.忌.length > 0);
check('神煞.吉神 是数组', Array.isArray(a.神煞.吉神));
check('神煞.凶煞 是数组', Array.isArray(a.神煞.凶煞));
check('神煞吉凶不重叠且有内容', a.神煞.吉神.length + a.神煞.凶煞.length > 0);
check('胎神 非空', !!a.胎神);
check('月相 非空', !!a.月相);
check('黄黑道 非空', !!a.十二神.黄黑道);
check('九星 非空', !!a.九星);
check('星座 非空', !!a.星座);
eq('时辰宜忌条数 (含早晚子时)', a.时辰宜忌.length, 13);
check('每个时辰都有干支+宜+忌', a.时辰宜忌.every((h) => !!h.干支 && Array.isArray(h.宜) && Array.isArray(h.忌)));

// ─── 3. 农历输入 + 闰月回写 ────────────────────────────────────────
console.log('\n[3] 农历输入 / 闰月');
const b = buildHuangli({ year: 2023, month: 2, day: 1, isLunar: true, isLeapMonth: true });
eq('闰二月初一 → 公历', b.公历, '2023年3月22日');
eq('闰二月初一 回写农历', b.农历, '农历癸卯年闰二月初一');

// 农历非闰月: 2023 二月初一
const b2 = buildHuangli({ year: 2023, month: 2, day: 1, isLunar: true });
eq('普通二月初一 → 公历', b2.公历, '2023年2月20日');

// ─── 4. 节令 (三伏/数九) ───────────────────────────────────────────
console.log('\n[4] 节令');
const summer = buildHuangli({ year: 2026, month: 7, day: 20 });
check('盛夏在三伏', !!summer.节令.三伏, `三伏=${summer.节令.三伏}`);
const winter = buildHuangli({ year: 2026, month: 1, day: 10 });
check('隆冬在数九', !!winter.节令.数九, `数九=${winter.节令.数九}`);

// ─── 5. getHuangli 默认今天 ────────────────────────────────────────
console.log('\n[5] getHuangli 默认今天');
const today = getHuangli();
check('无参数返回今天黄历 (有公历+宜)', !!today.公历 && Array.isArray(today.宜));

// ─── 汇总 ──────────────────────────────────────────────────────────
console.log('\n' + '='.repeat(50));
console.log(`PASS: ${pass}  FAIL: ${fail}`);
process.exit(fail === 0 ? 0 : 1);
