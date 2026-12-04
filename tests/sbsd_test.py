# Squad Builder Showdown – dvaja hráči, simulovaný server (rovnaká logika ako sbsd_act v Supabase)
import asyncio, json, re, base64, time, sys, copy
from datetime import datetime, timezone
from playwright.async_api import async_playwright
SB='https://kiaeeubdjwifczmdawaw.supabase.co'
MODE=sys.argv[1] if len(sys.argv)>1 else 'online'
VW=(1920,1080) if (len(sys.argv)>2 and sys.argv[2]=='pc') else (390,844)
def jwt(sub,email):
    b=lambda d: base64.urlsafe_b64encode(json.dumps(d).encode()).decode().rstrip('=')
    return b({'alg':'HS256'})+'.'+b({'sub':sub,'email':email,'exp':9999999999})+'.sig'
def iso(t): return datetime.fromtimestamp(t,timezone.utc).isoformat().replace('+00:00','Z')
NICK={'u1':'Luma214','u2':'Sestra'}
G={}; SEC={}; NID=[0]
def init(): return {'phase':'form','round':0,'step':'','done':{},'jk':{'a':0,'b':0},'jr':{},'qs':[],'rev':[],'forms':{}}
def side(g,me): return 'a' if g['a']==me else 'b'
def act(g,me,kind,d):
    sd=side(g,me); op='b' if sd=='a' else 'a'; st=g['state']; r=st.get('round',0); gid=g['id']
    if g['status']!='active': return {'ok':False,'msg':'Hra nebeží.'}
    sec=lambda s,rr: SEC.setdefault((gid,s,rr),{})
    if kind=='form':
        if st['phase']=='form':
            if st['done'].get(sd): return {'ok':False,'msg':'Už si vybral.'}
            sec(sd,0)['f']=d['f']; st['done'][sd]=True
            if st['done'].get(op):
                fa=sec('a',0)['f']; fb=sec('b',0)['f']; st['forms']={'a':fa,'b':fb}
                if fa==fb: st.update(phase='form_fix',fixer=('b' if g['first']=='a' else 'a'),done={})
                else: st.update(phase='round',round=1,step='pick',done={})
        elif st['phase']=='form_fix':
            if st['fixer']!=sd: return {'ok':False,'msg':'Čakáš.'}
            if d['f']==st['forms'][op]: return {'ok':False,'msg':'Toto rozostavenie má už súper.'}
            sec(sd,0)['f']=d['f']; st['forms'][sd]=d['f']; st.update(phase='round',round=1,step='pick',done={})
        else: return {'ok':False,'msg':'Teraz nie.'}
    elif kind=='joker':
        if st['phase']!='round' or st['step']!='pick' or st['done'].get(sd) or st['jk'][sd]>=1: return {'ok':False,'msg':'Teraz nie.'}
        st['jk'][sd]=1; st['jr'][sd]=r
    elif kind=='pick':
        if st['phase']!='round' or st['step']!='pick' or st['done'].get(sd): return {'ok':False,'msg':'Teraz nie.'}
        if not (1<=len(d.get('picks') or [])<=6): return {'ok':False,'msg':'Vyber hráčov.'}
        sec(sd,r)['picks']=d['picks']; st['done'][sd]=True
        if st['done'].get(op): st.update(step='guess',done={})
    elif kind=='ask':
        if g['mode']!='online' or st['step']!='guess' or st['done'].get(sd): return {'ok':False,'msg':'Teraz nie.'}
        if len([q for q in st['qs'] if q['r']==r and q['by']==sd])>=2: return {'ok':False,'msg':'Už si položil obe otázky.'}
        st['qs'].append({'r':r,'by':sd,'s':d['s'],'q':d['q'],'ans':None})
    elif kind=='answer':
        i=d['i']; q=st['qs'][i]
        if q['by']==sd or q['ans'] is not None: return {'ok':False,'msg':'Chyba.'}
        q['ans']=bool(d['ans'])
    elif kind=='tip':
        if st['step']!='guess' or st['done'].get(sd): return {'ok':False,'msg':'Teraz nie.'}
        sec(sd,r)['tips']=d.get('tips') or []; st['done'][sd]=True
        if st['done'].get(op):
            sa=sec('a',r); sb=sec('b',r)
            ha=[p['s'] for p in sa.get('picks',[]) for t in sb.get('tips',[]) if str(t['s'])==str(p['s']) and t.get('pid') and str(t['pid'])==str(p['pid'])]
            hb=[p['s'] for p in sb.get('picks',[]) for t in sa.get('tips',[]) if str(t['s'])==str(p['s']) and t.get('pid') and str(t['pid'])==str(p['pid'])]
            st['rev'].append({'r':r,'a':{'picks':sa.get('picks',[]),'tips':sa.get('tips',[]),'hits':ha},'b':{'picks':sb.get('picks',[]),'tips':sb.get('tips',[]),'hits':hb}})
            st.update(step='reveal',done={})
    elif kind=='ack':
        if st['step']!='reveal': return {'ok':False,'msg':'Teraz nie.'}
        st['done'][sd]=True
        if st['done'].get(op):
            if r<4: st.update(round=r+1,step='pick',done={})
            else: st.update(phase='match',step='',done={},match_at=iso(time.time()+8)); g['status']='done'
    return {'ok':True}
def uid(req):
    a=req.headers.get('authorization','')
    if 'Bearer ' not in a: return None
    p=a.split(' ')[1].split('.')[1]; p+='='*(-len(p)%4); return json.loads(base64.urlsafe_b64decode(p))['sub']
async def handle(route):
    req=route.request; u=req.url; me=uid(req)
    body=json.loads(req.post_data) if req.post_data else {}
    def ok(d): return route.fulfill(status=200,content_type='application/json',body=json.dumps(d))
    if '/rpc/' in u:
        fn=u.split('/rpc/')[1].split('?')[0]
        if fn=='server_now': return await ok(iso(time.time()))
        if fn=='my_friends':
            o='u2' if me=='u1' else 'u1'; return await ok([{'req':1,'id':o,'nickname':NICK[o],'ovr':80,'online':True,'status':'accepted','incoming':False}])
        if fn=='sbsd_invite':
            NID[0]+=1; gid=NID[0]; G[gid]={'id':gid,'a':me,'b':body['p_to'],'mode':body['p_mode'],'kind':'invite','status':'invite','seed':'seed'+str(gid)+'x','p0':int(time.time()*1000//86400000),'first':'b','state':init(),'upd':time.time()}
            return await ok({'ok':True,'id':gid})
        if fn=='sbsd_respond':
            g=G[body['p_id']]; g['status']='active' if body['p_accept'] else 'declined'; return await ok({'ok':True})
        if fn=='sbsd_cancel': G[body['p_id']]['status']='cancel'; return await ok({'ok':True})
        if fn=='sbsd_mine':
            return await ok([{'id':g['id'],'mode':g['mode'],'kind':g['kind'],'status':g['status'],'side':side(g,me),'a_nick':NICK[g['a']],'b_nick':NICK.get(g['b']),'phase':g['state']['phase'],'rnd':g['state'].get('round',0),'updated_at':iso(g['upd'])} for g in G.values() if me in (g['a'],g['b'])])
        if fn=='sbsd_get':
            g=G[body['p_id']]; sd=side(g,me); r=g['state'].get('round',0)
            return await ok({'ok':True,'id':g['id'],'mode':g['mode'],'kind':g['kind'],'status':g['status'],'seed':g['seed'],'p0':g['p0'],'first':g['first'],'side':sd,'state':g['state'],
              'my':SEC.get((g['id'],sd,r),{}),'myform':SEC.get((g['id'],sd,0),{}).get('f',''),'a_nick':NICK[g['a']],'b_nick':NICK.get(g['b']),'now':iso(time.time())})
        if fn=='sbsd_act':
            g=G[body['p_id']]; res=act(g,me,body['p_kind'],body.get('p_data') or {}); g['upd']=time.time(); return await ok(res)
        return await ok([] if fn in ('my_matches','leaderboard','quick_candidates','my_invites','my_odrafts','my_gifts') else None)
    if '/rest/v1/profiles' in u: return await ok([{'nickname':NICK[me],'role':'admin' if me=='u1' else 'player'}] if req.method=='GET' else None)
    if '/rest/v1/saves' in u: return await ok([] if req.method=='GET' else [{'updated_at':iso(time.time())}])
    return await ok([])
async def player(b, sub):
    ctx=await b.new_context(viewport={'width':VW[0],'height':VW[1]},has_touch=VW[0]<900)
    await ctx.route(SB+'/**',handle); await ctx.route(re.compile(r'https://(fonts|flagcdn).*'),lambda r:r.abort())
    pg=await ctx.new_page(); pg.errs=[]; pg.on('pageerror',lambda e:pg.errs.append(str(e)))
    await pg.goto('about:blank'); await pg.goto('http://localhost:8765/index.html#access_token='+jwt(sub,sub+'@x')+'&refresh_token=x&expires_in=3600'); await pg.wait_for_timeout(4500)
    await pg.evaluate("UI.closeAll(); S.st=S.newState('FC '+Math.random().toString(36).slice(2,6)); S.starter('Premier League'); S.st.started=true; Obj.refresh(); S.save(); document.querySelector('#app').classList.remove('no-chrome'); localStorage.setItem('f27-sbsd-guide','1'); if(window.Intro&&Intro.el){Intro.finish();Intro.close()}")
    await pg.wait_for_timeout(1500); await pg.evaluate("UI.closeAll()")
    return pg
T='pc' if VW[0]>900 else 'p'
async def shot(pg,n): await pg.screenshot(path=f'/tmp/sb/{MODE}_{T}_{n}.png')
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch()
        p1=await player(b,'u1'); p2=await player(b,'u2')
        for pg in (p1,p2): await pg.evaluate("UI.closeAll(); S.st.tut='done'; S.save(); UI.closeAll()")
        await p1.evaluate("UI.go('play')"); await p1.wait_for_timeout(500); await p1.evaluate('UI.closeAll()'); await shot(p1,'00play')
        await p1.click('[data-r=sbsd]'); await p1.wait_for_timeout(1200); await shot(p1,'01lobby')
        await p1.click(f'[data-act=sbInvite][data-m={MODE}]'); await p1.wait_for_timeout(800)
        await p1.click('[data-act=sbInv2]'); await p1.wait_for_timeout(1500); await shot(p1,'02wait')
        await p2.evaluate("S.st.tut='done';UI.closeAll()"); await p2.wait_for_timeout(300); await p2.evaluate("SB.checkInv()"); await p2.wait_for_timeout(1000); await shot(p2,'03invite')
        await p2.click('[data-act=sbResp][data-v="1"]'); await p2.wait_for_timeout(2500)
        await p1.wait_for_timeout(1600); await shot(p1,'04form')
        # rovnaké rozostavenie -> oprava
        await p1.click('[data-act=sbForm][data-f="4-3-3"]'); await p1.wait_for_timeout(600)
        await p2.click('[data-act=sbForm][data-f="4-3-3"]'); await p2.wait_for_timeout(2200); await p1.wait_for_timeout(1600)
        fixer=await p1.evaluate("SB.g.state.fixer"); print('phase', await p1.evaluate("SB.g.state.phase"), 'fixer', fixer)
        fx = p1 if fixer=='a' else p2
        await shot(fx,'05fix')
        await fx.click('[data-act=sbForm][data-f="4-4-2"]'); await fx.wait_for_timeout(2200)
        for r in range(1,5):
            for pg in (p1,p2): await pg.wait_for_timeout(1700)
            await p1.wait_for_timeout(3900)
            if r==1: await shot(p1,'06wheel')
            if r==2:  # žolík p2
                await p2.evaluate("SB.act('joker')"); await p2.wait_for_timeout(1500)
            for pg in (p1,p2):
                n=await pg.evaluate("SB.myRoundSlots(SB.g).length")
                for i in range(n):
                    await pg.click('.sb-slot[data-act=sbPick] >> nth=%d'%i); await pg.wait_for_timeout(500)
                    if r==1 and pg==p1 and i==0: await shot(pg,'07picker')
                    await pg.click('.sb-li >> nth=%d'%i); await pg.wait_for_timeout(300)
                if r==1 and pg==p1: await shot(pg,'08picked')
                await pg.click('[data-act=sbPickDone]'); await pg.wait_for_timeout(1500)
            await p1.wait_for_timeout(1800); await p2.wait_for_timeout(300)
            print('round',r,'step',await p1.evaluate("SB.g.state.step"))
            if MODE=='online':
                s0=await p1.evaluate("SB.slots(SB.g, SB.g.state.forms[SB.op()], SB.g.state.round)[0]")
                await p1.click(f'[data-act=sbQs][data-s="{s0}"]'); await p1.wait_for_timeout(400)
                await p1.click('[data-act=sbAsk][data-q=r80]'); await p1.wait_for_timeout(2500); await p2.wait_for_timeout(2000); await p1.wait_for_timeout(1800)
                if r==1: await shot(p1,'09guess')
                print(' q', await p1.evaluate("JSON.stringify(SB.g.state.qs.slice(-1))"))
            # p1 tipne správne prvý slot p2 (z tajného výberu servera)
            gid=list(G.keys())[-1]; sb=SEC[(gid,'b',r)]['picks'][0]
            await p1.evaluate(f"SB.tips[{sb['s']}]='{sb['k']}'; UI.refresh()"); await p1.wait_for_timeout(300)
            await p1.click('[data-act=sbTipDone]'); await p1.wait_for_timeout(1200)
            await p2.click('[data-act=sbTipDone]'); await p2.wait_for_timeout(2000); await p1.wait_for_timeout(1800)
            if r==1: await shot(p1,'10reveal'); await shot(p2,'10reveal')
            print(' hits', await p1.evaluate("JSON.stringify(SB.g.state.rev.slice(-1)[0].b.hits)"))
            await p1.click('[data-act=sbAck]'); await p2.click('[data-act=sbAck]'); await p1.wait_for_timeout(2000); await p2.wait_for_timeout(500)
        await p1.wait_for_timeout(3000); await shot(p1,'11countdown')
        await p1.wait_for_timeout(9000); await p2.wait_for_timeout(500)
        await shot(p1,'12match'); await shot(p2,'12match')
        k1=await p1.evaluate("JSON.stringify([S.st.match.home.keys,S.st.match.away.keys,S.st.match.res.score])"); k2=await p2.evaluate("JSON.stringify([S.st.match.away.keys,S.st.match.home.keys,S.st.match.res.score])")
        a=json.loads(k1); bb=json.loads(k2)
        print('teams same', a[0]==bb[0] and a[1]==bb[1], 'score p1',a[2],'p2',bb[2], 'mirrored', a[2]==bb[2][::-1])
        print('bronze in b team', await p1.evaluate("S.st.match.away.keys.filter(k=>Cards.get(k).tier==='bronze').length"))
        coins=await p1.evaluate("S.st.coins")
        for pg in (p1,p2): await pg.evaluate("Date._n=Date.now; Date.now=()=>Date._n()+400000")
        await p1.wait_for_timeout(3000)
        print('applied', await p1.evaluate("S.st.match.applied"), 'coins same', coins==await p1.evaluate("S.st.coins"))
        await shot(p1,'13end')
        await p1.evaluate("UI.closeAll();UI.go('club')"); await p1.wait_for_timeout(600); await shot(p1,'14club')
        await p2.evaluate("UI.closeAll();UI.go('club')"); await p2.wait_for_timeout(600)
        print('admin tile p1', await p1.evaluate("!!U.$('.sb-admin')"), 'p2', await p2.evaluate("!!U.$('.sb-admin')"))
        print('errs', p1.errs[:5], p2.errs[:5])
        await b.close()
asyncio.run(main())
