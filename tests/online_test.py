import asyncio, json, re, base64, time, uuid, random
from datetime import datetime, timezone, timedelta
from playwright.async_api import async_playwright
SB='https://kiaeeubdjwifczmdawaw.supabase.co'
def jwt(sub,email): 
    b=lambda d: base64.urlsafe_b64encode(json.dumps(d).encode()).decode().rstrip('=')
    return b({'alg':'HS256'})+'.'+b({'sub':sub,'email':email,'exp':9999999999})+'.sig'
def iso(t): return datetime.fromtimestamp(t,timezone.utc).isoformat().replace('+00:00','Z')
U={'u1':{'nick':'Luma214','team':None,'ovr':80,'seen':time.time()},'u2':{'nick':'Kamos','team':None,'ovr':82,'seen':time.time()}}
M={}; ACT=[]; F=[]
def uid(req):
    a=req.headers.get('authorization','')
    if 'Bearer ' not in a: return None
    p=a.split(' ')[1].split('.')[1]; p+='='*(-len(p)%4)
    return json.loads(base64.urlsafe_b64decode(p))['sub']
async def handle(route):
    req=route.request; u=req.url; m=req.method; me=uid(req)
    body=json.loads(req.post_data) if req.post_data else {}
    def ok(d,st=200): return route.fulfill(status=st,content_type='application/json',body=json.dumps(d))
    if me: U[me]['seen']=time.time()
    if '/rpc/' in u:
        fn=u.split('/rpc/')[1].split('?')[0]
        if fn=='server_now': return await ok(iso(time.time()))
        if fn=='get_stats': return await ok({'online':2,'total':2,'today':0,'accounts':2})
        if fn=='set_team': U[me]['team']=body['p_team']; U[me]['ovr']=body['p_ovr']; return await ok(None)
        if fn=='my_friends':
            o='u2' if me=='u1' else 'u1'; return await ok([{'req':1,'id':o,'nickname':U[o]['nick'],'ovr':U[o]['ovr'],'online':True,'status':'accepted','incoming':False}])
        if fn=='create_live':
            mid=str(uuid.uuid4()); M[mid]={'id':mid,'home':me,'away':body['p_to'],'mode':'live','status':'invite','home_team':body['p_team'],'away_team':None,'seed':None,'start_at':None,'expires':time.time()+60}; return await ok(mid)
        if fn=='my_invites':
            return await ok([{'id':x['id'],'from_id':x['home'],'nickname':U[x['home']]['nick'],'ovr':80,'expires_at':iso(x['expires'])} for x in M.values() if x['away']==me and x['status']=='invite'])
        if fn=='respond_live':
            x=M[body['p_id']]
            if not body['p_accept']: x['status']='declined'; return await ok({'ok':True})
            x.update(status='playing',away_team=body['p_team'],seed='abc123',start_at=iso(time.time()+6)); return await ok({'ok':True})
        if fn=='match_action':
            x=M[body['p_id']]; now=time.time(); pa=[a for a in ACT if a['match_id']==x['id'] and a['kind']=='pause']
            last=max([a['t'] for a in pa],default=0)
            if body['p_kind']=='pause':
                if now-last<30: return await ok({'ok':False,'msg':'Pauza už beží.'})
                if len([a for a in pa if a['by']==me])>=2: return await ok({'ok':False,'msg':'obe'})
            elif now-last>29: return await ok({'ok':False,'msg':'Zmeny len počas pauzy.'})
            a={'id':len(ACT)+1,'match_id':x['id'],'by':me,'kind':body['p_kind'],'data':body['p_data'],'at':iso(now),'t':now}; ACT.append(a); return await ok({'ok':True,'id':a['id']})
        if fn=='finish_match': M[body['p_id']].update(status='done',score=body['p_score']); return await ok(None)
        if fn in('claim_weekly','my_matches','leaderboard','quick_candidates','heartbeat','log_match'): return await ok(None if fn in('claim_weekly','heartbeat','log_match') else [])
        return await ok(None)
    if '/rest/v1/matches' in u:
        mid=re.search(r'id=eq\.([^&]+)',u).group(1); x=dict(M[mid]); x.pop('expires',None); return await ok([x])
    if '/rest/v1/match_actions' in u:
        mid=re.search(r'match_id=eq\.([^&]+)',u).group(1); gt=int(re.search(r'id=gt\.(\d+)',u).group(1))
        return await ok([{k:v for k,v in a.items() if k!='t'} for a in ACT if a['match_id']==mid and a['id']>gt])
    if '/rest/v1/profiles' in u: return await ok([{'nickname':U[me]['nick'],'role':'player'}] if m=='GET' else None)
    if '/rest/v1/saves' in u: return await ok([] if m=='GET' else [{'updated_at':iso(time.time())}])
    if '/rest/v1/news' in u: return await ok([])
    return await ok({})
async def player(b, sub, email):
    ctx=await b.new_context(viewport={'width':390,'height':844})
    await ctx.route(SB+'/**',handle); await ctx.route(re.compile(r'https://(fonts|flagcdn).*'),lambda r:r.abort())
    pg=await ctx.new_page(); pg.errs=[]; pg.on('pageerror',lambda e:pg.errs.append(str(e)))
    await pg.goto('about:blank'); await pg.goto('http://localhost:8765/index.html#access_token='+jwt(sub,email)+'&refresh_token=x&expires_in=3600'); await pg.wait_for_timeout(4500)
    await pg.evaluate("UI.closeAll(); S.st=S.newState('FC '+Math.random().toString(36).slice(2,6)); S.starter('Premier League'); S.st.started=true; Obj.refresh(); S.save(); document.querySelector('#app').classList.remove('no-chrome'); UI.go('home',[],true)"); await pg.wait_for_timeout(800); await pg.evaluate("UI.closeAll()")
    await pg.wait_for_timeout(2500); await pg.evaluate("UI.closeAll()")
    print(sub,'started',await pg.evaluate("S.st&&S.st.started"))
    return pg
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch()
        p1=await player(b,'u1','a@x'); p2=await player(b,'u2','b@x')
        print('ready',await p1.evaluate("Online.ready()"),await p2.evaluate("Online.ready()"))
        await p1.evaluate("UI.go('online',['friends'])"); await p1.wait_for_timeout(800)
        await p1.screenshot(path='/tmp/f27test_o_friends.png')
        await p1.click('[data-act=oChal]'); await p1.wait_for_timeout(1500)
        await p2.evaluate("Online.checkInvites()"); await p2.wait_for_timeout(800)
        await p2.screenshot(path='/tmp/f27test_o_invite.png')
        await p2.click('[data-act=oAccept]'); await p2.wait_for_timeout(3000)
        await p1.wait_for_timeout(9000)
        await p1.screenshot(path='/tmp/f27test_o_p1_live.png'); await p2.screenshot(path='/tmp/f27test_o_p2_live.png')
        s1=await p1.evaluate("S.st.match && S.st.match.res.score"); s2=await p2.evaluate("S.st.match && S.st.match.res.score")
        print('scores now final', s1, s2)
        # pause by p2
        await p2.click('#mt-pz'); await p2.wait_for_timeout(2500)
        print('p1 paused', await p1.evaluate("!!S.st.match.pausedAt"), 'p2 paused', await p2.evaluate("!!S.st.match.pausedAt"))
        await p2.click('.sub-row[data-act=oSubPick]'); await p2.wait_for_timeout(300)
        await p2.click('.sub-row[data-act=oSubDo]'); await p2.wait_for_timeout(2500)
        await p1.screenshot(path='/tmp/f27test_o_p1_pause.png'); await p2.screenshot(path='/tmp/f27test_o_p2_pause.png')
        s1=await p1.evaluate("S.st.match.res.score"); s2=await p2.evaluate("S.st.match.res.score")
        print('after sub same final (mirrored)', s1, s2)
        # fast forward: shift server/local by manipulating Online.skew
        for pg in (p1,p2): await pg.evaluate("Online.skew += 260000; Date._n=Date.now; Date.now=()=>Date._n()+260000")
        await p1.wait_for_timeout(4000)
        print('applied', await p1.evaluate("S.st.match.applied"), await p2.evaluate("S.st.match.applied"))
        print('final', await p1.evaluate("S.st.match.res.score"), await p2.evaluate("S.st.match.res.score"), 'server', [x.get('score') for x in M.values()])
        await p1.evaluate("document.querySelector('#mt-end').scrollIntoView()"); await p1.screenshot(path='/tmp/f27test_o_end.png')
        print('errs',p1.errs[:5],p2.errs[:5])
        await b.close()
asyncio.run(main())
