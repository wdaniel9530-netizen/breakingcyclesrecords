/* The public home is built from Decap's existing data files. */
(() => {
  'use strict';
  const $=s=>document.querySelector(s);
  const clean=v=>typeof v==='string'?v.trim():'';
  const key=v=>clean(v).toLowerCase();
  const arr=v=>Array.isArray(v)?v.filter(Boolean):[];
  function text(tag,value){
    const e=document.createElement(tag);e.textContent=value;return e;
  }
  function safe(value){
    if(!clean(value))return '';
    try{
      const u=new URL(value,location.origin);
      if(!u.username&&!u.password&&(u.protocol==='https:'||u.origin===location.origin))return u.href;
    }catch{}
    return '';
  }
  function emphasize(el,label) {
    const words=label.trim().split(/\s+/);
    const last=words.pop();
    el.replaceChildren(words.length?words.join(' ')+' ':'',text('span',last));
  }
  const here=now=>new Date(+now-6*3600000);
  const month=now=>here(now).getUTCFullYear()*12+here(now).getUTCMonth();
  function startDate(raw){
    const date=clean(raw);
    // Times from the date picker have an explicit zone. Manual times use Costa Rica.
    if(!/^\d{4}-\d\d-\d\dT\d\d:\d\d/.test(date))return NaN;
    return Date.parse(/(?:Z|[+-]\d\d:?\d\d)$/i.test(date)?date:date+'-06:00');
  }
  function calendar(cfg){
    const section=$('#soon'),area=$('.calendar');
    const dates=arr(cfg.items).map(entry=>({...entry,at:startDate(entry.date)}))
      .filter(e=>e.title&&Number.isFinite(e.at)).sort((a,b)=>a.at-b.at);
    $('#soon h2').textContent=clean(cfg.title)||'Coming soon';
    let clocks=[],rendered;
    return now=>{
      const upcoming=dates.filter(e=>e.at>now);
      if(rendered!==upcoming.length){
        rendered=upcoming.length;
        section.hidden=!rendered;
        area.replaceChildren();
        clocks=upcoming.map(e=>{
          const row=document.createElement('article');
          const art=safe(e.cover);
          if(art){
            const im=document.createElement('img');
            im.loading='lazy';im.alt='';im.src=art;
            im.onerror=()=>im.remove();row.append(im);
          }
          const info=document.createElement('div');
          info.className='next-copy';
          const title=text('h3',e.title);
          const href=safe(e.link);
          if(href){
            const a=text('a',e.title+' ↗');
            a.href=href;
            if(new URL(href).origin!==location.origin){a.target='_blank';a.rel='noopener noreferrer';}
            title.replaceChildren(a);
          }
          const date=text('time',new Intl.DateTimeFormat('en-US',{timeZone:'America/Costa_Rica',
            month:'short',day:'numeric',year:'numeric',hour:'numeric',minute:'2-digit'}).format(e.at)+' · Costa Rica');
          date.dateTime=new Date(e.at).toISOString();
          info.append(title);
          if(clean(e.artist))info.append(text('p',e.artist));
          info.append(date);
          const clock=document.createElement('div');
          clock.className='countdown';clock.setAttribute('role','timer');
          const digits=['Days','Hrs','Min','Sec'].map(unit=>{
            const cell=document.createElement('div'),number=text('b','00');
            cell.append(number,text('small',unit));clock.append(cell);return number;
          });
          row.append(info,clock);area.append(row);return {at:e.at,digits};
        });
      }
      for(const c of clocks){
        const seconds=Math.ceil((c.at-now)/1000);
        [Math.floor(seconds/86400),Math.floor(seconds/3600)%24,Math.floor(seconds/60)%60,seconds%60]
          .forEach((value,i)=>{
            const next=String(value).padStart(2,'0');
            if(next!==c.digits[i].textContent)c.digits[i].textContent=next;
          });
      }
    };
  }
  function spotlight(cfg,items,now){
    const people=arr(items).filter(p=>clean(p.name));
    const artist=people.find(p=>key(p.name)===key(cfg.name))||people[month(now)%people.length];
    if(!artist)return;
    const pic=$('.portrait');
    pic.onerror=()=>{pic.hidden=true;};
    pic.hidden=!safe(cfg.image||artist.artwork);
    if(!pic.hidden)pic.src=safe(cfg.image||artist.artwork);
    $('.spot-copy .eyebrow').textContent=clean(cfg.title)||'Artist of the month';
    $('.spot-copy h2').textContent=artist.name;
    $('.spot-copy p').textContent=clean(cfg.bio)||clean(artist.bio);
    const a=$('.spot-copy .mix-link');
    a.href=safe(cfg.link)||'/artists/#artist-'+(arr(items).indexOf(artist)+1);
    a.querySelector('span').textContent=clean(cfg.button)||'Meet the artist';
    $('#spotlight').hidden=false;
  }
  function sampler(cfg,pack){
    const num=pack.tracks.filter(t=>t.sounds.length).length;
    const card=$('.producer-card');
    const img=$('.speaker'),fallback='/sample-packs/build-your-drop/speaker.webp';
    img.onerror=()=>{img.onerror=null;img.src=fallback;};
    img.src=safe(cfg.image)||fallback;
    card.href=window.BCRMix.address(pack);
    $('.producer-copy .eyebrow').textContent=clean(cfg.label)||'For producers';
    emphasize($('.producer-copy h2'),clean(cfg.title)||'Build your drop');
    $('.producer-copy p').textContent=clean(cfg.description)||num+(num===1?' layer. ':' layers. ')+pack.bpm+' BPM. Your mix.';
    $('.mint-button span').textContent=clean(cfg.button)||'Try sampler';
    $('#producer').hidden=false;
  }
  function weekly(cfg,packs,primary,now){
    const M=window.BCRMix;
    const picked=M.curated(packs,cfg.link);
    const pack=picked?.pack||primary;
    const url=picked?.url||M.weekly(pack,now);
    const chosen=M.decode(pack,url.searchParams.get('mix'));
    url.searchParams.set('weekly','1');
    const layers=$('#week .layers');
    layers.replaceChildren();
    const date=new Date((M.monday(now)*7+4)*86400000);
    const week=date.toLocaleDateString('en-US',{month:'short',day:'numeric',timeZone:'UTC'});
    $('#week .eyebrow').textContent='Week of '+week+'  /  '+pack.bpm+' BPM';
    emphasize($('#week h2'),clean(cfg.title)||'Drop of the week');
    $('.week-sub').textContent=clean(cfg.description)||pack.title+(pack.demo?' · Demo':'');
    pack.tracks.forEach((t,i)=>{
      if(!t.sounds.length)return;
      const state=chosen.rows[i],sample=t.sounds[state.index];
      const pill=text('span',sample.name);
      pill.style.setProperty('--lane',t.hue);
      pill.title=t.name+' · '+state.volume+'%';
      if(chosen.solo>=0?chosen.solo!==i:!state.active)pill.classList.add('quiet');
      layers.append(pill);
    });
    const a=$('#week a');
    a.href=url.href;
    a.querySelector('span').textContent=clean(cfg.button)||'Remix this drop';
    $('#week').hidden=false;
  }
  function mount(cfg,get){
    const options=cfg.blocks||{},banner=cfg.producers||{},weeklyCfg=cfg.weekly||{},artist=cfg.spotlight||{};
    const img=$('.masthead img'),fallback='/assets/image-0.webp';
    $('#home-hero').hidden=options.hero===false;
    if(safe(cfg.artwork)&&safe(cfg.artwork)!==new URL(fallback,location.origin).href){
      $('.masthead').classList.add('custom-art');
      img.onerror=()=>{img.onerror=null;img.src=fallback;$('.masthead').classList.remove('custom-art');};
      img.src=safe(cfg.artwork);
    }
    emphasize($('.hero-copy'),clean(cfg.headline)||'Rewind the Future');
    $('.tagline').textContent=clean(cfg.description)||'Independent brostep & dubstep label';
    $('.tagline').hidden=options.description===false;
    $('.shortcuts').hidden=options.links===false;
    if(safe(cfg.instagram))$('.ig-shortcut').href=safe(cfg.instagram);
    let roster,packs,primary,lastWeek,lastMonth;
    const countdown=options.calendar===false?()=>{}:calendar(cfg.upcoming||{});
    function refresh(){
      if(document.hidden||document.body.dataset.page!=='home')return;
      const now=Date.now();
      countdown(now);
      if(roster&&lastMonth!==month(now)){
        lastMonth=month(now);spotlight(artist,roster,now);
      }
      if(primary&&options.week!==false&&lastWeek!==window.BCRMix.monday(now)){
        lastWeek=window.BCRMix.monday(now);weekly(weeklyCfg,packs,primary,now);
      }
    }
    if(options.artist!==false)get('artists').then(data=>{roster=data.items;refresh();}).catch(console.warn);
    if(options.producers!==false||options.week!==false)get('samplepacks').then(data=>{
      packs=window.BCRDropCatalog.catalog(data.items).filter(p=>p.enabled);
      const selected=key(banner.pack);
      primary=packs.find(p=>p.id===selected||key(p.title)===selected)||packs[0];
      if(!primary)return;
      if(options.producers!==false)sampler(banner,primary);
      refresh();
    }).catch(console.warn);
    setInterval(refresh,1000);
    document.addEventListener('visibilitychange',refresh);
    refresh();
    return refresh;
  }
  window.BCRHome={mount};
})();
