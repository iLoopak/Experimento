"""Public controls only, no game-state injection. Runs the exact file:// release."""
from pathlib import Path
import os, sys
from playwright.sync_api import sync_playwright, expect
expect.set_options(timeout=35_000)

HERE = Path(__file__).resolve().parents[1]
OUT = HERE / 'qa'
OUT.mkdir(exist_ok=True)
URL = (HERE.parents[1] / 'Tecka.html').as_uri()


def play(browser, mode):
    touch = mode == 'touch'
    w, h = (390, 844) if touch else (1366, 768)
    page = browser.new_page(viewport={'width': w, 'height': h},
                            has_touch=touch, is_mobile=touch, reduced_motion='reduce' if touch else 'no-preference')
    page.set_default_timeout(36_000)
    issues, network = [], []
    page.on('pageerror', lambda e: issues.append(str(e)))
    page.on('request', lambda r: network.append(r.url) if r.url.startswith(('http:', 'https:')) else None)
    page.on('console', lambda m: issues.append(m.text) if m.type == 'error' else None)
    page.add_init_script("""
        window.startedOscillators=0;
        const start=OscillatorNode.prototype.start;
        OscillatorNode.prototype.start=function(...args){
            window.startedOscillators++;
            return start.apply(this,args);
        };
    """)
    page.context.set_offline(True)
    page.goto(URL)
    view = page.locator('#game')
    body = page.locator('body')
    cdp = page.context.new_cdp_session(page) if touch else None
    click = page.tap if touch else page.click
    focused = False

    def phase(name):
        expect(body).to_have_attribute('data-phase', name)
        assert not issues, issues

    def flag(name, value):
        page.wait_for_function('([n,v])=>document.getElementById("game").getAttribute("data-"+n)===v',
                               arg=[name, value])

    def press(down):
        nonlocal focused
        if touch:
            cdp.send('Input.dispatchTouchEvent', {
                'type': 'touchStart' if down else 'touchEnd',
                'touchPoints': [{'x': w * .74, 'y': h * .69}] if down else []
            })
        elif mode == 'keys':
            if not focused:
                page.focus('#game')
                focused = True
            (page.keyboard.down if down else page.keyboard.up)('Space')
        else:
            if down:
                page.mouse.move(w * .77, h * .69)
            (page.mouse.down if down else page.mouse.up)()

    def shot(name):
        page.screenshot(path=OUT / f'{mode}-{name}.png', timeout=35_000)

    phase('dot')
    expect(page.locator('#warning')).to_be_hidden()
    shot('01')
    if touch:
        click('#mute')
        expect(page.locator('#mute')).to_have_attribute('aria-pressed', 'true')
    flag('on-a', 'no')
    press(True)
    flag('held', 'true')
    expect(page.locator('#prompt')).to_have_text('Mimo kroužek.')
    flag('count', '0')
    press(False)
    for count in range(1, 4):
        flag('on-a', 'yes')
        press(True)
        flag('count', str(count))
        if count < 3:
            press(False)
    phase('lend')
    if touch:
        assert page.evaluate('startedOscillators') == 0
    flag('seams', '1')
    shot('02')
    press(False)
    if touch:
        click('#mute')
    flag('on-a', 'yes')
    press(True)
    flag('seams', '2')
    phase('cross')
    press(False)
    flag('stalled', 'true')
    expect(page.locator('#prompt')).to_have_text('Tečka čeká u mezery.')
    flag('crossed', '0')
    shot('03-gap')
    press(True)
    flag('bridge', 'in')
    press(False)
    flag('crossed', '1')
    phase('cross')
    flag('bridge', 'in')
    press(True)
    flag('crossed', '2')
    phase('align')
    press(False)
    expect(page.locator('#prompt')).to_have_text('Sevři oba kraje.')
    shot('04-open')
    press(True)
    expect(page.locator('#charge')).to_have_attribute('aria-valuenow', '100')
    expect(page.locator('#prompt')).to_have_text('Teď pusť.')
    press(False)
    phase('wake')
    shot('05-ignite')
    phase('done')
    shot('06-done')
    expect(page.locator('#restart')).to_be_focused()
    assert page.evaluate('startedOscillators') > 0
    click('#restart')
    phase('dot')
    flag('count', '0')
    flag('crossed', '0')
    assert not issues, issues
    assert not network, network
    print(mode, 'PASS: wrong hold, all three marks, two throws, both gaps, release, finale, restart, synthesized audio; zero server requests', flush=True)
    page.close()


if __name__ == '__main__':
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH'),
            args=['--enable-unsafe-swiftshader', '--use-angle=swiftshader'])
        for mode in sys.argv[1:] or ['mouse', 'touch', 'keys']:
            play(browser, mode)
        browser.close()
