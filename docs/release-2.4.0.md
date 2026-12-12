## What's new

DaxxyOS 2.4.0 expands Operation Recovery into a broader, browser-based cybersecurity training experience and introduces **FlagRedact**, a universal CTF flag display filter for sharing spoiler-free walkthroughs.

### Startup experience
- Restored the centered, embossed red power button with no visible text.
- Added a themed Ubuntu-inspired automatic login sequence with a masked, disposable password.
- Remember completed startup sequences per browser using local storage and cookies.
- Returning visitors open the desktop directly; clearing site data resets the startup experience.

### New missions
- Profile investigation: discover a flag hidden on a linked public profile after restoring desktop shortcuts.
- Web security: explore a fictional legacy login through Clever Browse with a live, display-only query preview and scripted training outcomes.
- Email security: examine three fictional emails, identify phishing and mark the suspicious message as spam to reveal its flag.
- Expanded the lab to **7 missions, 11 objectives, 33 progressive hints and 1,400 total points** while retaining existing objective IDs.

### Clever Browse and Clever Mail
- Brave-inspired browser controls and a futuristic mail workspace matching the DaxxyOS theme.
- Live query highlighting, masked password values and fictional login feedback.
- Searchable inbox, read/unread indicators, Spam folder and logout.
- Correct spam classification reveals a flag inside the message and displays a congratulations notification.

### Terminal improvements
- Added `*` and `?` wildcard expansion for supported file-reading, searching and hashing commands.
- Added multi-file output and filename labels for grep results.
- Introduced the `flagredact` command with case-sensitive custom prefixes, universal masking and selective reveal.

### FlagRedact CLI

A standalone Bash tool is included at `tools/flagredact.sh`.

```bash
flagredact THM
flagredact DaxxyOS --reveal
flagredact --all
flagredact --all --reveal
```

The DaxxyOS command masks existing and future terminal output while preserving flag prefixes, braces and character counts. The standalone filter supports files and standard input:

```bash
chmod +x tools/flagredact.sh
sudo install -m 755 tools/flagredact.sh /usr/local/bin/flagredact
flagredact THM walkthrough.md > walkthrough-public.md
```

FlagRedact preserves original input. The CLI cannot restore a redacted copy or retroactively change terminal scrollback; reveal requires the original source. Masking preserves the flag length and is not a security boundary.

### Compatibility and deployment
- Static, client-side implementation; no additional backend or database required.
- Existing mission progress IDs, desktop settings and GitHub Pages domain configuration retained.
- All web and mail challenges are fictional local simulations. No real SQL is executed.
- Maintainer action: ensure the configured profile flag is published on the intended public profile.

**Previous release:** `2.3.0`
