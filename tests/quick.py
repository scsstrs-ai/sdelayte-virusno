"""Browser checks for five-meeting games. Run with python tests/quick.py."""
import os
import struct
from playwright.sync_api import sync_playwright
from adventure import DRIVER, ORIGIN, serve

AGENCY = [(0, 1, 2), (2, 1, 0), (0, 2, 1), (1, 2, 0), (1, 0, 2)]
CORRECT = [1, 1, 2, 1, 1]
TITLES = {
    50: 'Богиня маркетинга',
    30: 'Повелительница дедлайнов',
    10: 'Маркетолог на интуиции',
    -10: 'Амбассадор согласований',
    -30: 'Королева антикризиса',
    -50: 'Богиня «давайте после праздников»'
}


def check_card(page, side, score):
    page.locator('#send').click()
    page.wait_for_function('!!window.copied')
    assert f'?side={side}&beat={score}' in page.evaluate('window.copied')
    with page.expect_download() as download:
        page.locator('#png').click()
    raw = download.value.path().read_bytes()
    assert raw[1:4] == b'PNG' and struct.unpack('>II', raw[16:24]) == (1080, 960)
    page.reload()
    page.wait_for_selector('#card')
    assert page.evaluate("Kit.get('dec:1:'+query.get('side'),{}).marker") == 42


def play_sasha(page):
    # Loading a different campaign must not map old indices to new answers.
    page.evaluate("""()=>{
      Kit.set('quick:1:client',{picks:[2,0,2,1,2],end:true});
      Kit.set('dec:1:client',{marker:42});
    }""")
    page.goto(ORIGIN+'ofis/?side=client&beat=-30')
    page.wait_for_selector('#begin')
    assert 'Саша Миронова' in page.locator('#title').inner_text()
    page.locator('#begin').click()
    assert '30 из 50' in page.locator('.rules').inner_text()
    page.locator('#begin').click()
    assert '−30 из 50' in page.locator('#report').inner_text()
    assert page.locator('#pins button').get_attribute('data-target') == 'desk_phone'
    assert page.evaluate('world.npcs.find(n=>n.id==="alina").x<19')
    page.locator('#pins button').click()
    page.evaluate('advance()')
    page.keyboard.press('Escape')
    assert page.evaluate('Kit.bossOn()')
    page.keyboard.press('Escape')
    page.locator('#dismiss').click()
    assert page.locator('#points').inner_text() == '0 / 50'
    # Seven complete runs exercise all 15 options, all six titles and both endings.
    paths = [CORRECT, [2,2,1,2,2], [0,0,0,0,0]]
    paths.extend(CORRECT[:i]+[0]*(5-i) for i in range(1,5))
    for index, choices in enumerate(paths):
        width,height = [(375,667),(320,568),(1280,800),(390,844)][index%4]
        page.set_viewport_size({'width':width,'height':height})
        page.locator('#objective').click()
        score = 0
        for i, choice in enumerate(choices):
            page.evaluate('advance()')
            page.wait_for_selector('#layer.decision:not([hidden])')
            assert page.locator('[data-pick]').count() == 3
            assert page.evaluate("""()=> {
              const p=document.getElementById('panel');
              return p.scrollWidth <= p.clientWidth+1 && (innerHeight<650 || p.scrollHeight<=p.clientHeight+2);
            }"""), (width, height, i, 'question overflow')
            # The expected answer and score are independent of the game data.
            if i==1:
                page.keyboard.press(str(choice+1))
            else:
                page.locator(f'[data-pick="{choice}"]').click()
            gain = 10 if choice==CORRECT[i] else -10
            score += gain
            assert page.locator('#points').inner_text()==f'{score} / 50'.replace('-', '−')
            assert page.locator('#title b').inner_text()==('+10' if gain==10 else '−10')
            assert page.evaluate("""([i,c])=>{
              const r=KV.quickSasha.rounds[i],view=document.querySelector('.speech');
              return r.options[c][2].every(([id,s])=>view.textContent.includes(s))
                && !document.querySelector('[data-pick]') &&
                document.querySelector('#panel').scrollWidth<=document.querySelector('#panel').clientWidth+1;
            }""",[i,choice])
            if i==2 and index==0:
                page.goto(ORIGIN)
                resume=page.locator('.cover .primary')
                assert resume.get_attribute('href')=='ofis/?side=client'
                resume.click()
                page.wait_for_selector('#continue')
                assert 'лучшая инициатива' in page.locator('.speech').inner_text()
                assert page.locator('#points').inner_text()=='30 / 50'
            if i==4:
                finale=page.locator('.bridge').inner_text()
                assert ('сделайте вирусно' in finale)==(score>=30)
                assert ('поёте дуэтом' in finale)==(score<30)
            page.locator('#continue').click()
        page.wait_for_selector('#card')
        title=page.locator('#title').inner_text()
        assert TITLES[score] in title and ('Повышение!' in title)==(score>=30)
        if index==1:
            check_card(page, 'client', score)
            assert page.locator('#points').inner_text()=='−50 / 50'
        print('client',score,TITLES[score],flush=True)
        page.locator('#replay').click()
        assert page.locator('#points').inner_text()=='0 / 50'
    assert page.evaluate("Kit.get('quick:1:client',{}).end")


def play(page, side, gains, check=False):
    score = 0
    for i, gain in enumerate(gains):
        button = AGENCY[i][gain // 10]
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
        check_card(page, side, score)
        assert page.locator('#points').inner_text() == f'{score} / 100'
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
        page.set_viewport_size({'width': 375, 'height': 667})
        page.goto(ORIGIN)
        play_sasha(page)
        side = 'agency'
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
