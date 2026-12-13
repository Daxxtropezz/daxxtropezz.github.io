/* Fictional client-only mail training. No SQL engine, external navigation,
   real authentication, credential collection or interpretation of SQL inputs.
   Two fixed, user-provided examples trigger a scripted lesson outcome only. */
(() => {
    'use strict';
    const $ = s => document.querySelector(s), flags = window.CTFCredentials.flags;
    const origin = 'https://portal.clever.test', base = origin + '/login', dashboard = origin + '/dashboard', address = $('#browseAddress'), status = $('#browseStatus'), user = $('#browseUser'), password = $('#browsePassword'), inbox = $('#browseInbox');
    const messages = [
        { subject: 'Scheduled maintenance on Friday', from: 'IT Operations <operations@clever.test>', body: 'The employee portal will be unavailable Friday from 18:00 to 19:00. No action is needed. Please save your work before maintenance.', destination: 'No link included.', phishing: false, time: '09:24' },
        { subject: 'Account verification required today', from: 'Account Services <notice@account-review.test>', body: 'This message claims that your employee access will expire today and requests immediate account verification through a separate page.', destination: 'https://account-review.test/verify (inert example)', phishing: true, time: '08:42' },
        { subject: 'Monthly training reminder', from: 'Learning Team <learning@clever.test>', body: 'Your next training session is available in the employee portal. Open your usual bookmarked portal to review the schedule. No password or personal details are requested.', destination: 'https://portal.clever.test/training (inert example)', phishing: false, time: 'Yesterday' }
    ];
    // Fixed lesson responses only: no parsing, evaluation, or query construction.
    const lessonExamples = new Set(["' OR 1=1", "' OR 1=1 --"]);
    let active = -1, reported = false, signedIn = false, folder = "inbox", toastTimer; const inspected = new Set();
    // Display-only illustration; never parse, evaluate, or execute a query.
    function preview() {
        const value = user.value, sample = value.trim() === "' OR 1=1 --";
        const field = $('#queryUser'), tail = $('#queryTail');
        field.textContent = value;
        $('#queryPassword').textContent = '•'.repeat(Math.min(password.value.length, 128));
        tail.classList.toggle('query-comment', sample);
        // Style only the comment marker from the existing fixed lesson fixture.
        if (sample) {
            const marker = value.lastIndexOf('--'), comment = document.createElement('span');
            comment.className = 'query-comment'; comment.textContent = value.slice(marker);
            field.replaceChildren(document.createTextNode(value.slice(0, marker)), comment);
        }
    }
    function hideToast() { clearTimeout(toastTimer); $('#browseToast').hidden = true; }
    function toast() { hideToast(); $('#browseToast').hidden = false; toastTimer = setTimeout(hideToast, 6500); }
    function filterMail() { const q = $('#mailSearch').value.toLowerCase(); let count = 0; Array.from(inbox.children).forEach((el, i) => { const m = messages[i], inSpam = reported && m.phishing; el.hidden = (folder === 'spam') !== inSpam || !(m.subject + ' ' + m.from + ' ' + m.body).toLowerCase().includes(q); if (!el.hidden) count++; }); $('#mailListCount').textContent = count + ' ' + (count === 1 ? 'message' : 'messages'); $('#mailCount').textContent = String(messages.length - (reported ? 1 : 0)); $('#spamCount').textContent = reported ? '1' : '0'; }
    function setFolder(next, close = true) { folder = next; $('#mailFolderTitle').textContent = next === 'spam' ? 'Spam' : 'Inbox'; for (const [id, name] of [['#mailInboxNav', 'inbox'], ['#mailSpamNav', 'spam']]) { const el = $(id); el.classList.toggle('mail-nav-active', next === name); el.setAttribute('aria-pressed', String(next === name)); } if (close) { active = -1; $('#browseMessage').hidden = true; Array.from(inbox.children).forEach(el => el.setAttribute('aria-pressed', 'false')); } filterMail(); }
    function resetMail() { active = -1; reported = false; inspected.clear(); $('#browseMessage').hidden = true; $('#mailSuccess').hidden = true; $('#mailFlag').textContent = ''; $('#mailFeedback').textContent = ''; $('#mailSearch').value = ''; $('#mailReport').disabled = true; Array.from(inbox.children).forEach(el => { el.classList.remove('read'); el.setAttribute('aria-pressed', 'false'); }); setFolder('inbox'); hideToast(); }
    function showLogin(message = 'Fictional training account. Do not enter real credentials.') { signedIn = false; address.value = base; $('#browseTab').textContent = 'Clever Mail · Sign in'; $('#browseLogin').hidden = false; $('#browseAdmin').hidden = true; user.value = ''; password.value = ''; $('#browseFlag').textContent = ''; resetMail(); preview(); status.classList.remove('login-error'); status.textContent = message; $('#browseLessonResult').hidden = true; $('#browseContent').scrollTop = 0; }
    function showAdmin(lesson = false) { signedIn = true; $('#browseLessonResult').hidden = !lesson; $('#browseLogin').hidden = true; $('#browseAdmin').hidden = false; user.value = ''; password.value = ''; preview(); address.value = dashboard; $('#browseTab').textContent = 'Clever Mail · Inbox'; $('#browseFlag').textContent = flags.sqli; status.textContent = ''; $('#browseContent').scrollTop = 0; }
    [user, password].forEach(el => el.addEventListener('input', preview));
    $('#browseLoginForm').addEventListener('submit', e => { e.preventDefault(); if (lessonExamples.has(user.value.trim()) && password.value === '') { showAdmin(true); return; } if (user.value === 'admin' && password.value === 'clever-training') { showAdmin(); return; } status.classList.add('login-error'); status.textContent = 'Login denied: invalid username or password.'; password.value = ''; preview(); });
    $('#browseLogout').addEventListener('click', () => showLogin('Signed out of Clever Mail.'));
    $('#browseHome').addEventListener('click', () => { if (signedIn) { address.value = dashboard; $('#browseContent').scrollTop = 0; } else showLogin(); });
    $('#browseBack').addEventListener('click', () => { if (signedIn && active >= 0) { active = -1; $('#browseMessage').hidden = true; Array.from(inbox.children).forEach(el => el.setAttribute('aria-pressed', 'false')); } else if (signedIn) showLogin(); else showLogin(); });
    $('#browseRefresh').addEventListener('click', () => { if (signedIn) { address.value = dashboard; $('#browseContent').scrollTop = 0; } else showLogin(); });
    $('#browseAddressForm').addEventListener('submit', e => { e.preventDefault(); let u; try { u = new URL(address.value); } catch { showLogin('Invalid fictional address.'); return; } if (u.origin !== origin || u.username || u.password || !['/login', '/dashboard'].includes(u.pathname)) { if (signedIn) { address.value = dashboard; } else showLogin('Only local Clever Mail routes are supported.'); return; } if (u.pathname === '/dashboard') { if (signedIn) address.value = dashboard; else showLogin('Sign in to access the fictional inbox.'); return; } const sample = u.searchParams.get('scenario'); showLogin(sample === 'unsafe-input' ? 'Training comparison: this fictional lab includes a scripted legacy login outcome. The preview below is a visual illustration of the preset lesson.' : 'Fictional training account. Do not enter real credentials.'); });
    messages.forEach((m, i) => { const b = document.createElement('button'), sender = document.createElement('strong'), subject = document.createElement('span'), time = document.createElement('small'), dot = document.createElement('span'); b.type = 'button'; b.className = 'mail-item'; b.setAttribute('aria-pressed', 'false'); dot.className = 'mail-unread'; dot.setAttribute('aria-hidden', 'true'); sender.textContent = m.from.split(' <')[0]; subject.textContent = m.subject; time.textContent = m.time; b.append(dot, sender, subject, time); b.addEventListener('click', () => { active = i; inspected.add(i); b.classList.add('read'); Array.from(inbox.children).forEach((el, j) => el.setAttribute('aria-pressed', String(j === i))); $('#browseMessage').hidden = false; $('#mailSubject').textContent = m.subject; $('#mailMeta').textContent = 'From: ' + m.from; $('#mailBody').textContent = m.body; $('#mailDestination').textContent = m.destination; $('#mailFeedback').textContent = inspected.size < messages.length ? 'Review all three messages before reporting.' : ''; $('#mailSuccess').hidden = !(reported && m.phishing); $('#mailFlag').textContent = reported && m.phishing ? flags.phishing : ''; $('#mailReport').disabled = reported && m.phishing || inspected.size < messages.length; $('#mailReport').textContent = reported && m.phishing ? 'Marked as spam' : '⚠ Mark as spam'; }); inbox.append(b); });
    $('#mailSearch').addEventListener('input', filterMail);
    $('#mailInboxNav').addEventListener('click', () => setFolder('inbox'));
    $('#mailSpamNav').addEventListener('click', () => setFolder('spam'));
    $('#browseToastClose').addEventListener('click', hideToast);
    $('#mailReport').addEventListener('click', () => { if (!signedIn || active < 0 || inspected.size !== messages.length) return; if (!messages[active].phishing) { $('#mailFeedback').textContent = 'This is a legitimate fictional message. Review sender, request and destination again.'; return; } if (reported) return; reported = true; $('#mailFeedback').textContent = 'Moved to spam.'; $('#mailFlag').textContent = flags.phishing; $('#mailSuccess').hidden = false; $('#mailReport').disabled = true; $('#mailReport').textContent = 'Marked as spam'; setFolder('spam', false); toast(); });
    showLogin();
})();
