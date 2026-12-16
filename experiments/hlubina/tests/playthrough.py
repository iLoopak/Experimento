"""Offline desktop and touch passes. Run from anywhere with Playwright for Python."""
from math import sin, pi
import os
from pathlib import Path
from playwright.sync_api import sync_playwright, expect

HERE = Path(__file__).resolve().parents[1]
OUT = HERE / 'qa'
OUT.mkdir(exist_ok=True)
URL = (HERE.parents[1] / 'Hlubina.html').as_uri()
CALLS = [[1, 4, 0, 2], [3, 0, 2, 4, 1], [2, 4, 1, 3, 0],
         [0, 3, 1, 4, 2, 0], [2, 4, 1, 0, 3, 4, 2]]


def check(browser, phone=False):
    mode = 'touch' if phone else 'desktop'
    w, h = (390, 844) if phone else (1366, 768)
    page = browser.new_page(viewport={'width': w, 'height': h}, has_touch=phone,
                            is_mobile=phone, reduced_motion='reduce' if phone else 'no-preference')
    page.set_default_timeout(30_000)
    errors, requests = [], []
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.on('console', lambda m: errors.append(m.text) if m.type == 'error' else None)
    page.on('request', lambda r: requests.append(r.url) if r.url.startswith(('http:', 'https:')) else None)
    page.add_init_script("""
        window.notesPlayed = 0;
        const start = OscillatorNode.prototype.start;
        OscillatorNode.prototype.start = function (...args) {
            window.notesPlayed++;
            return start.apply(this, args);
        };
    """)
    page.context.set_offline(True)
    page.goto(URL)
    body = page.locator('body')
    click = page.tap if phone else page.click
    touch = page.context.new_cdp_session(page) if phone else None

    def phase(name):
        expect(body).to_have_attribute('data-phase', name, timeout=25_000)
        assert not errors, errors

    def shot(name):
        page.screenshot(path=OUT / f'{mode}-{name}.png', timeout=35_000)
        print(mode, name, flush=True)

    def gesture(events, capture=False, abort=False):
        for i, (x, y) in enumerate(events):
            if phone:
                touch.send("Input.dispatchTouchEvent", {
                    "type": "touchMove" if i else "touchStart",
                    "touchPoints": [{"x": x, "y": y}]
                })
            else:
                page.mouse.move(x, y)
                if i == 0:
                    page.mouse.down()
            if capture and i == len(events) // 2:
                shot('song')
        if phone:
            touch.send("Input.dispatchTouchEvent", {
                "type": "touchCancel" if abort else "touchEnd", "touchPoints": []
            })
        else:
            page.mouse.up()

    def route(index, pitches=None):
        # Same five pitch rows as the visible reference; deliberately draw
        # human-like arcs instead of interpolating the exact waveform.
        inset = min(.165 * w, max(33, (w - h) * .27))
        top = .589 * h
        span = max(40, min(.808 * h, h - (116 if w <= h else 62)) - top)
        values = pitches or CALLS[index]
        def point(t, p):
            if index in (2, 3):
                t = 1 - t
            return round(inset + t * (w - 2 * inset)), round(top + span * (4 - p) / 4)
        events = []
        for i, (a, b) in enumerate(zip(values, values[1:])):
            for j in range(3):
                t = j / 3
                events.append(point((i+t) / (len(values)-1), a+(b-a)*t + .18*sin(pi*t)))
        return events + [point(1, values[-1])]

    phase('title')
    expect(page.locator('#go')).to_be_enabled()
    expect(page.locator('#error')).to_be_hidden()
    expect(page.locator('#still')).to_have_attribute('aria-pressed', str(phone).lower())
    shot('opening')
    if phone:
        click('#mute')
    click('#go')
    phase('draw')
    if phone:
        assert page.evaluate('notesPlayed') == 0
        gesture(route(0)[:3], abort=True)
        phase('draw')
        click('#mute')
    else:
        page.mouse.click(w * .5, h * .55)
        expect(page.locator('#prompt')).to_contain_text('Začni')
    gesture(route(0, [1, 1, 1, 1]))
    expect(page.locator('#prompt')).to_contain_text('výš')
    phase('draw')
    click('#replay')
    phase('sing')
    phase('draw')
    assert page.evaluate('notesPlayed') > 0
    for i, notes in enumerate(CALLS):
        phase('draw')
        expect(body).to_have_attribute('data-round', str(i + 1))
        if i == 4:
            shot('own')
        gesture(route(i), capture=i == 0)
        phase('carry')
    phase('reunion')
    phase('done')
    shot('final')
    before = page.evaluate('notesPlayed')
    click('#again')
    phase('reply')
    phase('done')
    assert page.evaluate('notesPlayed') > before, 'a new performance of the player’s song'
    click('#restart')
    phase('draw')
    expect(body).to_have_attribute('data-round', '1')
    if not phone:
        page.keyboard.press('m')
        click('#still')
        expect(page.locator('#mute')).to_have_attribute('aria-pressed', 'true')
        page.keyboard.press('Enter')
        page.keyboard.press('Enter')
        expect(page.locator('#prompt')).to_contain_text('Výš')
        page.keyboard.press('ArrowLeft')
        page.keyboard.press('Escape')
        for i, notes in enumerate(CALLS):
            phase('draw')
            pitch = notes[0]
            for note in notes:
                for _ in range(abs(note - pitch)):
                    page.keyboard.press('ArrowUp' if note > pitch else 'ArrowDown')
                pitch = note
                page.keyboard.press('Enter')
            phase('carry')
        phase('done')
        page.keyboard.press('Enter')
        phase('draw')
    assert not errors, errors
    assert not requests, requests
    print(mode, 'PASS: offline, bad stroke, replay, five calls, finale, restart, audio', flush=True)
    page.close()


if __name__ == '__main__':
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH'),
            args=['--enable-unsafe-swiftshader', '--use-angle=swiftshader'])
        check(browser, phone=True)
        check(browser)
        browser.close()
