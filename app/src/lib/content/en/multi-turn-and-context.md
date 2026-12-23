You've probably had this happen: you're working through something with it, the first few rounds are quick and on point, and then it starts going off. It forgets requirements you set early on, contradicts itself, gets more and more long-winded, even starts going in circles. Plenty of people say it gets "dumber the longer you talk" and wonder if it's "tired."

It doesn't get tired. Chapter 3 already explained why a long conversation can lose track; this chapter is just about what to do: how to organize your conversations, when to go ahead and start a new one, and how to use product features to get it to "remember" your long-term preferences. These habits look minor, but they're some of the best-value basics for using it well.

## 1. Why it seems to get "dumber the longer you talk": a quick recap

Chapter 3 explained the reasons with the desk comparison, so here's just the bottom line. Each time it answers, the model sees the context the product has prepared for it this time: maybe the full history, maybe a version that's been filtered, cut short, or summarized. The longer the conversation, the more likely the desk is to fill up with material unrelated to what you're doing now, old ideas you already turned down, and summaries that lost detail when they were boiled down.

A full desk isn't bad in itself; useful material can actually make its answers more accurate. What gets in the way is material that's irrelevant or contradicts itself, and the requirements you set at the start can get buried too. So the fix is simple: instead of digging around a messy desk, switch to a clean one. The two habits below are for exactly that.

## 2. Habit one: one topic, one conversation

The easiest rule to live by: one real task, one dedicated conversation; when it's done or the topic changes, start another.

Lots of people use the same conversation from morning to night: ask for a recipe, then work on a resume, then have it explain a concept, then go back to the resume. That's like piling completely unrelated papers on one desk:

```text
❌ One conversation for everything:
   [recipe] → [revise resume] → [explain relativity] → [back to the resume]
            → [flight booking advice] ...
   The desk gets messier → it's distracted by unrelated content, the resume's
   requirements long buried at the bottom

✅ One topic, one conversation:
   Conversation A: focus on the resume
   Conversation B: ask about recipes
   Conversation C: explain relativity
   Every desk is clean, and it stays "focused" each time
```

When topics get mixed, they start to bleed into each other. You ask it to make your resume "a bit more formal," talk about something else, come back, and it may have forgotten "formal," or picked up the tone of the chat in between. Split unrelated tasks into separate conversations, one task's material per desk, and its answers get much steadier. Shorter conversations are usually faster and use less of your quota too, though the actual cost depends on the product's caching and plan rules (Chapters 3 and 38).

## 3. Habit two: when you see these signs, start a new conversation

When you're working on the same thing, how do you know it's time to drop this conversation and start fresh? If you see any one of these signs, stop trying to push through:

| Sign | What it looks like | What's probably happening on the desk |
| --- | --- | --- |
| It starts contradicting itself | What it says now doesn't match earlier rounds | Contradictory old material piled on the desk is throwing it off |
| It keeps forgetting requirements | Rules you set (tone, length, format) get ignored again and again, and reminders don't help | Key requirements are buried under newer material |
| It gets long-winded or goes in circles | Answers keep getting longer, it repeats itself, it brings back ideas you already turned down | A long trail of trial and error is drowning out the useful information |
| It clearly "forgets" | Specific information you gave early on gets mixed up or lost | Older material may have been cut, summarized, or buried |

When you see these, don't keep trying to fix things in the same conversation: reminder after reminder usually just adds more paper to a full desk. What you want is a new conversation where you lay out what's still needed, cleanly, one more time.

```text
What to do when it's time to switch desks:
  1) Open a new conversation (= a clean desk)
  2) In a sentence or two, lay it out clearly: context + what you now want it to do +
     key requirements
     (that's the "say it clearly" skill from Chapter 11)
  3) If needed, paste in the useful work in progress from last time,
     and leave the dropped ideas behind
```

> **Key point:** The most common beginner mistake is trying harder and harder to fix things inside a conversation that's already a mess, and making it worse. The rule is simple: try a new conversation first. If the problem disappears in a clean conversation, the long conversation was most likely the cause; if it happens again there too, first check whether your prompt is ambiguous or the pasted material itself is missing details, then check your settings (custom instructions, old preferences saved in memory), and only after ruling those out report it to the product. There's also an easy way to decide whether to restart: once explaining things again feels like more work than starting over, start over.

## 4. How to get it to "remember" your long-term preferences

If you start from a clean desk every time, what about the preferences you'd have to repeat every time ("please answer in English," "keep the tone professional," "I work in education")? Do you really have to say them again in every new conversation?

First, the rule that runs through this whole book: the model itself has no memory across conversations. In a new conversation, it knows only what's been put into the context this time: what you say, plus whatever the product brings in for you (Chapter 9).

The product brings that information in through features that sit outside the model. As of October 2026, products like Claude and ChatGPT generally offer these kinds:

| Feature | What it roughly does | Good for |
| --- | --- | --- |
| Custom instructions, personal preferences | You write a fixed note once, and the product adds it to your conversations automatically | Long-term preferences like language, tone, and who you are |
| Projects | Keep a set of material and instructions together for use in every conversation in that project; in Claude, each project also has its own memory | One ongoing piece of work; separate projects for separate work |
| Memory | The product saves key points from your chats and puts them back in later conversations | Some products pick out things to remember from your chats automatically, possibly switched on by default |

Names, scope, and defaults differ between products, so check each product's official description. A few things to keep in mind:

- Preferences you want to stick are easier to control if you put them in custom instructions or a project description than if you hope it "remembers on its own."
- For things you don't want remembered, use a temporary chat (some products call it incognito), or turn memory off before chatting.
- Every so often, look in the settings at what memories it has saved and delete anything outdated or wrong. In both Claude and ChatGPT, deleting a chat doesn't delete the memories made from it; you have to delete those separately. It works the other way too: ChatGPT can also refer to the chats you keep, so to clear something completely, delete both the memory and the original chat.
- Don't save passwords, ID numbers, trade secrets, and the like as preferences (Chapter 37).

If a preference you set doesn't seem to take effect now and then, follow the same steps as in section 3: try a new conversation first; if it still doesn't work there, check whether custom instructions and project notes conflict, then check the settings or report it.

## 5. A daily routine that ties the three chapters together

Put this chapter together with the previous two and you get an easy daily routine:

```text
1) One real task → open a dedicated conversation (habit one)
2) State the requirements clearly in the first message (Chapter 11: context, task,
   constraints, format)
3) Long material? Split it up, and have it answer from the material only (Chapter 12)
4) Revise back and forth; once it contradicts itself / keeps forgetting requirements /
   gets long-winded → start over in a new conversation (habit two)
5) Long-term preferences you need every time → hand them to the product's custom
   instructions, projects, or memory (section 4)
```

Where this comes up most is halfway through revising a draft, when it starts to go off. Don't push through in the same conversation: open a new one, paste in the version you're happiest with so far, and add "Starting from this version, change only such-and-such." Bring the good work in progress to a clean desk and leave the dropped ideas in the old conversation; you'll use this move again and again.

## 6. Common misconceptions, corrected

| Misconception | Reality |
| --- | --- |
| It gets "dumber the longer you talk" because it's tired or broken | Most likely, irrelevant or contradictory material in a long conversation is getting in its way (Chapter 3); try a new conversation first, and if the problem is still there, check your prompt, source material, and settings before reporting it |
| If it goes off track, reminding it again and again in the same conversation will fix it | Adding more paper to a full desk usually makes things worse; start a new conversation and begin cleanly |
| Keeping everything in one conversation is easiest | Mixed topics bleed into each other; one topic per conversation, one task per desk |
| If I set up "memory" or preferences, the model itself remembers me | The product puts saved information back into the context; the model itself doesn't remember |
| Memory only saves what I explicitly ask it to remember | Some products pick out things to remember from your chats automatically, possibly on by default; use temporary chats for things you don't want remembered, and check and delete regularly |
| Long-term preferences have to be repeated by hand every time | Put them in custom instructions, a project, or memory, and the product brings them into the conversation for you |

## Summary

- Getting "dumber the longer you talk" is usually irrelevant or contradictory material in a long conversation getting in the way, and your early requirements may get buried too (Chapter 3). It doesn't get tired.
- Habit one: one topic, one conversation; don't pile unrelated tasks on one desk.
- Habit two: when it contradicts itself, keeps forgetting requirements, gets long-winded, or clearly forgets things, start a new conversation and lay out what's still needed using the skill from Chapter 11; bring the good work in progress, leave the dropped ideas behind.
- When something strange happens, try a new conversation first; if it happens there too, check your prompt, source material, and settings before reporting it. Once explaining again is more work than starting over, start over.
- Long-term preferences: the model itself has no memory across conversations; to have it "remember," use the product's custom instructions, projects, or memory features, which put the information back into the context.
- Memory may be created automatically and switched on by default: use temporary chats or turn memory off for things you don't want remembered, check and delete regularly, and don't save sensitive information as preferences (Chapter 37).

That covers the basics of conversation in Part Two. The next chapter goes a step further: how to move from one question and one answer to having it keep a piece of work moving, in other words, AI workflows (Chapter 14).

## Sources and verification

- [Claude Help Center: chat search and memory](https://support.claude.com/en/articles/11817273): explains that memory is on by default on the Free, Pro, Max, and Ultra plans, is saved automatically during chats, that each project has its own memory, that incognito chats don't go into memory, and that deleting a conversation doesn't delete the memories generated from it.
- [OpenAI Help Center: Memory in ChatGPT](https://help.openai.com/en/articles/8590148-memory-faq): explains ChatGPT's saved memories and reference to chat history, that temporary chats don't create or update memories, that deleting a chat doesn't automatically delete saved memories, and how to turn memory off and delete it.

Sources checked 2026-10-29.

---

## Quiz

> 6 questions in all, covering concept, misconception, scenario, and hands-on. Answers and explanations are in the quote block under each question. Think first, then check.

1. **[Basic · Concept]** What's the most accurate explanation for a conversation getting "dumber the longer you talk"? <!-- quiz: q01 revision: 2 -->
   - A. The model tires after working so long, so answer quality slowly declines
   - B. Irrelevant, conflicting content builds up in a long chat and distracts it
   - C. The longer you chat, the more errors it learns into its parameters
   - D. Longer chats slow the network, so it can't read everything in time
   > **Answer: B.** As Chapter 3 explained, a full desk isn't bad in itself; the problem is that irrelevant or conflicting content distracts it, and requirements you set early can get buried or lose detail in a summary. A anthropomorphizes it; the model doesn't get "tired." C confuses context with training; ordinary chatting doesn't change the model's parameters. D blames the network, which misses the point.

2. **[Basic · Concept]** Which of these is a typical signal that it's time to open a new conversation? <!-- quiz: q02 revision: 2 -->
   - A. This answer is shorter than the last one and the tone is more concise
   - B. You've already asked five or six related questions in this conversation
   - C. It contradicts itself, ignores your rules, and rehashes old drafts
   - D. It quoted, word for word, something you said several turns earlier
   > **Answer: C.** Contradicting itself, repeatedly ignoring requirements, and rehashing rejected drafts mean the noise on the desk is drowning out the signal, so it's time for a clean desk. A is just a change in style and not necessarily a problem. B: the number of turns isn't a signal in itself, and related follow-ups often work better in the same conversation. D shows it still has the earlier content, which is good.

3. **[Advanced · Misconception]** "When it drifts and forgets my requirements, I'll just keep reminding and correcting it in this conversation, and eventually it'll come back." What's the problem? <!-- quiz: q03 revision: 4 -->
   - A. Correcting a messy chat often makes it worse; a fresh conversation works better
   - B. That's right; bold the requirements and repeat them, and it will comply in the end
   - C. Drifting means the model is broken, so reset all its memory in settings at once
   - D. Lower the temperature first, so its answers in the same chat become more stable
   > **Answer: A.** The drift comes from irrelevant and conflicting content piled on the desk, and adding more to the same conversation only makes it messier; open a new conversation and lay out what's still needed cleanly. C jumps ahead: the right order is to try a fresh conversation first, and only if the problem reproduces there, check settings or report it. B assumes emphasis is enough, but volume isn't the issue. D has little to do with this; temperature controls randomness (Chapter 8).

4. **[Advanced · Misconception]** "I turned on 'memory' in some product and it remembers my preferences, so the model itself must have memory across conversations." What's wrong? <!-- quiz: q04 revision: 4 -->
   - A. Your preferences were written into the model's parameters, so any product knows them
   - B. Memory saves only what you explicitly ask it to remember and nothing else
   - C. That's basically right, but this memory only really works on paid plans
   - D. The product layer puts saved information back; the model itself has no memory
   > **Answer: D.** The model itself has no memory across conversations; "memory" is the product layer putting saved information back into the context of later conversations (Chapter 3). A mixes up a product feature with training. B is wrong: some products extract memories from chats automatically, possibly on by default, which is why you should review and delete them. C also mistakes a product feature for a model ability; check each provider's official documentation for plans and defaults.

5. **[Basic · Scenario]** You've been refining a draft with the AI. It went well at first, but now it ignores new requirements and rehashes approaches you rejected. What's the best move? <!-- quiz: q05 revision: 2 -->
   - A. List every requirement again in the same chat and demand it follow them strictly
   - B. Turn on memory so it remembers the requirements, then keep editing in that chat
   - C. Open a new chat, paste your best version, say what to change, leave old drafts
   - D. Delete the whole conversation, switch models, and rewrite the draft from scratch
   > **Answer: C.** This is the chapter's signature move: carry the good intermediate result to a clean desk and leave the scrapped drafts in the old conversation. A is still adding paper to a full desk. B doesn't fix the distraction in the current conversation, and one-off requirements like these don't belong in long-term memory anyway. D is wasteful and throws away the good version too.

6. **[Basic · Hands-on]** If a product you use offers custom instructions, projects, or memory, enter one long-term preference you always have to state (such as "answer in English, professional tone, I work in education"); check the official documentation for where and how. Then open two or three brand-new conversations and see whether it "knows" this preference from the start. Also open the memory management page to see whether it has saved anything else automatically, and think about which information **shouldn't** be stored long-term this way. <!-- quiz: q06 revision: 2 -->
   > **What you should notice:** Once it's set, new conversations usually follow the preference from the start. That isn't the model remembering you; the product put the preference back into this conversation's context (Chapter 3). On the memory page you may also find things it saved on its own that you never asked it to remember; delete what you don't want. And since this information gets carried into conversation after conversation, **sensitive information (passwords, ID numbers, trade secrets) should never be saved as a preference** (Chapter 37). Features differ by product and keep changing, so check the official documentation.
