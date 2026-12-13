/* Read-only, fictional incident evidence. No actual network or OS access. */
(() => {
    'use strict';
    const c = window.CTFCredentials;
    const encode = t => btoa(Array.from(new TextEncoder().encode(t), b => String.fromCharCode(b)).join(''));
    const missions = [
        { id: 1, group: '01 · Recovery', title: 'Gain elevated access', points: 50, hint: 'Inspect the available commands and request a simulated root session.' },
        { id: 2, group: '01 · Recovery', title: 'Locate the hidden recovery clue', points: 50, hint: 'List the root home directory, including hidden files.' },
        { id: 3, group: '01 · Recovery', title: 'Unlock the Recycle Bin', points: 100, hint: 'Decode the recovery clue twice, then unlock the Recycle Bin.' },
        { id: 4, group: '01 · Recovery', title: 'Restore all missing shortcuts', points: 100, hint: 'Use Restore all inside the unlocked Recycle Bin.' },
        { id: 9, group: '02 · Profile investigation', title: 'Find the hidden profile flag', points: 100, task: 'Inspect the restored portfolio and social profile links. One public profile contains a hidden flag. Submit the exact flag you discover.', hint: 'The clue is outside the virtual filesystem. Start with the restored shortcuts.' },
        { id: 10, group: '03 · Web and email security', title: 'Investigate unsafe database queries', points: 150, task: 'Open Clever Browse, investigate the fictional legacy login lesson, and inspect the live legacy query illustration. Complete the simulated sign-in and submit the flag shown as the administrator username.', hint: 'Inspect how the fixed lesson is illustrated in the query preview. Look for a training clue in your home directory.' },
        { id: 11, group: '03 · Web and email security', title: 'Identify the phishing email', points: 150, task: 'After completing the Clever Browse login simulation, inspect all three inbox messages and mark the suspicious one as spam. Submit the flag revealed inside its message body.', hint: 'Compare sender domains, the request, and the displayed destination. Do not trust a display name alone.' },
        { id: 5, group: '04 · Authentication forensics', title: 'Identify the suspicious successful login', points: 150, task: 'Investigate /var/log/auth.log. Find the successful login following repeated failures from the same source; open the corresponding evidence record and submit its flag.', hint: 'Try grep FAILED /var/log/auth.log and grep ACCEPTED /var/log/auth.log. Inspect /evidence/auth.' },
        { id: 6, group: '05 · File integrity', title: 'Verify the authentic recovery backup', points: 200, task: 'Compare SHA-256 checksums for the candidate files against /evidence/integrity/manifest.sha256. Read the verified candidate and submit its flag.', hint: 'Use sha256sum on each candidate in /evidence/integrity. The manifest identifies the authentic content.' },
        { id: 7, group: '06 · Network analysis', title: 'Trace an unauthorized outbound connection', points: 150, task: 'Inspect local connection records and /var/log/firewall.log. Identify the denied outbound destination associated with the backup process and submit its evidence flag.', hint: 'Use netstat or ss, then grep DENY /var/log/firewall.log. Check /evidence/network.' },
        { id: 8, group: '07 · Incident response', title: 'Reconstruct the containment timeline', points: 200, task: 'Sort the unsorted incident events in /evidence/timeline/events.log. Find the time the host was isolated and inspect the matching evidence record.', hint: 'Use sort /evidence/timeline/events.log or grep ISOLATED /evidence/timeline/events.log.' }
    ];
    // Three progressive clues per objective. Submission syntax is free guidance.
    const extraHints = {
        1: ['The shell supports simulated elevation via sudo. Check sudo -l.', 'Use sudo su and enter the configured training root password.'],
        2: ['The root home is /var/root. Use pwd and ls -la to inspect it.', 'Read secret.txt in the root home with cat.'],
        3: ['The clue contains a Base64 value. Use echo "VALUE" | base64 -d.', 'Decode the second Base64 value, then enter the resulting password in the Recycle Bin.'],
        4: ['The Recycle Bin toolbar offers bulk recovery.', 'Click Restore all or restore each remaining shortcut individually.'],
        9: ['Inspect public profile descriptions and other visible profile content.', 'Look for a value in the DaxxyOS{...} format on one of the restored links.'],
        10: ['Read clever-mail.txt in your virtual home directory.', 'Complete the scripted legacy login lesson or use the fictional training account, then inspect the administrator username.'],
        11: ['Check whether the sender and destination belong to the fictional organization.', 'Look for a message requesting urgent account verification at an unrelated domain.'],
        5: ['Compare source addresses in FAILED and ACCEPTED records for the same user.', 'Read the matching /evidence/auth/<source-IP>.txt file to obtain its flag.'],
        6: ['Read the manifest with cat and compare the expected digest against the candidate digests.', 'Read the candidate whose SHA-256 digest matches the manifest to obtain the flag.'],
        7: ['Match the backupd process in the connection list with a denied firewall event.', 'Read /evidence/network/<destination-IP>.txt for the matching destination.'],
        8: ['Look for the event describing workstation isolation, not triage or review.', 'Remove the colon from the isolation time and read the matching /evidence/timeline/HHMM.txt record.']
    };
    const missionKeys = { 5: 'auth', 6: 'integrity', 7: 'network', 8: 'timeline', 9: 'profile', 10: 'sqli', 11: 'phishing' };
    const rate = Number(c.hintPenaltyPercent);
    const penaltyPercent = Number.isFinite(rate) ? Math.max(1, Math.min(33, rate)) : 20;
    for (const [index, m] of missions.entries()) { m.number = index + 1; m.hints = Object.freeze([m.hint, ...extraHints[m.id]]); m.key = missionKeys[m.id] || null; m.hintCost = Math.round(m.points * penaltyPercent / 100); m.guidance = m.key ? `Submit in Terminal: submit ${m.key} <flag> or submit <flag>.` : 'This objective is verified automatically when the required action is completed.'; }
    const score = (completed, used) => { const total = missions.reduce((a, m) => a + m.points, 0), earned = missions.reduce((a, m) => a + (completed.includes(m.id) ? m.points : 0), 0), deductions = missions.reduce((a, m) => a + hintCount(m, used) * m.hintCost, 0), net = Math.max(0, earned - deductions); return { total, earned, deductions, net, percent: net / total * 100, hints: missions.reduce((a, m) => a + hintCount(m, used), 0) }; };
    function hintCount(m, used) { const n = used?.[m.id]; return Number.isInteger(n) ? Math.max(0, Math.min(m.hints.length, n)) : 0; }
    function feedback(percent) { return percent >= 80 ? { title: 'Congratulations on an excellent result', message: 'You demonstrated strong investigative skills and sound judgment. Your performance reflects a high level of independent problem-solving.', tier: 'Excellent performance' } : percent >= 50 ? { title: 'Well done. Keep building your skills', message: 'You completed the investigation and demonstrated a solid foundation. Continue practicing evidence analysis and independent problem-solving.', tier: 'Developing proficiency' } : { title: 'Challenge completed. Keep practicing', message: 'You reached the end of the investigation. Review the evidence, strengthen your core techniques and try again with fewer hints.', tier: 'Further practice recommended' }; }
    const files = {
        '/Users/daxxyOS/README.txt': 'DaxxyOS incident response exercise. Type missions to review the scope. Evidence is read-only. All addresses and events are fictional.',
        '/Users/daxxyOS/clever-mail.txt': 'Clever Mail local training account: admin / clever-training. The legacy sign-in lesson has fixed example outcomes, not a real SQL interpreter. Inspect the visual legacy-query lesson before signing in. Real applications should use bound parameters. Never enter real credentials.',
        '/Users/daxxyOS/.profile': '# Local training shell\nSHELL=/bin/zsh\nLAB_MODE=simulation',
        '/var/root/secret.txt': "Bin's secret " + encode('The password to the recycle bin is ' + encode(c.recycleBinPassword)),
        '/etc/hostname': 'daxxyOS', '/etc/os-release': 'NAME="DaxxyOS"\nVERSION="2.4.0"\nMODE=training',
        '/var/log/auth.log': '2026-11-29T09:01:00Z ACCEPTED user=analyst src=192.0.2.12\n2026-11-29T09:03:00Z FAILED user=backup src=192.0.2.44\n2026-11-29T09:03:15Z FAILED user=backup src=192.0.2.44\n2026-11-29T09:04:01Z FAILED user=backup src=192.0.2.44\n2026-11-29T09:05:02Z ACCEPTED user=backup src=192.0.2.44\n2026-11-29T09:06:00Z FAILED user=guest src=192.0.2.91',
        '/evidence/auth/192.0.2.12.txt': 'Routine analyst access. No incident flag.', '/evidence/auth/192.0.2.44.txt': 'Correlated failed and successful backup login. Flag: ' + c.flags.auth, '/evidence/auth/192.0.2.91.txt': 'Single failed guest login. No incident flag.',
        '/evidence/integrity/backup-a.txt': 'Recovery snapshot verified.\nFlag: ' + c.flags.integrity, '/evidence/integrity/backup-b.txt': 'Recovery snapshot modified. Verification failed.',
        '/var/log/firewall.log': '09:10 ALLOW process=browser dst=198.51.100.20 port=443\n09:12 DENY process=backupd dst=203.0.113.77 port=8443\n09:13 DENY process=diagnostics dst=203.0.113.15 port=22',
        '/evidence/network/203.0.113.77.txt': 'Unauthorized backupd egress. Flag: ' + c.flags.network, '/evidence/network/203.0.113.15.txt': 'Unrelated diagnostics event.',
        '/evidence/timeline/events.log': '09:20 REVIEW evidence collected\n09:05 ACCESS suspicious login\n09:18 ISOLATED workstation network\n09:12 ALERT unauthorized egress\n09:15 TRIAGE analyst assigned',
        '/evidence/timeline/0918.txt': 'Containment confirmed. Flag: ' + c.flags.timeline, '/evidence/timeline/0915.txt': 'Triage only. No containment flag.'
    };
    const sha256 = async t => Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(t))), b => b.toString(16).padStart(2, '0')).join('');
    const manifest = '/evidence/integrity/manifest.sha256';
    const paths = () => [...Object.keys(files), manifest];
    const read = async p => p === manifest ? (await sha256(files['/evidence/integrity/backup-a.txt'])) + '  expected-recovery.txt' : files[p];
    const dirs = () => new Set(['/', ...paths().flatMap(p => { const parts = p.split('/').filter(Boolean); return parts.slice(0, -1).map((_, i) => '/' + parts.slice(0, i + 1).join('/')); })]);
    const flags = { auth: 5, integrity: 6, network: 7, timeline: 8, profile: 9, sqli: 10, phishing: 11 };
    window.CTFLab = { missions, paths, read, dirs, sha256, encode, score, hintCount, feedback, validate: (id, flag) => Object.hasOwn(flags, id) && c.flags[id] === flag ? flags[id] : 0, detect: flag => Object.keys(flags).filter(k => c.flags[k] === flag) };
})();
