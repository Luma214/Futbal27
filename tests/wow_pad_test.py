import asyncio, re
from playwright.async_api import async_playwright
INIT="""
window.__gp={id:'DualSense Wireless Controller (STANDARD GAMEPAD Vendor: 054c)',connected:true,buttons:Array.from({length:18},()=>({pressed:false,value:0})),axes:[0,0,0,0],index:0,mapping:'standard'};
navigator.getGamepads=()=>[window.__gp];
window.__press=async(i)=>{__gp.buttons[i].pressed=true;await new Promise(r=>setTimeout(r,80));__gp.buttons[i].pressed=false;await new Promise(r=>setTimeout(r,80));};
"""
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(); ctx=await b.new_context(viewport={'width':390,'height':844}); await ctx.add_init_script(INIT)
        pg=await ctx.new_page()
        await pg.route(re.compile(r'https://(fonts|flagcdn|kiaee).*'),lambda r:r.abort())
        errs=[]; pg.on('pageerror',lambda e:errs.append(str(e)))
        await pg.goto('http://localhost:8765/index.html'); await pg.wait_for_timeout(4000)
        await pg.evaluate("UI.closeAll(); S.st=S.newState('FC Ortaše'); S.starter('Premier League'); S.st.started=true; Obj.refresh(); S.save(); document.querySelector('#app').classList.remove('no-chrome'); UI.go('home',[],true)")
        await pg.wait_for_timeout(5000)
        print('tut modal', await pg.evaluate("!!document.querySelector('.tut-m')"))
        await pg.screenshot(path='/tmp/f27test_w_tut.png')
        for i in range(5):
            await pg.evaluate("document.querySelector('.tut-m [data-act=tutNext]').click()"); await pg.wait_for_timeout(700)
            print(i, await pg.evaluate("document.querySelectorAll('.modal').length"), await pg.evaluate("[...document.querySelectorAll('.tut h3')].map(x=>x.textContent)"))
        await pg.evaluate("document.querySelector('[data-act=tutDone]').click()"); await pg.wait_for_timeout(400)
        print('coins', await pg.evaluate("S.st.coins"), 'tut', await pg.evaluate("S.st.tut"))
        # play match for stats
        await pg.evaluate("Modes.start('sb', Sim.randomTeam(70,'q'), {diff:0}); S.st.match.startAt-=999999; Modes.finish(); S.st.match=null; S.save()")
        print('cstats', await pg.evaluate("Object.keys(S.st.cstats||{}).length"))
        await pg.evaluate("UI.go('club')"); await pg.wait_for_timeout(300); await pg.screenshot(path='/tmp/f27test_w_club.png')
        await pg.evaluate("A.clubEdit(); A.crestSet({k:'shape',v:'round'}); A.crestSet({k:'c1',v:'#e63946'}); A.crestSave()"); await pg.wait_for_timeout(300)
        await pg.evaluate("UI.go('scorers')"); await pg.wait_for_timeout(300); await pg.screenshot(path='/tmp/f27test_w_sc.png')
        await pg.evaluate("UI.go('pulls')"); await pg.wait_for_timeout(200)
        u=await pg.evaluate("S.squad().xi[9]")
        await pg.evaluate(f"UI.cardDetail({{u:'{u}'}})"); await pg.wait_for_timeout(300); await pg.screenshot(path='/tmp/f27test_w_card.png')
        await pg.evaluate("document.querySelector('[data-act=padCompare]').click()"); await pg.wait_for_timeout(300); await pg.screenshot(path='/tmp/f27test_w_cmp.png')
        await pg.evaluate("UI.closeAll(); UI.go('about')"); await pg.wait_for_timeout(200)
        await pg.evaluate("UI.go('padhelp')"); await pg.wait_for_timeout(200); await pg.screenshot(path='/tmp/f27test_w_padhelp.png')
        # gamepad nav
        await pg.evaluate("UI.go('store')"); await pg.wait_for_timeout(300)
        for i in [13,13,15,5]: await pg.evaluate(f"__press({i})"); await pg.wait_for_timeout(150)
        await pg.wait_for_timeout(700)
        print('pad on', await pg.evaluate("Pad.on"), 'focus', await pg.evaluate("Pad.focus && (Pad.focus.dataset.act||Pad.focus.tagName)"), 'route', await pg.evaluate("UI.route+' '+JSON.stringify(UI.args)"))
        await pg.screenshot(path='/tmp/f27test_w_pad.png')
        await pg.evaluate("__press(17)"); await pg.wait_for_timeout(300); print('home?', await pg.evaluate("UI.route"))
        # share functions run without error (mock share)
        await pg.evaluate("navigator.canShare=()=>false; HTMLAnchorElement.prototype.click=function(){window.__dl=this.download}")
        await pg.evaluate("A.shareSquad()"); await pg.wait_for_timeout(800); print('dl', await pg.evaluate("window.__dl"))
        # landscape
        await pg.set_viewport_size({'width':844,'height':390}); await pg.evaluate("UI.go('home')"); await pg.wait_for_timeout(400); await pg.screenshot(path='/tmp/f27test_w_land.png')
        print(errs)
        await b.close()
asyncio.run(main())
