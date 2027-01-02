/* Breaking Cycles: one document for the five public routes. Direct URLs also work
   without Netlify rewrites. Never move an active SoundCloud frame between parents. */
(() => {
  'use strict';
  const $=sel=>document.querySelector(sel), all=sel=>[...document.querySelectorAll(sel)];
  const routes={
    home:['/',''],releases:['/releases/','Releases'],artists:['/artists/','Artists'],
    soundcloud:['/soundcloud/','SoundCloud'],samplepacks:['/sample-packs/','Sound Arsenal'],
    sampler:['/sample-packs/build-your-drop/','Build Your Drop']
  };
  function pathFor(u){
    if(u.origin!==location.origin)return null;
    const path=u.pathname.replace(/\/index\.html$/,'/').replace(/\/?$/,'/');
    return Object.keys(routes).find(name=>routes[name][0]===path);
  }
  const requests=new Map();
  function get(name){
    if(!requests.has(name))requests.set(name,fetch('/content/'+name+'.json',{cache:'no-cache'})
      .then(res=>{if(!res.ok)throw Error('Missing '+name);return res.json();})
      .catch(e=>{requests.delete(name);throw e;}));
    return requests.get(name);
  }
  function apply(el,s={}){
    for(const [prop,value] of Object.entries({a:s.accent,black:s.background,text:s.text,
      title:s.title,button:s.button,border:s.border})){
      if(value&&CSS.supports('color',value))el.style.setProperty('--'+prop,value);
      else el.style.removeProperty('--'+prop);
    }
    el.style.backgroundColor=s.background||'';
    el.style.color=s.text||'';
    el.style.fontFamily=s.font||'';
    el.style.fontSize=Number(s.size)?Math.max(12,Math.min(30,+s.size))+'px':'';
  }
  function element(tag,value,cls){
    const el=document.createElement(tag);
    if(value)el.textContent=value;
    if(cls)el.className=cls;
    return el;
  }
  function web(value){
    if(!value||typeof value!=='string')return '';
    try{const url=new URL(value,location.origin);
      if(!url.username&&!url.password&&['http:','https:'].includes(url.protocol))return url.href;
    }catch{}
    return '';
  }
  function cover(item){
    const img=element('img');
    img.loading='lazy';img.alt=item.title||item.name||'';
    img.onerror=()=>{img.onerror=null;img.src='/sample-packs/build-your-drop/brand.svg';};
    img.src=web(item.artwork)||'/sample-packs/build-your-drop/brand.svg';
    return img;
  }
  function release(item){
    const link=web(item.link);
    const entry=element(link?'a':'article');
    if(link)entry.href=link;
    entry.append(cover(item),element('strong',item.title),element('p',item.artist));
    return entry;
  }
  function artist(item,i){
    const entry=element('article','','profile'),copy=element('div','','artist-copy');
    entry.id='artist-'+(i+1);
    copy.append(element('h3',item.name),element('p',item.bio));
    const link=web(item.link);
    if(link){const a=element('a','Profile');a.href=link;copy.append(a);}
    entry.append(cover(item),copy);
    return entry;
  }
  const menu=$('#menu'),nav=$('#navigation');
  const narrow=matchMedia('(max-width: 820px)');
  function menuState(open,focus=false){
    menu.setAttribute('aria-expanded',String(open));
    menu.querySelector('span').textContent=open?'Close':'Menu';
    nav.classList.toggle('expanded',open);
    if(focus)(open?nav.querySelector('a'):menu).focus();
  }
  menu.onclick=()=>menuState(!nav.classList.contains('expanded'));
  document.addEventListener('keydown',e=>{
    if(e.key==='Escape'&&nav.classList.contains('expanded'))menuState(false,true);
  });
  document.addEventListener('focusin',e=>{if(!e.target.closest('.bar'))menuState(false);});
  document.addEventListener('click',e=>{if(!e.target.closest('#menu'))menuState(false);});
  narrow.addEventListener?.('change',()=>menuState(false));
  document.body.classList.add('enhanced');
  const source=$('#soundcloud'),blank=$('.radio-surface').cloneNode(true);
  const players=new Map(),dock=$('#now-playing'),slot=$('#mixer-slot');
  let active=null,shown=null,origin='home',page='',settings,refreshHome,child,sequence=0;
  const toggle=$('.dock-toggle'),next=$('.dock-next'),where=$('.dock-source'),line=$('.dock-progress');
  const glow=$('.halo'),reduced=matchMedia('(prefers-reduced-motion:reduce)');
  let raf=0,pulseAt=0,pulsePos=0,pulseState=null,analysis;
  function glowOff(){
    cancelAnimationFrame(raf);raf=0;
    glow.style.opacity='0';
  }
  function illuminate(){
    const state=pulseState;
    if(!state?.playing||page!=='home'||settings.home?.blocks?.glow===false||
       settings.home?.blocks?.hero===false||reduced.matches||document.hidden||!state.volume){glowOff();return;}
    const elapsed=Math.max(0,performance.now()-pulseAt),pos=pulsePos+elapsed;
    // The optional local bass envelope is bound to the first track and duration.
    const useBass=analysis&&state.current===0&&active===shown&&
      Math.abs(analysis.duration-state.duration)<1300&&state.duration>0;
    let strength=state.energy;
    if(useBass){
      const bin=Math.min(analysis.data.length-1,Math.floor(pos*analysis.data.length/state.duration));
      strength=analysis.data.charCodeAt(bin)/255;
    }
    if(strength==null)strength=.34+.22*Math.cos(pos*.0055);
    glow.style.opacity=String(Math.min(.94,(.08+strength*strength*.94)*(state.volume/100)));
    raf=requestAnimationFrame(illuminate);
  }
  function signal(){
    if(!active){pulseState=null;glowOff();return;}
    const state=active.snapshot;
    if(pulsePos!==state.position||!pulseState?.playing){pulseAt=performance.now();pulsePos=state.position;}
    pulseState=state;
    if(!raf)illuminate();
  }
  document.addEventListener('visibilitychange',signal);
  reduced.addEventListener?.('change',signal);
  function drawDock(){
    const hide=!active||shown===active||!settings||settings.home?.blocks?.persistent===false;
    dock.hidden=hide;
    document.body.classList.toggle('docked',!hide);
    if(hide)return;
    const s=active.snapshot;
    where.href=routes[origin][0]+'#soundcloud';
    where.querySelector('strong').textContent=s.title;
    where.querySelector('small').textContent=s.artist;
    if(s.cover)where.querySelector('img').src=s.cover;
    toggle.innerHTML=active.root.querySelector('.bc-play').innerHTML;
    toggle.setAttribute('aria-label',s.playing?'Pause':'Resume');
    next.innerHTML=active.root.querySelector('.bc-next').innerHTML;
    next.hidden=!s.multi;
    line.style.transform='scaleX('+(s.duration?s.position/s.duration:0)+')';
  }
  toggle.onclick=()=>active?.play();
  next.onclick=()=>active?.next();
  function stopRadio(){
    const prev=active; active=null;
    prev?.pause();signal();drawDock();
  }
  $('.dock-close').onclick=stopRadio;
  function quietPacks(except){
    for(const a of all('#pack-grid audio'))if(a!==except&&!a.paused)a.pause();
    for(const obj of packCloud.values())if(obj!==except)obj.pause();
  }
  function radioUpdate(api,type){
    const s=api.snapshot;
    if(type==='state'&&s.playing){
      if(active&&active!==api)active.pause();
      active=api;
      if(shown===api)origin=page;
      quietPacks();
      child?.contentWindow?.postMessage({type:'mix-stop'},location.origin);
    }
    if(api!==active)return;
    if(type!=='progress')drawDock();
    if(!dock.hidden)line.style.transform='scaleX('+(s.duration?s.position/s.duration:0)+')';
    signal();
  }
  function radio(){
    const cfg=settings[page]||{},id=window.BCRRadio.sourceFor(cfg)||'invalid-'+page;
    let entry=players.get(id);
    if(!entry){
      const n=players.size;
      const surface=n===0?source.firstElementChild:blank.cloneNode(true);
      if(n){
        const label=surface.querySelector('.player-title');
        label.id='player-title-'+n;
        const region=surface.querySelector('.bcr-radio');
        region.id='player-'+n;region.setAttribute('aria-labelledby',label.id);
        source.append(surface);
      }
      surface.hidden=false;
      entry={surface,api:window.BCRRadio.mount(surface,cfg,page,radioUpdate)};
      players.set(id,entry);
    }
    entry.surface.hidden=false;
    entry.surface.querySelector('.player-title').textContent=cfg.player_title||(page==='home'?'New release':'SoundCloud');
    entry.surface.querySelector('.editable-description').textContent=page==='home'?'':cfg.description||'';
    shown=entry.api;
    if(shown&&shown===active)origin=page;
    shown?.present(cfg,page);
  }
  // Previews use their existing player. A newly started source owns audio focus.
  const packCloud=new Map();
  document.addEventListener('play',e=>{
    if(e.target.matches?.('#pack-grid audio')){stopRadio();quietPacks(e.target);}
  },true);
  function bindPreview(frame){
    const attach=()=>{
      if(!frame.isConnected||packCloud.has(frame)||!window.SC?.Widget)return;
      const obj=window.SC.Widget(frame);
      packCloud.set(frame,obj);
      obj.bind(window.SC.Widget.Events.PLAY,()=>{stopRadio();quietPacks(obj);});
    };
    if(window.SC?.Widget){attach();return;}
    const sdk=element('script');
    sdk.src='https://w.soundcloud.com/player/api.js';sdk.onload=attach;document.head.append(sdk);
  }
  function openMixer(){
    const target=location.href;
    if(child&&child.src===target)return;
    child=element('iframe');child.name='bcr-sampler';
    child.title='Build Your Drop';child.allow='autoplay; clipboard-write; web-share';
    child.src=target;
    slot.replaceChildren(child);
  }
  window.addEventListener('message',e=>{
    if(!child||e.origin!==location.origin||child.contentWindow!==e.source)return;
    if(e.data?.type==='mix-play'){stopRadio();quietPacks();}
    if(e.data?.type==='pack'){
      const url=new URL(routes.samplepacks[0],location.origin);
      if(/^#pack-[a-z0-9-]+$/.test(e.data.hash))url.hash=e.data.hash;
      go(url);
    }
  });
  const mounted=new Map();
  function load(page){
    if(page==='home'){
      if(!refreshHome)refreshHome=window.BCRHome.mount(settings.home||{},get);
      else refreshHome();
    }
    if(!['artists','releases','samplepacks'].includes(page))return;
    if(!mounted.has(page)){
      const grid=$(page==='artists'?'.roster':page==='releases'?'.grid':'#pack-grid');
      grid.replaceChildren();grid.setAttribute('aria-busy','true');
      mounted.set(page,get(page).then(({items})=>{
        if(page==='samplepacks'){renderPacks(items);return;}
        const list=Array.isArray(items)?items:[];
        grid.replaceChildren(...list.map(page==='artists'?artist:release));
        if(!list.length)grid.append(element('p','Coming soon.'));
      }).catch(()=>{
        grid.textContent='This section is temporarily unavailable.';
        mounted.delete(page);
      }).finally(()=>grid.removeAttribute('aria-busy')));
    }
    return mounted.get(page);
  }
  function show(first=false){
    const url=new URL(location.href),current=pathFor(url)||document.body.dataset.page||'home';
    const seq=++sequence;
    if(page==='samplepacks'&&page!==current)quietPacks();
    if(current!=='sampler'&&child){
      child.contentWindow?.postMessage({type:'mix-stop'},location.origin);
      slot.replaceChildren();child=null;
    }
    page=current;document.body.dataset.page=page;
    const title=routes[page][1];
    document.title=(title?title+' | ':'')+'Breaking Cycles Records';
    const showPlayer=page==='soundcloud'||(page==='home'&&settings.home?.blocks?.release!==false);
    const views={home:page==='home'&&settings.home?.blocks?.hero!==false,features:page==='home',radio:showPlayer};
    for(const el of all('[data-view]'))el.hidden=!(views[el.dataset.view]??(el.dataset.view===page));
    for(const a of nav.querySelectorAll('a')){
      if(pathFor(new URL(a.href))===(page==='sampler'?'samplepacks':page))a.setAttribute('aria-current','page');
      else a.removeAttribute('aria-current');
    }
    menuState(false);
    apply(document.body,settings[page]||{});
    document.querySelector('meta[name="theme-color"]').content=settings[page]?.background||'#050809';
    const was=shown;
    shown=null;
    for(const {surface} of players.values())surface.hidden=true;
    if(showPlayer)radio();
    if(settings.home?.blocks?.persistent===false&&was!==shown)stopRadio();
    signal();drawDock();
    if(page==='sampler')openMixer();
    const loaded=load(page);
    if(!first){
      $('main').focus({preventScroll:true});
      window.scrollTo({top:0,behavior:'instant'});
    }
    if(url.hash)Promise.resolve(loaded).then(()=>requestAnimationFrame(()=>{
      if(seq===sequence)document.getElementById(url.hash.slice(1))?.scrollIntoView({behavior:'instant'});
    }));
  }
  function go(url){
    if(url.href!==location.href)history.pushState(null,'',url);
    show();
  }
  function follow(e){
    if(e.defaultPrevented||e.button!==0||e.altKey||e.ctrlKey||e.shiftKey||e.metaKey)return;
    const a=e.target.closest('a[href]');
    if(!a||a.hasAttribute('download')||(a.target&&a.target!=='_self'))return;
    const url=new URL(a.href);
    if(!pathFor(url))return;
    e.preventDefault();go(url);
  }
  get('settings').catch(()=>({})).then(s=>{
    settings=s||{};
    apply($('header'),settings.header);apply($('footer'),settings.footer);
    const map=settings.home?.featured?.bass_map;
    if(typeof map==='string'&&map.length<100000){
      const [version,ms,raw]=map.split('.');
      if(version==='1'&&+ms>0&&raw)try{analysis={duration:+ms,data:atob(raw)};}catch{}
    }
    show(true);
    document.addEventListener('click',follow);
    window.addEventListener('popstate',()=>show());
  });


  function renderPacks(items){
    const link=(value,sc=false)=>sc?window.BCRRadio.sourceFor({soundcloud_url:value||'invalid'}):web(value);
    const el=element;
    const grid=$('#pack-grid');
    function soundcloud(pack, href) {
      const frame = el('iframe');
      frame.title = pack.title + ' SoundCloud preview';
      frame.loading = 'lazy';
      frame.src = 'https://w.soundcloud.com/player/?url=' + encodeURIComponent(href) + '&auto_play=false&visual=false';
      frame.addEventListener('load',()=>bindPreview(frame));
      return frame;
    }

    function product(pack, mixer) {
      const card = el('article', '', 'pack');
      const copy = el('div', '', 'pack-copy');
      const title = (pack.title || '').trim();
      const cover = link(pack.artwork);
      if (cover) {
        const image = el('img');
        image.alt = title;
        image.loading = 'lazy';
        image.src = cover;
        card.append(image);
      }
      copy.append(el('div', pack.collection || 'BCR / SIGNATURE COLLECTION', 'pack-kicker'),
                  el('h3', title), el('p', pack.description));
      const specs = el('div', '', 'pack-specs');
      for (const [value, label] of [[pack.sample_count,'SAMPLES'],[pack.audio_format,'AUDIO FORMAT'],[pack.license,'LICENSE']]) {
        if (value) {
          const spec = el('div');
          spec.append(el('b', value), el('small', label));
          specs.append(spec);
        }
      }
      if (specs.children.length) copy.append(specs);

      const sample = link(pack.preview);
      const cloud = link(pack.soundcloud_url, true);
      if (sample) {
        const audio = el('audio');
        audio.controls = true;
        audio.preload = 'none';
        audio.setAttribute('aria-label', title + ' preview');
        audio.src = sample;
        copy.append(audio);
        // Native controls remain usable if the optional player cannot initialize.
        try { window.BCRPackPlayer?.(audio, title); } catch (error) {
          audio.hidden = false;
          audio.controls = true;
          console.warn('Using standard audio controls.', error);
        }
      }
      if (cloud && !sample) copy.append(soundcloud(pack, cloud));
      if (cloud && sample) {
        const alternate = el('details', '', 'pp-alternate');
        alternate.append(el('summary', 'SoundCloud'));
        alternate.addEventListener('toggle', () => {
          if (alternate.open) {
            document.querySelectorAll('#pack-grid audio').forEach(a => a.pause());
            if (!alternate.querySelector('iframe')) alternate.append(soundcloud(pack, cloud));
          } else {
            const f=alternate.querySelector('iframe');
            packCloud.delete(f); f?.remove();
          }
        });
        copy.append(alternate);
      }
      if (pack.price) copy.append(el('strong', pack.price));
      // The purchase link works independently of the sampler's visibility.
      const purchase = mixer ? mixer.purchase : (/^https?:\/\//i.test(pack.purchase_url||'') && link(pack.purchase_url));
      if (purchase) {
        const button = el('a', mixer?.buyLabel || 'Get this pack', 'pack-buy');
        button.href = purchase;
        button.target = '_blank';
        button.rel = 'noopener noreferrer';
        copy.append(button);
      }
      if (mixer?.enabled) {
        card.id = 'pack-' + mixer.id;
        const launch = el('a', '', 'open-sampler');
        launch.href = '/sample-packs/build-your-drop/?pack=' + encodeURIComponent(mixer.id);
        launch.append(el('span', 'Build Your Drop'));
        if (mixer.demo) launch.append(el('small', 'Demo'));
        launch.addEventListener('click', () => {
          grid.querySelectorAll('audio').forEach(audio => audio.pause());
          grid.querySelectorAll('details[open]').forEach(panel => panel.open = false);
        });
        copy.append(launch);
      }
      card.append(copy);
      return card;
    }

    const visible=(items||[]).filter(p=>p&&p.published!==false);
    const mixers=window.BCRDropCatalog.catalog(visible);
    for (const [index,pack] of visible.entries())grid.append(product(pack,mixers[index]));
    if(!visible.length)grid.append(el('p','New sound libraries coming soon.','pack-empty'));
  }
})();
