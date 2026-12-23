本附录是一份Claude Code与Codex的操作参考。第28、29章提供第一次使用的练习；这里帮助你选择下一项能力，并定位问题。示例核查于2026-12-23；如果实际界面不同，用已安装版本的帮助输出核对。

## 一、先确认程序和账号

在终端运行所安装工具的命令：

```bash
claude --version
claude --help
```

```bash
codex --version
codex --help
```

进入任一工具的交互会话后，用`/status`查看状态，用`/`发现可用命令。Shell命令和会话内斜杠命令不同：在Bash直接输入`/status`，不会查看智能体状态。

报错时记录版本、平台、执行位置和当前账号。检查订阅登录、API凭据、组织配置有没有把请求指向意料之外的计费账号；诊断记录里不要包含真实密钥。

## 二、按问题选择入口

| 需要做什么 | Claude Code入口 | Codex入口 | 核对重点 |
| --- | --- | --- | --- |
| 查看会话 | `/status` | `/status` | 账号、设置、执行上下文 |
| 查找命令 | `/help`或`/` | `/`和`codex --help` | 当前版本实际提供什么 |
| 查看权限 | `/permissions` | `/permissions` | 允许的范围及限制 |
| 先出计划再动手 | `/plan`，或按`Shift+Tab`切到计划模式；想确保不动文件，用`claude --permission-mode plan`启动（第28章） | `/plan` | 计划是否落到具体文件和验证方式 |
| 起草项目指引 | `/init`后审阅`CLAUDE.md` | `/init`后审阅`AGENTS.md` | 路径、命令、规则是否准确 |
| 检查改动 | `/diff`或`git diff` | `/diff`或`git diff` | 已跟踪文件改动和意外文件 |
| 撤回本会话的文件编辑 | `/rewind`（或在输入框为空时连按两次`Esc`） | 用Git（见第十一节） | 只恢复它在本会话中用编辑工具改过的文件；只被Bash命令改过的文件、多数子智能体的改动和外部影响都不在内 |
| 检查保留的信息 | `/memory` | `/memories`及项目文件 | 过时或冲突的笔记 |
| 缩短长对话 | `/compact`，或`/clear`开新对话 | `/compact`，或`/new`开新对话 | 摘要是否保留要求和证据 |
| 查看技能 | `/skills` | `/skills`，或输入`$`点名 | 技能名、描述、来源 |
| 查看MCP连接 | `/mcp`；终端里`claude mcp list` | `/mcp`；终端里`codex mcp list` | 连接状态、暴露的工具 |

此表用于导航，不承诺两个工具界面完全一致。编辑器、桌面应用和受管理的云端环境也可能提供不同入口。

## 三、项目指引、记忆、技能与配置

项目指引记录稳定的工作约定，记忆保留观察，技能封装可复用流程。配置则控制应用本身，例如启用哪些工具、连接参数、模型和权限。Markdown文件里的一句话，不能替代操作系统的强制限制。

好的项目指引应短到能审阅，又具体到能执行：

```markdown
- 先读项目README和现有实现。
- 使用文档规定的依赖锁文件和包管理器。
- 完成前运行与行为变化相关的检查。
- 报告执行命令、结果和未验证的假设。
```

适合时用核实过的仓库细节替换泛泛表述。个人偏好和密钥不要混进共享项目规则。存在嵌套指引文件时，确认哪些规则适用于正在修改的目录，不能假定每份指引全局生效。Claude Code在仓库里没有`CLAUDE.md`时会读取`AGENTS.md`，所以两个工具可以共用一份指引。

不想让智能体读到的文件（例如放密钥的`.env`），在工具支持的地方设读取限制：Claude Code可以在设置的`permissions.deny`里写`Read(./.env)`；Codex可以在权限配置（permissions profile）的文件系统规则里写`"**/*.env" = "deny"`。这类规则不一定覆盖所有读取途径，密钥本身仍要由你自己设置、不贴进对话（第35章）。

## 四、计划与推理设置

目标不明确、改动跨多个系统，或错误假设代价很高时，先做计划（第27章）。要求列出相关文件、建议改法和验证方式；计划应落到具体的下一步。

推理强度和模型选择会影响延迟、用量与结果。高强度适合某些难题，但不会自动补齐证据或修复错误需求。一个小文案修改，长篇规划可能比修改本身还吃力。

## 五、沙箱与审批是不同控制

沙箱限制文件、进程或网络访问；审批规则决定哪些操作自动放行、需要确认或被拒绝。组织政策可能进一步限制两者（第26章）。

放行例外前，明确具体命令、目标和副作用。缺依赖应检查初始化，不应直接关掉全部限制。优先使用覆盖当前授权任务的窄权限。配置了“自动”模式，也不意味着任何操作都合适。第一次让它连跑多步时，先用只读、计划或逐步询问的设置（第34章）。

## 六、子智能体与编排

适合委派的工作应有清楚的交接点，例如独立调查、不同组件，或范围明确的审查。一个可执行的任务说明是：

```text
调查预览为何失败。允许读取应用文件并运行现有检查，先不要改文件。
返回失败命令、相关证据，以及你判断最小可行的修复方向。
```

并行修改要分配文件责任，或使用隔离工作树。不同对话不会自动隔离文件系统。协调者必须整合修改、验证组合后的结果，并遵守原任务范围。更多工作者可能增加用量和协调成本；多个智能体意见一致，也不等于独立证据。

## 七、Hooks与无人值守执行

Hooks在指定生命周期事件发生时运行配置的动作（例如：每次智能体改完文件后自动运行格式化或代码检查，或在执行高风险命令前先记录日志或拦下）；无人值守模式不要求有人逐一回答提示。它们适合重复检查和自动化，也可能执行脚本、访问服务或修改文件。

启用前读实际命令，明确工作目录、凭据、超时和预期输出，避免日志泄露密钥。还要决定失败后怎么办，以及重复执行如何避免重复的外部操作。Hook是可执行行为，不只是说明文字。

## 八、Skills、插件和MCP

第一次做技能、接MCP服务器的最小步骤（技能文件夹放在哪、`SKILL.md`开头怎么写、`claude mcp add`和`codex mcp add`怎么用）见第36章。这里只列判断要点。

从看得懂的技能开始：`SKILL.md`、清晰描述、简短指令，以及确实需要的支持文件。`name`按Agent Skills标准只用小写字母、数字和连字符，并与文件夹同名。用虚构数据验证。各客户端的安装位置和可选元数据可能不同。

MCP要检查发布者、本地启动命令或远程URL、账号范围和暴露的能力。先验证一次已知的读取操作，再增加写操作。插件可能同时打包多个技能和服务器，要看实际启用了什么。插件或MCP连接本身不会自动授权发消息或发布改动。

## 九、上下文、压缩与交接

有用的交接包含目标、当前状态、改动文件、命令及结果、待解决问题和证据路径，不是复制完整聊天记录。

压缩能在缩短活动上下文时保留重要状态，但摘要可能遗漏细节。精确文字重要时，重新打开源文件或日志。新会话可能更聚焦，却也可能需要重读资料、失去缓存复用；应为了任务清晰而使用，而不是认定新开一定便宜。

## 十、按出错层定位问题

| 现象 | 第一个有用的检查 |
| --- | --- |
| 找不到命令 | 安装结果、程序位置、是否需要重开Shell、`PATH` |
| 登录或访问失败 | 当前账号、凭据来源、组织政策、服务状态 |
| 额度或速率限制 | 用量页面、重置时间、模型／模式、是否存在并行请求 |
| 云端缺依赖 | 环境初始化、包管理器、锁文件、系统依赖 |
| 权限不足 | 精确路径或操作，以及当前沙箱／审批规则 |
| MCP工具缺失或失败 | 服务器连接、认证、暴露的能力、服务器日志 |
| 技能没出现 | 文件夹位置、文件名`SKILL.md`、`name`是否与文件夹同名；重开会话 |
| 意外修改 | Git diff、指引作用域、共享工作目录、任务边界 |
| 声称成功但功能失败 | 实际复现，并核对真实命令结果 |

每次只调整一个怀疑的原因，保留原始错误。没有定位就反复重启、扩大权限或升级套餐，会让诊断更困难。

## 十一、Git常用命令速查

这些命令为什么要用、什么时候用、能恢复到什么程度，见第26章（包括“Git最小起步”和恢复的边界）。这里只是速查表，在项目文件夹里的终端中运行；也可以请智能体代为运行，但执行前先看清它要跑哪条命令。

| 命令 | 做什么 | 注意 |
| --- | --- | --- |
| `git init` | 把当前文件夹变成Git仓库 | 每个项目只需一次 |
| `git status` | 看哪些文件改了、哪些已放进暂存区（待提交区）、哪些还没被跟踪 | 最常用的“现在什么情况” |
| `git add <文件>`或`git add .` | 把改动放进暂存区（待提交区） | `.`表示当前文件夹下的全部改动；放之前先看`git status`，别把密钥文件加进去 |
| `git commit -m "说明"` | 把暂存区的内容存成一个提交（存档） | 只保存已经`add`的内容 |
| `git diff` | 看还没放进暂存区的改动 | 已放入的用`git diff --staged`（与`--cached`同义）看；未跟踪的新文件不在其中 |
| `git log --oneline` | 列出历次提交和它们的编号 | 撤销某次提交时要用到编号 |
| `git restore <文件>`或`git restore .` | 把单个文件或当前目录下全部已跟踪文件恢复成上次提交或`git add`时的样子 | 之后的改动会被丢掉，找不回来；已`add`的也想丢掉，用`git restore --staged --worktree .` |
| `git restore --staged <文件>` | 把文件从暂存区撤回 | 不改文件内容 |
| `git revert <提交编号>` | 新建一个提交，把指定那次提交的改动反过来 | 不删除历史，适合已经推送或与他人共享的提交 |
| `git switch -c <分支名>` | 新建一个分支并切换过去 | 分支是一条开发路线，不是备份，也不隔离正在运行的程序 |

想让某些文件永远不被提交（比如`.env`），把它们的名字写进项目根目录的`.gitignore`。

Git只能恢复它记录过的文件。已经发出的邮件、改过的线上数据库、产生的费用，都不在它的管辖范围内（第26章）。

## 十二、审查与集成

用`git status --short`查看完整文件状态列表。`git diff --stat`和`git diff`显示未暂存的改动；`git diff --staged --stat`和`git diff --staged`（旧写法`--cached`完全等价）显示已放进暂存区、准备下次提交的改动。未跟踪文件要另外查看，这些diff命令不显示其内容。验证相关行为（第25章），记录不能运行的检查，再在任务授权和仓库流程范围内提交、开PR、推送或部署。

审查说明应包含具体问题、修改后的行为和验证证据。智能体生成的审查是另一份有用分析，但不能代替测试，也不能取代流程明确要求的人类决策。

## 资料来源与版本说明

核查日期：2026-12-23。[Codex README](https://github.com/openai/codex/blob/main/README.md)、[CLI命令源码](https://github.com/openai/codex/blob/main/codex-rs/tui/src/slash_command.rs)、[配置schema](https://github.com/openai/codex/blob/main/codex-rs/core/config.schema.json)、[Codex MCP](https://learn.chatgpt.com/docs/extend/mcp?surface=cli)、[Codex权限](https://learn.chatgpt.com/docs/permissions)、[Codex技能](https://learn.chatgpt.com/docs/build-skills)；[Claude Code命令](https://code.claude.com/docs/en/commands)、[检查点与`/rewind`](https://code.claude.com/docs/en/checkpointing)、[设置](https://code.claude.com/docs/en/settings)、[项目记忆](https://code.claude.com/docs/en/memory)、[Claude Code README](https://github.com/anthropics/claude-code/blob/main/README.md)及[更新日志](https://github.com/anthropics/claude-code/blob/main/CHANGELOG.md)；[Agent Skills规范](https://agentskills.io/specification)；[MCP规范仓库](https://github.com/modelcontextprotocol/modelcontextprotocol)；Git官方文档：[git-restore](https://git-scm.com/docs/git-restore)、[git-revert](https://git-scm.com/docs/git-revert)、[git-switch](https://git-scm.com/docs/git-switch)。产品文档入口为[Codex](https://learn.chatgpt.com/docs)和[Claude Code](https://code.claude.com/docs/en/overview)（Codex文档原在developers.openai.com/codex，现已转到learn.chatgpt.com）。命令与政策设置因安装版本和组织而异。
