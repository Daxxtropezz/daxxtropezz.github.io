# DaxxyOS 2.4.0 | Operation Recovery

A macOS-inspired desktop with Windows-style desktop interactions and an interactive CTF recovery mission. The lab is built in HTML, CSS and JavaScript and runs entirely in the browser. No external backend, package installation or build pipeline is needed to host it.

Live domain: https://ctf.jpsmiraflores.me

## Run locally

```bash
python server.py
```

Open `http://127.0.0.1:8000`. You can specify a different port with `python server.py 8080`.

## Challenge

Seven linked training missions with eleven objectives and 1,400 total points. The original root login, double Base64 clue, Recycle Bin unlock and twelve portfolio shortcuts are preserved. Evidence flags can be validated with `submit <flag>` (automatic mission detection), `submit <mission-id> <flag>`, or the objective form in Mission Control. Points are awarded only once. Mission Control and `missions` show progress and free submission guidance; `hint` targets the first incomplete objective and `hint <number>` targets a specific displayed objective. Existing saved objective IDs are preserved; objective numbers in the UI and terminal now follow the new order.

| Mission | Points | Skill |
| --- | ---: | --- |
| Operation Recovery | 300 | Simulated elevation, enumeration, encoding and recovery |
| Profile investigation (`profile`) | 100 | Find the externally placed public profile flag |
| Web and email security (`sqli`, `phishing`) | 300 | Local unsafe-query simulation and phishing recognition |
| Authentication forensics (`auth`) | 150 | Correlate failed and successful logins |
| File integrity (`integrity`) | 200 | Verify SHA-256 evidence hashes |
| Network analysis (`network`) | 150 | Correlate connection and firewall records |
| Incident response (`timeline`) | 200 | Reconstruct the containment timeline |

## Configure credentials, flags and desktop links

Edit **`assets/js/credentials.js`** directly and commit it to your repository. This file is intentionally public and is not ignored by Git. It contains `rootPassword`, `recycleBinPassword`, and the seven mission flags. The original double-Base64 recovery clue, evidence files, integrity manifest and flag validation all derive from these values, so you do not need to update them separately. Keep flag values free of spaces and shell quote/pipe characters. Reset the CTF session after changing credentials to clear previously completed objectives.

The `links` array in the same file is the single source of truth for all portfolio shortcuts. To add one, copy an existing entry and use a unique, stable `id`. For example:

```js
{
  id: 'my-project',
  label: 'My Project',
  url: 'https://example.com',
  icon: './assets/icons/my-project.svg',
  color: '#243b53'
}
```

Place the icon in `assets/icons/` and commit both files. Supported local formats: SVG, PNG, WebP, ICO, JPEG. The optional `color` is a six-digit hex tile background; an absent or broken icon falls back to label initials. HTTP and HTTPS links are supported; use HTTPS when possible. Duplicate/reserved IDs and invalid URLs are skipped. Keep IDs unchanged when editing a link so renamed labels and recovery state remain intact. New shortcuts start in the Recycle Bin for a fresh or incomplete recovery session; they appear on the desktop for an already completed recovery session. Removing an entry removes its shortcut. Existing saved custom labels can be cleared by resetting the session. No edits to `index.html` are needed.

Do not put real credentials or secrets in this file. Every visitor can inspect it on a static site. Use only fictional CTF values.

## New challenges

After restoring the original desktop shortcuts, players search the linked public profiles for `DaxxyOS{profile_trace_discovered}`. **Place this exact flag on one public profile yourself.** The site validates the flag but does not publish it to your external profiles. Change the `profile` flag in `assets/js/credentials.js` if you prefer another value.

Clever Browse is a fictional browser in the dock, with Brave-inspired browser chrome, a Gmail-inspired mail workspace, and a live display-only legacy-query preview. The login supports two fixed examples from the legacy-login lesson and a fictional account clue in the virtual filesystem. These are scripted local UI outcomes, not actual SQL execution or authentication bypass. The live query preview displays the fictional inputs inline, masks passwords, and dims the comment suffix for the preset comment example. It does not parse or execute SQL; real applications should use parameterized queries. No database or external navigation is involved. The administrator username displays the existing SQLi training flag. Inspect all three messages, then use Mark as spam on the suspicious one. A correct classification moves the message to Spam, reveals the flag inside its body, and displays a congratulatory toast in the browser's bottom-right corner. Logout clears the local mail session without resetting mission progress.

## Terminal reference

### Flag redaction

- `flagredact THM` masks the contents of `THM{example}` as `THM{███████}` in existing and future terminal output; `flagredact DaxxyOS` adds another prefix. Prefix matching is case-sensitive.
- `flagredact THM --reveal` restores that prefix. `flagredact --all` masks every matching prefix, and `flagredact --all --reveal` restores all retained lines. `flagredact flag` targets the literal lowercase `flag` prefix. The command is now named `flagredact` (formerly `redact`).
- Matches ASCII alphanumeric/underscore prefixes (dots and hyphens allowed after the first character), with a nonempty, single-line brace-delimited value. One block per Unicode code point; flag length remains visible. Multiple flags per line are supported.
- This is a display filter, not a security boundary: files, pipeline data and flag validation are unchanged. The setting lasts until reveal or page reload. Cleared or evicted terminal lines cannot be restored.
- The standalone `tools/flagredact.sh` filters files or stdin: `flagredact THM walkthrough.md`, `cat walkthrough.md | flagredact --all`. `--reveal` passes through original input, which must be supplied again. It cannot rewrite real terminal scrollback. Redirection to a new file creates a shareable redacted copy; never redirect to the original input file.


- Navigation: `ls -la`, `cd`, `pwd`, `find`, `tree`
- Identity: `whoami`, `id`, `uname`, `hostname`, `date`, `uptime`, `env`, `sudo -l`, `sudo su`, `exit`
- Evidence: `cat`, `head`, `tail`, `grep`, `wc`, `sort`, `uniq`, `cut`, `file`, `stat`
- Analysis: `sha256sum`, `shasum -a 256`, `base64`, `xxd`, `echo`
- Network/process records: `ps`, `netstat`, `ss`, `ifconfig`, `ip addr`
- CTF controls: `missions`, `hint`, `submit`, `help`, `man`
- Session: `history`, `history -c`, `clear`, command and path completion

### History expansion

The terminal supports a subset of zsh-style event and word designators. It executes the expanded command and prints the expansion before execution. The last 200 eligible commands are retained in memory, and event numbers remain stable when old commands are dropped. `history -c` or closing the terminal resets history and numbering. Password input and parsed `submit` commands are excluded from history.

| Syntax | Meaning |
| --- | --- |
| `!!` | Repeat previous command |
| `!$` / `!^` / `!*` | Last / first / all arguments of previous command |
| `!n` / `!-n` | Absolute event number / nth previous event |
| `!-n$` / `!-n:$` | Last word of the nth previous event |
| `!-n^` / `!-n*` | First / all arguments of the nth previous event |
| `!n:0` / `!n:2` | Command name / second argument of event n |
| `!n:1-3` / `!n:1*` | Select a word range / remaining words |
| `!grep` / `!?FAILED?` | Most recent event starting with grep / containing FAILED |

For example, after `cat /var/log/auth.log`, run `grep FAILED !$` to reuse the filename. Single quotes (`echo '!$'`) and backslash (`echo \!$`) protect literal exclamation marks. Quoted arguments are preserved. Unknown event or word references return a zsh-style error without executing a command. This is a simplified shell, not a full zsh implementation; substitution modifiers, full shell globbing, job control and real command execution are not supported.

File operands for `cat`, `grep`, `sha256sum` and `shasum` accept unquoted `*` and `?` wildcards. Matching is limited to readable virtual files; dotfiles are excluded unless explicitly named. `grep` requires a search pattern before its filename operands, and adds filename prefixes for multiple files. Examples:

```bash
cat *
cat *.txt
cat /var/log/*.log
grep FAILED /var/log/*.log
grep -in flag /evidence/auth/*.txt
```

Example pipeline: `cat /var/log/auth.log | grep FAILED | wc -l`. These are simplified commands, not a full zsh implementation. Files are read-only and networking commands only display prewritten fictional records. SHA-256 uses Web Crypto and requires HTTPS or localhost.

## Desktop controls

- The first visit in each browser profile begins with a red, embossed icon-only power button using the desktop wallpaper palette. Click it to watch a simulated Ubuntu-style automatic login as `admin`, followed by the desktop. The masked random password is disposable and never saved or submitted. After login, a persistent first-visit marker is stored in both local storage and a cookie (renewed on return visits). Reloads, restarts and challenge resets open the desktop directly. Clearing the site’s cookies or local storage, using a new browser profile, or expiration of the cookie makes the startup appear again. Clearing cached images and files alone does not clear the marker.

- Double-click desktop shortcuts to open them. On touch devices, tap to open. Use the dock to launch system apps.
- Right-click the desktop or an icon for context actions, including rename, move to Recycle Bin, refresh, grid alignment and personalization.
- Drag desktop icons and window title bars; use the bottom-right handle to resize windows on desktop.
- Red, yellow and green window controls close, minimize and maximize/restore the window respectively. Minimized sessions remain available from the dock.
- Use Terminal's zsh-like prompt, arrow-key history, Tab completion, Ctrl+L and Ctrl+C. Use standard copy and paste or the terminal context menu.
- System Settings provides three wallpaper themes, grid options, fullscreen and a confirmed mission reset.

## Storage and security

Progress and settings are stored locally under `daxxyos.v2`. Legacy shortcut deletion and label data are migrated when available. The existing `utm_source=clever-gang.github.io` reset integration is preserved but now clears only this lab's known storage keys. No visitor tracking script or external font requests are required. Terminal output is rendered as text and root passwords are masked and omitted from command history.

The terminal and password check are **simulations**, not real authentication or privilege boundaries. All clues and checks are client-side and can be inspected. Do not use this lab to store confidential data or as a scored competition requiring tamper-resistant results. A real competition needs server-side flag validation. Cloudflare Worker routing/security is outside this repository and is not modified by this update.

## GitHub Pages

The site is deployable from the `main` branch and repository root. `CNAME` retains `ctf.jpsmiraflores.me` and `.nojekyll` enables direct static serving. Preserve any repository-specific GitHub Pages configuration. Your existing Cloudflare DNS and Worker settings remain separate. If publishing to the existing repository, remove the four obsolete modules listed below rather than leaving stale files in place:

- `assets/js/modules/clock.js`
- `assets/js/modules/dragdrop.js`
- `assets/js/modules/power.js`
- `assets/js/modules/recyclebin.js`

Their functionality is now handled by the desktop controller.

## Tests

Syntax checks:

```bash
node --check assets/js/credentials.js
node --check assets/js/lab.js
node --check assets/js/script.js
node --check assets/js/modules/history.js
node --check assets/js/modules/terminal.js
node --check assets/js/modules/browser.js
node tests/scoring.test.cjs
node tests/history.test.cjs
```

Optional browser regression tests (developer machine, Python and Playwright required):

```bash
python -m pip install playwright
python -m playwright install chromium
python tests/browser_smoke.py
```

The browser test exercises all eleven objectives, repeated and invalid flags, SHA-256 matching, pipelines, desktop actions and mobile rendering. Optional `CTF_INLINE_TEST=1` runs an inline test with mocked storage and digest transport for restricted environments; this does not test real HTTP serving or reload/reset persistence. The browser test includes challenge-solving steps and is intended for maintainers. Keep it out of the public deployment if you do not want to publish a test walkthrough. `CHROMIUM_PATH` may be set to the path of an installed Chromium browser.

## Project structure

```text
index.html
assets/css/style.css
assets/js/credentials.js
assets/js/lab.js
assets/js/script.js
assets/js/modules/history.js
assets/js/modules/terminal.js
assets/js/modules/browser.js
assets/icons/
tests/history.test.cjs
favicon.ico
CNAME
.nojekyll
server.py
tests/browser_smoke.py
README.md
LICENSE
```

## License

Original CC0 1.0 Universal license retained. See `LICENSE`.

## Scoring, hints and final assessment (v2.4.0)

- All eleven objectives have three progressively more specific hints. Each newly revealed hint costs 20% of that objective’s original points (10–40 points by objective). Edit `hintPenaltyPercent` in `assets/js/credentials.js` to change the rate; valid rates are clamped to 1–33% and costs are rounded to whole points.
- Hint use is shared between the terminal and Mission Control and stored with progress in localStorage. Previously revealed hints remain visible on the mission board. Completed or exhausted objectives cannot consume more hints. Resetting the CTF starts a fresh session. Existing v2.2.0 progress is preserved, with zero tracked prior hints because the old version did not record them.
- Net score = max(0, earned objective points minus all revealed-hint deductions). With the default rate, finishing every objective gives a possible final score of 560–1,400. Submission guidance, invalid flags and repeated submissions do not deduct points.
- `score` displays the current score. `results` opens the final assessment after all objectives have been completed. The final window also opens automatically upon completion and can be reopened from Mission Control.
- Assessment feedback uses the unrounded score percentage: 80–100% excellent performance; 50–less than 80% developing proficiency; below 50% further practice recommended. The results show the score, percentage, deductions, hints used and per-objective breakdown.
- This remains an offline-friendly client-side training exercise, not a tamper-resistant scoring system.

Run the scoring tests with `node tests/scoring.test.cjs`.
