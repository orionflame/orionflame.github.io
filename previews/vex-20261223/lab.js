// Small, self-contained geometry demonstrations. Units are illustrative.
(()=>{
const canvas = document.querySelector('#plot'), c=canvas.getContext('2d')
const controls=document.querySelector('#controls'), cases=[...document.querySelectorAll('.cases details')]
const gold='#ffaf67', white='#e1ecff', blue='#8cbefb'
c.scale(2,2)
function curve(points,color,width=1,fill=null){
  c.beginPath()
  for(const [x,y] of points)c.lineTo(x,y)
  if(fill){c.fillStyle=fill;c.fill()}
  c.strokeStyle=color;c.lineWidth=width;c.stroke()
}
function dot([x,y],r,color){
  c.fillStyle=color;c.beginPath();c.arc(x,y,r,0,2*Math.PI);c.fill()
}
function xyz(x,y,z){return [320+126*x+82*z,190-115*y+27*x-51*z]}
function range(label,min,max,value,step,callback){
  controls.innerHTML='<label for="amount">'+label+'</label><input type="range" id="amount">'
  const input=controls.querySelector('input')
  Object.assign(input,{min,max,step,value})
  input.oninput=()=>{c.clearRect(0,0,640,371);callback(+input.value)}
  input.oninput()
}
function plane(value){
  // Mirrored depth samples keep the cross-covariances with z at zero.
  const p=[]
  for(let j=0;j<12;j++){
    const x=Math.sin(41*j+4)*1.05,z=.12+.84*Math.abs(Math.cos(33*j))
    const y=.45*x+.21*Math.cos(j*737)
    p.push([x,y,z],[x,y,-z])
  }
  p.push([1.55,value,0])
  const mean=i=>p.reduce((s,v)=>s+v[i],0)/p.length
  const mx=mean(0),my=mean(1)
  let xx=0,yy=0,xy=0
  p.forEach(([x,y])=>{xx+=(x-mx)**2;yy+=(y-my)**2;xy+=(x-mx)*(y-my)})
  const theta=.5*Math.atan2(2*xy,xx-yy)
  const a=Math.tan(theta),b=my-a*mx
  const on=(x,z)=>xyz(x,a*x+b,z)
  const corners=[on(-1.48,-1.13),on(1.48,-1.13),on(1.48,1.13),on(-1.48,1.13)]
  const fill=c.createLinearGradient(120,300,470,55)
  fill.addColorStop(0,'#3b88ff15');fill.addColorStop(1,'#6caeff50')
  curve([...corners,corners[0]],'#87bcfbaa',1.1,fill)
  for(let i=-6;i<=6;i++){
    curve([on(i*.21,-1.13),on(i*.21,1.13)],'#8ac1ff37',.8)
    curve([on(-1.48,i*.16),on(1.48,i*.16)],'#8ac1ff37',.8)
  }
  p.forEach(([x,y,z],i)=>{
    const t=(a*x-y+b)/(a*a+1),foot=xyz(x-a*t,y+t,z)
    const pt=xyz(x,y,z),last=i===p.length-1
    c.setLineDash([3,3]);curve([pt,foot],last?gold:'#d4eaff88',1.2);c.setLineDash([])
    dot(foot,1.8,blue);dot(pt,last?14:7,last?'#ffa65030':'#aaceff12')
    dot(pt,last?6:3.1,last?gold:white)
  })
  const origin=xyz(mx,my,0),end=xyz(mx-.82*Math.sin(theta),my+.82*Math.cos(theta),0)
  curve([origin,end],gold,1.7);dot(origin,4,gold)
  c.font='16px Inter, sans-serif';c.fillStyle=gold;c.fillText('N',end[0]-6,end[1]-9)
}
function match(){
  controls.innerHTML=['Translate','Rotate','Scale'].map((t,i)=>'<label><input type="checkbox" '+(i===2?'':'checked')+'>'+t+'</label>').join('')
  function draw(){
    c.clearRect(0,0,640,371)
    const [move,turn,scale]=[...controls.querySelectorAll('input')].map(x=>x.checked)
    for(const ref of [true,false]){
      const a=ref||turn?-.66:0
      function pt(x,y,z){
        x*=ref||scale?1.65:1;y*=ref||scale?.77:1
        return [(ref||move?395:155)+x*Math.cos(a)-y*Math.sin(a)+z*.42,185+x*Math.sin(a)+y*Math.cos(a)-z*.4]
      }
      const col=ref?gold:white
      const points=[[-78,55],[78,55],[78,-10],[0,-76],[-78,-10],[-78,55]]
      for(let z of [-48,48]){
        curve(points.map(([x,y])=>pt(x,y,z)),col,ref?3:1.6)
        for(const [x,y] of points){
          if(z<0)curve([pt(x,y,z),pt(x,y,48)],col,ref?2:1)
          dot(pt(x,y,z),ref?6:3.5,col)
        }
      }
    }
  }
  controls.oninput=draw;draw()
}
function flow(spin){
  for(let i=-7;i<=7;i++)for(let j=-4;j<=4;j++){
    const x=i*38,y=j*36,u=.12*x-spin*y,v=-.12*y+spin*x
    const a=Math.atan2(v,u),m=Math.hypot(u,v)
    const len=32*Math.tanh(m/45)
    const ox=320+x,oy=186+y,X=ox+len*Math.cos(a),Y=oy+len*Math.sin(a)
    const color=spin<.05?blue:gold
    dot([ox,oy],1.65,'#a7b3c5')
    if(len<2)continue
    curve([[ox,oy],[X,Y]],color,1.4)
    curve([-.55,0,.55].map(t=>t===0?[X,Y]:[X-Math.cos(a+t)*5,Y-Math.sin(a+t)*5]),color,1.3)
  }
}
function trace(count){
  // Marching squares on a sampled scalar field.
  const h=(x,z)=>.83*Math.exp(-((x-.3)**2*3+(z-.17)**2*4))+.57*Math.exp(-((x+.7)**2*6+(z+.2)**2*4))+.09*Math.cos(5*x+3*z)
  const pr=([x,z,v])=>[320+x*167+z*80,247+26*x-64*z-v*153]
  const grid=Array.from({length:121},(_,i)=>Array.from({length:101},(_,j)=>{
    const x=i*.02-1.2,z=j*.02-1
    return [x,z,h(x,z)]
  }))
  for(let i=0;i<=120;i+=5)curve(grid[i].map(pr),'#7598cc60',.8)
  for(let j=0;j<=100;j+=5)curve(grid.map(row=>pr(row[j])),'#7598cc60',.8)
  for(let i=0;i<120;i++)for(let j=0;j<100;j++){
    const p=[grid[i][j],grid[i+1][j],grid[i+1][j+1],grid[i][j+1]]
    const vs=p.map(v=>v[2])
    for(let k=Math.ceil(Math.min(...vs)*count);k<=Math.max(...vs)*count;k++){
      const v=k/count,pts=[]
      p.forEach((A,s)=>{
        const B=p[(s+1)%4]
        if((A[2]<v)===(B[2]<v))return
        const t=(v-A[2])/(B[2]-A[2])
        pts.push(pr(A.map((x,n)=>x+t*(B[n]-x))))
      })
      if(pts.length>=2)curve(pts,gold,1.65)
    }
  }
}
function display(d){
  controls.oninput=null
  canvas.setAttribute('aria-label',d.querySelector('summary').textContent)
  switch(d.dataset.demo){
  case 'plane':range('Point height',-1.1,1.56,1.49,.01,plane);break
  case 'match':match();break
  case 'flow':range('Spin rate',0,.39,.22,.01,flow);break
  case 'trace':range('Contour density',3,33,13,1,trace);break
  }
}
cases.forEach(d=>{
  d.querySelector('summary').addEventListener('click',e=>{
    e.preventDefault()
    cases.forEach(t=>t.open=t===d)
    display(d)
    if(innerWidth<=740) canvas.closest('figure').scrollIntoView({block:'start'})
  })
})
display(cases[0])
})()
