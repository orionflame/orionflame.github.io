const el = s => document.querySelector(s)
const all = s => document.querySelectorAll(s)
const menu = el('.menu')
function showNav(show) {
  el('nav').classList.toggle('show',show)
  menu.setAttribute('aria-expanded',show)
}
menu.onclick = () => showNav(!el('nav').classList.contains('show'))
document.addEventListener('click',e=>{if (!menu.contains(e.target)) showNav(false)})
document.addEventListener('keydown',e=>{if(e.key==='Escape')showNav(false)})
const views = {
  gradient:'Each curve follows the steepest slope of the heightfield.',
  contours:'Each line connects points at the same elevation.',
  curvature:'Mean curvature separates convex ridges from concave valleys.'
}
function select(group,btn) {
  all(group).forEach(b=>b.setAttribute('aria-pressed',b===btn))
}
all('.views button').forEach(b=>b.onclick=()=>{
  select('.views button',b)
  const key=b.dataset.view
  el('#field').src=key+'.webp'
  el('#field').alt='Heightfield. '+views[key]
  el('#explain').textContent=views[key]
})
all('.playlist button').forEach(b=>b.onclick=()=>{
  select('.playlist button',b)
  const {title,note,id}=b.dataset,poster=el('.stage a')
  poster.href='https://www.youtube.com/watch?v='+id
  poster.dataset.title=title
  poster.querySelector('img').src=b.querySelector('img').src
  poster.querySelector('img').alt='Play '+title
  el('#lesson-name').textContent=title
  el('#lesson-note').textContent=note
  if(innerWidth<=740)poster.scrollIntoView({block:'center'})
})
// Both buttons use the same trailer URL in the Volume 2 curriculum.
all('[data-trailer]').forEach(button=>{
  const trailer=document.getElementById(button.dataset.trailer)
  button.href=trailer.href
  button.dataset.title=trailer.dataset.title
})
const modal=el('dialog')
all('a.video').forEach(link=>link.addEventListener('click',e=>{
  if(e.metaKey||e.ctrlKey||e.shiftKey||e.altKey||!modal.showModal)return
  e.preventDefault()
  const id=new URL(link.href).searchParams.get('v')
  const frame=document.createElement('iframe')
  frame.title=el('#video-title').textContent=link.dataset.title
  frame.src='https://www.youtube-nocookie.com/embed/'+id+'?autoplay=1&rel=0&playsinline=1'
  frame.allow='accelerometer; autoplay; encrypted-media; gyroscope; picture-in-picture; fullscreen'
  frame.allowFullscreen=true
  frame.referrerPolicy='strict-origin-when-cross-origin'
  el('#direct').href=link.href
  el('#player').replaceChildren(frame)
  modal.showModal()
}))
el('.close').onclick=()=>modal.close()
modal.onclick=e=>{if(e.target===modal)modal.close()}
modal.onclose=()=>el('#player').replaceChildren()
function reveal(){
  const hash=location.hash.slice(1)
  const dest=document.getElementById(hash)
  if(dest?.matches('details')){
    dest.open=true
    requestAnimationFrame(()=>dest.scrollIntoView({block:'center'}))
  }else if(hash==='volume2-applications')el('#ideas').scrollIntoView()
}
window.addEventListener('hashchange',reveal)
all('.cases .topic').forEach(a=>a.addEventListener('click',()=>{el(a.hash).open=true}))
reveal()
