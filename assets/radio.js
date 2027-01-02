/* Breaking Cycles Records — shared Home and SoundCloud player.
   SoundCloud owns streaming, playback and track availability. No tokens are used. */
(() => {
  'use strict';
  const defaultURL = 'https://soundcloud.com/breaking-cycles-ww';
  const badge = '/sample-packs/build-your-drop/brand.svg?v=bcr4';
  const clean = value => typeof value === 'string' ? value.trim() : '';
  const pad = n => String(n).padStart(2, '0');
  const time = ms => {
    const t = Math.floor(Math.max(0, Number(ms) || 0) / 1000);
    return Math.floor(t / 60) + ':' + pad(t % 60);
  };
  function soundLink(value) {
    try {
      let s = clean(value);
      if (!s || s.startsWith('/')) return null;
      if (!s.includes('://')) s = 'https://' + s;
      const u = new URL(s);
      if (!['https:', 'http:'].includes(u.protocol) || u.username || u.password || u.port) return null;
      if (['www.soundcloud.com', 'm.soundcloud.com'].includes(u.hostname)) u.hostname = 'soundcloud.com';
      if (!['soundcloud.com','on.soundcloud.com','api.soundcloud.com'].includes(u.hostname)) return null;
      if (!u.pathname.split('/').filter(Boolean).length) return null;
      u.protocol = 'https:';
      u.pathname = u.pathname.replace(/\/+$/, '');
      if (u.hostname === 'soundcloud.com') u.pathname = u.pathname.replace(/^(\/[^/]+)\/tracks$/, '$1');
      return u;
    } catch { return null; }
  }
  function asset(value, peaks = false) {
    try {
      if (!clean(value)) return '';
      const u = new URL(value, location.href);
      if (u.username || u.password) return '';
      if (peaks) return u.protocol === 'https:' && u.hostname.endsWith('.sndcdn.com') &&
          /\.json$/i.test(u.pathname) ? u.href : '';
      return u.origin === location.origin || u.protocol === 'https:' ? u.href : '';
    } catch { return ''; }
  }
  const profileLink = url => url.hostname === 'soundcloud.com' && /^\/[^/]+$/.test(url.pathname);
  const svg = body => '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + body + '</svg>';
  const play = svg('<path d="M6.6 4.2a1.3 1.3 0 0 1 2-1.1l12 7.8a1.3 1.3 0 0 1 0 2.2l-12 7.8a1.3 1.3 0 0 1-2-1.1z" fill="currentColor" stroke="none"/>');
  const pause = svg('<path stroke-width="4.5" d="M8 5v14M16 5v14"/>');
  const skip = svg('<path fill="currentColor" stroke="none" d="M4 4a1 1 0 0 1 1.6-.8L17 11a1.2 1.2 0 0 1 0 2L5.6 20.8A1 1 0 0 1 4 20z"/><path d="M20 4v16" stroke-width="3"/>');
  const share = svg('<path d="M12 15V3m-4 4 4-4 4 4M6.5 10H5a1 1 0 0 0-1 1v9a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-9a1 1 0 0 0-1-1h-1.5"/>');
  const list = svg('<path d="M3 6h18M3 12h10M3 18h9"/><path d="m16 11 6 4.5-6 4.5z" fill="currentColor" stroke="none"/>');
  const sound = svg('<path d="M3 9h4l5-4v14l-5-4H3zM16 9a4.8 4.8 0 0 1 0 6M19 6a8.5 8.5 0 0 1 0 12"/>');
  const muted = svg('<path d="M3 9h4l5-4v14l-5-4H3zM16 10l5 5m0-5-5 5"/>');
  const retry = svg('<path d="M3 5v6h6M4 10a8.5 8.5 0 1 1 1.5 7"/>');
  const arrow = svg('<path d="M6 9l6 6 6-6"/>');
  const out = svg('<path d="m5 19 14-14M6 5h13v13"/>');
  const equalizer = '<span class="bc-eq" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i></span>';
  const external = 'target="_blank" rel="noopener noreferrer"';
  const markup = `
    <div class="bc-panel">
      <div class="bc-deck">
        <img class="bc-ambient" alt="" aria-hidden="true" hidden>
        <div class="bc-sleeve" aria-hidden="true">
          <div class="bc-vinyl"></div>
          <div class="bc-cover"><img class="bc-picture" alt=""></div>
        </div>
        <div class="bc-info" aria-live="polite" aria-atomic="true">
          <div class="bc-eyebrow">${equalizer}<span class="bc-index">BCR Radio</span></div>
          <h3 class="bc-title"></h3>
          <div class="bc-artist"></div>
        </div>
        <div class="bc-mix">
          <div class="bc-timeline">
            <canvas aria-hidden="true"></canvas>
            <input class="bc-seek" type="range" min="0" max="1000" value="0" step="1" disabled aria-label="Playback position">
          </div>
          <div class="bc-clock" aria-hidden="true"><span>0:00</span><span>–:––</span></div>
          <div class="bc-controls">
            <div class="bc-left">
              <button type="button" class="bc-share" aria-label="Share track" title="Share track">${share}</button>
              <div class="bc-volume">
                <button type="button" aria-label="Mute" title="Mute">${sound}</button>
                <input type="range" aria-label="Volume" min="0" max="100" value="100">
              </div>
            </div>
            <div class="bc-transport">
              <button type="button" class="bc-prev" disabled aria-label="Previous track">${skip}</button>
              <button type="button" class="bc-play" disabled aria-label="Play">${play}</button>
              <button type="button" class="bc-next" disabled aria-label="Next track">${skip}</button>
            </div>
            <div class="bc-right">
              <button type="button" class="bc-queue" aria-controls="bc-tracks" aria-label="Tracklist" aria-expanded="false" title="Tracklist" hidden>${list}</button>
              <a class="bc-direct" ${external} aria-label="Open track on SoundCloud" title="Open track on SoundCloud">${out}</a>
            </div>
          </div>
        </div>
      </div>
      <div class="bc-message" role="status" hidden></div>
      <div class="bc-source">
        <button class="bc-reveal" type="button" aria-controls="bc-native" aria-expanded="false">Original player ${arrow}</button>
        <div class="bc-by"><a class="bc-owner" ${external} hidden></a>
        <a class="bc-origin" ${external} aria-label="Open in SoundCloud" title="Open in SoundCloud"><img width="200" height="24" src="/assets/soundcloud-white.png" alt="SoundCloud"></a></div>
      </div>
      <div id="bc-native" hidden></div>
    </div>
    <div id="bc-tracks" hidden>
      <div class="bc-list-head"><h3>Tracklist</h3><span></span></div>
      <ol class="bc-list"></ol>
    </div>`;
  // Peak data is display metadata provided by SoundCloud, never an audio stream.
  // A time ruler remains interactive when a track has no accessible waveform.
  function createTimeline(canvas, slider) {
    const ctx = canvas.getContext('2d');
    let length = 0, pos = 0, samples = null, pending = null, last = '', bars = [];
    let width, height, accent, pointer;
    function resize() {
      width = canvas.clientWidth;
      height = canvas.clientHeight;
      if (!width || !height || !ctx) return;
      const dpr = Math.min(3, window.devicePixelRatio || 1);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      ctx.setTransform(dpr,0,0,dpr,0,0);
      accent = getComputedStyle(slider).color;
      const count = Math.floor(width / (width < 480 ? 4 : 5));
      bars = Array.from({length:count}, (_, i) => {
        if (!samples) return i % 10 === 0 ? .7 : i % 5 === 0 ? .47 : .24;
        const a = Math.floor(i * samples.length / count);
        const b = Math.max(a+1, Math.floor((i+1) * samples.length / count));
        // Average the peaks within this pixel interval so a loud master
        // doesn't flatten the quieter sections of the waveform.
        let total=0;
        for (let k=a; k<b; k++) total+=samples[k];
        return .075 + .90 * Math.pow(total/(b-a),1.65);
      });
      paint();
    }
    function paint() {
      if (!ctx || !bars.length) return;
      const dx = width / bars.length;
      const x = length ? pos/length * width : 0;
      ctx.clearRect(0,0,width,height);
      ctx.lineWidth = dx * .57;
      ctx.lineCap = 'round';
      bars.forEach((bar,i)=>{
        const mid = (i+.5)*dx, h = bar * (height-4)/2;
        ctx.strokeStyle = mid <= x ? accent : 'rgba(221,235,234,.55)';
        ctx.beginPath();ctx.moveTo(mid,height/2-h);ctx.lineTo(mid,height/2+h);ctx.stroke();
      });
      ctx.fillStyle=accent;
      ctx.fillRect(Math.max(0,Math.min(width-2,x-1)),0,2,height);
    }
    async function setWave(url) {
      if (url === last) return;
      last=url;
      pending?.abort();
      samples=null;
      resize();
      if (!url) return;
      const request = pending = new AbortController();
      const timeout=setTimeout(()=>request.abort(),7000);
      try {
        const r=await fetch(url, {credentials:'omit',signal:request.signal,referrerPolicy:'no-referrer'});
        if (!r.ok || +r.headers.get('content-length')>1000000) return;
        const data=await r.json();
        const values=data.samples;
        if (pending!==request || !Array.isArray(values) || !values.length || values.length>65536) return;
        let top=0;
        for(const n of values) {
          if (!Number.isFinite(n) || n < 0) return;
          top=Math.max(top,n);
        }
        if (top>0) {samples=values.map(n=>n/top);resize();}
      } catch { /* Use the timeline. */ }
      finally { clearTimeout(timeout); }
    }
    if ('ResizeObserver' in window) new ResizeObserver(resize).observe(canvas);
    else window.addEventListener('resize',resize);
    resize();
    return {
      setWave, resize,
      // The cross-origin player provides peaks, not raw PCM. Follow the
      // local envelope of its waveform without accessing the stream.
      energy(){
        if(!samples || !length)return null;
        const index=Math.min(samples.length-1,Math.floor(samples.length*pos/length));
        return samples[index];
      },
      draw(t,duration) {
        pos=t;length=duration;
        const label=time(t)+' of '+time(duration);
        if (label!==pointer){slider.setAttribute('aria-valuetext',label);pointer=label;}
        slider.value=length ? 1000 * pos/length : 0;
        paint();
      }
    };
  }
  function mount(section,cfg,page,onUpdate=()=>{}) {
    const root=section.querySelector('.bcr-radio');
    const source=soundLink(cfg.soundcloud_url || defaultURL);
    const top=section.querySelector('.line a');
    if (!source) {
      root.querySelector('.bcr-fallback').textContent='Visit Breaking Cycles on SoundCloud';
      return;
    }
    const isProfile=profileLink(source);
    top.href=source.href;
    top.querySelector('span').textContent=isProfile?'Profile':source.pathname.includes('/sets/')?'Playlist':'Listen';
    const prefix=root.id+'-';
    root.innerHTML=markup.replace(/(id|aria-controls)="bc-(native|tracks)"/g,
      (_,attr,id)=>attr+'="'+prefix+id+'"');
    const miniLogo=document.createElement('a');
    miniLogo.className='home-credit';
    miniLogo.target='_blank';
    miniLogo.rel='noopener noreferrer';
    miniLogo.innerHTML='<img src="/assets/soundcloud-white.png" width="100" height="12" alt="SoundCloud">';
    root.querySelector('.bc-info').append(miniLogo);
    const more=document.createElement('button');
    more.className='more-player';
    more.type='button';
    more.setAttribute('aria-label','More player controls');
    more.title='More player controls';
    more.setAttribute('aria-expanded','false');
    more.innerHTML=svg('<path stroke-width="3.6" d="M5 12h.1M12 12h.1M19 12h.1"/>');
    root.querySelector('.bc-info').append(more);
    function extras(open){
      root.classList.toggle('extra-controls',open);
      more.setAttribute('aria-expanded',String(open));
      more.title=open?'Hide player controls':'More player controls';
      more.setAttribute('aria-label',more.title);
    }
    more.onclick=()=>extras(!root.classList.contains('extra-controls'));

    const $=selector=>root.querySelector(selector);
    const button=$('.bc-play'), prev=$('.bc-prev'), next=$('.bc-next');
    const queue=$('.bc-queue'), tracks=$('#'+prefix+'tracks'), rows=$('.bc-list');
    const sourceLink=$('.bc-origin'), direct=$('.bc-direct'), owner=$('.bc-owner');
    const native=$('#'+prefix+'native'), toggle=$('.bc-reveal'), status=$('.bc-message');
    const slider=$('.bc-seek'), scope=createTimeline($('canvas'),slider);
    const picture=$('.bc-picture'), bg=$('.bc-ambient');
    const volume=$('.bc-volume input'), mute=$('.bc-volume button');
    const now=$('.bc-clock span'), end=$('.bc-clock span:last-child');
    const title=$('.bc-title'), artist=$('.bc-artist'), index=$('.bc-index');
    native.className='bc-native';
    let featured=cfg.featured || {};
    const folded=new Map();
    const api={
      root, play:()=>transport(), pause:()=>{if(widget)widget.pause();},
      next:()=>next.click(),
      get snapshot(){
        return {title:title.textContent, artist:artist.textContent, cover:picture.src,
          playing,ready,position,duration,multi:sounds.length>1,
          energy:scope.energy(),volume:Number(volume.value),current,source:source.href};
      },
      present(nextCfg,nextPage){
        if(page!==nextPage){
          folded.set(page,queueOpen);
          page=nextPage;
          cfg=nextCfg;
          featured=cfg.featured||{};
          queueOpen=folded.get(page)??(cfg.tracklist==='open'||(cfg.tracklist!=='closed'&&page==='soundcloud'));
          if(sounds.length) {renderTrack();makeList();}
          else {
            title.textContent=clean(featured.title)||'Breaking Cycles Records';
            artist.textContent=clean(featured.artist)||(root.classList.contains('is-waiting')?'Connecting to SoundCloud…':'SoundCloud');
            cover(asset(featured.cover));
          }
        }
        requestAnimationFrame(scope.resize);
      }
    };
    let widget, frame, session=0, revision=0, tick=0;
    let sounds=[], current=-1, position=0, duration=0, ready=false, playing=false, dragging=false;
    let queueOpen=cfg.tracklist==='open' || (cfg.tracklist!=='closed' && page==='soundcloud');
    let art='', timer, waitForStart, messageTimeout, refreshTimeout, levelBeforeMute=100;
    function message(text,transient=false) {
      clearTimeout(messageTimeout);
      status.textContent=text;
      status.hidden=!text;
      if(transient)messageTimeout=setTimeout(()=>message(''),2600);
    }
    function reveal(open) {
      if(open)extras(true);
      native.hidden=!open;
      toggle.setAttribute('aria-expanded',String(open));
    }
    toggle.addEventListener('click',()=>reveal(native.hidden));
    const coverSrc=(url,large=false)=>{
      // The full cover is requested only for the active track.
      if (large && /^https:\/\/[^/]+\.sndcdn\.com\//.test(url))
        return url.replace(/-large(?=\.(?:jpg|png|webp)(?:\?|$))/i,'-t500x500');
      return url;
    };
    function cover(url) {
      const src=url||badge;
      if (art===src) return;
      art=src;
      const big=coverSrc(src,true);
      const apply=s=>{
        picture.classList.toggle('bc-brand',s===badge);
        picture.src=s;
        bg.hidden=s===badge;
        if (!bg.hidden) bg.src=s;
      };
      picture.onerror=()=>{
        if (art!==src) return;
        if (picture.getAttribute('src')===badge) {picture.onerror=null;return;}
        apply(picture.getAttribute('src')===big && big!==src ? src : badge);
      };
      apply(big);
    }
    function info(track,i) {
      const obj=track || {};
      const user=obj.user || {};
      const custom=i===0 ? featured : {};
      const full=clean(obj.title);
      const parts=full.match(/^(.{1,70}?)\s+[-–—]\s+(.+)$/u);
      const name=clean(custom.title) || parts?.[2] || full || 'Track '+pad(i+1);
      const credit=clean(obj.publisher_metadata?.artist);
      const by=clean(custom.artist) || (page==='home' ? credit.replace(/^Breaking Cycles(?: Records)?\s*,\s*/i,'') : credit) || parts?.[1] || clean(user.username);
      const url=soundLink(obj.permalink_url)?.href || source.href;
      return {name,by,url,owner:clean(user.username),profile:soundLink(user.permalink_url)?.href,
        cover:asset(custom.cover)||asset(obj.artwork_url)||asset(user.avatar_url),
        wave:asset(obj.waveform_url),ms:Number(obj.duration)||0};
    }
    function showQueue() {
      const multi=sounds.length>1;
      queue.hidden=!multi;
      direct.hidden=multi;
      tracks.hidden=!(multi && queueOpen);
      queue.setAttribute('aria-expanded',String(!tracks.hidden));
      queue.title=tracks.hidden?'Show tracklist':'Hide tracklist';
    }
    function activeRow() {
      for (const row of rows.children) {
        const chosen=Number(row.dataset.track)===current;
        row.querySelector('button').setAttribute('aria-current',chosen?'true':'false');
        const icon=row.querySelector('.bc-small-play');
        const state=chosen&&playing?'pause':'play';
        if(icon.dataset.state!==state){
          icon.dataset.state=state;
          icon.innerHTML=state==='pause'?pause:play;
        }
      }
    }
    function makeList() {
      showQueue();
      const frag=document.createDocumentFragment();
      if(sounds.length>1) {
        $('.bc-list-head span').textContent=pad(sounds.length)+' tracks';
        sounds.forEach((track,i)=>{
          const item=info(track,i);
          const li=document.createElement('li');
          li.dataset.track=i;
          li.innerHTML='<button type="button"><span class="bc-no"></span><img alt="" loading="lazy"><span class="bc-song"><strong></strong><span></span></span><span class="bc-length"></span><span class="bc-small-play" aria-hidden="true"></span></button>';
          li.querySelector('.bc-no').textContent=pad(i+1);
          const thumb=li.querySelector('img');
          thumb.onerror=()=>{thumb.onerror=null;thumb.src=badge;};
          thumb.src=item.cover||badge;
          li.querySelector('strong').textContent=item.name;
          li.querySelector('.bc-song span').textContent=item.by;
          li.querySelector('.bc-length').textContent=item.ms>0 ? time(item.ms) : '';
          frag.append(li);
        });
      }
      rows.replaceChildren(frag);
      activeRow();
    }
    function progress(value,newDuration) {
      if (Number.isFinite(newDuration)&&newDuration>=0) duration=newDuration;
      position=Math.min(duration,Math.max(0,Number(value)||0));
      if(now.textContent!==time(position))now.textContent=time(position);
      end.textContent=duration?time(duration):'–:––';
      slider.disabled=!ready || !duration;
      scope.draw(position,duration);
      onUpdate(api,'progress');
    }
    function controlState() {
      root.classList.toggle('is-playing',playing);
      const mode=!ready?'retry':playing?'pause':'play';
      const label=!ready?'Retry connection':playing?'Pause':'Play';
      if (mode!==button.dataset.mode){
        button.dataset.mode=mode;
        button.innerHTML=!ready?retry:playing?pause:play;
        button.setAttribute('aria-label',label);
        button.title=label;
      }
      button.disabled=false;
      prev.disabled=next.disabled=!ready;
      mute.disabled=volume.disabled=!ready;
      activeRow();
      onUpdate(api,'state');
    }
    function renderTrack() {
      const item=info(sounds[current],current);
      index.textContent=sounds.length>1 ? 'Track '+pad(current+1)+' / '+pad(sounds.length) : 'BCR Radio';
      title.textContent=item.name;
      artist.textContent=item.by;
      artist.hidden=!item.by;
      owner.hidden=!item.owner;
      owner.textContent=item.owner;
      owner.href=item.profile||item.url;
      miniLogo.href=sourceLink.href=direct.href=item.url;
      cover(item.cover);
      scope.setWave(item.wave);
      root.classList.toggle('bc-single',sounds.length===1);
      const multi=sounds.length>1;
      prev.title=multi?'Previous track':'Back 10 seconds';
      next.title=multi?'Next track':'Forward 10 seconds';
      prev.setAttribute('aria-label',prev.title);
      next.setAttribute('aria-label',next.title);
      prev.innerHTML=multi?skip:'<span>−10s</span>';
      next.innerHTML=multi?skip:'<span>+10s</span>';
      progress(position,item.ms||duration);
      showQueue();
      activeRow();
      onUpdate(api,'track');
    }
    function select(i) {
      if (i===current || i<0 || i>=sounds.length) return;
      current=i;
      revision++;
      dragging=false;
      position=duration=0;
      renderTrack();
    }
    function sync() {
      // All getters are async. Never apply a reply from a previous track or frame.
      if(!widget || !ready)return;
      const id=session, rev=revision, seq=++tick;
      widget.getCurrentSoundIndex(i=>{
        if (id!==session || rev!==revision || seq!==tick || !ready) return;
        if (Number.isInteger(i) && sounds[i]) select(i);
        const token=revision;
        const valid=()=>id===session && token===revision && seq===tick && ready;
        widget.getCurrentSound(obj=>{
          if(!valid() || !obj || !sounds[current])return;
          const old=sounds[current];
          if (obj.id && old.id && obj.id!==old.id) return;
          const was=JSON.stringify(info(old,current));
          sounds[current]={...old,...obj};
          if (was!==JSON.stringify(info(sounds[current],current))) {renderTrack();makeList();}
        });
        widget.getDuration(ms=>{if(valid() && ms>0 && ms!==duration)progress(position,ms);});
        widget.getPosition(t=>{if(valid() && !dragging && Number.isFinite(t))progress(t);});
      });
    }
    function fail(reason) {
      clearTimeout(timer);
      clearTimeout(waitForStart);
      clearTimeout(refreshTimeout);
      playing=ready=false;
      root.classList.remove('is-waiting');
      button.removeAttribute('aria-busy');
      slider.disabled=true;
      controlState();
      message(reason);
      if (frame)reveal(true);
    }
    function startWatch() {
      clearTimeout(waitForStart);
      button.setAttribute('aria-busy','true');
      waitForStart=setTimeout(()=>{
        button.removeAttribute('aria-busy');
        if (!playing) {
          reveal(true);
          message('Tap Play in the original player below, or open the track on SoundCloud.');
        }
      },4500);
    }
    function transport() {
      if(!ready){ connect();return; }
      if (playing){widget.pause();return;}
      message('');
      startWatch();
      if (duration>0 && position>=duration-30)widget.seekTo(0);
      widget.play();
    }
    function choose(i) {
      if(!ready){reveal(true);return;}
      if(i===current){transport();return;}
      const count=sounds.length;
      const target=(i+count)%count;
      if (!sounds[target]) return;
      select(target);
      playing=false;
      controlState();
      message('');
      startWatch();
      widget.skip(target);
      widget.play();
      clearTimeout(refreshTimeout);
      refreshTimeout=setTimeout(sync,650);
    }
    function seek(t) {
      if(!ready || !duration)return;
      progress(t);
      widget.seekTo(Math.round(position));
    }
    button.addEventListener('click',transport);
    prev.addEventListener('click',()=>sounds.length>1?choose(current-1):seek(position-10000));
    next.addEventListener('click',()=>sounds.length>1?choose(current+1):seek(position+10000));
    queue.addEventListener('click',()=>{
      queueOpen=!queueOpen;
      showQueue();
    });
    rows.addEventListener('click',e=>{
      const el=e.target.closest('li[data-track]');
      if(el)choose(Number(el.dataset.track));
    });
    slider.oninput=()=>{
      dragging=true;
      progress(+slider.value*duration/1000);
    };
    slider.onchange=()=>{dragging=false;seek(+slider.value*duration/1000);};
    slider.onpointercancel=slider.onblur=()=>{if(dragging){dragging=false;sync();}};
    slider.onkeydown=e=>{
      const jump={ArrowLeft:-5,ArrowRight:5,ArrowUp:5,ArrowDown:-5}[e.key];
      if (jump) {e.preventDefault();seek(position+1000*jump);}
    };
    function setVolume(n) {
      if(!ready)return;
      volume.value=n;
      if(n>0)levelBeforeMute=n;
      mute.innerHTML=n===0?muted:sound;
      mute.title=n===0?'Unmute':'Mute';
      mute.setAttribute('aria-label',mute.title);
      widget.setVolume(n);
      onUpdate(api,'progress');
    }
    volume.oninput=()=>setVolume(+volume.value);
    mute.onclick=()=>setVolume(+volume.value>0 ? 0 : levelBeforeMute);
    $('.bc-share').onclick=async()=>{
      const url=sourceLink.href;
      try {
        if (navigator.share) await navigator.share({title:title.textContent,url});
        else {await navigator.clipboard.writeText(url);message('Track link copied.',true);}
      }catch(error){
        if (error.name!=='AbortError') {
          message('Copy this track link');
          const input=document.createElement('input');
          input.type='text';input.value=url;input.readOnly=true;
          input.setAttribute('aria-label','Track link');status.append(input);input.select();
        }
      }
    };
    function connect() {
      const id=++session;
      clearTimeout(timer);clearTimeout(waitForStart);clearTimeout(refreshTimeout);
      const live=()=>id===session;
      if(widget) {
        for (const event of Object.values(window.SC.Widget.Events)) {
          try {widget.unbind(event);} catch { /* A blocked frame may already be gone. */ }
        }
      }
      widget=null;
      ready=playing=dragging=false;
      sounds=[];current=-1;
      makeList();
      message('');
      owner.hidden=true;
      miniLogo.href=sourceLink.href=direct.href=source.href;
      index.textContent='BCR Radio';
      title.textContent=clean(featured.title)||'Breaking Cycles Records';
      artist.hidden=false;
      artist.textContent=clean(featured.artist)||'Connecting to SoundCloud…';
      cover(asset(featured.cover));
      scope.setWave('');
      progress(0,0);
      controlState();
      button.innerHTML=play;
      button.dataset.mode='loading';
      button.setAttribute('aria-label','Loading SoundCloud');
      button.title='Loading SoundCloud';
      button.disabled=true;
      root.classList.add('is-waiting');
      reveal(false);
      const widgetURL=new URL('https://w.soundcloud.com/player/');
      const accent=/^#[a-f\d]{6}$/i.test(cfg.accent) ? cfg.accent : '#53f5d4';
      widgetURL.search=new URLSearchParams({
        url:source.href,color:accent,auto_play:'false',show_user:'true',
        show_comments:'false',hide_related:'true',show_reposts:'false',
        show_teaser:'false',visual:'false',single_active:'true'
      });
      frame=document.createElement('iframe');
      frame.title='SoundCloud player';
      frame.allow='autoplay';
      frame.referrerPolicy='strict-origin-when-cross-origin';
      frame.loading='eager';
      frame.src=widgetURL.href;
      native.replaceChildren(frame);
      const unavailable=()=>{
        if(!live())return;
        if(!sounds.length)artist.textContent=clean(featured.artist)||'SoundCloud';
        fail('Could not connect. Retry or open the original track on SoundCloud.');
      };
      timer=setTimeout(unavailable,14500);
      function attach() {
        if(!live())return;
        const Widget=window.SC?.Widget;
        if(!Widget){unavailable();return;}
        try {
          widget=Widget(frame);
          const bind=(event,fn)=>{
            const code=Widget.Events[event];
            if(code)widget.bind(code,value=>{if(live())fn(value);});
          };
          function accept(items) {
            if(!live() || ready) return;
            if(!Array.isArray(items)||!items.length||!items.some(item=>item?.title)) {
              unavailable();return;
            }
            clearTimeout(timer);
            sounds=items.map(obj=>obj||{});
            ready=true;
            message('');
            root.classList.remove('is-waiting');
            select(Math.max(0,sounds.findIndex(t=>t.title)));
            makeList();
            controlState();
            sync();
            if(+volume.value!==100)setVolume(+volume.value);
          }
          bind('READY',()=>{
            widget.getSounds(items=>{
              if(!live())return;
              if(items?.length) accept(items);
              else widget.getCurrentSound(sound=>accept(sound?[sound]:[]));
            });
          });
          bind('PLAY',()=>{
            clearTimeout(waitForStart);
            button.removeAttribute('aria-busy');
            if(!ready && !sounds.length)widget.getSounds(accept);
            if(sounds.length)ready=true;
            playing=true;
            message('');
            controlState();
            sync();
          });
          bind('PAUSE',()=>{
            playing=false;
            controlState();
          });
          const onPosition=e=>{
            if(ready && !dragging && Number.isFinite(e?.currentPosition))
              progress(e.currentPosition);
          };
          bind('PLAY_PROGRESS',onPosition);
          bind('SEEK',onPosition);
          bind('FINISH',()=>{
            // The widget advances sets itself. Manually calling next() here skips a track.
            playing=false;
            progress(duration);
            controlState();
            clearTimeout(refreshTimeout);
            refreshTimeout=setTimeout(sync,450);
          });
          bind('ERROR',()=>{
            if(!ready) {unavailable();return;}
            clearTimeout(waitForStart);
            button.removeAttribute('aria-busy');
            playing=false;
            controlState();
            reveal(true);
            message('This track may be restricted. Try another track or open SoundCloud.');
          });
        }catch { unavailable(); }
      }
      if(window.SC?.Widget) attach();
      else {
        if(!sdkReady)sdkReady=new Promise((resolve,reject)=>{
          const sdk=document.createElement('script');
          sdk.src='https://w.soundcloud.com/player/api.js';
          sdk.onload=resolve;
          sdk.onerror=()=>{sdkReady=null;reject(new Error('Widget API'));};
          document.head.append(sdk);
        });
        sdkReady.then(attach,unavailable);
      }
    }
    window.addEventListener('pagehide',()=>{if(widget && playing)widget.pause();});
    connect();
    return api;
  }
  let sdkReady;
  window.BCRRadio={mount,sourceFor:cfg=>soundLink(cfg.soundcloud_url||defaultURL)?.href};
})();
