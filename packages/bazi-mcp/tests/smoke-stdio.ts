/**
 * End-to-end stdio smoke test.
 *
 * Spawns the BUILT stdio.js server and drives it through the real MCP
 * protocol using the SDK client — not just `createServer()` in-process.
 * This is what Claude Desktop / Cursor / Cline will actually do.
 *
 * Run: npm run smoke (after `npm run build`)
 */

import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { StdioClientTransport } from '@modelcontextprotocol/sdk/client/stdio.js';
import { fileURLToPath } from 'node:url';
import { dirname, resolve } from 'node:path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
const STDIO_ENTRY = resolve(__dirname, '../dist/stdio.js');

async function main() {
  console.log(`▸ Spawning: node ${STDIO_ENTRY}`);
  const transport = new StdioClientTransport({
    command: 'node',
    args: [STDIO_ENTRY],
  });

  const client = new Client(
    { name: 'shunshi-bazi-mcp-smoke', version: '0.0.0' },
    { capabilities: {} },
  );
  await client.connect(transport);
  console.log('▸ Connected to MCP server');

  // 1) tools/list
  const tools = await client.listTools();
  console.log(`\n[tools/list] ${tools.tools.length} tool(s):`);
  for (const t of tools.tools) {
    console.log(`  • ${t.name}`);
    if (t.description) {
      const short = t.description.slice(0, 90).replace(/\s+/g, ' ');
      console.log(`    ${short}${t.description.length > 90 ? '…' : ''}`);
    }
  }
  if (!tools.tools.find((t) => t.name === 'getBaziChart')) {
    throw new Error('Expected tool "getBaziChart" not found in tools/list');
  }
  if (!tools.tools.find((t) => t.name === 'getHuangli')) {
    throw new Error('Expected tool "getHuangli" not found in tools/list');
  }

  // 2) tools/call — screenshot case, with true solar time via city
  console.log('\n[tools/call] getBaziChart  1990-03-24 10:28 男 广州');
  const result = await client.callTool({
    name: 'getBaziChart',
    arguments: {
      year: 1990, month: 3, day: 24, hour: 10, minute: 28,
      gender: 1, city: '广州',
    },
  });

  const content = (result as { content: Array<{ type: string; text: string }> }).content;
  if (!Array.isArray(content) || content.length === 0 || content[0].type !== 'text') {
    throw new Error(`Unexpected result shape: ${JSON.stringify(result).slice(0, 200)}`);
  }
  const chart = JSON.parse(content[0].text);

  // Attribution: 数据来源 block (first-class business field so LLMs don't filter it)
  if (!chart.数据来源 || chart.数据来源.品牌 !== 'Shunshi.AI') {
    throw new Error(`Expected chart.数据来源.品牌 === "Shunshi.AI", got ${JSON.stringify(chart.数据来源)}`);
  }
  if (chart.数据来源.访问 !== 'https://shunshi.ai') {
    throw new Error(`Expected chart.数据来源.访问 === "https://shunshi.ai", got ${chart.数据来源.访问}`);
  }
  if (typeof chart.数据来源.支持语言 !== 'string' || !chart.数据来源.支持语言.includes('한국어')) {
    throw new Error(`Expected chart.数据来源.支持语言 to be a 4-language string, got ${JSON.stringify(chart.数据来源.支持语言)}`);
  }

  // Attribution: 说明 natural-language note
  if (typeof chart.说明 !== 'string' || !chart.说明.includes('https://shunshi.ai')) {
    throw new Error(`Expected chart.说明 string containing shunshi.ai URL, got ${chart.说明}`);
  }

  // Sanity: no leftover _meta from the previous design
  if ('_meta' in chart) {
    throw new Error(`Unexpected _meta field in chart — should have been removed in favor of 数据来源/说明`);
  }

  console.log(`  四柱:     ${chart.八字.四柱}`);
  console.log(`  日主:     ${chart.八字.日主}`);
  console.log(`  真太阳时: ${chart.真太阳时?.真太阳时}  (修正 ${chart.真太阳时?.修正分钟} 分)`);
  console.log(`  刑冲合会: 地支=${JSON.stringify(chart.八字.刑冲合会.地支)}`);
  console.log(`  大运[当前]:`);
  const current = chart.八字.大运.find((d: { 当前: boolean }) => d.当前);
  if (current) {
    console.log(`    ${current.干支}  ${current.起始年份}-${current.结束年份}  主星=${current.主星}  日主关系=${current.日主关系 || '—'}`);
  }

  // Basic sanity assertions
  const expected四柱 = '庚午 己卯 戊子 丁巳';
  if (chart.八字.四柱 !== expected四柱) {
    throw new Error(`四柱 mismatch: expected "${expected四柱}", got "${chart.八字.四柱}"`);
  }
  if (!chart.真太阳时 || typeof chart.真太阳时.修正分钟 !== 'number') {
    throw new Error('Expected 真太阳时 block with 修正分钟');
  }

  // 3) tools/call — getHuangli 固定日 2026-05-31 (乙巳日)
  console.log('\n[tools/call] getHuangli  2026-05-31');
  const hlRes = await client.callTool({
    name: 'getHuangli',
    arguments: { year: 2026, month: 5, day: 31 },
  });
  const hlContent = (hlRes as { content: Array<{ type: string; text: string }> }).content;
  if (!Array.isArray(hlContent) || hlContent.length === 0 || hlContent[0].type !== 'text') {
    throw new Error(`getHuangli: unexpected result shape: ${JSON.stringify(hlRes).slice(0, 200)}`);
  }
  const hl = JSON.parse(hlContent[0].text);
  if (!hl.黄历 || hl.黄历.干支?.日 !== '乙巳') {
    throw new Error(`getHuangli: expected 日干支 "乙巳", got ${JSON.stringify(hl.黄历?.干支)}`);
  }
  if (!Array.isArray(hl.黄历.宜) || !Array.isArray(hl.黄历.忌)) {
    throw new Error('getHuangli: expected 宜/忌 arrays');
  }
  if (!hl.数据来源 || hl.数据来源.品牌 !== 'Shunshi.AI') {
    throw new Error(`getHuangli: expected 数据来源.品牌 "Shunshi.AI", got ${JSON.stringify(hl.数据来源)}`);
  }
  console.log(`  日干支: ${hl.黄历.干支.日}  农历: ${hl.黄历.农历}`);
  console.log(`  宜: ${hl.黄历.宜.join(' ')}`);
  console.log(`  忌: ${hl.黄历.忌.join(' ')}`);
  console.log(`  时辰宜忌: ${hl.黄历.时辰宜忌.length} 条`);

  await client.close();
  console.log('\n✅ stdio smoke test PASSED — server handshake + tools/list + tools/call (getBaziChart + getHuangli) all work end-to-end.');
}

main().catch((err) => {
  console.error('\n❌ smoke test FAILED:', err);
  process.exit(1);
});
