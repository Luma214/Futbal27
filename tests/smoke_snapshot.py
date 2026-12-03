"""Otvorí každú obrazovku, otvorí balíčky, odohrá zápasy a uloží/porovná 'odtlačok' simulácie.
Použitie: python3 smoke_snapshot.py [--save]  (server musí bežať na :8765)"""
import asyncio, re, json, sys, hashlib, os
from playwright.async_api import async_playwright
SNAP = os.path.join(os.path.dirname(__file__), 'snapshot.json')
JS_SNAP = """() => {
  const out = [];
  for (let i = 0; i < 300; i++) {
    const A = Sim.randomTeam(70 + (i % 20), 'sa' + i), B = Sim.randomTeam(72 + (i % 17), 'sb' + i);
    const r = Sim.play(A, B, 'seed' + i, { rush: i % 10 === 0 });
    out.push([r.score.join(':'), r.events.length, r.events.filter(e => e.type === 'goal').map(e => e.m + e.k).join(','), r.motm.v]);
  }
  return out;
}"""
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(); ctx = await b.new_context(viewport={'width': 390, 'height': 844})
        # pevný čas – promo edície sa menia každých 30 min, odtlačok musí byť nezávislý od hodiny
        await ctx.add_init_script("(()=>{const T0=Date.UTC(2026,11,1,12,0,0); const off=T0-Date.now(); const _n=Date.now.bind(Date); Date.now=()=>_n()+off; const D=Date; window.Date=class extends D{constructor(...a){a.length?super(...a):super(D.now())} static now(){return D.now()}};})()")
        pg = await ctx.new_page()
        await pg.route(re.compile(r'https://(fonts|flagcdn|kiaee).*'), lambda r: r.abort())
        errs = []; pg.on('pageerror', lambda e: errs.append(str(e)))
        await pg.goto('http://localhost:'+os.environ.get('PORT','8765')+'/index.html'); await pg.wait_for_timeout(4000)
        await pg.evaluate("UI.closeAll(); S.st=S.newState('Test FC'); S.starter('Premier League'); S.st.started=true; S.st.tut='old'; S.st.seenVer=C.VERSION; S.st.lvl=30; S.st.coins=5e6; S.st.fp=1e5; Obj.refresh(); S.save(); document.querySelector('#app').classList.remove('no-chrome'); UI.go('home',[],true)")
        await pg.wait_for_timeout(500)
        routes = await pg.evaluate("Object.keys(UI.screens)")
        bad = []
        for r in routes:
            if r in ('sbcd',): continue
            try:
                await pg.evaluate(f"UI.closeAll(); UI.go('{r}')"); await pg.wait_for_timeout(120)
                txt = await pg.evaluate("document.querySelector('#view').innerText")
                if 'Chyba obrazovky' in txt or 'undefined' in txt or 'NaN' in txt: bad.append(r)
            except Exception as e: bad.append(r + ':' + str(e)[:60])
        # balíčky
        packs = await pg.evaluate("(()=>{let n=0; for (const k of Object.keys(C.PACKS)) { try { const res=Packs.open(k); if(res.pick){Packs.receive({cards:[res.opts[0]],tr:0,key:k})} else Packs.receive(res); n++; } catch(e){ return 'ERR '+k+' '+e.message } } return n })()")
        # zápasy vo všetkých režimoch
        modes = await pg.evaluate("""(()=>{const out={}; for (const md of ['friendly','sb','rivals']) { try { const r=Modes.start(md, Sim.randomTeam(75,'m'+md), md==='sb'?{diff:1}:{}); S.st.match.startAt-=1e7; const f=Modes.finish(); out[md]=f?f.result:'none'; S.st.match=null; } catch(e){ out[md]='ERR '+e.message } } return out })()""")
        mig = await pg.evaluate("(()=>{const st=S.migrate({v:1,name:'X',coins:1,items:{},squads:[]}); return !!(st.stats && st.settings && st.obj)})()")
        snap = await pg.evaluate(JS_SNAP)
        h = hashlib.sha256(json.dumps(snap).encode()).hexdigest()[:16]
        print('obrazovky:', len(routes), 'problém:', bad or 'žiadny')
        print('balíčky otvorené:', packs, '| režimy:', modes, '| migrácia savu:', mig)
        if '--save' in sys.argv:
            json.dump({'hash': h, 'snap': snap}, open(SNAP, 'w')); print('odtlačok uložený:', h)
        else:
            old = json.load(open(SNAP))
            same = old['hash'] == h
            diff = [i for i, (a, c) in enumerate(zip(old['snap'], snap)) if a != c]
            print('simulácia rovnaká ako predtým:', same, ('' if same else 'rozdiel v zápasoch ' + str(diff[:10])))
        print('chyby JS:', errs[:5] or 'žiadne')
        ok = not bad and isinstance(packs, int) and not errs and mig and all(not str(v).startswith('ERR') for v in modes.values())
        print('VÝSLEDOK:', 'OK ✅' if ok else 'PROBLÉM ❌')
        await b.close()
asyncio.run(main())
