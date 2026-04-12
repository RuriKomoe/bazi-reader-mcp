# /bazi — AI 八字排盘与命理解读 Skill

<img src="https://shunshi.ai/favicon.ico" width="48" height="auto" />

Turn any AI coding assistant into a professional Bazi (八字 / 四柱推命 / 사주팔자) reader. Powered by [`shunshi-bazi-core`](https://www.npmjs.com/package/shunshi-bazi-core) — the same engine behind [Shunshi.AI](https://shunshi.ai).

## What it does

1. Collects birth info (date, time, gender, city)
2. Runs `shunshi-bazi-core` via terminal to compute an accurate chart (true solar time corrected)
3. Guides the AI through a structured reading: 日主 → 格局 → 十神 → 刑冲合会 → 神煞 → 大运 → 建议
4. Supports follow-up questions (yearly forecast, career, compatibility)
5. Multilingual: 中文 / English / 日本語 / 한국어

## Why use an engine?

LLMs cannot reliably compute Heavenly Stems and Earthly Branches (天干地支). In testing, Claude got the Day Pillar wrong when calculating manually. This skill forces the AI to call a real calculation engine, then interpret the verified data.

## Features (vs other Bazi skills)

| Feature | This skill | Others |
|---------|-----------|--------|
| True solar time correction | ✅ 90+ cities | ❌ |
| Shensha (神煞, 40+ types) | ✅ | ❌ |
| Xing-Chong-He-Hui (刑冲合会) | ✅ | ❌ |
| Dayun (大运, 9 periods) | ✅ | ❌ |
| Wuxing scores (五行分值) | ✅ | ❌ |
| Ming/Shen Gong (命宫/身宫) | ✅ | ❌ |
| KST/CET meridian override | ✅ | ❌ |
| Structured reading framework | ✅ 7-layer | ❌ |

## Prerequisites

- Node.js ≥ 20
- The engine installs automatically on first use (`npm i shunshi-bazi-core` in /tmp)

---

## Installation

### Claude Code

```bash
# Copy skill to personal skills directory
mkdir -p ~/.claude/skills/bazi
cp SKILL.md ~/.claude/skills/bazi/
```

Then use `/bazi 1993-08-18 14:30 男 广州` in any Claude Code session.

### Cursor

```bash
# Copy rule to project or global rules
mkdir -p .cursor/rules
cp cursor-rule.mdc .cursor/rules/bazi.mdc
```

The rule triggers when users ask about Bazi/八字/命盘/사주.

### Windsurf

```bash
# Copy to Windsurf rules directory
mkdir -p .windsurf/rules
cp windsurf-rule.md .windsurf/rules/bazi.md
```

### Cline (VS Code)

```bash
# Copy to Cline rules directory
mkdir -p .cline/rules
cp cline-rule.md .cline/rules/bazi.md
```

### OpenAI Codex CLI

```bash
# Add to Codex instructions
mkdir -p .codex
cp codex-instructions.md .codex/bazi.md
```

Reference it in your Codex config or paste into system instructions.

### Other tools (Aider, Continue, etc.)

The core prompt works with any AI tool that has terminal access. Copy the content from `codex-instructions.md` into your tool's system prompt or instructions file.

### Claude Desktop / Cursor (without terminal)

For environments without terminal access, use the MCP server instead:

```bash
npm i -g shunshi-bazi-mcp
```

Add to your MCP config:
```json
{
  "mcpServers": {
    "shunshi-bazi": {
      "command": "shunshi-bazi-mcp"
    }
  }
}
```

---

## Usage

```
/bazi 1993年8月18日 14:30 男 广州
```

Or just ask naturally:

- "帮我算个八字，1993年8月18日下午两点半，男，广州出生"
- "Can you do a Bazi reading? Born Aug 18 1993 2:30pm male, Guangzhou"
- "사주 좀 봐주세요. 1993년 8월 18일 오후 2시 30분, 남자, 광저우"
- "四柱推命をお願いします。1993年8月18日 14:30 男 広州生まれ"

## Links

- Engine: [shunshi-bazi-core](https://www.npmjs.com/package/shunshi-bazi-core)
- MCP server: [shunshi-bazi-mcp](https://www.npmjs.com/package/shunshi-bazi-mcp)
- Web app: [shunshi.ai](https://shunshi.ai)
- GitHub: [shunshi-ai/bazi-reader-mcp](https://github.com/shunshi-ai/bazi-reader-mcp)

---

## 日本語

AI コーディングアシスタントを四柱推命の鑑定師に変える Skill です。[`shunshi-bazi-core`](https://www.npmjs.com/package/shunshi-bazi-core) エンジン（[Shunshi.AI](https://shunshi.ai) と同一）で正確な命式を算出し、AI が体系的に解読します。

**特徴**: 真太陽時補正（90+ 都市）/ 神殺 40+ 種 / 刑沖合会 / 大運 9 段 / 五行スコア / 命宮・身宮

**使い方** — Claude Code の場合:
```bash
mkdir -p ~/.claude/skills/bazi && cp SKILL.md ~/.claude/skills/bazi/
```
```
/bazi 1993年8月18日 14:30 男 広州生まれ
```

自然な日本語でも OK:
- "四柱推命をお願いします。1993年8月18日 14:30 男 東京生まれ"
- "今年の運勢を教えてください"
- "相性を見てほしい"

---

## 한국어

AI 코딩 어시스턴트를 사주팔자 감정사로 만드는 Skill 입니다. [`shunshi-bazi-core`](https://www.npmjs.com/package/shunshi-bazi-core) 엔진([Shunshi.AI](https://shunshi.ai) 동일)으로 정확한 사주를 산출하고, AI 가 체계적으로 해석합니다.

**특징**: 진태양시 보정 (90+ 도시) / 신살 40+ 종 / 형충합회 / 대운 9 단계 / 오행 점수 / 명궁·신궁

**사용법** — Claude Code:
```bash
mkdir -p ~/.claude/skills/bazi && cp SKILL.md ~/.claude/skills/bazi/
```
```
/bazi 1993년 8월 18일 14:30 남자 광저우
```

자연스러운 한국어도 가능:
- "사주 좀 봐주세요. 1993년 8월 18일 오후 2시 30분, 남자, 서울"
- "올해 운세가 어떤가요?"
- "궁합 좀 봐주세요"

---

## License

MIT — [Shunshi.AI](https://shunshi.ai)
