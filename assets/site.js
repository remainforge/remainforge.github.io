'use strict'
const one = selector => document.querySelector(selector)
const all = selector => Array.from(document.querySelectorAll(selector))
const {index, cues, offlineTxt} = JSON.parse(one('#data').textContent)
// Local files have opaque origins in some browsers. Offer the exact shipped bytes.
if(offlineTxt && location.protocol==='file:'){
  const bytes=Uint8Array.from(atob(offlineTxt), c=>c.charCodeAt(0))
  const download=URL.createObjectURL(new Blob([bytes],{type:'text/plain;charset=utf-8'}))
  for(const link of all('a[download]')){
    link.download='RF_Inventory_Guide.txt'
    link.href=download
  }
}
const search = one('#search'), field = search.querySelector('input'), hits = one('.hits')
function render() {
  const words = field.value.trim().toLowerCase().split(/\s+/)
  const matches = index.filter(([,label,tags]) => words.every(w => (label+' '+tags).toLowerCase().includes(w)))
  hits.replaceChildren()
  if (!matches.length) {
    const msg = document.createElement('p')
    msg.textContent = 'No matches. Try “pickup”, “save” or “AC_Inventory”.'
    hits.append(msg)
  }
  for(const [id,label] of matches){
    const a = document.createElement('a')
    a.textContent = label
    a.href = document.body.dataset.guide + '#' + id
    a.onclick = () => {
      search.close()
      if(location.pathname === a.pathname) reveal(id)
    }
    hits.append(a)
  }
  hits.scrollTop = 0
}
function find() {
  if(one('dialog[open]')) return
  field.value=''
  render()
  search.showModal()
  field.focus()
}
one('.find').onclick = find
field.oninput = render
document.addEventListener('keydown', e=>{
  if((e.ctrlKey || e.metaKey) && e.key.toLowerCase()==='k'){
    e.preventDefault()
    find()
  }
})
search.addEventListener('keydown', e=>{
  const results = all('.hits a')
  if(e.key==='Enter' && e.target===field && results.length) results[0].click()
  if(e.key==='ArrowDown' || e.key==='ArrowUp'){
    e.preventDefault()
    const pos = results.indexOf(document.activeElement)
    const next = e.key==='ArrowDown'?pos+1:pos-1
    ;(results[next] || field).focus()
  }
})
for(const dialog of all('dialog')){
  dialog.querySelector('[data-close]').onclick=()=>dialog.close()
  dialog.addEventListener('click',e=>{
    const r = dialog.getBoundingClientRect()
    if(e.target===dialog && (e.clientX<r.left || e.clientX>r.right || e.clientY<r.top || e.clientY>r.bottom)) dialog.close()
  })
}
const video=one('video')
one('.watch').onclick=()=>{
  one('#watch').showModal()
  if(!video.textTracks.length) {
    const track=video.addTextTrack('captions','English','en')
    for(const cue of cues) track.addCue(new VTTCue(...cue))
    track.mode='showing'
  }
  video.play().catch(()=>{})
}
one('#watch').onclose=()=>video.pause()
for(const button of all('.shot')){
  button.onclick=()=>{
    const img=button.querySelector('img')
    if(!one('#zoom img')) one('#zoom').append(new Image())
    one('#zoom img').src=img.src
    one('#zoom img').alt=img.alt
    one('#zoom span').textContent=img.alt
    one('#zoom').showModal()
  }
}
let noticeTimer
for(const button of all('.copy')){
  button.onclick=async()=>{
    const path=button.previousElementSibling
    const status=one('#notice')
    try {
      await navigator.clipboard.writeText(path.textContent)
      status.textContent='Path copied'
    } catch {
      const range=document.createRange()
      range.selectNodeContents(path)
      getSelection().removeAllRanges()
      getSelection().addRange(range)
      status.textContent='Path selected. Use Copy to save it.'
    }
    clearTimeout(noticeTimer)
    noticeTimer=setTimeout(()=>{status.textContent=''},2600)
  }
}
function reveal(id){
  const target=document.getElementById(id)
  if(target && target.matches('details')){
    target.open=true
    target.scrollIntoView({block:'start'})
  }
}
const chapter=one('#chapter')
if(chapter){
  const sections=all('main section'), anchors=all('nav a')
  function sync(){
    const top=innerWidth<=820?151:120
    const current=scrollY+innerHeight>=document.documentElement.scrollHeight-2
      ? sections.at(-1):sections.filter(s=>s.getBoundingClientRect().top<=top).at(-1)||sections[0]
    for(const a of anchors){
      if(a.hash==='#'+current.id) a.setAttribute('aria-current','location')
      else a.removeAttribute('aria-current')
    }
    chapter.value='#'+current.id
  }
  chapter.onchange=()=>{location.hash=chapter.value}
  addEventListener('hashchange',()=>reveal(location.hash.slice(1)))
  addEventListener('scroll',sync,{passive:true})
  addEventListener('resize',sync)
  reveal(location.hash.slice(1))
  sync()
}
