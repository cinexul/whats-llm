# Content revision — 2026-12-21

This record describes an editing pass over the 47 chapters and appendices in Chinese, Japanese, and English. It was reviewed on 2026-12-23: several of its changes were corrected or undone, and the statements below were adjusted to match what was actually done. See [the follow-up review](content-review-2026-12-23.md) for the current state.

## What changed

- **Factual, mathematical, and cross-chapter consistency fixes.**
  - Chapter 3 (`token-and-context`): aligned the 1M-token English word estimate across zh/ja/en (since updated to about 555,000), removed leftover rough-rule phrasing and the technical `ctok` disclaimer pasted into the beginner text (linking to `/labs/#tokens` and Appendix E instead), and unified English context-window wording to "desk".
  - Chapter 4 (`next-token-prediction`) & Chapter 8 (`temperature-and-reasoning`) & `next-token.svg`: fixed the `T=1.5` softmax rounding (`64%` → `63%`, summing to `100%`) and noted the 37-tail-word simplification used in the example.
  - Chapter 5 (`vectors-and-embedding`): replaced the linguistic inaccuracy calling Chinese `走 → 走了` a "past tense" with English morphological examples (`walk → walked`) plus Chinese semantic pairs.
  - Chapter 7 (`training-finetuning-alignment`): separated RLVR (verifiable-answer reinforcement learning for reasoning) from alignment, and introduced the reward/scoring model before contrasting DPO against RLHF.
  - Chapter 11 (`prompt-structure`): aligned the five-part breakdown check with the example prompt.
  - Chapter 15 (`learning-and-research`): aligned hallucination/confidence wording and Q2/Q3 with Chapter 9 (confidence correlates weakly with accuracy rather than being unrelated; models sometimes stop or admit uncertainty; spotting mistakes in unfamiliar domains requires checking against reliable references).
  - Chapter 18 (`ai-products-overview`): replaced the "command-line coding tool" wording with "coding agent" and added a short personal tool-pairing guide matching the chapter title.
  - Chapter 19 (`what-is-agent`) & Chapter 22 (`skills-and-mcp`): added a brief explanation of how model-level Tool Use / Function Calling relates to MCP as a host-to-service protocol.
  - Chapter 20 (`rag`): corrected the 1,000-character English chunk token conversion (`~200–280 tokens` instead of `400–500`).
  - Chapter 23 (`coding-agent-intro`): removed the contradiction with Chapter 17 ("higher layer" → fourth lens / perspective).
  - Chapter 34 (`project-agent-console`): updated the chapter title to match the actual hands-on read-only agent walkthrough (no "console" app is built).
  - Chapter 38 (`cost-quota-context`) & Appendix E (`appendix-numbers`): changed `Claude Sonnet 5` to `Claude Sonnet 5.5` (since updated to 5.6), added monthly ballpark spending guidance in Chapter 38 (matching Appendix E's cross-reference) plus cache-write/TTL, long-context tiering, and reasoning-token output billing notes, updated Appendix E's `70B Q4_K_M` rounding (`42.8GB` → `42.9GB`), glossed `GiB` vs `GB`, and updated the tokenizer-verification note to the shared Rust core.
  - Chapter 41 (`making-of-this-book`): rewritten in this pass; the original record was restored on 2026-12-23, with short dated additions for v1.1.0–1.1.1.

- **Onboarding and safety improvements for non-programmers.**
  - Chapters 21, 26, 28, 29, 30: added gentle terminal/LM Studio entry points before CLI commands, a minimal practice-folder + Git lifecycle walkthrough (`README.md` before first `git commit`, `git status`, `git restore .`, `git switch main` / `git merge` / deleting branches), and explicit guidance on switching terminals vs typing Git commands into an agent chat.
  - Chapter 32 (`project-doc-note-tool`): advised starting with `.txt`/`.md` files, explained why `git status` shows moved files as `deleted` + `Untracked` before staging, and added an indirect prompt-injection warning for downloaded files.
  - Chapter 35 (`project-connect-api`): added a prominent warning against placing API keys in front-end/browser HTML or JS, fixed `response.ok` error checking before `response.json()`, hardened the review prompt against prompt injection, and noted prepaid billing plus OpenAI-compatible alternatives.
  - Chapter 36 (`project-skills-mcp`): added a safe read-only MCP starting example, warned that local stdio MCP commands execute arbitrary local code with current user permissions, warned against committing secrets in `.mcp.json`, and updated Codex docs URLs to `learn.chatgpt.com`.
  - Chapter 37 (`privacy-and-data-tiers`), Chapter 39 (`content-review-and-responsibility`), Chapter 40 (`safe-use-and-team-rules`): added consumer-vs-API default training contrast and front-end key prohibition, cross-jurisdiction copyrightability and third-party upload-rights notes, and a Shadow AI explanation.

- **Glossary, prompt templates, diagrams, and terminology.**
  - Appendix A (`appendix-glossary`): expanded from 171 to 181 entries in all three editions (adding SFT, DPO, MoE, Active Parameters, Batch API, Checkpoint, AGENTS.md, Context Compaction, Hooks, and Data Minimization), updated `Qwen3` (`16`/`23`) → `Qwen3.8` (`15`/`18`), moved Prompt Leaking to Risk & Safety, and unified Chinese terminology (`通用人工智能`, `子智能体`, `暂存区`).
  - Appendix B (`appendix-prompts`): fixed `不报喜不报忧` → `不光报喜不报忧`, replaced `<...>` placeholder collisions with `[...]`, and normalized Chinese paired quotes.
  - Appendix C (`appendix-deep-reference`) & Appendix D (`appendix-harness`): added a concrete Hooks example, unified Git staging/restore commands, normalized `<...>` placeholders, and clarified non-programmer and human-review notes.
  - Unified terminology across the manuscript (`提示注入`, `子智能体`, `凭自身知识`, Chinese paired quotes, Japanese `場面問題`/`観察できるはず`/`トークナイザー`; the Japanese term for sign-off was changed only in part here and is `検収` again throughout), updated diagrams (`en/rag-pipeline.svg`, `en/permission-levels.svg`, `zh/ja/embedding-map.svg`, `zh/ja/en/tokens.svg`, `zh/ja/en/next-token.svg`), and aligned `docs/` and trilingual READMEs.

- **Quizzes and registry.**
  - Reworded misconception question stems where a "nothing wrong" option contradicted the prompt, and changed duplicated or off-syllabus questions (including Ch 1 Q5, Ch 9/13 Q4 overlap, Ch 24 Q6, Ch 29 Q5, Ch 38 Q2). Option lengths were also edited, but the correct answer ended up the longest option more often than before; most of those edits were undone on 2026-12-23.
  - Bumped `revision` markers on every modified question and regenerated `app/src/lib/question-registry.json` while preserving all `legacyHash` and `legacyAssessment` fields.

## Limits

- Sources were not reopened during this pass. Product URLs in Chapters 35, 36, and 38 follow the migrations verified on 2026-10-29; one link added in Chapters 24 and 27 did not work and was replaced on 2026-12-23. The review dates of 2026-12-21 in `content-metadata.json` mark the edit, not a fresh check of the facts.
