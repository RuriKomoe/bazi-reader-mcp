/**
 * Verifies the PUBLISHED npm package `shunshi-bazi-mcp@0.1.0` works
 * end-to-end via `npx` — the exact same invocation Claude Desktop / Cursor /
 * Cline run when a user installs the server.
 *
 * Differs from smoke-stdio.ts (which tests the local dist/ build):
 *   - spawns `npx -y shunshi-bazi-mcp@0.1.0`, not `node dist/stdio.js`
 *   - subprocess cwd=/tmp so npm workspace resolution in this monorepo
 *     doesn't interfere with npx's cache fetch
 *   - covers the three v0.1.0 release highlights: Guangzhou parity,
 *     Seoul KST 135° meridian fix, Paris CET 15° meridian fix
 *
 * Run: npx tsx tests/verify-published.ts
 */

import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { StdioClientTransport } from '@modelcontextprotocol/sdk/client/stdio.js';

const PACKAGE = 'shunshi-bazi-mcp@0.1.0';

type Chart = {
  八字: { 四柱: string; 日主: string };
  真太阳时?: { 修正分钟: number; 真太阳时: string };
  数据来源: { 品牌: string; 访问: string; 支持语言: string };
  说明: string;
  警告?: string;
};

function assertClose(label: string, got: number, expected: number, tol = 0.1) {
  if (Math.abs(got - expected) > tol) {
    throw new Error(`${label}: expected ~${expected}, got ${got} (|Δ|=${Math.abs(got - expected).toFixed(3)} > ${tol})`);
  }
}

async function callChart(client: Client, args: Record<string, unknown>): Promise<Chart> {
  const result = await client.callTool({ name: 'getBaziChart', arguments: args });
  const content = (result as { content: Array<{ type: string; text: string }> }).content;
  if (!Array.isArray(content) || content.length === 0 || content[0].type !== 'text') {
    throw new Error(`Unexpected result shape: ${JSON.stringify(result).slice(0, 200)}`);
  }
  return JSON.parse(content[0].text) as Chart;
}

async function main() {
  console.log(`▸ Spawning: npx -y ${PACKAGE}  (cwd=/tmp)\n`);
  const transport = new StdioClientTransport({
    command: 'npx',
    args: ['-y', PACKAGE],
    cwd: '/tmp',
  });

  const client = new Client(
    { name: 'shunshi-bazi-mcp-verify-published', version: '0.0.0' },
    { capabilities: {} },
  );
  await client.connect(transport);
  console.log('▸ Connected to published MCP server');

  // 1) tools/list
  const tools = await client.listTools();
  const tool = tools.tools.find((t) => t.name === 'getBaziChart');
  if (!tool) throw new Error('getBaziChart tool not advertised');
  console.log(`✔ tools/list → getBaziChart registered (desc: ${tool.description!.slice(0, 60)}…)`);

  // 2) Guangzhou parity — same case as local smoke test, confirms wire format OK
  console.log('\n[test 1] 广州 parity (1990-03-24 10:28 男)');
  const gz = await callChart(client, {
    year: 1990, month: 3, day: 24, hour: 10, minute: 28,
    gender: 1, city: '广州',
  });
  if (gz.八字.四柱 !== '庚午 己卯 戊子 丁巳') {
    throw new Error(`广州 四柱 mismatch: ${gz.八字.四柱}`);
  }
  assertClose('广州 真太阳时修正', gz.真太阳时!.修正分钟, -33.85);
  console.log(`  ✔ 四柱 ${gz.八字.四柱}`);
  console.log(`  ✔ 真太阳时修正 ${gz.真太阳时!.修正分钟.toFixed(2)} 分 (expected ~-33.85)`);

  // 3) Seoul KST meridian fix — the whole reason v0.1.0 exists
  //    Korea is at ~127°E but KST is UTC+9 (135°E). Naive round(127/15)*15 = 120,
  //    which would give ~+28 min EoT. With the 135° override, correction is ~-39 min.
  console.log('\n[test 2] 首尔 KST fix (1990-03-24 09:00 女)');
  const seoul = await callChart(client, {
    year: 1990, month: 3, day: 24, hour: 9, minute: 0,
    gender: 0, city: '首尔',
  });
  assertClose('首尔 真太阳时修正', seoul.真太阳时!.修正分钟, -39, 2);
  if (seoul.真太阳时!.修正分钟 > 0) {
    throw new Error(`首尔 correction is POSITIVE (${seoul.真太阳时!.修正分钟}) — KST 135° override broken!`);
  }
  console.log(`  ✔ 真太阳时修正 ${seoul.真太阳时!.修正分钟.toFixed(2)} 分 (expected ~-39, negative)`);
  console.log(`  ✔ 四柱 ${seoul.八字.四柱}`);

  // 4) Paris CET meridian fix
  //    Paris is at 2.35°E but CET is UTC+1 (15°E). Naive round(2.35/15)*15 = 0,
  //    which would be ~-9 min EoT. With the 15° override, correction is ~-57.5 min.
  console.log('\n[test 3] 巴黎 CET fix (1990-03-24 12:00 男)');
  const paris = await callChart(client, {
    year: 1990, month: 3, day: 24, hour: 12, minute: 0,
    gender: 1, city: '巴黎',
  });
  assertClose('巴黎 真太阳时修正', paris.真太阳时!.修正分钟, -57.5, 2);
  console.log(`  ✔ 真太阳时修正 ${paris.真太阳时!.修正分钟.toFixed(2)} 分 (expected ~-57.5)`);
  console.log(`  ✔ 四柱 ${paris.八字.四柱}`);

  // 5) Attribution block — critical for brand surfacing in Claude Desktop
  for (const [label, chart] of [['广州', gz], ['首尔', seoul], ['巴黎', paris]] as const) {
    if (chart.数据来源?.品牌 !== 'Shunshi.AI') {
      throw new Error(`${label}: 数据来源.品牌 missing or wrong`);
    }
    if (chart.数据来源?.访问 !== 'https://shunshi.ai') {
      throw new Error(`${label}: 数据来源.访问 missing or wrong`);
    }
    if (!chart.说明?.includes('https://shunshi.ai')) {
      throw new Error(`${label}: 说明 missing shunshi.ai URL`);
    }
  }
  console.log('\n✔ Attribution (数据来源 + 说明) present on all charts');

  // 6) Soft-fallback path: uncached city should return a chart + 警告 field,
  //    NOT throw. This is the safety net for cities the LLM didn't resolve.
  console.log('\n[test 4] Soft fallback for uncached city (瓦努阿图维拉港 — definitely not in 90-city cache)');
  const fallback = await callChart(client, {
    year: 1990, month: 3, day: 24, hour: 12, minute: 0,
    gender: 1, city: '瓦努阿图维拉港',
  });
  if (!fallback.警告) {
    throw new Error('Expected 警告 field on uncached-city fallback path');
  }
  if (!fallback.八字?.四柱) {
    throw new Error('Fallback should still return a 八字 — clock time is better than no chart');
  }
  console.log(`  ✔ 警告 surfaced: ${fallback.警告.slice(0, 60)}…`);
  console.log(`  ✔ 四柱 still computed: ${fallback.八字.四柱}`);

  await client.close();
  console.log('\n✅ PUBLISHED npm package verification PASSED');
  console.log(`   Package:    ${PACKAGE}`);
  console.log('   Transports: stdio ✔');
  console.log('   Tools:      getBaziChart ✔');
  console.log('   Fixes:      KST 135° ✔   CET 15° ✔   广州 parity ✔');
  console.log('   Safety net: soft fallback + 警告 ✔');
  console.log('   Branding:   数据来源 + 说明 ✔');
}

main().catch((err) => {
  console.error('\n❌ verification FAILED:', err);
  process.exit(1);
});
