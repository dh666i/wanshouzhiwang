import * as T from './lib/three.module.min.js'
import {tracks,total,motorsAt} from './show.js'
import {luocheng} from './luocheng.js'
import {audienceCrop} from './live-camera.js'
import {projection,inCut,wideCuts,wallCuts,linkedCuts,towerJump,towerCuts,chapterProjection,insertTime,leapPan} from './venue-camera.js'
import {rigPaths,seamRows} from './wall-rigs.js'
import {diamondCrops} from './diamond-crops.js'
import {diamondShot,diamondVenue} from './diamond-shot.js'
import {flipPanel,ribbonHeight} from './layout.js'
import {sealAt,finaleActive} from './seals.js'
import {recorded} from './screen-times.js'
import {songContinues} from './song-joins.js'

// Facing +Z, +X, -Z and -X in the same order as the flown and hinged panels.
export const faces=['long1','short1','long2','short2']
const groups=new Map()
for(const face of faces){
  groups.set(face,[face,face.slice(0,-1)])
  groups.set('flip-'+face,['flip-'+face,'flip-'+face.slice(0,-1),'flip'])
}
for(let i=1;i<=4;i++)for(const side of ['a','b'])
  groups.set('tower'+i+side,['tower'+i+side,'tower'+i,'portrait'])
groups.set('deck',['deck'])
groups.set('apron',['apron'])
const targets=new Set([...groups.values()].flat())
targets.add('live')
targets.add('wide')
targets.add('wall')
targets.add('strip')
targets.add('venue')
// One decode for the upright 64 m screen and its hinged extension.
export function panelRegion(face){
  const join=flipPanel.height/(ribbonHeight+flipPanel.height)
  return face.startsWith('flip-')?[0,0,1,join]:[0,join,1,1-join]
}
// The speaker positions refer to the full joined texture, measured
// every quarter second. Return unscaled UVs for the shader.
function wallRig(path,s){
  const f=Math.min(s*4,path.length-1),i=Math.floor(f)
  const x=path[i]+(path[Math.min(i+1,path.length-1)]-path[i])*(f-i)
  return [x/640,14/640,.602,Math.max(0,Math.min(.086,(48+x-570)/640))]
}

// @ is the show time of frame zero, in seconds, relative to this programme
// part (or the start of the full show for all-*). Negative = pre-roll.
export function screenClip(file){
  const match=/^(all|luo|洛城|\d{2})-([a-z0-9-]+)(?:@(-?\d+(?:\.\d+)?))?\.(mp4|webm|m4v)$/i.exec(file.name)
  if(!match)return null
  const prefix=match[1].toLowerCase()
  const city=prefix==='luo'||prefix==='洛城'
  const part=city?luocheng.id:prefix==='all'?-1:Number(prefix)-1
  const surface=match[2].toLowerCase(),offset=Number(match[3]||0)
  if(surface==='venue'&&(part<0||offset!==0))return null
  if(prefix==='00'||(surface==='live'&&part===-1)||(!city&&part>=tracks.length)||!targets.has(surface)||
     !Number.isFinite(offset)||offset>=(city?luocheng.duration:tracks[part]?.duration??total))return null
  return {file,part,surface,offset,duration:Infinity,failed:false}
}

export function matchScreen(clips,face,part,seconds){
  if(!groups.has(face)||(!tracks[part]&&part!==luocheng.id))return null
  for(const id of part===luocheng.id?[part]:[part,-1]){
    const t=seconds+(id<0?tracks[part].start:0)
    for(const target of groups.get(face)){
      const options=clips.get(id+'-'+target)
      const clip=options?.find(c=>!c.failed&&t>=c.offset&&t<c.offset+c.duration)
      if(clip)return {clip,time:t-clip.offset}
    }
  }
  return null
}

// Muted video clocks may start a few frames behind the recording while
// warming a new camera. Re-seeking an already running decoder blanks all
// its faces for a frame. Correct small drifts without changing the audio.
export function followRecording(delta){
  if(Math.abs(delta)<.018)return 1
  const step=Math.min(5,Math.round(Math.abs(delta)*50))
  return 1+Math.sign(delta)*step*.017
}

function player(clip,limit,fail){
  const video=document.createElement('video')
  video.muted=true;video.volume=0;video.playsInline=true;video.preload='auto'
  const url=clip.diskURL||URL.createObjectURL(clip.file)
  let texture=null,disposed=false,starting=false
  let presented=-1
  if((clip.diamondCrop||clip.file.name==='35-venue@0.mp4')&&video.requestVideoFrameCallback){
    const follow=(_,frame)=>{
      if(disposed)return
      presented=frame.mediaTime
      video.requestVideoFrameCallback(follow)
    }
    video.requestVideoFrameCallback(follow)
  }
  let pausedSeek=-1,lastTarget=-1
  const error=()=>{
    if(disposed||clip.failed)return
    clip.failed=true
    fail(clip.file.name)
  }
  video.onerror=error
  // A paused seek may be presented before Three has registered its next
  // video-frame callback. Upload that frame even if playback never starts.
  video.onseeked=()=>{if(texture)texture.needsUpdate=true}
  video.onloadedmetadata=()=>{
    if(!video.videoWidth||Math.max(video.videoWidth,video.videoHeight)>limit||!(video.duration>0))return error()
    clip.duration=video.duration
  }
  video.src=url
  return {
    video,
    get presented(){return presented},
    sync(time,play){
      if(clip.failed||video.readyState<1||time>=clip.duration)return null
      const continuous=play&&lastTarget>=0&&time>=lastTarget&&time-lastTarget<.094
      lastTarget=play?time:-1
      if(!play&&!video.paused)video.pause()
      if(video.seeking)return null
      // Non-zero edit lists (for example an initial 33 ms) cannot be
      // sought to media time zero. Clamp to the first presentable frame.
      const at=video.seekable.length?Math.max(time,video.seekable.start(0)):time
      const delta=at-video.currentTime
      const following=continuous&&texture&&!video.paused&&!video.ended
      const tolerance=following ? .155 : play ? .095 : time<.042 ? .042 : .012
      // Chromium can report duration after seeking into the final displayed
      // frame. Accept only this exact paused request after it has decoded.
      // Otherwise the repeated seeks keep the screen blank at the cut.
      if(play)pausedSeek=-1
      const lastFrame=!play&&video.readyState>=2&&Math.abs(pausedSeek-at)<.0001&&
        at>=clip.duration-1/24&&Math.abs(video.currentTime-clip.duration)<.001
      if(!lastFrame&&(Math.abs(delta)>tolerance||video.ended&&time<clip.duration-.01)){
        pausedSeek=play?-1:at
        if(video.playbackRate!==1)video.playbackRate=1
        video.currentTime=at
        return null
      }
      const rate=following?followRecording(delta):1
      if(Math.abs(video.playbackRate-rate)>.001)video.playbackRate=rate
      if(play&&video.paused&&!video.ended&&!starting){
        starting=true
        video.play().catch(e=>{if(e.name!=='AbortError')error()}).finally(()=>{starting=false})
      }
      if(video.readyState<2)return null
      if(!texture){
        texture=new T.VideoTexture(video)
        texture.needsUpdate=true
      }
      return texture
    },
    dispose(){
      disposed=true
      video.onloadedmetadata=video.onerror=video.onseeked=null
      video.pause();video.removeAttribute('src');video.load()
      texture?.dispose()
      if(!clip.diskURL)URL.revokeObjectURL(url)
    }
  }
}

export function screenTracks(limit,fail){
  const slots=new Map(),clips=new Map(),library=new Map(),players=new Map()
  const nextCuts=new Map(),warming=new Set(),inserts=new WeakMap()
  let yexinClose=false,athenaClose=true,orangeTake=false,duneTake=false
  // Optional close-ups show a different show's wardrobe and blocking.
  // Match only the indexed edits. Replacements and hand-picked files win.
  function useGanzhou(clip){
    const {name,size}=clip.file
    if(!clip.diskURL||size!==recorded[name]?.[0])return false
    if(name==='03-portrait@65.5.mp4')return !yexinClose
    if(orangeTake&&clip.part===24&&clip.surface==='portrait')return true
    if(duneTake&&clip.part===19&&clip.surface==='portrait')return true
    return !athenaClose&&(name==='11-portrait@40.4.mp4'||name==='11-portrait@161.56.mp4')
  }
  function bind(face){
    if(!groups.has(face))throw Error('Unknown display '+face)
    if(!slots.has(face))slots.set(face,{localFeed:{value:null},localActive:{value:0},localCrop:{value:0},localCued:{value:0},
      localCamera:{value:0},localRig:{value:new T.Vector4(0,0,0,0)},localSeams:{value:new T.Vector2()},
      localPendant:{value:new T.Vector4(0,0,0,0)},
      localRect:{value:new T.Vector4(0,0,1,1)},localKeystone:{value:new T.Vector2(0,1)},
      localMap:{value:new T.Vector4(0,0,1,0)},localLower:{value:new T.Vector4()},localSlope:{value:new T.Vector2(0,1)}})
    return slots.get(face)
  }
  function camera(bank,part,time,key){
    const clip=bank.get(part+'-'+key)?.find(c=>!c.failed&&time>=c.offset&&time<c.offset+c.duration)
    return clip?{clip,time:time-clip.offset}:null
  }
  function resolve(face,part,time){
    if(part<0)return null
    for(const bank of [clips,library]){
      // User inserts win. During the six marks keep the moving Ganzhou
      // feed, even when a portrait from another city overlaps the cut.
      if(bank===library&&tracks[part]&&face.startsWith('tower')){
        const t=tracks[part].start+time
        if(finaleActive(t)){
          const last=bank.get(part+'-venue')?.[0]
          if(last&&!last.failed)return {clip:last,dark:true}
          continue
        }
        if(sealAt(t)){
          const clip=bank.get(part+'-venue')?.[0]
          const map=chapterProjection(part)
          if(!map||!clip||clip.failed)continue
          const hold=time>=clip.duration
          return {clip,...map,chapter:true,hold,time:hold?Math.max(0,clip.duration-.04):time}
        }
      }
      const direct=matchScreen(bank,face,part,time)
      if(direct){
        if(bank===library&&direct.clip.surface==='portrait'&&(towerJump(part,time)||useGanzhou(direct.clip))){
          const source=camera(bank,part,time,'venue')
          const shot=source&&projection(part,time,face)
          if(shot&&!shot.dark)return {...source,...shot}
        }
        return direct
      }
      if(faces.includes(face)){
        const wide=camera(bank,part,time,'wide')
        const indexed=bank===library&&(part!==17||wide?.clip.diamondCrop)
        if(wide&&!(indexed&&inCut(wideCuts,part,time)&&camera(bank,part,time,'venue')))
          return {...wide,crop:face.startsWith('short')&&!wide.clip.fullFace}
      }
      // The opening relay is framed in the centre of the joined LED wall.
      // Share its decoder with the towers until a separate camera takes over.
      if(bank===library&&part===31&&face.startsWith('tower')&&time<11.4){
        const intro=camera(bank,part,time,'wide')
        if(intro?.clip.bay==='joined')return {...intro,region:[.433,0,.134,1],mirror:true}
      }
      if(bank===library&&face.startsWith('tower')&&inCut(linkedCuts,part,time)){
        const wall=camera(bank,part,time,'wall')
        if(wall?.clip.seams)return {...wall,region:[part===1&&time>90?.086:.072,.1,.144,.795],mirror:true,linked:true}
      }
      if(face.startsWith('flip-')){
        const strip=camera(bank,part,time,'strip')
        if(strip)return {...strip,crop:face.includes('short')}
      }
      if(faces.includes(face)||face.startsWith('flip-')){
        const wall=camera(bank,part,time,'wall')
        if(wall&&!(wall.clip.rig&&inCut(wallCuts,part,time)&&camera(bank,part,time,'venue'))){
          const rig=wall.clip.rig&&face.startsWith('long')?wallRig(wall.clip.rig,wall.time):null
          return {...wall,rig,crop:face.includes('short')&&!wall.clip.fullFace,region:panelRegion(face)}
        }
      }
      // Only the indexed HD recordings match the measured camera paths.
      // Leave the floor alone. Dedicated edits take precedence.
      if(bank===library){
        if(!/^(long|short|tower|flip-)/.test(face))continue
        const hinged=face.startsWith('flip-')
        if(hinged&&(!tracks[part]||motorsAt(tracks[part].start+time).flip<=.015))continue
        if(tracks[part]&&(sealAt(tracks[part].start+time)||finaleActive(tracks[part].start+time))){
          const last=bank.get(part+'-venue')?.[0]
          if(last&&!last.failed)return {clip:last,dark:true}
          continue
        }
        const source=camera(bank,part,time,'venue')
        const at=insertTime(part,time,face)
        if(source&&at!=null&&at<source.clip.duration){
          // A separate decoder can pre-roll a non-contiguous camera cut.
          // Never seek the currently displayed texture ahead of the cue.
          const original=source.clip
          if(!inserts.has(original))inserts.set(original,{...original})
          const clip=inserts.get(original)
          const shot=projection(part,at,face)
          if(!clip.failed&&shot&&!shot.dark)return {clip,...shot,time:at,insert:true}
        }
        const map=source&&projection(part,time,face)
        if(map){
          if(part===17&&faces.includes(face)&&map.region)
            return {...source,...map,...diamondVenue(map.region),repair:0}
          return {...source,...map}
        }
        if(source&&hinged)return {...source,dark:true}
        // The catalogue rounds each track up to a whole second.
        // Suppress the synthetic programme during the subsecond tail.
        if(!source){
          const last=bank.get(part+'-venue')?.[0]
          if(last&&!last.failed&&time>=last.duration&&time-last.duration<1.05){
            if(songContinues(part)){
              const at=Math.max(0,last.duration-.04),map=projection(part,at,face)
              if(map&&!map.dark)return {clip:last,...map,time:at,hold:true,tail:true}
            }
            return {clip:last,dark:true,tail:true}
          }
        }
        continue
      }
      const live=camera(bank,part,time,'live')
      if(live)return live
    }
    return null
  }
  function sync(part,time,play){
    if(!clips.size&&!library.size&&!players.size)return
    const current=new Map()
    let diamondFrame
    function frame(item){
      if(!item||item.dark)return null
      if(!current.has(item.clip)){
        const {clip}=item
        if(!players.has(clip))players.set(clip,player(clip,limit,fail))
        current.set(clip,players.get(clip).sync(item.time,play&&!item.hold))
      }
      return current.get(item.clip)
    }
    for(const [face,slot] of slots){
      const item=resolve(face,part,time)
      const texture=frame(item)
      if(texture&&item.clip.surface==='venue'&&leapPan(part,item.time)&&!item.insert&&play){
        const shown=players.get(item.clip).presented
        if(leapPan(part,shown)&&Math.abs(item.time-shown)<.17){
          const visible=projection(part,shown,face)
          if(visible&&!visible.dark){
            item.mirror=false
            Object.assign(item,visible)
          }
        }
      }
      if(texture&&item.clip.diamondCrop&&texture.image.videoWidth===1306&&texture.image.videoHeight===288){
        // All four faces share the actual presented frame. A paused seek
        // may finish one browser tick before the video frame callback.
        if(diamondFrame===undefined){
          const {clip}=item,shown=players.get(clip).presented
          const sec=play&&shown>=0&&Math.abs(shown-item.time)<.17?shown:item.time
          diamondFrame=diamondShot(clip.diamondCrop,clip.offset,sec)
        }
        if(diamondFrame)Object.assign(item,diamondFrame)
      }
      slot.pending=!!item&&!item.dark&&!texture
      slot.localFeed.value=texture
      slot.localActive.value=+!!slot.localFeed.value
      // +1 carries the record-sleeve exposure cue. -1 only protects
      // the seam of a pre-rectified two-row texture.
      slot.localCued.value=!texture?0:item.clip.bay==='split'?1:item.clip.bay==='whale'?-1:0
      slot.localCrop.value=+(!!item?.crop&&!!slot.localFeed.value)
      slot.source=slot.localActive.value?item.clip.file.name:''
      slot.chapter=!!item?.chapter
      slot.missing=!!item?.missing
      slot.insert=!!item?.insert
      slot.relay=!!item?.mirror
      slot.linked=!!item?.linked
      if(texture&&item.rig)slot.localRig.value.set(...item.rig)
      else slot.localRig.value.set(0,0,0,0)
      if(texture&&item.pendant)slot.localPendant.value.set(...item.pendant)
      else slot.localPendant.value.set(0,0,0,0)
      if(texture&&item.linked){
        const rows=item.clip.seams,k=2*Math.min(Math.round(item.time*4),rows.length/2-1)
        slot.localSeams.value.set(rows[k],rows[k+1])
      }else slot.localSeams.value.set(0,0)
      slot.localCamera.value=+(item?.clip.surface==='live')
      // Flags are reset even on a paused seek, when no video is ready.
      const mapped=item?.clip.surface==='venue'
      // A pending cut must not expose the procedural backdrop for a frame.
      const blank=slot.pending&&!slot.chapter&&/^(long|short|tower|flip-)/.test(face)
      slot.localMap.value.set(blank||item?.dark?-1:mapped&&texture?(item.bottom?2:1):0,
        item?.repair??0,item?.fit??1,+!!item?.mirror)
      if(item?.bottom){
        slot.localLower.value.set(...item.bottom.region)
        slot.localSlope.value.set(...item.bottom.keystone)
      }
      if(slot.localCamera.value)audienceCrop(slot,face,part,time)
      else{
        slot.localRect.value.set(...(item?.region??[0,0,1,1]))
        slot.localKeystone.value.set(...(item?.keystone??[0,1]))
      }
    }
    // Prime a maximum of two distinct cameras in the last 750 ms.
    // A seek or pause discards the staged players. They never supply a
    // visible frame before their own timestamp, including on reverse seeks.
    warming.clear()
    if(play&&part>=0){
      function prime(id,after,through){
        for(const clip of nextCuts.get(id)??[]){
          if(warming.size===2||clip.offset>through)break
          if(clip.offset<=after||clip.failed||current.has(clip))continue
          if(useGanzhou(clip)&&camera(library,id,clip.offset,'venue'))continue
          if(!players.has(clip))players.set(clip,player(clip,limit,fail))
          players.get(clip).sync(0,false)
          warming.add(clip)
        }
      }
      prime(part,time,time+.75)
      // A cut can return to a clip whose clock started several minutes
      // ago, including a portrait hidden by a chapter mark. Pre-roll
      // that exact clock rather than briefly displaying its first frame.
      for(const face of slots.keys()){
        if(warming.size>=2)break
        const next=resolve(face,part,time+.56),clip=next?.clip
        if(!clip||next.dark||next.hold||clip.part!==part||clip.offset>time||
           current.has(clip)||warming.has(clip)||!clip.diskURL)continue
        if(!players.has(clip))players.set(clip,player(clip,limit,fail))
        players.get(clip).sync(Math.max(0,next.time-.56),true)
        warming.add(clip)
      }
      // 定 and 慧 span a recording cut. Audio files can finish a fraction of
      // a second before the rounded duration in the show catalogue.
      if((part===12||part===18||songContinues(part))&&time>=tracks[part].duration-1.55)
        prime(part+1,-Infinity,0)
      // The last two marks need both wall decoders and the tower. Prepare
      // the tower separately so a busy main wall cannot evict it at a cut.
      if(tracks[part+1]&&time>=tracks[part].duration-1.55&&
         (songContinues(part)||sealAt(tracks[part+1].start))){
        const clip=library.get((part+1)+'-venue')?.[0]
        if(clip&&!clip.failed&&!current.has(clip)){
          if(!players.has(clip))players.set(clip,player(clip,limit,fail))
          players.get(clip).sync(0,false)
          warming.add(clip)
        }
      }
    }
    for(const [clip,p] of players)if(!current.has(clip)&&!warming.has(clip)){
      p.dispose()
      players.delete(clip)
    }
  }
  function clear(){
    sync(-1,0,false)
    clips.clear()
  }
  function add(files,bank=clips){
    let count=0
    for(const file of files){
      const c=screenClip(file)
      if(!c)continue
      if(c.surface==='venue'&&(bank!==library||!recorded[file.name]||recorded[file.name][0]!==file.size))continue
      const key=c.part+'-'+c.surface
      if(bank===library){
        if(!file.url?.startsWith('file:///')&&!(globalThis.concert?.mobile&&file.url?.startsWith('blob:')))continue
        if(c.surface==='live')continue
        c.diskURL=file.url
        const known=recorded[file.name]
        if(known&&file.size===known[0]){
          c.duration=known[1]
          c.rig=rigPaths[file.name]
          c.diamondCrop=diamondCrops[file.name]
          c.seams=seamRows[file.name]
          c.fullFace=['21-wall@170.47.mp4','19-wide@363.mp4','20-wide@0.mp4'].includes(file.name)
          if(c.part===31&&c.surface==='wide')c.bay=c.offset===0?'joined':'split'
          if(file.name==='35-wide@138.12.mp4')c.bay='whale'
        }
      }
      const list=(bank.get(key)??[]).filter(old=>old.offset!==c.offset)
      bank.set(key,list.concat(c).sort((a,b)=>b.offset-a.offset))
      count++
    }
    return count
  }
  function scan(files){
    library.clear()
    nextCuts.clear()
    const loaded=add(files,library)
    for(const edits of library.values())for(const clip of edits){
      if(!Number.isFinite(clip.duration)||clip.surface==='venue')continue
      if(!nextCuts.has(clip.part))nextCuts.set(clip.part,[])
      nextCuts.get(clip.part).push(clip)
    }
    for(const list of nextCuts.values())list.sort((a,b)=>a.offset-b.offset)
    return loaded
  }
  // Dress to the indexed stage insert, not the last decoded texture.
  // Bridge very short cutaways within an outfit (e.g. the crowd in 意外).
  function wardrobeClose(id,t){
    if(matchScreen(clips,'tower1a',id,t))return false
    if(towerCuts[id]?.some(([a,b])=>b-a>=10&&t>=a&&t<b))return false
    const known=library.get(id+'-portrait')
    if(!known)return false
    let end=-Infinity,start=Infinity
    function include(list,shift){
      for(const c of list??[]){
        if(c.failed||c.file.size!==recorded[c.file.name]?.[0]||useGanzhou(c))continue
        const from=c.offset+shift,to=from+c.duration
        if(t>=from&&t<to)return true
        if(t<from)start=Math.min(start,from)
        if(t>=to)end=Math.max(to,end)
      }
      return false
    }
    if(include(known,0))return true
    // 演员 is one performance split between audio files. Only bridge cuts
    // flanked by two known inserts. A missing source never implies a costume.
    if(id===32&&t>1076)include(library.get('33-portrait'),1079)
    if(id===33&&t<2)include(library.get('32-portrait'),-1079)
    return start-end<=(id===18?23:14)
  }
  const count=map=>[...map.values()].reduce((n,list)=>n+list.length,0)
  const api={bind,sync,add,clear,scan,wardrobeClose,get size(){return count(clips)},get disk(){return count(library)},
    get yexinClose(){return yexinClose},
    set yexinClose(on){yexinClose=!!on},
    get athenaClose(){return athenaClose},
    set athenaClose(on){athenaClose=!!on},
    get orangeTake(){return orangeTake},
    set orangeTake(on){orangeTake=!!on},
    set duneTake(on){duneTake=!!on},
    source(face){return slots.get(face)?.source||''},
    feedMode(face){
      const s=slots.get(face),m=s?.localMap.value
      if(!m)return ''
      if(m.x<0)return s.pending?'正在对时':s.missing?'机位移出':'熄屏'
      if(s.insert)return '邻近镜头'
      if(s.linked)return '联屏取景'
      if(s.relay)return '同场转播'
      if(!m.x)return ''
      if(s.chapter)return '现场单字'
      if(m.x===2)return '上下分层'
      return s.localCrop.value?'中央裁切':'现场取景'
    },
    crops(){return [...slots].filter(([,s])=>s.localCrop.value).map(([face])=>face)},
    active(){return [...slots].filter(([,s])=>s.localActive.value).map(([face])=>face)}}
  DEV_ONLY: {
    api.prepare=async(part,time)=>{
      // A cold video decoder can take longer than 360 short polls on a busy GPU.
      // Bound the offline frame check by elapsed time and still require a decoded frame.
      const deadline=performance.now()+30000
      while(performance.now()<deadline){
        sync(part,time,false)
        if(!players.size||[...slots].every(([face,slot])=>!slot.pending||!resolve(face,part,time)))return
        await new Promise(resolve=>setTimeout(resolve,8))
      }
      const diag=Array.from(players,([c,p])=>[c.file.name,p.video.currentTime,p.video.readyState,p.video.seeking,c.duration])
      throw Error('Screen seek timeout '+part+' at '+time+' '+JSON.stringify(diag))
    }
    api.route=resolve
    api.inspect=()=>({
      dark:[...slots].filter(([,s])=>s.localMap.value.x<0).map(([name])=>name),
      inserts:[...slots].filter(([,s])=>s.insert&&s.localActive.value).map(([name])=>name),
      shared:[...slots].filter(([,s])=>s.localMap.value.w>0).map(([name])=>name),
      rig:[...slots].filter(([,s])=>s.localRig.value.x>0).map(([name])=>name),
      faces:api.active(),crops:api.crops(),pending:[...slots.values()].some(s=>s.pending),files:Object.fromEntries(api.active().map(f=>[f,api.source(f)])),
      sizes:Object.fromEntries([...players].map(([clip,p])=>[clip.file.name,[p.video.videoWidth,p.video.videoHeight]])),
      primed:[...warming].map(c=>[c.file.name,players.get(c).video.readyState]),
      playing:[...players].filter(([c])=>!warming.has(c)).map(([clip,p])=>[clip.file.name,p.video.currentTime,!p.video.paused,p.video.muted])
    })
  }
  return api
}
