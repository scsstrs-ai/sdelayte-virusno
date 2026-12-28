"""End-to-end checks for the two December stories and the shared yard.

The virtual origin serves only this checkout. Browser clock acceleration is
limited to walking. Dialogue, inventory, saving and scoring use the live code.
"""
import os
from pathlib import Path
from urllib.parse import unquote, urlparse

from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
ORIGIN = 'http://adventure.test/'
ERRORS = []


def serve(route):
    path = (ROOT / unquote(urlparse(route.request.url).path).lstrip('/')).resolve()
    if path.is_dir():
        path = path / 'index.html'
    if path.is_relative_to(ROOT) and path.is_file():
        route.fulfill(path=path)
    else:
        route.abort()


# The map instance is captured only by the test, without a production debug API.
DRIVER = """
Object.defineProperty(window,'Iso',{
  get(){return window._iso},
  set(value){
    window._iso=value;
    const start=value.World.prototype.start;
    value.World.prototype.start=function(){window.world=this;start.call(this)};
  }
});
window.advance=()=>{
  for(let i=0;i<400 && world.player.path;i++)world.update(.09);
  world.update(.1);
  world.draw();
};
"""


def navigate(page, role):
    page.goto(ORIGIN + 'ofis/?side=' + role)
    page.wait_for_function('!!window.world')
    failures = page.evaluate("""()=>{
      const w=world, fail=[];
      for(const t of [...w.npcs,...w.spots]){
        const x=t.ax??t.x, y=t.ay??t.y;
        const path=w.path(w.player.x,w.player.y,x,y);
        if(!path){fail.push([t.id,'unreachable']);continue}
        const [a,b]=path.at(-1);
        if(Math.hypot(x-a,y-b)>1.5 || !w.sameRoom(a,b,x,y))fail.push([t.id,x,y,a,b]);
        let last=[w.player.x,w.player.y];
        for(const to of path){
          if(!w.los(last,to)||!w.free(...to))fail.push([t.id,'collision',last,to]);
          last=to;
        }
      }
      return fail;
    }""")
    assert not failures, failures


# Specify expected pairings independently from the scene data.
STEP = """variant=>{
  const $=x=>document.querySelector(x);
  if($('#layer').hidden){
    const all=[...document.querySelectorAll('#pins button')];
    const pin=all[all.length>1 && variant ? 1 : 0];
    (pin||$('#objective')).click();
    advance();
    if(pin && $('#layer').hidden){pin.click();advance();}
    if($('#layer').hidden)throw Error('Unreachable target '+pin?.dataset.target);
  }
  const title=$('#title').textContent;
  if($('#snap'))$('#snap').click();
  if($('#work')){
    const text=$('#work').innerText;
    let answers=[0,1];
    if(text.includes('Деньги'))answers=[1,0];
    if(text.includes('Повтор акции')&&text.includes('Исходник'))answers=[2,0];
    if(text.includes('Коза'))answers=[2,1];
    if(text.includes('Карточка')&&!text.includes('Коза')){
      answers=[$('#panel').innerText.includes('вопросы покупателей')?1:0];
    }
    answers.forEach((id,n)=>{
      $('[data-row="'+id+'"]').click();
      $('[data-slot="'+n+'"]').click();
    });
  }
  const opts=[...document.querySelectorAll('#choices button')];
  if(opts.some(b=>b.innerText.includes('Играть за')))return title;
  const second=opts[1]?.classList.contains('action')&&!opts[1]?.disabled;
  if(title==='Что защищаем?'&&variant>=2)opts[2].click();
  else if(title==='Как там наш январь?'&&variant===3)opts[2].click();
  else if(title==='Пять минут до праздника'&&variant===2)opts[0].click();
  else opts[variant%2&&second?1:0].click();
  if($('#work')&&$('[role=status]').textContent)throw Error(title+' — '+$('[role=status]').textContent);
  return null;
}"""


def story(page, role, variant):
    navigate(page, role)
    if variant:
        page.locator('#identity').click()
        page.get_by_text('Начать эту историю заново').click()
        with page.expect_navigation():
            page.get_by_text('Сбросить эту историю').click()
        page.wait_for_function('!!window.world')
    for turn in range(60):
        ending = page.evaluate(STEP, variant)
        if ending:
            expected = ['Маркетинговый гений', 'Карьерный успех', 'Любимчик команды', 'Декабрь победил']
            assert ending == expected[variant], (role, variant, ending)
            assert page.evaluate("s=>Kit.get('dec:1:'+s).history.length", role) == 5
            print(role, ending, flush=True)
            return
        if turn == 4:
            page.reload()
            page.wait_for_function('!!window.world')
    raise AssertionError('Story did not finish')


def yard(page):
    navigate(page, 'dvor')

    def visit(identifier):
        page.evaluate("""id=>{
          const t=world.npcs.concat(world.spots).find(o=>o.id===id);
          if(t.look)world.goNpc(t);else world.goSpot(t);
          advance();
        }""", identifier)

    def choose():
        page.locator('#choices button').first.evaluate('b=>b.click()')

    residents = ['ksusha', 'sveta', 'dima', 'lesha', 'tema', 'oleg']
    games = ['kontent-plan', 'pravki', 'kpi', 'soglasovanie', 'kommentarii', 'voronka']
    for giver, game in zip(residents, games):
        visit(giver)
        choose()
        visit(game)
        page.frame_locator('iframe').locator('#kitBossBtn').wait_for()
        # Stub the score only. The arcade frame, boss controls, round trip,
        # conversations and crediting an ornament are exercised for real.
        page.frames[-1].evaluate("""id=>{
            Kit.boss(true);
            if(!Kit.bossOn())throw Error('Missing spreadsheet');
            Kit.boss(false);
            Kit.record(id,2200,'test');
        }""", game)
        page.locator('#arcade>button').click()
        visit(giver)
        choose()
        choose()
    for giver in ['tamara', 'inna', 'lyuda', 'tamara']:
        visit(giver)
        choose()
    assert page.locator('#title').inner_text() == 'Фотография на память'
    assert page.evaluate("Object.keys(Kit.get('dec:1:yard').done).length") == 7
    print('yard: 7/7', flush=True)


def main():
    with sync_playwright() as playwright:
        browser = playwright.chromium.launch(executable_path=os.getenv('CHROMIUM'))
        page = browser.new_page(viewport={'width': 1200, 'height': 790}, reduced_motion='reduce')
        page.on('pageerror', lambda e: ERRORS.append(str(e)))
        page.route(ORIGIN + '**', serve)
        page.add_init_script(DRIVER)
        page.set_default_timeout(12000)
        for variant in range(4):
            for role in ['client', 'agency']:
                story(page, role, variant)
        assert page.evaluate('Kit.finishedDays()') == 10
        yard(page)
        assert not ERRORS, ERRORS
        browser.close()


if __name__ == '__main__':
    main()
