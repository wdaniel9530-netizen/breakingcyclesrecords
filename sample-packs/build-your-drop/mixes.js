/* A mix contains only identifiers and levels. Audio always comes from the published catalog. */
(() => {
  'use strict';
  const path='/sample-packs/build-your-drop/';
  const day=86400000;
  // Costa Rica is UTC−06:00 year-round. Reset on Monday at local midnight.
  const monday=now=>Math.floor((+now-6*3600000-4*day)/(7*day));
  function tag(value) {
    let n=2166136261;
    for(const c of value) n=Math.imul(n ^ c.codePointAt(0),16777619);
    return (n>>>0).toString(36);
  }
  function clip(sound) {
    if(!sound)return '_';
    const src=new URL(sound.url,location.origin+path);
    return tag((src.origin===location.origin ? src.pathname : src.href)+'|'+sound.pattern);
  }
  function address(pack) {
    const url=new URL(path,location.origin);
    url.searchParams.set('pack',pack.id);
    return url;
  }
  function encode(pack,rows,master,loop,solo) {
    const url=address(pack);
    const state=rows.map(r=>[clip(r.sounds[r.index]),r.volume,+r.active].join('.'));
    url.searchParams.set('mix',['1',master,+loop,solo+1,...state].join('-'));
    return url;
  }
  function decode(pack,token) {
    if(typeof token!=='string'||token.length>150)return null;
    const [version,master,loop,solo,...codes]=token.split('-');
    const gain=x=>/^(?:100|[1-9]?[0-9])$/.test(x);
    if(version!=='1'||!gain(master)||!/^[01]$/.test(loop)||!/^[0-5]$/.test(solo)||
       codes.length!==pack.tracks.length)return null;
    const rows=[];
    for(const [i,code] of codes.entries()){
      const match=/^([a-z0-9]{1,7}|_)\.(\d{1,3})\.([01])$/.exec(code);
      if(!match||!gain(match[2]))return null;
      const sounds=pack.tracks[i].sounds;
      const index=sounds.findIndex(s=>clip(s)===match[1]);
      if(index<0 && (match[1]!=='_'||sounds.length||match[3]==='1'||+solo===i+1))return null;
      rows.push({index:Math.max(index,0),volume:+match[2],active:match[3]==='1'});
    }
    return {rows,master:+master,loop:loop==='1',solo:+solo-1};
  }
  function weekly(pack,now=Date.now()){
    const week=monday(now);
    const rows=pack.tracks.map((t,i)=>{
      const n=t.sounds.length;
      const offset=parseInt(tag(pack.id+':'+t.id),36);
      const index=n ? ((week+offset+Math.floor(week/(i+2)))%n+n)%n : 0;
      return {...t,index:i===0&&n ? ((week+offset)%n+n)%n : index,
        volume:t.level,active:!!n};
    });
    return encode(pack,rows,90,true,-1);
  }
  // Recreate the link on this domain. A pasted URL never becomes the destination.
  function curated(list,raw){
    if(typeof raw!=='string'||!raw.trim()||raw.length>2048)return null;
    try {
      const u=new URL(raw.trim(),location.origin);
      if(!/^https?:$/.test(u.protocol)||u.pathname!==path)return null;
      const pack=list.find(p=>p.enabled&&p.id===u.searchParams.get('pack'));
      const state=pack&&decode(pack,u.searchParams.get('mix'));
      if(!state)return null;
      return {pack,url:encode(pack,pack.tracks.map((t,i)=>({...t,...state.rows[i]})),
        state.master,state.loop,state.solo)};
    } catch {return null;}
  }
  window.BCRMix={address,encode,decode,weekly,curated,monday};
})();
