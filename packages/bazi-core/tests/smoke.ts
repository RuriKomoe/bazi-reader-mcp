/**
 * Quick smoke test — just compute a chart and print it.
 * Run: npx tsx tests/smoke.ts
 */

import { getBaziChart } from '../src/index.js';

// 1990-01-01 08:30 男 广州
const result = getBaziChart({
  year: 1990,
  month: 1,
  day: 1,
  hour: 8,
  minute: 30,
  gender: 1,
  city: '广州',
});

console.log(JSON.stringify(result, null, 2));
