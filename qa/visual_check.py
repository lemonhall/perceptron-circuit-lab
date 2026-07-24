from pathlib import Path

from PIL import Image, ImageStat
from playwright.sync_api import sync_playwright


ROOT = Path(__file__).resolve().parent
URL = "http://127.0.0.1:4174/"


def capture(page, name, viewport, full_page=True):
    page.set_viewport_size(viewport)
    page.goto(URL, wait_until="networkidle")
    page.wait_for_selector("#circuit-stage canvas")
    page.wait_for_timeout(1400)
    page.screenshot(path=ROOT / name, full_page=full_page)
    canvas = page.locator("#circuit-stage canvas")
    canvas.screenshot(path=ROOT / name.replace(".png", "-canvas.png"))
    return {
        "viewport": page.evaluate("({w: innerWidth, h: innerHeight})"),
        "body": page.locator("body").bounding_box(),
        "canvas": canvas.bounding_box(),
        "decision": page.locator("#decision-value").inner_text(),
        "scrollWidth": page.evaluate("document.documentElement.scrollWidth"),
    }


def image_stats(name):
    image = Image.open(ROOT / name).convert("RGB")
    sample = image.resize((64, 64))
    return {
        "mean": tuple(round(value, 1) for value in ImageStat.Stat(sample).mean),
        "distinctColors": len(set(sample.getdata())),
        "extrema": sample.getextrema(),
    }


with sync_playwright() as playwright:
    browser = playwright.chromium.launch(channel="chrome", headless=True)
    page = browser.new_page()
    console_errors = []
    page.on("console", lambda message: console_errors.append(message.text) if message.type == "error" else None)
    page.on("pageerror", lambda error: console_errors.append(str(error)))

    desktop = capture(page, "desktop.png", {"width": 1440, "height": 1000})
    page.get_by_role("button", name="字母 L").click()
    page.wait_for_timeout(900)
    page.screenshot(path=ROOT / "desktop-l-state.png", full_page=False)
    l_decision = page.locator("#decision-value").inner_text()
    page.locator("#teach-yes").click()
    page.wait_for_timeout(300)
    learned_decision = page.locator("#decision-value").inner_text()
    learning_status = page.locator("#learning-status").inner_text()
    page.locator("#reset-model").click()
    page.locator("#weight-range").fill("-1")
    adjusted_weight = page.locator("#selected-value").inner_text()
    adjusted_decision = page.locator("#decision-value").inner_text()

    mobile = capture(page, "mobile.png", {"width": 390, "height": 844})
    browser.close()

print({
    "desktop": desktop,
    "mobile": mobile,
    "lDecision": l_decision,
    "learnedDecision": learned_decision,
    "learningStatus": learning_status,
    "adjustedWeight": adjusted_weight,
    "adjustedDecision": adjusted_decision,
    "desktopCanvasPixels": image_stats("desktop-canvas.png"),
    "mobileCanvasPixels": image_stats("mobile-canvas.png"),
    "consoleErrors": console_errors,
})
