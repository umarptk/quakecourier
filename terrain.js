'use strict'
// A fictional relief field. All geometry and labels originate in this demo.
const Terrain = (() => {
  const W=1700,H=840
  const base=document.createElement('canvas')
  base.width=W
  base.height=H
  let seed=61
  function random(){
    seed=(Math.imul(seed,1664525)+1013904223)>>>0
    return seed/4294967296
  }
  const samples=Float32Array.from({length:65536},()=>random()-.5)
  const sample=(x,y)=>samples[(x&255)+((y&255)<<8)]
  const mix=(a,b,t)=>a+(b-a)*t
  function noise(x,y){
    const a=Math.floor(x), b=Math.floor(y)
    let u=x-a,v=y-b
    u=u*u*(3-2*u)
    v=v*v*(3-2*v)
    return mix(mix(sample(a,b),sample(a+1,b),u),mix(sample(a,b+1),sample(a+1,b+1),u),v)
  }
  const islands=[
    [-50,80,350,150,.22],[170,134,186,100,.37],[337,209,102,63,.13],
    [493,123,70,55,-.65],[605,58,134,75,-.46],[788,-6,106,64,-.12],
    [878,224,166,74,-.48],[807,292,139,61,-.62],[666,357,65,43,-.46],
    [218,468,205,127,-.21],[122,379,49,27,.46],[575,219,24,13,.14],
    [443,159,14,10,.2],[596,183,16,10,.5],[539,316,18,10,-.3]
  ].map(([x,y,a,b,t])=>[x,y,Math.cos(t)/a,Math.sin(t)/a,-Math.sin(t)/b,Math.cos(t)/b])
  function height(x,y){
    let d=-100
    const px=x+noise(x/99,y/91)*52, py=y+noise(y/85,x/100)*51
    for (const [cx,cy,a,b,c,f] of islands){
      const u=px-cx,v=py-cy
      d=Math.max(d,1-(a*u+b*v)**2-(c*u+f*v)**2)
    }
    let h= Math.max(-1.9,d)*.7 + .49*noise(x/54,y/54)
    for(let s=25,m=.29;s>.65;s*=.49,m*=.56)h+=noise(x/s,y/s)*m
    return h
  }
  function build(){
    const ctx=base.getContext('2d')
    const pixels=ctx.createImageData(W,H),z=new Float32Array(W*H)
    for(let i=0;i<z.length;i++)z[i]=height((i%W)/2,Math.floor(i/W)/2)
    const colors=[[128,189,205],[179,218,222],[207,235,227],[241,240,206],[198,218,168],[125,177,136],[71,136,109],[105,146,120]]
    for(let i=0;i<z.length;i++){
      const h=z[i], land=h>0, k=4*i
      const dx=h-z[i-1]||0,dy=h-z[i-W]||0
      const shade=Math.min(28,Math.max(-32,(dx+dy)*(land?1150:70)))
      const edge=Math.max(Math.abs(dx),Math.abs(dy))
      const contour=h<0&&Math.abs(h%0.16)<edge*.8 ? -12:0
      const grain=(random()-.5)*(land?12:4)
      const level=land?Math.min(6.99,3+h*4.6):Math.max(0,2+h*1.22)
      const band=Math.floor(level)
      for(let c=0;c<3;c++){
        pixels.data[k+c]=Math.abs(h)<edge*1.4 ? 252 :
          mix(colors[band][c],colors[band+1][c],level-band)+shade+grain+contour
      }
      pixels.data[k+3]=255
    }
    ctx.putImageData(pixels,0,0)
  }
  function draw(e,zoom,id){
    const canvas=document.getElementById('map')
    const ctx=canvas.getContext('2d')
    if(!base.dataset.ready){ build();base.dataset.ready='yes' }
    const width=canvas.clientWidth,height=canvas.clientHeight
    if(!width||!height)return
    canvas.width=width*2;canvas.height=height*2
    ctx.scale(2,2)
    const w=850,h=420
    const sx=Math.max(width/w,height/h)*zoom
    const ox=Math.min(0,Math.max(width-w*sx,width/2-e.x*w*sx))
    const oy=Math.min(0,Math.max(height-h*sx,height/2-e.y*h*sx))
    const X=x=>x*sx+ox,Y=y=>y*sx+oy
    ctx.drawImage(base,ox,oy,w*sx,h*sx)
    ctx.strokeStyle='rgba(33,82,89,.16)'
    ctx.lineWidth=.8
    ctx.beginPath()
    for(let x=25;x<w;x+=100){ctx.moveTo(X(x),0);ctx.lineTo(X(x),height)}
    for(let y=10;y<h;y+=100){ctx.moveTo(0,Y(y));ctx.lineTo(width,Y(y))}
    ctx.stroke()
    const circle=(x,y,r,fill,stroke,line)=>{
      ctx.beginPath();ctx.arc(x,y,r,0,2*Math.PI)
      if(fill){ctx.fillStyle=fill;ctx.fill()}
      if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=line;ctx.stroke()}
    }
    function label(text,x,y,water=false){
      ctx.font=water?'italic 16px Georgia':'600 12px "Segoe UI",sans-serif'
      ctx.textAlign='center'
      ctx.lineJoin='round'
      ctx.lineWidth=3
      ctx.strokeStyle=water?'rgba(193,224,229,.65)':'rgba(251,252,240,.82)'
      ctx.strokeText(text,x,y)
      ctx.fillStyle=water?'#356e83':'#254839'
      ctx.fillText(text,x,y)
    }
    const x=X(e.x*w),y=Y(e.y*h)
    for(const [town,a,b] of [['Selara',320,186],['Nuvora',570,74],['Velari',110,367],['Merava',764,306],['Orenda',148,111]]){
      if(Y(b)<24 || X(a)<28 || X(a)>width-28 || (X(a)<200 && Y(b)<80) || (X(a)>width-90 && Y(b)<150))continue
      if(Math.hypot(x-X(a),y-Y(b))<66)continue
      circle(X(a),Y(b),3.4,'#28463c','#fff',1.4)
      label(town,X(a),Y(b)-10)
    }
    if(X(594)>52 && X(594)<width-52 && Math.abs(X(594)-x)>100) label(id?'Laut Aruna':'Aruna Sea',X(594),Y(267),true)
    for(const [a,b] of [[238,202],[530,108],[726,331],[112,88],[285,396]]){
      ctx.fillStyle='#0e695d';ctx.strokeStyle='#fff';ctx.lineWidth=1.5
      ctx.beginPath();ctx.moveTo(X(a),Y(b)-6);ctx.lineTo(X(a)-5,Y(b)+4);ctx.lineTo(X(a)+5,Y(b)+4);ctx.closePath();ctx.fill();ctx.stroke()
    }
    const unit=Math.min(1.2,zoom)*Math.min(1,width/420)
    for(const r of [80,54,28])circle(x,y,r*unit,'rgba(255,101,47,.07)','rgba(225,76,25,'+(1-r/115)+')',1.7)
    circle(x,y,10,'#ff652f','#fff',3)
    circle(x,y,3,'#fff')
    const tx=Math.max(40,Math.min(width-40,x)),ty=y<100?y+39:y-41
    ctx.fillStyle='#172f33'
    ctx.beginPath();ctx.roundRect(tx-34,ty-15,68,30,8);ctx.fill()
    ctx.textAlign='center';ctx.font='bold 15px "Segoe UI",sans-serif';ctx.fillStyle='#fff'
    ctx.fillText('M '+e.magnitude.toFixed(1),tx,ty+5)
  }
  return {draw}
})()
