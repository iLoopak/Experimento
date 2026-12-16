"""Optional end-to-end pass: python -m pip install playwright; python -m playwright install chromium.
Build first. No remote page, browser profile, or web server is required.
Set CHROMIUM_PATH to use an existing testing binary. Screenshots go to qa/.
"""
import os
from pathlib import Path
from playwright.sync_api import sync_playwright, expect

HERE = Path(__file__).resolve().parents[1]
OUT = HERE / "qa"
OUT.mkdir(exist_ok=True)
URL = (HERE / "dist" / "index.html").as_uri()


def check(browser, phone=False):
    size = {"width": 390, "height": 844} if phone else {"width": 1366, "height": 768}
    mode = "touch" if phone else "desktop"
    page = browser.new_page(viewport=size, is_mobile=phone, has_touch=phone,
                            reduced_motion="reduce" if phone else "no-preference")
    page.set_default_timeout(30_000)
    errors, requests = [], []
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.on("request", lambda r: requests.append(r.url) if r.url.startswith(("http:", "https:")) else None)
    page.on("console", lambda m: errors.append(m.text) if m.type == "error" else None)
    page.add_init_script("""
      window.pitches = 0;
      const start = OscillatorNode.prototype.start;
      OscillatorNode.prototype.start = function (...args) {
        window.pitches++;
        return start.apply(this, args);
      };
    """)
    page.goto(URL)
    click = page.tap if phone else page.click
    body = page.locator("body")
    pos = page.locator("#position")
    canvas = page.locator("#world")
    def shot(name):
        page.screenshot(path=OUT / f"{mode}-{name}.png")
        print(mode, name, body.get_attribute("data-phase"), pos.input_value(), flush=True)

    expect(page.locator("#start")).to_be_enabled()
    expect(page.locator("#error")).to_be_hidden()
    expect(body).to_have_attribute("data-still", "true" if phone else "false")
    shot("opening")
    if phone:
        click("#sound")
        expect(page.locator("#sound")).to_have_attribute("aria-pressed", "true")
    click("#start")
    expect(body).to_have_attribute("data-phase", "playing")
    page.wait_for_function("document.querySelector('#position').valueAsNumber > 5")
    if phone:
        assert page.evaluate("window.pitches") == 0
        click("#sound")
    page.wait_for_function("window.pitches > 0")
    click("#toggle")
    value = pos.input_value()
    page.wait_for_timeout(525)
    assert pos.input_value() == value, "pause must freeze the carriage"
    rail = pos.bounding_box()
    def jump(fraction):
        x = rail["x"] + 8 + (rail["width"] - 16) * fraction
        y = rail["y"] + rail["height"] / 2
        if phone:
            page.touchscreen.tap(x, y)
        else:
            page.mouse.click(x, y)
        page.wait_for_function("p=>Math.abs(document.querySelector('#position').valueAsNumber-p)<14",
                               arg=fraction*1000)
    jump(.467)
    expect(page.locator("#place")).to_have_text("Jezerní lázně")
    shot("lake")
    if not phone:
        mid = size["height"] * .488
        page.mouse.move(364, mid)
        page.mouse.down()
        page.mouse.move(958, mid, steps=4)
        page.mouse.up()
        assert int(pos.input_value()) < 432, "rightwards drag should rewind"
        page.keyboard.press("ArrowLeft")
        page.keyboard.press("ArrowRight")
    else:
        jump(.23)
        assert int(pos.input_value()) < 240
    jump(.835)
    shot("night")
    click("#toggle")
    before = page.evaluate("window.pitches")
    click("#toot")
    page.wait_for_function("n=>window.pitches>=n+6", arg=before)
    click("#sound")
    expect(page.locator("#sound")).to_have_attribute("aria-pressed", "true")
    old = page.evaluate("window.pitches")
    page.wait_for_timeout(650)
    assert page.evaluate("window.pitches") == old, "muted music must not schedule notes"
    jump(.993)
    page.wait_for_function("document.body.dataset.phase==='done'", timeout=100_000)
    page.wait_for_timeout(1450)
    shot("last")
    click("#restart")
    expect(body).to_have_attribute("data-phase", "playing")
    assert int(pos.input_value()) < 100
    expect(canvas).to_be_visible()
    assert not errors, errors
    assert not requests, requests
    print(mode, "PASS: local only, no browser errors, replay, mute and oscillator checks", flush=True)
    page.close()


if __name__ == "__main__":
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=os.getenv("CHROMIUM_PATH"),
                                     args=["--enable-unsafe-swiftshader", "--use-angle=swiftshader"])
        check(browser, phone=True)
        check(browser)
        browser.close()
