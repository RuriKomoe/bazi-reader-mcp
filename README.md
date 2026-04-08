# Bazi Reader MCP 🔮

> **Give your AI agent the ability to read Chinese Bazi (八字) charts.**
>
> An open-source [Model Context Protocol](https://modelcontextprotocol.io/) server that turns birth date + time into a full natural-language reading of someone's destiny — Day Master, Five Elements, career, relationships, yearly fortune. Works with Claude Desktop, Cursor, Cline, and any MCP-compatible AI client.

[![Status: WIP](https://img.shields.io/badge/status-WIP-yellow)](https://github.com/shunshi-ai/bazi-reader-mcp)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](https://opensource.org/licenses/MIT)
[![Powered by Shunshi.AI](https://img.shields.io/badge/powered%20by-Shunshi.AI-purple)](https://shunshi.ai)

> ⚠️ **Work in Progress** — v0.1.0 ships **April 15, 2026**.
> [⭐ Star this repo](https://github.com/shunshi-ai/bazi-reader-mcp) to get notified.

---

## What is Bazi Reader MCP?

**Bazi Reader MCP** is an open-source [Model Context Protocol](https://modelcontextprotocol.io/) server that gives any AI agent (Claude, Cursor, Cline, Continue, etc.) the ability to generate **in-depth, plain-language Bazi (八字 / Chinese Four Pillars of Destiny) readings** — not just raw chart data.

Bazi is a 1,000-year-old Chinese astrology system that maps a person's birth date and time to a chart of Heavenly Stems and Earthly Branches, revealing personality, life patterns, career direction, relationships, and yearly fortune. This MCP server makes that wisdom accessible to any AI agent.

### How it's different from existing Bazi MCPs

| | [`cantian-ai/bazi-mcp`](https://github.com/cantian-ai/bazi-mcp) | **`shunshi-ai/bazi-reader-mcp`** |
|---|---|---|
| **Output** | Raw Bazi chart data (JSON) | Full natural-language reading |
| **Language** | Chinese-centric | English, 中文, 日本語, 한국어 |
| **Use case** | AI agents that build their own interpretation | AI agents that need ready-to-use insights |
| **Best for** | Power users, developers | End-user-facing assistants |

The two MCPs are **complementary, not competing**. You can even chain them: use `bazi-mcp` for the raw data layer and `bazi-reader-mcp` for the interpretation layer.

---

## Features (Planned for v0.1)

- 🔮 **Full Bazi reading** from birth date / time / location
- 📖 **Natural-language interpretation** of:
  - Day Master (日主)
  - Five Elements balance (五行)
  - Ten Gods (十神)
  - Career & wealth outlook
  - Relationships & marriage
  - Yearly fortune (流年)
- 🌍 **Multilingual output**: English, 中文 (繁/简), 日本語, 한국어
- 🤖 **Drop-in MCP server** — works with Claude Desktop, Cursor, Cline, Continue, and any MCP-compatible client
- 🔌 **Pluggable backends**: use [Shunshi.AI](https://shunshi.ai)'s hosted API or bring your own LLM
- 📚 **Plain-language explanations** — no classical Chinese knowledge required

---

## Roadmap

- [ ] **v0.1.0** (Apr 15, 2026) — Basic reading API, English + 中文 support
- [ ] **v0.2.0** (May 2026) — Japanese & Korean, custom reading depth
- [ ] **v0.3.0** (Jun 2026) — Compatibility (合婚) readings, Ziwei Doushu support
- [ ] **v1.0.0** — Production-ready, full test coverage, public docs

---

## Installation

> 🚧 Coming soon. Check back on **April 15, 2026**, or [⭐ star this repo](https://github.com/shunshi-ai/bazi-reader-mcp) to be notified the moment we ship.

```bash
# Preview — not yet functional
npm install -g @shunshi-ai/bazi-reader-mcp
```

## Usage Example (Preview)

```jsonc
// claude_desktop_config.json
{
  "mcpServers": {
    "bazi-reader": {
      "command": "npx",
      "args": ["-y", "@shunshi-ai/bazi-reader-mcp"],
      "env": {
        "SHUNSHI_API_KEY": "your-api-key",
        "READING_LANGUAGE": "en"
      }
    }
  }
}
```

Then ask your AI agent:

> *"Give me a Bazi reading for someone born on March 15, 1990 at 14:30 in Beijing."*

And get back a full natural-language interpretation — not just raw data.

---

## Why we're building this

Authentic Bazi readings have always been gatekept — either by expensive masters ($100–300 per session) or buried in classical Chinese texts that most people can't read.

We built [Shunshi.AI](https://shunshi.ai) to make Bazi accessible to everyone in their own language. **Bazi Reader MCP** extends that mission to the AI agent ecosystem: any developer building an AI assistant can now plug in real, high-quality Eastern divination capabilities in seconds.

---

## About Shunshi.AI

🌐 **Website**: [https://shunshi.ai](https://shunshi.ai)
🐦 **X / Twitter**: [@shunshiai2026](https://x.com/shunshiai2026)
🚀 **Product Hunt**: [Shunshi.AI](https://www.producthunt.com/products/shunshi-ai)

[Shunshi.AI](https://shunshi.ai) is an AI-powered Bazi reading platform supporting English, 中文, 日本語, and 한국어. Free to try, no credit card required.

---

## Contributing

We welcome contributions! Once v0.1 ships, we'll publish:

- Contribution guide
- Architecture overview
- Issue templates

For now, [⭐ star the repo](https://github.com/shunshi-ai/bazi-reader-mcp) and feel free to open a discussion.

---

## License

[MIT](LICENSE) © 2026 [Shunshi.AI](https://shunshi.ai)

---

## Acknowledgements

- [Model Context Protocol](https://modelcontextprotocol.io/) by Anthropic
- [`cantian-ai/bazi-mcp`](https://github.com/cantian-ai/bazi-mcp) — pioneering open-source Bazi MCP
- The thousands of Bazi practitioners who've kept this 1,000-year-old wisdom alive
