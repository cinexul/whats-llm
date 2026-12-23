# Content review — 2026-12-23

This review compared every chapter and appendix in the three editions with v1.1.1, corrected or undid parts of the [2026-12-21 revision](content-review-2026-12-21.md), and checked time-sensitive facts against official pages. The per-chapter notes in the chapter metadata say what changed in each edition.

## What changed

- **Claude Code (Chapters 24, 26–28, 34, Appendix C).** Checked against the documentation for version 2.1.355.
  - `/plan` does not always lock files: since v2.1.346, in a wide full-screen terminal the plan is written in the sidebar without entering plan mode. The text now says how to start a session that does lock files (`claude --permission-mode plan`).
  - `/code-review` runs in a background subagent, not in the same conversation; `/doctor` and the `/usage` aliases are described as documented.
  - Plans are Pro, Max, Ultra, Team, and Enterprise; Max has a single price. Monthly API credits come with Max, Ultra, and Team and have to be claimed.
- **Codex (Chapters 18, 26, 29, 34, 36, Appendix C).** What each ChatGPT plan includes, the desktop app entry, permission menu names, and the default skill listing follow the current documentation.
- **Models and prices (Chapters 3, 8, 9, 35, 38, Appendix E).** Updated to the models on sale on 2026-12-23, including Claude Opus 5.6 and Sonnet 5.6, GPT-6.3 Astra and GPT-6.2 Sol, Gemini Carbon and Helium, Qwen4-Max, and Kimi K3.1 Pro.
- **Git steps (Chapter 26).** The starter sequence excludes key files before the first `git add`, names the main branch explicitly, and explains what `git restore .` returns to. The sequence was run in a scratch repository.
- **API script (Chapter 35).** Failed responses that are not JSON no longer crash the script.
- **Closing chapter (41).** The v1.0.0 record is restored; short additions cover v1.1.0–1.1.1.
- **Quizzes.** Questions whose meaning had shifted, or whose correct answer had become the longest option without need, were restored to the earlier wording. Every changed question has a higher revision.
- **Figures and terms.** The nesting diagram in Chapter 1 is now an SVG in each language. Japanese uses `検収` for sign-off throughout.

## Sources checked

Opened on 2026-12-23:

- Claude Code documentation on code.claude.com: setup, quickstart, commands, permission modes, permissions, settings, memory, skills, MCP, checkpointing, costs, common workflows, and local code review.
- Anthropic: models overview, pricing, API versioning, get started, and the Opus 5.6 migration guide; claude.com pricing; the help articles on the Max plan, memory, API billing, and monthly API credits.
- OpenAI: Codex pricing, app, permission modes, approvals, skills, and CLI command pages on learn.chatgpt.com; API model and pricing pages; the help articles on Codex plans and prepaid billing.
- Google AI Studio model and pricing pages and the Google AI subscription page; DeepSeek, Alibaba Cloud, and Kimi pricing or model pages; the Kimi K3.1 Pro model card; the Ollama library and context-length page.

## Limits

- Official pages disagree on whether Free and Go accounts can sign in to the Codex CLI. The text says so and tells readers to go by what their own account shows.
- The Safari hard-refresh shortcut in Chapter 31 has no Apple documentation; it comes from third-party instructions.
- Codex menu names come from the published source of version 0.179.0, not from running the app. The PowerShell commands follow the documentation and were not run on Windows.
- API examples for vendors other than Anthropic were not run with real keys. Sources without a check date in the metadata were not reopened.
