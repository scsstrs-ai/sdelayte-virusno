"""Browser checks for five-meeting games. Run with python tests/quick.py."""
import os
import struct
from playwright.sync_api import sync_playwright
from adventure import DRIVER, ORIGIN, serve

# For each encounter, button numbers awarding 0, 10 and 20 respectively.
OPTIONS = {
    'client': [(0, 2, 1), (2, 1, 0), (0, 1, 2), (0, 2, 1), (0, 1, 2)],
    'agency': [(0, 1, 2), (2, 1, 0), (0, 2, 1), (1, 2, 0), (1, 0, 2)]
}


def play(page, side, gains, check=False):
    score = 0
    for i, gain in enumerate(gains):
        button = OPTIONS[side][i][gain // 10]
        page.evaluate("""(pin) => {
            document.querySelector(pin?'#pins button':'#objective').click();
            advance();
        }""", i % 2 == 0)
        page.wait_for_selector('#layer.question:not([hidden]) [data-pick]')
        assert page.locator('[data-pick]').count() == 3
        assert page.evaluate("""() => {
          const panel = document.getElementById('panel');
          return panel.scrollWidth <= panel.clientWidth + 1 &&
            (innerHeight < 640 || panel.scrollHeight <= panel.clientHeight + 1);
        }"""), (side, i, 'question overflow')
        if check and not i:
            page.keyboard.press('Escape')
            assert page.evaluate('Kit.bossOn()')
            page.keyboard.press('Escape')
            page.locator('#dismiss').click()
            assert page.locator('#points').inner_text() == '0 / 100'
            page.locator('#objective').click()
            page.evaluate('advance()')
        if check and i == 1:
            page.keyboard.press(str(button + 1))
        else:
            page.locator(f'[data-pick="{button}"]').click()
        score += gain
        assert page.locator('#points').inner_text() == f'{score} / 100'
        if check and i == 2:
            page.goto(ORIGIN)
            resume = page.locator('.cover .primary')
            assert resume.get_attribute('href') == 'ofis/?side=' + side
            resume.click()
            page.wait_for_selector('#scoreboard')
            assert page.locator('#points').inner_text() == f'{score} / 100'
    page.wait_for_selector('#card')
    assert ('Повышение!' in page.locator('#title').inner_text()) == (score >= 70)
    assert page.locator('.last b').inner_text() == f'+{gains[-1]}'
    print(side, score, page.locator('#title').inner_text(), flush=True)
    if check:
        page.locator('#send').click()
        page.wait_for_function('!!window.copied')
        assert f'?side={side}&beat={score}' in page.evaluate('window.copied')
        with page.expect_download() as download:
            page.locator('#png').click()
        raw = download.value.path().read_bytes()
        assert raw[1:4] == b'PNG' and struct.unpack('>II', raw[16:24]) == (1080, 960)
        page.reload()
        page.wait_for_selector('#card')
        assert page.locator('#points').inner_text() == f'{score} / 100'
        assert page.evaluate("Kit.get('dec:1:'+query.get('side'),{}).marker") == 42
    page.locator('#replay').click()
    assert page.locator('#points').inner_text() == '0 / 100'


def main():
    errors = []
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=os.getenv('CHROMIUM'))
        page = browser.new_page(reduced_motion='reduce')
        page.set_default_timeout(10000)
        page.on('pageerror', lambda error: errors.append(str(error)))
        page.route(ORIGIN + '**', serve)
        page.add_init_script(DRIVER)
        page.add_init_script("""Object.defineProperty(navigator,'clipboard',{
            value:{writeText:async t=>window.copied=t}});
            Object.defineProperty(navigator,'share',{value:undefined});""")
        for side in OPTIONS:
            page.set_viewport_size({'width': 375, 'height': 667})
            page.goto(ORIGIN + 'ofis/?side=' + side + '&beat=80')
            page.wait_for_selector('#scoreboard')
            assert '80' in page.locator('#report').inner_text()
            page.evaluate("side=>Kit.set('dec:1:'+side,{marker:42})", side)
            play(page, side, [20]*5, True)
            page.set_viewport_size({'width': 1280, 'height': 760})
            play(page, side, [0]*5)
            play(page, side, [10]*5)
            play(page, side, [20, 10, 20, 10, 10])
            page.set_viewport_size({'width': 320, 'height': 568})
            play(page, side, [10, 20, 0, 20, 10])
            page.locator('#identity').click()
            assert page.locator('a[href*="mode=story"]').get_attribute('href') == '?side=' + side + '&mode=story'
        assert not errors, errors
        browser.close()


if __name__ == '__main__':
    main()
