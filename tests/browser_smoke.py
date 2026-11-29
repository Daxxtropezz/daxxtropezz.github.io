"""Local browser regression test. Requires playwright and Chromium."""
import base64, functools, os, shutil, threading
from pathlib import Path
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from playwright.sync_api import sync_playwright
ROOT=Path(__file__).resolve().parents[1]
class Handler(SimpleHTTPRequestHandler):
    def log_message(self,*args): pass
server=ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Handler,directory=str(ROOT)))
threading.Thread(target=server.serve_forever,daemon=True).start()
url=f'http://127.0.0.1:{server.server_port}'
# Inline mode is a fallback for environments blocking all HTTP navigation.
# It mocks browser storage and SHA-256 transport; normal mode tests real HTTP.
INLINE=bool(os.environ.get('CTF_INLINE_TEST'))
import re, hashlib
html=(ROOT/'index.html').read_text()
html=re.sub(r'<link rel="stylesheet" href="([^"]+)">',lambda m:'<style>'+(ROOT/m[1]).read_text()+'</style>',html)
html=re.sub(r'<script defer src="([^"]+)"></script>',lambda m:'<script>document.addEventListener("DOMContentLoaded",()=>{'+(ROOT/m[1]).read_text()+'});</script>',html)
shim="""<script>const cache={};Object.defineProperty(window,'localStorage',{value:{getItem:k=>cache[k]??null,setItem:(k,v)=>cache[k]=String(v),removeItem:k=>delete cache[k]}});if(!crypto.subtle)Object.defineProperty(crypto,'subtle',{value:{digest:async (_,data)=>Uint8Array.from(await window.testHash(Array.from(data))).buffer}});</script>"""
def load(page):
    if INLINE:
        page.expose_function('testHash',lambda data:list(hashlib.sha256(bytes(data)).digest()))
        page.set_content(html.replace('<head>','<head>'+shim,1))
    else: page.goto(url)
with sync_playwright() as p:
    browser=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH') or shutil.which('chromium'),args=['--no-sandbox'])
    page=browser.new_page(viewport={'width':1440,'height':900}); errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
    load(page);page.wait_for_function('window.DaxxyTerminal !== undefined')
    assert page.locator('.desktop-icons .icon:visible').count()==2
    if not INLINE: assert page.locator('.desktop-icons [data-id=github] img').get_attribute('src')=='./assets/icons/github.svg'
    if os.environ.get('PREVIEW_DIR'):page.screenshot(path=os.environ['PREVIEW_DIR']+'/desktop.png')
    page.locator('.desktop-icons [data-id=terminal]').dblclick();assert page.locator('#terminalModal').is_visible()
    field=page.locator('#terminalInput')
    def cmd(c):
        field.fill(c);field.press('Enter');page.wait_for_function("document.querySelector('#terminalInput').value === ''")
    cmd('echo alpha "two words"');cmd('echo !$');assert page.locator('#terminalLog .line').last.inner_text()=='two words'
    cmd('!!');assert page.locator('#terminalLog .line').last.inner_text()=='two words'
    cmd('echo !-3*');assert page.locator('#terminalLog .line').last.inner_text()=='alpha two words'
    cmd('echo !-4$');assert page.locator('#terminalLog .line').last.inner_text()=='two words'
    cmd('!1');assert page.locator('#terminalLog .line').last.inner_text()=='alpha two words'
    cmd("echo '!$'");assert page.locator('#terminalLog .line').last.inner_text()=='!$'
    cmd('echo \\!$');assert page.locator('#terminalLog .line').last.inner_text()=='!$'
    cmd('!-999');assert 'event not found' in page.locator('#terminalLog .line').last.inner_text()
    cmd('history -c');cmd('!!');assert 'event not found' in page.locator('#terminalLog .line').last.inner_text()
    cmd('hint 5');assert 'Hint 1/3' in page.locator('#terminalLog .line').last.inner_text();assert 'submit auth <flag>' in page.locator('#terminalLog .line').last.inner_text();page.locator('.dock [data-open=mission]').click();page.locator('[data-hint="5"]').click();page.locator('[data-hint="5"]').click();assert page.locator('[data-hint="5"]').is_disabled();page.locator('#missionModal [data-action=close]').click();cmd('hint 5');assert 'No hints remaining' in page.locator('#terminalLog .line').last.inner_text();cmd('score');assert 'Hint deductions: 90' in page.locator('#terminalLog .line').last.inner_text();cmd('whoami');assert 'daxxyOS' in page.locator('#terminalLog').inner_text()
    cmd('cat secret.txt');assert 'No such file' in page.locator('#terminalLog').inner_text()
    cmd('sudo su');assert field.get_attribute('type')=='password';cmd('bad');assert 'Authentication failed' in page.locator('#terminalLog').inner_text()
    cmd('sudo su');cmd('root');assert field.get_attribute('type')=='text';assert page.locator('#widgetProgress').inner_text()=='1 / 8'
    cmd('ls -la');assert 'secret.txt' in page.locator('#terminalLog').inner_text();cmd('cat secret.txt');assert page.locator('#widgetProgress').inner_text()=='2 / 8'
    line=next(x for x in page.locator('#terminalLog .line').all_inner_texts() if x.startswith("Bin's secret"));code=line.split()[-1];cmd(f'echo "{code}" | base64 -d');second=base64.b64decode(code).decode().split()[-1];cmd(f'echo "{second}" | base64 -D');password=base64.b64decode(second).decode();assert password in page.locator('#terminalLog').inner_text()
    cmd('cd /var/log');cmd('cat auth.log | grep FAILED | wc -l');assert page.locator('#terminalLog .line').last.inner_text()=='4'
    cmd('cd /evidence/auth');cmd('cat 192.0.2.44.txt');flag=page.locator('#terminalLog .line').last.inner_text().split('Flag: ')[1];cmd('submit auth incorrect');assert 'Flag rejected' in page.locator('#terminalLog .line').last.inner_text();cmd('submit '+flag);assert 'Flag accepted' in page.locator('#terminalLog .line').last.inner_text();cmd('submit auth '+flag);assert 'Already verified' in page.locator('#terminalLog .line').last.inner_text();cmd('hint 5');assert 'Objective already complete' in page.locator('#terminalLog .line').last.inner_text()
    cmd('cd /evidence/integrity');cmd('cat manifest.sha256');expected=page.locator('#terminalLog .line').last.inner_text().split()[0];cmd('sha256sum backup-a.txt backup-b.txt');hashes=page.locator('#terminalLog .line').last.inner_text().splitlines();assert hashes[0].startswith(expected) and not hashes[1].startswith(expected);cmd('cat backup-a.txt');flag2=page.locator('#terminalLog .line').last.inner_text().split('Flag: ')[1];page.locator('.dock [data-open=mission]').click();form=page.locator('.flag-form').filter(has=page.get_by_role('textbox',name='Flag for Verify the authentic recovery backup'));form.locator('input').fill('incorrect');form.locator('button').click();assert 'Flag rejected' in form.locator('.flag-status').inner_text();form.locator('input').fill(flag2);form.locator('button').click();assert page.locator('#widgetProgress').inner_text()=='4 / 8';page.locator('#missionModal [data-action=close]').click()
    cmd('netstat -an');assert '203.0.113.77' in page.locator('#terminalLog .line').last.inner_text();cmd('grep DENY /var/log/firewall.log');assert 'backupd' in page.locator('#terminalLog .line').last.inner_text();cmd('cat /evidence/network/203.0.113.77.txt');cmd('submit network '+page.locator('#terminalLog .line').last.inner_text().split('Flag: ')[1]);assert 'Flag accepted' in page.locator('#terminalLog .line').last.inner_text()
    cmd('sort /evidence/timeline/events.log');assert page.locator('#terminalLog .line').last.inner_text().splitlines()[0].startswith('09:05');cmd('cat /evidence/timeline/0918.txt');cmd('submit timeline '+page.locator('#terminalLog .line').last.inner_text().split('Flag: ')[1]);assert 'Flag accepted' in page.locator('#terminalLog .line').last.inner_text();assert page.locator('#widgetProgress').inner_text()=='6 / 8';cmd('cd ~')
    cmd('echo "<img src=x onerror=alert(1)>"');assert page.locator('#terminalLog img').count()==0
    field.press('ArrowUp');assert field.input_value().startswith('echo');field.fill('who');field.press('Tab');assert field.input_value()=='whoami'
    if os.environ.get('PREVIEW_DIR'):page.screenshot(path=os.environ['PREVIEW_DIR']+'/terminal.png')
    w=page.locator('#terminalModal');old=w.bounding_box();w.locator('[data-action=maximize]').click();assert w.bounding_box()['width']>old['width'];w.locator('[data-action=maximize]').click();assert abs(w.bounding_box()['width']-old['width'])<2
    w.locator('[data-action=minimize]').click();assert not w.is_visible();page.locator('.dock [data-open=terminal]').click();assert 'root@' in page.locator('#terminalPrompt').inner_text();w.locator('[data-action=close]').click();assert not w.is_visible()
    page.locator('.dock [data-open=recyclebin]').click();pw=page.locator('#recycleBinPasswordInput');pw.fill('incorrect');pw.press('Enter');assert 'Incorrect' in page.locator('#recycleBinErrorMsg').inner_text();pw.fill(password);pw.press('Enter');assert page.locator('#recycleBinList .bin-item').count()==12;page.locator('#restoreAllBtn').click();assert page.locator('#widgetProgress').inner_text()=='8 / 8';assert page.locator('.desktop-icons .icon:visible').count()==14;assert page.locator('#missionScore').text_content()=='910 / 1000 points';assert page.locator('#resultsModal').is_visible();assert page.locator('#resultPercent').inner_text()=='91%';assert page.locator('#resultDeducted').inner_text()=='−90';assert page.locator('#resultHints').inner_text()=='3';assert page.locator('#resultTier').text_content()=='Excellent performance';page.locator('#resultsModal [data-action=close]').click();page.locator('.dock [data-open=mission]').click();page.locator('#viewResults').click();assert page.locator('#resultsModal').is_visible();page.locator('#resultsModal [data-action=close]').click();page.locator('#missionModal [data-action=close]').click()
    page.locator('#recycleBinModal [data-action=close]').click();page.locator('.desktop-icons [data-id=github]').click(button='right');page.get_by_role('menuitem',name='Rename').click();page.locator('#dialogInput').fill('GitHub Lab');page.locator('#dialogOK').click();page.wait_for_function("document.querySelector('[data-id=github] .label').textContent==='GitHub Lab'")
    page.locator('.desktop-icons [data-id=github]').click(button='right');page.get_by_role('menuitem',name='Move to Recycle Bin').click();page.locator('#dialogOK').click();page.wait_for_function("document.querySelector('[data-id=github]').hidden")
    if not INLINE:
        page.reload();assert page.locator('#widgetProgress').inner_text()=='8 / 8';assert page.locator('#missionScore').text_content()=='910 / 1000 points';assert not page.locator('.desktop-icons [data-id=github]').is_visible()
    page.locator('.dock [data-open=settings]').click();page.locator('#wallpaperSelect').select_option('forest');assert page.locator('body').get_attribute('data-wallpaper')=='forest'
    if not INLINE:
        page.locator('#resetBtn').click();page.locator('#dialogOK').click();page.wait_for_function("document.querySelector('#widgetProgress').textContent==='0 / 8'")
        assert page.locator('.desktop-icons .icon:visible').count()==2
    else: page.locator('#settingsModal [data-action=close]').click()
    page.locator('#desktop').click(position={'x':500,'y':500},button='right');assert page.get_by_role('menuitem',name='Open Terminal').is_visible();page.keyboard.press('Escape')
    assert not errors,errors
    mobile=browser.new_page(viewport={'width':390,'height':844},is_mobile=True,has_touch=True);mobile.on('pageerror',lambda e:errors.append(str(e)));load(mobile);mobile.wait_for_function('window.DaxxyTerminal !== undefined');mobile.locator('.dock [data-open=terminal]').tap();mobile.locator('#terminalInput').fill('help');mobile.locator('#terminalInput').press('Enter');assert 'AVAILABLE COMMANDS' in mobile.locator('#terminalLog').inner_text();assert mobile.locator('#terminalModal').bounding_box()['width']<=390
    if os.environ.get('PREVIEW_DIR'):mobile.screenshot(path=os.environ['PREVIEW_DIR']+'/mobile.png')
    if INLINE:
        custom=browser.new_page(viewport={'width':1440,'height':900});custom.on('pageerror',lambda e:errors.append(str(e)))
        custom.expose_function('testHash',lambda data:list(hashlib.sha256(bytes(data)).digest()))
        custom_html=html.replace('links: Object.freeze([', 'links: Object.freeze([{id:"demo", label:"Demo Project", url:"https://example.com", icon:"./assets/icons/demo.svg", color:"#123456"}, {id:"github", label:"Duplicate", url:"javascript:alert(1)"},',1)
        custom.set_content(custom_html.replace('<head>','<head>'+shim,1));custom.wait_for_function('window.DaxxyTerminal !== undefined')
        shortcut=custom.locator('.desktop-icons [data-id=demo]');assert shortcut.count()==1 and not shortcut.is_visible();assert shortcut.get_attribute('data-url')=='https://example.com/'
        assert custom.locator('.desktop-icons [data-id=github]').count()==1
        custom.locator('.dock [data-open=recyclebin]').click();field2=custom.locator('#recycleBinPasswordInput');field2.fill(custom.evaluate('window.CTFCredentials.recycleBinPassword'));field2.press('Enter');assert custom.locator('#recycleBinList .bin-item').count()==13
        custom.locator('#restoreAllBtn').click();assert shortcut.is_visible();assert shortcut.locator('.label').inner_text()=='Demo Project';custom.close()
    assert not errors,errors
    print('PASS: desktop/mobile CTF flow, all flags, shell, window controls, context menu, settings and safe text rendering.' + (' Inline mode: reload/reset not tested.' if INLINE else ' Persistence and reset passed.'))
    browser.close()
server.shutdown()
