import asyncio, json, re
from playwright.async_api import async_playwright
SB='https://kiaeeubdjwifczmdawaw.supabase.co'
state={'save':None,'uploads':0,'role':'admin','reports':[],'news':[{'id':1,'title':'Vitaj vo Football 27 Online!','body':'Prihlás sa…','created_at':'2026-12-03T00:00:00Z','active':True}]}
async def handle(route):
    req=route.request; u=req.url; m=req.method
    def ok(d,st=200): return route.fulfill(status=st,content_type='application/json',body=json.dumps(d))
    if '/rpc/get_stats' in u: return await ok({'online':7,'total':123,'today':45,'accounts':3})
    if '/rpc/' in u: return await ok(None)
    if '/auth/v1/user' in u: return await ok({'id':'u1','email':'miskoerdelyi@gmail.com'})
    if '/rest/v1/profiles' in u:
        if m=='PATCH': return await route.fulfill(status=204,body='')
        return await ok([{'nickname':None,'role':state['role']}])
    if '/rest/v1/news' in u: return await ok(state['news'])
    if '/rest/v1/reports' in u:
        if m=='POST': state['reports'].append(json.loads(req.post_data)); return await route.fulfill(status=201,body='')
        return await ok([])
    if '/rest/v1/saves' in u:
        if m=='POST':
            state['uploads']+=1; d=json.loads(req.post_data); state['save']={'data':d['data'],'updated_at':'2026-12-03T01:%02d:00Z'%state['uploads'],'device':d['device']}
            return await ok([{'updated_at':state['save']['updated_at']}],201)
        if not state['save']: return await ok([])
        sel=re.search(r'select=([^&]+)',u).group(1)
        r={'updated_at':state['save']['updated_at'],'device':state['save']['device']}
        if 'data' in sel: r['data']=state['save']['data']
        return await ok([r])
    return await ok({})
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch()
        ctx=await b.new_context(viewport={'width':390,'height':844})
        await ctx.route(SB+'/**',handle)
        await ctx.route(re.compile(r'https://(fonts|flagcdn).*'),lambda r:r.abort())
        pg=await ctx.new_page(); errs=[]
        pg.on('pageerror',lambda e:errs.append('PAGEERR '+str(e)))
        pg.on('console',lambda m:errs.append('CONSOLE '+m.text) if m.type=='error' else None)
        await pg.goto('http://localhost:8765/index.html'); await pg.wait_for_timeout(4000)
        await pg.click('#w-go'); await pg.wait_for_timeout(500); await pg.evaluate("UI.closeAll&&UI.closeAll()")
        await pg.evaluate("S.st.coins=12345; S.notify()")
        await pg.evaluate("UI.go('home')"); await pg.wait_for_timeout(600)
        await pg.screenshot(path='/tmp/f27test_home_anon.png')
        await pg.evaluate("UI.go('store',['coins'])"); await pg.wait_for_timeout(300)
        await pg.screenshot(path='/tmp/f27test_store_anon.png')
        print('paysoon', await pg.evaluate("!!document.querySelector('.pay-soon')"))
        # simulate login redirect
        await pg.goto('about:blank'); await pg.goto('http://localhost:8765/index.html#access_token=AT&refresh_token=RT&expires_in=3600&token_type=bearer'); await pg.wait_for_timeout(5500)
        print('hash after',await pg.evaluate("location.hash"),'logged',await pg.evaluate("Cloud.logged()"),'role',await pg.evaluate("Cloud.role()"),'status',await pg.evaluate("Cloud.status"),'uploads',state['uploads'])
        await pg.screenshot(path='/tmp/f27test_after_login.png')
        await pg.evaluate("UI.closeAll()")
        await pg.evaluate("S.st.coins+=1; S.notify()"); await pg.wait_for_timeout(5000)
        print('uploads after change',state['uploads'], 'status', await pg.evaluate("Cloud.status"))
        for r,a in [('account',None),('admin','give'),('admin','news'),('admin','reports'),('admin','players'),('settings',None),('privacy',None),('store','coins')]:
            await pg.evaluate(f"UI.go('{r}',{json.dumps([a] if a else [])})"); await pg.wait_for_timeout(500)
            await pg.screenshot(path=f'/tmp/f27test_{r}_{a}.png')
        # report
        await pg.evaluate("A.report()"); await pg.fill('#rep-msg','Test chyba'); await pg.evaluate("A.reportSend()"); await pg.wait_for_timeout(500)
        print('reports',len(state['reports']))
        # conflict: other device changed cloud
        state['save']['updated_at']='2026-12-03T05:00:00Z'; state['save']['data']=dict(state['save']['data'],coins=999)
        await pg.evaluate("S.st.coins+=5; S.notify()")
        await pg.evaluate("Cloud.sync()"); await pg.wait_for_timeout(1500)
        print('conflict modal', await pg.evaluate("!!document.querySelector('.cl-pair')"))
        await pg.screenshot(path='/tmp/f27test_conflict.png')
        await pg.evaluate("A.cloudKeepCloud()"); await pg.wait_for_timeout(5000)
        print('coins after adopt', await pg.evaluate("S.st.coins"))
        # new device: empty local, cloud exists
        await pg.evaluate("localStorage.removeItem('football27_save'); localStorage.removeItem('f27_cloud')")
        await pg.goto('http://localhost:8765/index.html'); await pg.wait_for_timeout(7000)
        print('new device coins', await pg.evaluate("S.st && S.st.coins"), 'started', await pg.evaluate("S.st && S.st.started"))
        await pg.evaluate("Cloud.profile.role='player'; UI.go('store',['coins'])"); await pg.wait_for_timeout(300)
        print('player paysoon', await pg.evaluate("!!document.querySelector('.pay-soon')"))
        print('\n'.join(errs[:30]))
        await b.close()
asyncio.run(main())
