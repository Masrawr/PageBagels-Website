/* Small, interruptible interactions. No animation delays state updates or network work. */
(function(root) {
  'use strict';
  const preference=root.matchMedia?.('(prefers-reduced-motion: reduce)');
  const key='pagebagels-motion-uses-v1';
  let uses={};
  try {uses=JSON.parse(sessionStorage.getItem(key)||'{}')||{};} catch {}
  if(typeof uses!=='object'||Array.isArray(uses))uses={};
  const running=new Map(), feedbackTimers=new WeakMap(), disclosures=new WeakMap();
  function duration(action, normal=260) {
    const count=Math.min(100, (Number(uses[action])||0)+1);uses[action]=count;
    try {sessionStorage.setItem(key,JSON.stringify(uses));} catch {}
    document.documentElement.dataset.familiarMotion=String(Object.values(uses).reduce((a,b)=>a+(Number(b)||0),0)>16);
    return preference?.matches ? 0 : Math.min(normal,count>8?90:count>3?160:320);
  }
  function animate(el,frames,ms) {
    if(!el) return Promise.resolve();
    running.get(el)?.cancel();
    if(preference?.matches||!el.animate||!ms) return Promise.resolve();
    const animation=el.animate(frames,{duration:ms,easing:'cubic-bezier(.2,.8,.2,1)'});
    running.set(el,animation);
    return animation.finished.catch(()=>{}).finally(()=>{if(running.get(el)===animation)running.delete(el);});
  }
  preference?.addEventListener?.('change',()=>{if(preference.matches)running.forEach(a=>a.cancel());});
  const reveal=(el,action='reveal')=>animate(el,[{clipPath:'inset(0 0 100% 0)',transform:'translateY(10px)'},{clipPath:'inset(0)',transform:'translateY(0)'}],duration(action));
  const pulse=el=>animate(el,[{transform:'scale(1)',boxShadow:'0 0 0 0 #39755300'},{transform:'scale(1.025)',boxShadow:'0 0 0 7px #39755324',offset:.4},{transform:'scale(1)',boxShadow:'0 0 0 0 #39755300'}],duration('success',300));
  function feedback(button,state,label) {
    if(!button) return;
    clearTimeout(feedbackTimers.get(button));
    if(!button.querySelector('.control-label')) {
      button.dataset.restLabel=button.textContent;
      const text=document.createElement('span');text.className='control-label';text.textContent=button.textContent;
      const icons=document.createElement('span');icons.className='state-icons';icons.setAttribute('aria-hidden','true');
      for(const [name,glyph] of [['idle','↑'],['pending','◌'],['success','✓'],['error','!']]) {
        const icon=document.createElement('span');icon.className=`state-icon icon-${name}`;icon.textContent=glyph;icons.append(icon);
      }
      button.replaceChildren(text,icons);
    }
    button.dataset.state=state;button.setAttribute('aria-busy',String(state==='pending'));
    button.querySelector('.control-label').textContent=label||button.dataset.restLabel;
    if(state==='success')pulse(button);
    if(state==='success'||state==='error') feedbackTimers.set(button,setTimeout(()=>feedback(button,'idle'),1800));
  }
  function disclose(panel,expanded,action='disclosure') {
    const revision={};disclosures.set(panel,revision);
    const from=panel.hidden?0:panel.getBoundingClientRect().height;
    panel.hidden=false;panel.inert=!expanded;
    const to=expanded?panel.scrollHeight:0;
    panel.style.overflow='hidden';
    const promise=animate(panel,[{height:`${from}px`,opacity:expanded ? .7 : 1},{height:`${to}px`,opacity:expanded?1:0}],duration(action));
    // No need to wait for animation in unsupported/reduced-motion browsers.
    const finish=()=>{if(disclosures.get(panel)!==revision)return;panel.hidden=!expanded;panel.style.overflow='';};
    if(!panel.animate||preference?.matches)finish();else promise.then(finish);
    return promise;
  }
  function disclosure(label,content,{open=false}={}) {
    const section=document.createElement('section');section.className='choice-disclosure';
    const button=document.createElement('button');button.type='button';button.className='disclosure-toggle';
    const title=document.createElement('span');title.textContent=label;
    const icon=document.createElement('span');icon.className='disclosure-icon';icon.setAttribute('aria-hidden','true');icon.textContent='+';
    button.append(title,icon);
    content.id=content.id||`choices-${++disclosure.count}`;content.hidden=!open;content.inert=!open;
    button.setAttribute('aria-controls',content.id);button.setAttribute('aria-expanded',String(open));
    button.onclick=()=>{const expanded=button.getAttribute('aria-expanded')!=='true';button.setAttribute('aria-expanded',String(expanded));disclose(content,expanded);};
    content.addEventListener('invalid',()=>{
      if(button.getAttribute('aria-expanded')==='true')return;
      button.setAttribute('aria-expanded','true');disclose(content,true);
    },true);
    section.append(button,content);return section;
  }
  disclosure.count=0;
  function fromRect(el,origin,reverse=false) {
    const target=el.getBoundingClientRect();
    if(!origin?.width||!target.width)return reveal(el,'dialog');
    const dx=origin.left+origin.width/2-target.left-target.width/2;
    const dy=origin.top+origin.height/2-target.top-target.height/2;
    const small={transform:`translate(${dx}px, ${dy}px) scale(${origin.width/target.width}, ${origin.height/target.height})`,borderRadius:'6px'};
    const full={transform:'translate(0, 0) scale(1)',borderRadius:'14px'};
    return animate(el,reverse?[full,small]:[small,full],duration('dialog',reverse?180:300));
  }
  function elasticRail(viewport,track) {
    let drag=null,suppressClick=false;
    const reset=()=>{
      if(!drag)return;
      const transform=track.style.transform;track.style.transform='';
      if(transform)animate(track,[{transform},{transform:'translateX(0)'}],duration('edge',220));
      drag=null;
    };
    viewport.addEventListener('pointerdown',e=>{
      if(e.button!==0||!e.isPrimary||viewport.scrollWidth<=viewport.clientWidth)return;
      suppressClick=false;drag={x:e.clientX,y:e.clientY,left:viewport.scrollLeft,max:viewport.scrollWidth-viewport.clientWidth,moving:false};
    });
    viewport.addEventListener('pointermove',e=>{
      if(!drag)return;
      const dx=e.clientX-drag.x,dy=e.clientY-drag.y;
      if(!drag.moving) {
        if(Math.abs(dy)>Math.abs(dx)+6){reset();return;}
        if(Math.abs(dx)<8)return;
        drag.moving=true;suppressClick=true;viewport.setPointerCapture?.(e.pointerId);
      }
      const max=drag.max,desired=drag.left-dx;
      viewport.scrollLeft=Math.max(0,Math.min(max,desired));
      const extra=desired<0?-desired:desired>max?max-desired:0;
      track.style.transform=preference?.matches?'':`translateX(${Math.sign(extra)*24*(1-Math.exp(-Math.abs(extra)/90))}px)`;
    });
    viewport.addEventListener('pointerup',reset);viewport.addEventListener('pointercancel',reset);viewport.addEventListener('lostpointercapture',reset);
    viewport.addEventListener('click',e=>{if(suppressClick){e.preventDefault();e.stopPropagation();suppressClick=false;}},true);
  }
  root.MenuMotion={duration,animate,reveal,pulse,feedback,disclose,disclosure,fromRect,elasticRail};
})(window);
