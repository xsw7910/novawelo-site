/* Free guest signs: what each sign says, how it is drawn, and the PDF around it. All of it runs in the
   browser; the preview and the printed page are drawn by the same code. */
(function(root){
  'use strict';
  const node=typeof module==='object'&&module.exports;
  const COPY=node?require('./guest-signs-copy.js'):root.NovaSignCopy;
  const tools=node?require('./host-tools.js'):root.NovaHostTools;
  const SIGNS=['welcome','wifi','rules','parking','checkout','emergency'];
  /* Points for the PDF. A sign is drawn in units of 1/100 inch. */
  const PAPER={letter:[612,792],a4:[595.28,841.89]};
  const DPI=300;
  const clock=(time,lang)=>tools.clockText(time,lang).replace(/ /g,'\u00a0');
  const lines=text=>String(text||'').split(/\r?\n/).map(x=>x.trim()).filter(Boolean);

  /* What a sign says. `ready` is false while it has only example text; `error` is a message for the host. */
  function content(sign,d,lang){
    const t=COPY[lang],home=d.home.trim(),base={sign,title:t.titles[sign],home:home||t.sample,made:t.made,ready:true};
    if(sign==='welcome')return {...base,home:'',ready:!!home,blocks:[{hero:home||t.sample},{text:d.message.trim()||t.welcome}]};
    if(sign==='wifi'){
      let payload='',error='';
      const ssid=d.ssid,sample=!ssid;
      try{payload=sample?tools.wifiPayload('Lakeview Guest','WPA','sunset-dock',false):tools.wifiPayload(ssid,d.security,d.password,d.hidden,d.ui);}
      catch(e){if(!(e instanceof tools.ValidationError))throw e;error=e.message;}
      const open=d.security==='nopass',rows=[[t.wifi.network,sample?'Lakeview Guest':ssid]];
      if(!open&&d.showPassword)rows.push([t.wifi.password,sample?'sunset-dock':d.password]);
      return {...base,ready:!sample&&!error,error,blocks:[{lead:t.wifi.scan},{qr:payload},{small:t.wifi.how},{pairs:rows}]};
    }
    if(sign==='rules'){
      const list=Object.keys(t.rules).filter(k=>d.rules.includes(k)).map(k=>k==='quiet'?t.rules.quiet.replace('{from}',clock(d.quietFrom,lang)).replace('{to}',clock(d.quietTo,lang)):t.rules[k]).concat(lines(d.rulesExtra));
      return list.length?{...base,blocks:[{list},{end:t.rules_end}]}:{...base,ready:false,blocks:[{list:[t.rules.smoking,t.rules.parties]},{end:t.rules_end}]};
    }
    if(sign==='parking'){
      const list=lines(d.parking).concat(Object.keys(t.parking).filter(k=>d.parkingNotes.includes(k)).map(k=>t.parking[k]));
      return {...base,ready:!!list.length,blocks:[{list:list.length?list:t.parking_sample}]};
    }
    if(sign==='checkout'){
      const list=d.tasks.map(i=>t.tasks[i]).concat(lines(d.checkoutExtra));
      return {...base,blocks:[{label:t.checkout_by,big:clock(d.time,lang)},...(list.length?[{list,tick:true}]:[]),{end:t.checkout_end}]};
    }
    /* Emergency details may be left blank: the sign then has a line to write on by hand. */
    const notes=lines(d.emergencyNotes);
    return {...base,blocks:[{label:t.emergency.number,big:d.emergency.trim(),blank:true},{rows:[[t.emergency.address,d.address.trim()],[t.emergency.host,d.host.trim()]]},...(notes.length?[{caption:t.emergency.notes,list:notes}]:[]),{end:t.emergency.advice}]};
  }

  const SERIF='"Young Serif",Georgia,serif',SANS='Figtree,"Helvetica Neue",Arial,sans-serif';
  const STYLES={
    classic:{bg:'#faf8f5',ink:'#202625',soft:'#55635c',main:'#103f3b',accent:'#c98f12',disc:'#103f3b',icon:'#f2b93b',frame:true,title:SERIF},
    living:{bg:'#fffdf9',ink:'#202625',soft:'#55635c',main:'#103f3b',accent:'#c98f12',disc:'#103f3b',icon:'#f2b93b',photo:'room-wide.webp',focus:.62,title:SERIF},
    cabin:{bg:'#ffffff',ink:'#1e2733',soft:'#56606d',main:'#17324a',accent:'#d2691e',disc:'#17324a',icon:'#ffc18a',photo:'cabin.webp',focus:.8,title:SERIF},
    simple:{bg:'#ffffff',ink:'#111111',soft:'#444444',main:'#111111',accent:'#111111',left:true,title:SANS,weight:700}
  };
  /* 24-unit line icons, the same ones as on the demo tablet. */
  const ICONS={
    welcome:'M3.5 11.5 12 4l8.5 7.5M6 10v10h12V10M10 20v-5.5h4V20',
    wifi:'M2.5 9a14 14 0 0 1 19 0M6 12.8a9 9 0 0 1 12 0M9.2 16.4a4.2 4.2 0 0 1 5.6 0M12 19.2h.01',
    rules:'M6 3.5h12a2 2 0 0 1 2 2v13a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2v-13a2 2 0 0 1 2-2zM8 8h8M8 12h8M8 16h5',
    parking:'M4 17v-4.6L6 7.2A2 2 0 0 1 7.9 6h8.2A2 2 0 0 1 18 7.2l2 5.2V17zM4.3 12h15.400M6 17v2M18 17v2M7.5 14.6h.1M16.4 14.6h.1',
    checkout:'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM12 7v5.3l3.4 2',
    emergency:'M6.500 3.500H9l1.500 4.300-2 1.600a12.500 12.500 0 0 0 6 6l1.700-2 4.300 1.500v2.600a2.500 2.500 0 0 1-2.700 2.500A15.500 15.500 0 0 1 4 6.200a2.500 2.500 0 0 1 2.500-2.700z',
    tick:'m5 12.500 4.500 4.500L19 7.500'
  };
  function icon(ctx,name,x,y,size,color,width=1.7){
    ctx.save();ctx.translate(x-size/2,y-size/2);ctx.scale(size/24,size/24);
    ctx.strokeStyle=color;ctx.lineWidth=width;ctx.lineCap=ctx.lineJoin='round';ctx.stroke(new Path2D(ICONS[name]));ctx.restore();
  }
  /* Breaks at spaces, and inside a word only when the word alone is too wide (or the script has no spaces). */
  function wrap(measure,text,width){
    const out=[];
    for(const part of String(text).split(/\r?\n/)){
      let line='';
      for(const word of part.match(/[^ \t]+|[ \t]+/g)||['']){
        if(measure(line+word)<=width||!word.trim()){line+=word;continue;}
        if(line.trim())out.push(line.trimEnd());
        line='';
        for(const ch of word){if(line&&measure(line+ch)>width){out.push(line);line='';}line+=ch;}
      }
      out.push(line.trimEnd());
    }
    return out;
  }

  /* Draws the blocks from y down at text size f and returns where they end; with paint=false it only measures. */
  function flow(ctx,c,s,x,width,y,f,paint){
    const mid=s.left?x:x+width/2,align=s.left?'left':'center';
    const say=(text,size,o={})=>{
      ctx.font=`${o.weight||400} ${size}px ${o.family||SANS}`;ctx.textAlign=o.align||align;ctx.textBaseline='alphabetic';
      const lh=size*(o.lh||1.38),w=o.width||width;
      for(const l of wrap(v=>ctx.measureText(v).width,text,w)){y+=lh;if(paint){ctx.fillStyle=o.color||s.ink;ctx.fillText(l,o.x??mid,y-lh*.28);}}
    };
    const line=(x1,x2)=>{if(paint){ctx.strokeStyle=s.soft;ctx.lineWidth=1.2;ctx.beginPath();ctx.moveTo(x1,y);ctx.lineTo(x2,y);ctx.stroke();}};
    c.blocks.forEach((b,n)=>{
      if(n)y+=26*f;
      if(b.hero)say(b.hero,54*f,{family:s.title,weight:s.weight,color:s.accent===s.main?s.soft:s.accent,lh:1.15});
      if(b.text)say(b.text,31*f,{lh:1.5,width:s.left?width:Math.min(width,560),color:s.ink});
      if(b.lead)say(b.lead,32*f,{weight:600,color:s.main});
      if(b.small)say(b.small,19*f,{color:s.soft});
      if(b.label)say(b.label,24*f,{weight:600,color:s.soft});
      if(b.big)say(b.big,70*f,{weight:700,color:s.main,lh:1.18});
      else if(b.blank){y+=74*f;line(s.left?x:x+width*.2,s.left?x+width*.6:x+width*.8);}
      if(b.qr!==undefined){
        /* whole device pixels for each module, so that the printed edges stay sharp */
        const scale=ctx.getTransform().a,size=340*Math.min(1.1,Math.max(f,.9)),left=s.left?x:x+(width-size)/2;
        if(paint&&b.qr){
          const qr=tools.qrCode(b.qr),count=qr.getModuleCount(),cell=Math.max(1,Math.floor(size*scale/(count+2)))/scale,side=cell*count;
          const x0=Math.round((s.left?x:x+(width-side)/2)*scale)/scale,y0=Math.round((y+(size-side)/2)*scale)/scale;
          ctx.fillStyle='#000';
          for(let r=0;r<count;r++)for(let k=0;k<count;k++)if(qr.isDark(r,k))ctx.fillRect(x0+k*cell,y0+r*cell,cell+.2/scale,cell+.2/scale);
        }else if(paint){ctx.save();ctx.setLineDash([8,7]);ctx.strokeStyle=s.soft;ctx.lineWidth=2;ctx.strokeRect(left,y,size,size);ctx.restore();}
        y+=size;
      }
      if(b.pairs)b.pairs.forEach(([k,v],i)=>{if(i)y+=8*f;say(k,18*f,{color:s.soft,weight:600});say(v||'—',30*f,{weight:700,lh:1.25});});
      if(b.rows)b.rows.forEach(([k,v],i)=>{if(i)y+=18*f;say(k,20*f,{color:s.soft,weight:600});if(v)say(v,29*f,{weight:600,lh:1.3});else{y+=44*f;line(s.left?x:x+width*.1,s.left?x+width*.8:x+width*.9);}});
      if(b.caption)say(b.caption,20*f,{color:s.soft,weight:600});
      if(b.list){
        const size=29*f,indent=46*f;
        /* on a centered sign the list is centered as one block */
        ctx.font=`400 ${size}px ${SANS}`;
        const widest=Math.max(...b.list.flatMap(i=>wrap(v=>ctx.measureText(v).width,i,width-indent)).map(l=>ctx.measureText(l).width)),x1=s.left?x:x+(width-indent-widest)/2;
        b.list.forEach((item,i)=>{
          if(i)y+=15*f;
          const at=y+size*.72;
          if(paint){if(b.tick)icon(ctx,'tick',x1+14*f,at,28*f,s.accent,2.6);else{ctx.fillStyle=s.accent;ctx.beginPath();ctx.arc(x1+14*f,at,5.5*f,0,7);ctx.fill();}}
          say(item,size,{align:'left',x:x1+indent,width:width-indent,lh:1.34});
        });
      }
      if(b.end)say(b.end,23*f,{color:s.main,weight:600});
    });
    return y;
  }

  /* Draws one sign on a W x H page. Returns false when the text does not fit even at the smallest size. */
  function draw(ctx,c,styleName,W,H,photos={}){
    const s=STYLES[styleName],m=s.left?90:105;
    ctx.fillStyle=s.bg;ctx.fillRect(0,0,W,H);
    let y;
    const photo=s.photo&&photos[s.photo];
    if(s.photo){
      const band=Math.round(H*.22);
      ctx.fillStyle=s.main;ctx.fillRect(0,0,W,band+5);
      if(photo){const w=photo.naturalWidth,h=photo.naturalHeight,k=Math.max(W/w,band/h),sw=W/k,sh=band/k;ctx.drawImage(photo,(w-sw)*s.focus,(h-sh)*.75,sw,sh,0,0,W,band);}
      ctx.fillStyle=s.accent;ctx.fillRect(0,band,W,5);
      y=band;
    }else if(s.frame){
      ctx.strokeStyle=s.main;ctx.lineWidth=5;ctx.strokeRect(38,38,W-76,H-76);
      ctx.strokeStyle=s.accent;ctx.lineWidth=1.5;ctx.strokeRect(49,49,W-98,H-98);
      y=128;
    }else{ctx.fillStyle=s.main;ctx.fillRect(m,82,110,9);y=100;}
    ctx.textBaseline='alphabetic';
    if(s.left)icon(ctx,c.sign,W-m-34,122,76,s.main,1.5);
    else{
      const r=46;ctx.fillStyle=s.bg;ctx.beginPath();ctx.arc(W/2,y,r+7,0,7);ctx.fill();
      ctx.fillStyle=s.disc;ctx.beginPath();ctx.arc(W/2,y,r,0,7);ctx.fill();icon(ctx,c.sign,W/2,y,50,s.icon);
      y+=r+8;
    }
    const width=W-2*m,at=s.left?m:W/2;ctx.textAlign=s.left?'left':'center';
    const fitted=(text,size,family,weight,max)=>{let z=size;do{ctx.font=`${weight} ${z}px ${family}`;if(ctx.measureText(text).width<=max)break;z-=1;}while(z>12);return z;};
    if(c.home){y+=s.left?44:38;const z=fitted(c.home,22,SANS,600,s.left?width-110:width);ctx.fillStyle=s.soft;ctx.fillText(c.home,at,y);if(s.left)y+=z*.3;}
    else y+=s.left?30:10;
    const big=c.home?74:92,z=fitted(c.title,big,s.title,s.weight||400,width);
    y+=z*(s.left?1.05:1.08);ctx.fillStyle=s.main;ctx.fillText(c.title,at,y);
    y+=26;if(!s.left){ctx.fillStyle=s.accent;ctx.fillRect(W/2-40,y,80,4);}
    y+=26;
    const foot=H-(s.frame?78:58),room=foot-34-y;
    let f=1.5,end;
    for(;;f-=.04){end=flow(ctx,c,s,m,width,y,f,false)-y;if(end<=room||f<.46)break;}
    flow(ctx,c,s,m,width,y+Math.max(0,room-end)*(s.left?.08:.3),f,true);
    ctx.font=`500 13px ${SANS}`;ctx.textAlign=s.left?'left':'center';ctx.fillStyle=s.soft;ctx.fillText(c.made,at,foot+8);
    return end<=room;
  }
  const pageSize=paper=>PAPER[paper].map(p=>p/72*100);
  /* Draws a sign on a canvas that is `pixels` wide. */
  function render(canvas,c,style,paper,pixels,photos){
    const [W,H]=pageSize(paper),k=pixels/W;
    canvas.width=Math.round(pixels);canvas.height=Math.round(H*k);
    const ctx=canvas.getContext('2d');ctx.setTransform(k,0,0,k,0,0);
    return draw(ctx,c,style,W,H,photos);
  }

  /* One full-page JPEG per page; nothing else is needed for a sign, so there is no PDF library. */
  function pdf(pages,paper,title){
    const enc=new TextEncoder(),parts=[],offsets=[];let size=0;
    const put=x=>{const b=typeof x==='string'?enc.encode(x):x;parts.push(b);size+=b.length;};
    const obj=(n,...body)=>{offsets[n]=size;put(n+' 0 obj\n');body.forEach(put);put('\nendobj\n');};
    const [w,h]=PAPER[paper],hex='FEFF'+[...Array(title.length).keys()].map(i=>title.charCodeAt(i).toString(16).padStart(4,'0')).join('').toUpperCase();
    put('%PDF-1.4\n');put(new Uint8Array([37,226,227,207,211,10]));
    obj(1,'<</Type/Catalog/Pages 2 0 R/ViewerPreferences<</DisplayDocTitle true/PrintScaling/None>>>>');
    obj(2,`<</Type/Pages/Count ${pages.length}/Kids[${pages.map((_,i)=>4+i*3+' 0 R').join(' ')}]>>`);
    obj(3,`<</Title<${hex}>/Producer(NovaWelo Free Guest Sign Generator)>>`);
    pages.forEach((p,i)=>{
      const n=4+i*3,draw=`q ${w} 0 0 ${h} 0 0 cm /S Do Q`;
      obj(n,`<</Type/Page/Parent 2 0 R/MediaBox[0 0 ${w} ${h}]/Resources<</XObject<</S ${n+2} 0 R>>>>/Contents ${n+1} 0 R>>`);
      obj(n+1,`<</Length ${draw.length}>>stream\n${draw}\nendstream`);
      obj(n+2,`<</Type/XObject/Subtype/Image/Width ${p.width}/Height ${p.height}/ColorSpace/DeviceRGB/BitsPerComponent 8/Filter/DCTDecode/Length ${p.jpeg.length}>>stream\n`,p.jpeg,'\nendstream');
    });
    const start=size,count=offsets.length;
    put(`xref\n0 ${count}\n0000000000 65535 f \n`+offsets.slice(1).map(o=>String(o).padStart(10,'0')+' 00000 n \n').join(''));
    put(`trailer\n<</Size ${count}/Root 1 0 R/Info 3 0 R>>\nstartxref\n${start}\n%%EOF\n`);
    return new Blob(parts,{type:'application/pdf'});
  }
  /* A PDF with one page for each sign. One canvas is used again for every page: phones have little memory. */
  async function makePdf(contents,style,paper,title,photos){
    const canvas=document.createElement('canvas'),pages=[];
    for(const c of contents){
      render(canvas,c,style,paper,PAPER[paper][0]/72*DPI,photos);
      const blob=await new Promise(done=>canvas.toBlob(done,'image/jpeg',.93));
      if(!blob)throw new Error('canvas');
      pages.push({width:canvas.width,height:canvas.height,jpeg:new Uint8Array(await blob.arrayBuffer())});
    }
    canvas.width=canvas.height=0;
    return pdf(pages,paper,title);
  }
  const api={SIGNS,STYLES,PAPER,content,wrap,render,pdf,makePdf};
  if(node)module.exports=api;else root.NovaGuestSigns=api;
})(typeof window==='undefined'?globalThis:window);
