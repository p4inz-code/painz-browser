# Error system

How Painz tells people that something went wrong. It applies to the setup, the Doctor, the uninstaller and every error page in the browser. The screens are designed in `design/prototype/setup.html` (the Errors tab) and in the browser prototype (`painz://errors`).

## The idea

An error message is a conversation with someone who did not ask for a problem. It should leave them calmer and better informed than before. Windows often does the opposite: a red cross, a hex code, a word like "fatal", and no next step. Painz does none of that.

## Rules

1. Say what happened in one plain sentence, in the user's terms. No codes, no jargon, no blame.
2. Say whether anything was lost or changed, but only when it is true. "Nothing was changed." appears only when the code can prove it. If something was changed, say exactly what.
3. Say what to do next, as a short list of real actions. At most two.
4. Give one clear primary button for the best next step, and at most one secondary button.
5. Keep the technical details one click away, never in the way. A small code and a "Copy details" button let people ask for help without retyping anything.
6. Never use a red alarm, a warning triangle, an exclamation mark or capital letters for a problem the user can fix. Colour stays calm. Red is for the one destructive confirmation, never for a failure.
7. Never say "fatal", "critical", "illegal", "invalid", "corrupt" or "abort". Use "can't", "didn't", "looks damaged", "stopped".
8. Never apologise at length and never joke. One calm sentence is enough.
9. Never show a number or a result that was not measured. If a size, a count or a result is not known, do not print it.
10. Every error has a stable code (`PZ-AREA-NN`) and an exit code for scripts. The code is the same in the message, the log and the documentation.

## Severity

| Level | Mark | Use | Example |
|---|---|---|---|
| Info | Accent diamond | Nothing is wrong, a choice or a wait is needed | Painz is still open |
| Notice | Amber diamond | Something blocks the way and the user can fix it | Not enough space on that drive |
| Blocked | Neutral diamond | The task cannot continue here | This version of Windows isn't supported |

There is no "critical" level. If data could be lost, the screen is a confirmation with its own clear wording, not an error.

## Anatomy of a message

```
[mark]  Title: what is true, in a few words
        One sentence: what happened.
[check] One line: what is safe (only if true).
        What you can do: one or two short steps.
        Details (collapsed): code, exit code, the facts that were measured. [Copy details]
        [Secondary]  [Primary]
```

## Setup and uninstall messages

| Code | Exit | Title | Safe line |
|---|---|---|---|
| PZ-SPACE-410 | 4 | There is not enough space on that drive | Nothing was changed. |
| PZ-BUSY-02 | 2 | Painz is still open | Nothing was changed. |
| PZ-HASH-05 | 5 | The setup file looks damaged | Nothing was installed or changed. |
| PZ-NEWER-03 | 3 | A newer Painz is already installed | Nothing was changed. |
| PZ-OS-01 | 1 | This version of Windows isn't supported | Nothing was installed. |
| PZ-WRITE-06 | 1 | Setup can't write to that folder | Nothing was changed. |
| PZ-LATER-07 | 0 | A few files will go on the next restart | Your data is as you chose. |
| PZ-RUN-02 | 2 | Setup is already running | Nothing was changed. |
| PZ-UPD-01 | - | Painz could not reach its release page | Nothing was changed. |
| PZ-UPD-02 | - | This release has no installer for this system yet | Nothing was changed. |
| PZ-UPD-03 | - | The download stopped before it finished | Nothing was changed. |
| PZ-UPD-04 | - | The download did not match its published SHA-256, so it was deleted | Nothing was changed. |
| PZ-UPD-05 | - | There is not enough free space for the update | Nothing was changed. |
| PZ-UPD-06 | - | Painz could not start the update | Nothing was changed. |

The number in `PZ-SPACE-410` is the megabytes needed, so it changes with the build. The code stays stable per area.

## Browser error pages

The five pages in the prototype follow the same rules: not secure (HTTPS only), dangerous site blocked, no internet, certificate problem and tab crashed. A page that blocks something dangerous may use the stronger mark, but the wording stays plain and the way back is the primary button. "Advanced" opens a custom disclosure, never a native one.

## How it is tested

- A script walks every error code, triggers it in the setup and the browser, and checks that the screen has a title, a sentence, a primary action and details.
- The wording check in `scripts/validate.py` rejects the banned words in this document's list for the prototype and docs.
- Every error screen is checked with the keyboard and a screen reader: the title is the first thing read, the primary button is reachable in two tabs, and "Details" says whether it is expanded.
- A person reads each message aloud once. If it sounds like a machine talking, it is rewritten.
