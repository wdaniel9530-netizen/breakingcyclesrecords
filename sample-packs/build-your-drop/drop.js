'use strict';
(async function initSampler(){
  const $=s=>document.querySelector(s);
  const preview=document.body.dataset.preview==='true';
  const bridge=window.parent!==window && window.name==='bcr-sampler';
  const tell=message=>{if(bridge)window.parent.postMessage(message,location.origin);};
  const catalog='/sample-packs/';
  const message=$('#feedback');
  function notify(text=''){
    message.textContent=text;
    message.classList.toggle('error',Boolean(text));
  }
  if(bridge) document.addEventListener('click',e=>{
    const a=e.target.closest('a[href]');
    if(!a||a.target||e.button||e.ctrlKey||e.metaKey||e.shiftKey||e.altKey)return;
    const url=new URL(a.href);
    if(url.origin!==location.origin||url.pathname!==catalog)return;
    e.preventDefault();
    tell({type:'pack',hash:url.hash});
  });
  let config;
  try{
    const items=preview ? [{title:'Brostep Pack'}] : await (async()=>{
      const res=await fetch('/content/samplepacks.json',{cache:'no-cache'});
      if(!res.ok)throw Error('catalog');
      return (await res.json()).items;
    })();
    const list=window.BCRDropCatalog.catalog(items);
    const requested=new URLSearchParams(location.search).get('pack');
    config=preview || !requested ? list.find(o=>o.enabled) : list.find(o=>o.enabled && o.id===requested);
    if(!config) throw Error('unavailable');
  }catch{
    notify('This sampler is unavailable. ');
    const a=document.createElement('a');a.href=catalog;a.textContent='See sample packs';message.append(a);
    $('.deck').hidden=$('.after').hidden=$('#help').hidden=true;
    return;
  }
  const {duration,title,bpm,key,tracks,purchase,demo,appearance}=config;
  function setArtwork(visual) {
    $('#heading').style.color=visual.titleColor;
    $('#heading span').style.color=visual.dropColor;
    const img=$('.art img');
    function showSpeaker(){
      img.onerror=null;
      img.removeAttribute('style');
      img.src='./speaker.webp';
    }
    if(!visual.image) return showSpeaker();
    // Keep the original crop and brightness if the custom artwork is removed or unavailable.
    img.onerror=showSpeaker;
    img.style.objectFit=visual.fit;
    img.style.objectPosition=img.style.transformOrigin=visual.x+'% '+visual.y+'%';
    img.style.transform='scale('+(visual.zoom/100)+')';
    img.style.opacity=.97*(1-visual.darkness/100);
    img.src=visual.image;
  }
  setArtwork(appearance);
  document.title=title+' · Build Your Drop | Breaking Cycles Records';
  $('#pack-title').textContent=title;
  $('#pack-title').title=title;
  $('#demo-tag').hidden=!demo;
  $('#tempo').textContent=bpm+' BPM';
  $('#key').textContent=key;
  $('#key').parentElement.hidden=!key;
  const identity=$('.identity');
  if(preview) {identity.removeAttribute('href');identity.removeAttribute('aria-label');}
  else identity.href=catalog+'#pack-'+config.id;
  const buy=$('#buy'), details=$('#about-pack');
  if(purchase){
    buy.hidden=false;buy.href=purchase;
    buy.textContent=config.buyLabel||'Get this pack';
    buy.onclick=()=>{if(playing||starting)pause()};
  }else if(preview){
    $('#demo-buy').hidden=false;
    $('#demo-buy').onclick=()=>{if(playing||starting)pause();details.showModal()};
    $('#about-pack button').onclick=()=>details.close();
  }
  const channelList=$('#channels'),timeline=$('#seek'),play=$('#playback');
  const time=$('#now'),loop=$('#loop'),mute=$('#mute'),masterInput=$('#level'),guide=$('#guide');
  const matrix=$('.matrix'),numbers=[...document.querySelectorAll('.numbers i')];
  function timestamp(t){
    const ticks=Math.floor(10*t+.000001);
    return '00:'+String(Math.floor(ticks/10)).padStart(2,'0')+'.'+ticks%10;
  }
  $('.end').textContent=timestamp(duration);
  timeline.max=duration;
  const icon=id=>'<svg aria-hidden="true"><use href="#'+id+'"/></svg>';
  let ctx,decoder,master,playing=false,starting=false,held=0,epoch=0,frame=0;
  let loopOn=true,solo=-1,run=0,stopper=null,masterMemory=90;
  const rows=tracks.map((track,i)=>{
    const {id,name,hue,level,sounds}=track;
    const el=document.createElement('div');
    el.className='channel';
    el.style.setProperty('--hue',hue);
    // Only fixed labels and icon ids enter this template. All CMS content is plain text.
    el.innerHTML=
      '<button class="channel-name" aria-label="'+name+'" aria-keyshortcuts="'+(i+1)+'"><span class="instrument">'+icon(id)+'</span>'+name+'</button>'+
      '<label class="sound-menu"><select aria-label="'+name+' sound"></select></label>'+
      '<button class="solo" aria-label="Solo '+name+'" title="Solo '+name+'">S</button>'+
      '<div class="wave" aria-hidden="true"><canvas></canvas><input type="range" class="mini-seek" min="0" max="'+duration+'" step=".01" tabindex="-1"></div>'+
      '<div class="gain"><input type="range" class="fader" min="0" max="100" aria-label="'+name+' volume"><output aria-hidden="true"></output></div>'+
      '<button class="toggle" role="switch" aria-label="'+name+' layer"></button>';
    const pick=el.querySelector('select'),toggle=el.querySelector('.toggle'),label=el.querySelector('.channel-name');
    const isolate=el.querySelector('.solo'),fader=el.querySelector('.fader'),readout=el.querySelector('output');
    const canvas=el.querySelector('canvas'),scrub=el.querySelector('.mini-seek');
    const empty=!sounds.length;
    if(empty){
      pick.add(new Option('No sound',''));
      el.classList.add('empty');
      for(const b of [label,isolate,fader,toggle,pick])b.disabled=true;
    }
    sounds.forEach((s,k)=>pick.add(new Option(s.name,String(k))));
    channelList.append(el);
    const row={...track,i,el,pick,toggle,label,isolate,fader,readout,canvas,scrub,empty,
      index:0,revision:0,active:!empty,clip:null,voice:null,waiting:null,failed:false,volume:level,
      peaks:shapes[sounds[0]?.key]||null};
    label.onclick=toggle.onclick=()=>{
      if(solo!==-1){
        for(const r of rows)r.active=r.i===solo;
        solo=-1;
      }
      row.active=!row.active;
      if(row.active && row.failed)choose([[row,row.index]]);
      updateMix();
    };
    isolate.onclick=()=>{
      solo=solo===i ? -1 : i;
      updateMix();
    };
    pick.onchange=()=>choose([[row,Number(pick.value)]]);
    fader.oninput=()=>setLevel(row,Number(fader.value));
    return row;
  });
  const usable=rows.filter(r=>!r.empty);
  channelList.setAttribute('aria-busy','false');
  const on=row=>!row.empty && (solo<0 ? row.active : row.i===solo);
  function setLevel(row,value){
    row.volume=value;
    row.fader.value=String(value);
    row.fader.setAttribute('aria-valuetext',value+' percent');
    row.fader.style.setProperty('--vol',value+'%');
    row.readout.textContent=row.empty?'—':value+'%';
    applyLevel(row);
  }
  function applyLevel(row){
    if (!row.voice) return;
    const gain=row.voice.level.gain;
    gain.setTargetAtTime(on(row)?row.volume/100:0,ctx.currentTime,.007);
  }
  function updateMix(){
    let count=0;
    for (const row of rows){
      const active=on(row);if(active)count++;
      row.label.setAttribute('aria-pressed',String(active));
      row.toggle.setAttribute('aria-checked',String(active));
      row.isolate.setAttribute('aria-pressed',String(solo===row.i));
      row.el.classList.toggle('off',!active);
      applyLevel(row);
      draw(row);
    }
    $('#total').textContent=count+'/'+usable.length;
  }
  function draw(row){
    const {canvas,peaks}=row, pen=canvas.getContext('2d');
    const w=canvas.clientWidth,h=canvas.clientHeight;
    if(!w||!h||!pen)return;
    const scale=Math.min(devicePixelRatio||1,3);
    canvas.width=Math.round(w*scale);canvas.height=Math.round(h*scale);
    if(!peaks)return;
    const n=Math.min(peaks.length,Math.max(1,Math.floor(w/(w<300?2.5:3.1))));
    const pitch=canvas.width/n;
    pen.fillStyle=on(row)?row.hue:'#50575a';
    for(let i=0;i<n;i++){
      const a=Math.floor(i*peaks.length/n),b=Math.floor((i+1)*peaks.length/n);
      let max=0,sum=0;
      for(let j=a;j<b;j++){max=Math.max(max,peaks[j]);sum+=peaks[j]}
      const amp=(.62*max+.38*sum/(b-a))/255;
      const size=Math.max(Math.ceil(scale),Math.round(canvas.height*amp*.875));
      pen.fillRect(Math.round(pitch*i),Math.round((canvas.height-size)/2),Math.max(1,Math.round(pitch*.63)),size);
    }
  }
  const redraw=()=>rows.forEach(draw);
  if('ResizeObserver' in window)new ResizeObserver(redraw).observe(channelList);
  else window.addEventListener('resize',redraw);
  function envelope(buffer,repetitions){
    const count=768/repetitions,step=buffer.length/count;
    const a=buffer.getChannelData(0), b=buffer.getChannelData(buffer.numberOfChannels-1);
    const peaks=[];let top=.00001;
    for(let i=0;i<count;i++){
      const end=Math.floor((i+1)*step);let max=0,sum=0;
      for(let j=Math.floor(i*step);j<end;j+=2){
        max=Math.max(max,Math.abs(a[j]),Math.abs(b[j]));
        sum+=a[j]*a[j]+b[j]*b[j];
      }
      const v=max*.4+Math.sqrt(sum/step);
      top=Math.max(v,top);peaks.push(v);
    }
    return Array.from({length:768},(_,i)=>Math.round(255*(peaks[i%count]/top)**.86));
  }

  // Decode only the current selection, keeping a small LRU cache for fast switches.
  const cache=new Map(),pending=new Map();
  async function decode(sound){
    const ac=new AbortController(),timeout=setTimeout(()=>ac.abort(),25000);
    let bytes;
    try{
      const res=await fetch(sound.url,{signal:ac.signal});
      if(!res.ok)throw Error('unavailable');
      if(Number(res.headers.get('content-length'))>25000000)throw Error('size');
      bytes=await res.arrayBuffer();
      if(!bytes.byteLength||bytes.byteLength>25000000)throw Error('size');
    }finally{clearTimeout(timeout)}
    const Offline=window.OfflineAudioContext||window.webkitOfflineAudioContext;
    if(!decoder)decoder=Offline ? new Offline(2,1,48000) : ctx;
    if(!decoder)throw Error('decoder');
    const original=await decoder.decodeAudioData(bytes);
    const rate=original.sampleRate;
    const pattern=sound.pattern;
    const hit=pattern==='once'||/^hit(1|2|4|8|16)$/.test(pattern);
    const cycle=hit ? (pattern==='once'?32:Number(pattern.slice(3))) :
      /^loop(1|2|4|8)$/.test(pattern) ? 4*Number(pattern.slice(4)) : 32;
    const repeats=32/cycle,period=duration/repeats;
    const frames=Math.round(period*rate);
    // Respect actual pitch. Crop excess tails or leave silence for a one-shot.
    const pad=sound.key && original.length>frames+2 ?
      Math.min(original.length-frames,Math.round(1105*rate/48000)) : 0;
    const size=Math.min(original.length-pad,frames);
    const buf=decoder.createBuffer(Math.min(2,original.numberOfChannels),frames,rate);
    let peak=0;
    for(let ch=0;ch<buf.numberOfChannels;ch++){
      const x=buf.getChannelData(ch);
      x.set(original.getChannelData(ch).subarray(pad,pad+size));
      const fade=Math.min(Math.floor(size/3),Math.round(rate*.0035));
      for(let j=0;j<fade;j++)x[size-j-1]*=j/fade;
      for(let j=0;j<size;j++)peak=Math.max(peak,Math.abs(x[j]));
    }
    if(peak<.000001)throw Error('silence');
    // A loud uploaded preview cannot overpower the rest of the mix.
    return {buf,period,trim:sound.key?1:Math.min(1,.54/peak),
            peaks:shapes[sound.key]||envelope(buf,repeats)};
  }
  async function readSound(sound){
    const k=JSON.stringify([sound.url,sound.pattern]);
    if(cache.has(k)){
      const entry=cache.get(k);cache.delete(k);cache.set(k,entry);return entry;
    }
    if(!pending.has(k))pending.set(k,decode(sound).then(entry=>{
      cache.set(k,entry);
      while(cache.size>9)cache.delete(cache.keys().next().value);
      return entry;
    }).finally(()=>pending.delete(k)));
    return pending.get(k);
  }
  function showErrors(){
    const errors=usable.filter(r=>r.failed).map(r=>r.name);
    notify(errors.length ? 'Could not load '+errors.join(', ')+'. Choose another sound or retry playback.' : '');
  }
  // Commit a group of changes on a single clock tick. Stale requests cannot replace newer choices.
  function choose(changes,rewind=false){
    const tasks=changes.map(([row,index])=>{
      const sound=row.sounds[index];
      const revision=++row.revision;
      row.pick.value=String(index);row.pick.title=sound.name;
      row.el.classList.add('pending');
      row.pick.setAttribute('aria-busy','true');
      row.failed=false;
      return readSound(sound).then(clip=>({row,index,revision,clip})).catch(()=>({row,index,revision,clip:null}));
    });
    const batch=Promise.all(tasks).then(results=>{
      const ready=[];
      for(const {row,index,revision,clip} of results){
        if(row.revision!==revision)continue;
        row.el.classList.remove('pending');row.pick.setAttribute('aria-busy','false');
        row.failed=!clip;row.el.classList.toggle('failed',row.failed);
        row.waiting=null;
        if(clip){
          row.index=index;row.clip=clip;row.peaks=clip.peaks;
          ready.push(row);draw(row);
        }else{
          row.pick.value=String(row.index);row.pick.title=row.sounds[row.index].name;
          if(!row.clip){row.peaks=null;draw(row)}
        }
      }
      if(playing && ready.length){
        if(rewind) startAt(0);
        else{
          const at=ctx.currentTime+.022;
          if(loopOn||at<epoch+duration)for(const r of ready)swap(r,at,phase(at));
        }
      }
      if(ready.length || results.some(t=>t.row.revision===t.revision))showErrors();
    });
    for(const [row] of changes)row.waiting=batch;
    return batch;
  }
  function setMaster(v){
    if(v>0)masterMemory=v;
    masterInput.value=String(v);
    masterInput.style.setProperty('--v',v+'%');
    mute.title=(v?'Mute':'Unmute')+' master volume';
    mute.setAttribute('aria-label',mute.title);
    mute.querySelector('use').setAttribute('href',v?'#volume':'#quiet');
    if(master)master.gain.setTargetAtTime(v*.0082,ctx.currentTime,.006);
  }
  masterInput.oninput=()=>setMaster(Number(masterInput.value));
  mute.onclick=()=>setMaster(Number(masterInput.value)?0:masterMemory);
  async function unlock(){
    if(!ctx || ctx.state==='closed'){
      const AC=window.AudioContext||window.webkitAudioContext;
      ctx=new AC();
      master=ctx.createGain();master.gain.value=Number(masterInput.value)*.0082;
      const limit=ctx.createDynamicsCompressor();
      limit.threshold.value=-2;limit.knee.value=2;limit.ratio.value=16;
      limit.attack.value=.002;limit.release.value=.09;
      master.connect(limit).connect(ctx.destination);
      ctx.onstatechange=()=>{
        if(playing && ['suspended','interrupted'].includes(ctx.state))pause();
      };
    }
    await ctx.resume();
  }
  function phase(at){
    const elapsed=Math.max(0,at-epoch);
    return loopOn ? elapsed%duration : Math.min(elapsed,duration);
  }
  function clock(){return playing?phase(ctx.currentTime):held}
  function stopVoice(row,at){
    const v=row.voice;
    if(!v)return;
    row.voice=null;
    v.fade.gain.cancelScheduledValues(at);
    v.fade.gain.setValueAtTime(v.fade.gain.value,at);
    v.fade.gain.linearRampToValueAtTime(0,at+.017);
    try{v.src.stop(at+.021)}catch{}
  }
  function swap(row,when,t){
    stopVoice(row,when);
    if(!row.clip)return;
    const {buf,period,trim}=row.clip;
    const src=ctx.createBufferSource(),level=ctx.createGain(),fade=ctx.createGain();
    src.buffer=buf;src.loop=true;
    // Correct sub-sample rounding so every bar lands on the shared downbeat.
    src.playbackRate.value=buf.duration/period;
    level.gain.value=on(row)?row.volume/100:0;
    fade.gain.setValueAtTime(0,when);fade.gain.linearRampToValueAtTime(trim,when+.014);
    src.connect(fade).connect(level).connect(master);
    src.onended=()=>{src.disconnect();fade.disconnect();level.disconnect()};
    src.start(when,((t%period)/period)*buf.duration);
    row.voice={src,level,fade};
    if(!loopOn)src.stop(epoch+duration);
  }
  function stopAll(){
    if(!ctx)return;
    if(stopper){
      stopper.onended=null;
      try{stopper.stop()}catch{}
      stopper.disconnect();stopper=null;
    }
    for (const r of usable)stopVoice(r,ctx.currentTime);
  }
  function startAt(t){
    stopAll();
    const at=ctx.currentTime+.018,offset=t>=duration-.001?0:t;
    epoch=at-offset;playing=true;
    for(const r of usable)swap(r,at,offset);
    if(!loopOn){
      // A silent one-frame source marks the end even if all channels are muted or replaced.
      const done=ctx.createBufferSource();
      done.buffer=ctx.createBuffer(1,1,ctx.sampleRate);
      done.connect(master);
      done.onended=()=>{if(stopper===done){stopAll();playing=false;held=0;transport()}};
      stopper=done;done.start(epoch+duration);
    }
    paint();
  }
  function holdRepeat(value){
    const t=clock();
    loopOn=value;loop.setAttribute('aria-pressed',String(value));
    if(playing)startAt(t);
  }
  loop.onclick=()=>holdRepeat(!loopOn);
  function paint(){
    const t=clock(),stamp=timestamp(t);
    if(time.textContent!==stamp){
      time.textContent=stamp;
      timeline.setAttribute('aria-valuetext',t.toFixed(1)+' of '+duration.toFixed(1)+' seconds');
    }
    matrix.style.setProperty('--where',100*t/duration+'%');
    timeline.value=String(t);
    const bar=Math.min(7,Math.floor(t*8/duration));
    if(matrix.dataset.bar!==String(bar)){
      matrix.dataset.bar=String(bar);
      numbers.forEach((n,i)=>n.classList.toggle('here',i===bar));
    }
  }
  function tick(){if(playing){paint();frame=requestAnimationFrame(tick)}}
  function transport(){
    play.classList.toggle('loading',starting);
    play.setAttribute('aria-busy',String(starting));
    play.querySelector('use').setAttribute('href',playing||starting?'#pause':'#play');
    play.querySelector('span').textContent=starting?'Cancel':playing?'Pause':'Play';
    document.body.classList.toggle('live',playing);
    cancelAnimationFrame(frame);
    if(playing)tick();else paint();
  }
  function pause(){
    ++run;held=clock();playing=starting=false;stopAll();transport();
  }
  async function playOrPause(){
    if(playing||starting){pause();return}
    const token=++run;
    starting=true;transport();
    tell({type:'mix-play'});
    try{
      await unlock();
      if(run!==token)return;
      const missing=usable.filter(r=>!r.waiting && !r.clip);
      if(missing.length)choose(missing.map(r=>[r,r.index]));
      while(usable.some(r=>r.waiting)){
        await Promise.all(usable.map(r=>r.waiting));
        if(run!==token)return;
      }
      starting=false;
      if(usable.some(r=>r.clip)){
        showErrors();
        startAt(held);
      }else notify('The sounds could not be loaded. Check the audio files or your connection, then tap Play.');
    }catch{
      if(run!==token)return;
      starting=playing=false;stopAll();
      notify('Audio could not start. Try tapping Play in your browser.');
    }
    transport();
  }
  play.onclick=playOrPause;
  function jump(t){
    held=Math.min(Math.max(t,0),duration);
    if(playing)startAt(held);else paint();
  }
  $('#back').onclick=()=>jump(0);
  function scrubControl(el){
    let dragging=null,request=0;
    function point(e){
      const rect=el.getBoundingClientRect(),t=Math.min(duration-.01,(e.clientX-rect.left)*duration/rect.width);
      cancelAnimationFrame(request);
      request=requestAnimationFrame(()=>jump(t));
    }
    el.addEventListener('pointerdown',e=>{
      if(!e.isPrimary||e.button!==0)return;
      e.preventDefault();dragging=e.pointerId;el.setPointerCapture(e.pointerId);point(e);
    });
    el.addEventListener('pointermove',e=>{if(dragging===e.pointerId)point(e)});
    el.addEventListener('lostpointercapture',()=>{dragging=null});
    el.addEventListener('input',()=>{if(dragging===null)jump(Number(el.value))});
  }
  scrubControl(timeline);
  rows.forEach(r=>{scrubControl(r.scrub);setLevel(r,r.level)});
  $('#random').disabled=usable.length===1 && usable[0].sounds.length===1;
  $('#random').onclick=()=>{
    const changes=[];
    for(const row of usable){
      const count=row.sounds.length;
      if(count>1){
        const next=(Number(row.pick.value)+1+Math.floor(Math.random()*(count-1)))%count;
        changes.push([row,next]);
      }
    }
    const prior=usable.map(on);
    solo=-1;
    // Randomize the sound choices as well as which layers are playing.
    for(const r of usable)r.active=usable.length<=2||r.i<2||Math.random()>.35;
    if(!changes.length && usable.length>1 && usable.every((r,i)=>r.active===prior[i])){
      const r=usable[Math.floor(Math.random()*usable.length)];r.active=!r.active;
    }
    if(!usable.some(on))usable[0].active=true;
    updateMix();
    if(changes.length)choose(changes);
  };
  $('#reset-mix').onclick=()=>{
    solo=-1;loopOn=true;
    loop.setAttribute('aria-pressed','true');
    setMaster(90);
    for(const r of usable){r.active=true;setLevel(r,r.level)}
    updateMix();held=0;
    if(!playing)paint();
    choose(usable.map(r=>[r,0]),true);
  };
  $('#help').onclick=()=>guide.showModal();
  $('#close-guide').onclick=$('#got-it').onclick=()=>guide.close();
  for(const dialog of [guide,details])dialog.addEventListener('click',e=>{
    if(e.target!==dialog)return;
    const r=dialog.getBoundingClientRect();
    if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dialog.close();
  });
  let usingKeys=false;
  document.addEventListener('pointerdown',()=>{usingKeys=false},true);
  document.addEventListener('keydown',e=>{
    if(e.key==='Tab')usingKeys=true;
    if(e.repeat||e.ctrlKey||e.metaKey||e.altKey||guide.open||details.open||e.target.matches('select,#mix-url'))return;
    if(e.code==='Space' && !e.target.matches('#share-mix') && !(usingKeys && e.target.matches('button,input,a'))){
      e.preventDefault();playOrPause();
    }else if(/^[1-5]$/.test(e.key)){
      e.preventDefault();rows[Number(e.key)-1].toggle.click();
    }
  });
  window.addEventListener('pagehide',()=>{if(playing||starting)pause()});
  if(bridge)window.addEventListener('message',e=>{
    if(e.origin===location.origin&&e.source===window.parent&&e.data?.type==='mix-stop'&&(playing||starting))pause();
  });
  const share=$('#share-mix'),link=$('#mix-url'),status=$('#link-status'),heading=$('#mix-title');
  const params=new URLSearchParams(location.search);
  const preset=window.BCRMix.decode(config,params.get('mix'));
  if(!preview){
    $('.share-bar').hidden=false;
    if(preset){
      heading.textContent=params.get('weekly')==='1'?'Drop of the Week':'Shared mix';
      status.textContent='Loaded. Press Play or change any layer.';
    }else if(params.has('mix')){
      status.textContent='This mix has changed or expired. The original pack is ready.';
    }
  }
  if(preset){
    preset.rows.forEach((saved,i)=>{
      const row=rows[i];
      row.active=saved.active;
      row.index=saved.index;
      row.peaks=shapes[row.sounds[row.index]?.key]||null;
      setLevel(row,saved.volume);
    });
    solo=preset.solo;
    holdRepeat(preset.loop);
  }
  function refreshShare(){
    link.hidden=true;link.value='';
    status.textContent='Share these sounds and levels with a link.';
    heading.textContent='Your mix';
  }
  for(const name of ['input','change','click']){
    $('.deck').addEventListener(name,e=>{
      if(e.target.closest('.channel-name,.toggle,.solo,select,.fader,#level,#loop,#mute,#reset-mix,#random'))refreshShare();
    });
  }
  link.onclick=()=>link.select();
  share.onclick=async()=>{
    if(usable.some(row=>row.waiting||row.failed)){
      status.textContent='Wait for the sounds to load or choose a different sound before sharing.';
      return;
    }
    const url=window.BCRMix.encode(config,rows,Number(masterInput.value),loopOn,solo).href;
    const payload={title:title+' · Build Your Drop',url};
    link.hidden=true;
    try{
      if(navigator.share){
        await navigator.share(payload);
        status.textContent='Mix shared.';
      }else{
        await navigator.clipboard.writeText(url);
        status.textContent='Mix link copied.';
        link.value=url;link.hidden=false;
      }
    }catch(error){
      if(error.name==='AbortError')return;
      status.textContent='Copy the link below.';
      link.value=url;link.hidden=false;link.focus();link.select();
    }
  };
  setMaster(preset?preset.master:90);
  updateMix();
  transport();
  choose(usable.map(r=>[r,r.index]));
})();
