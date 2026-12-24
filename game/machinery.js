// Absolute cue sheet. The first column is the one-based part in the
// Ganzhou recording, including the interludes. Holds span song boundaries.
// Camera cuts, dark intervals and pickup heights are estimates.
export const movements={
  // [part, start seconds, end seconds, target, optional end part,
  //  optional pickup and delivery velocities in fader units/second]
  flip:[
    // The red lower leaves are already moving under the band in P07.
    // The chandelier reaches the bottom row before the cut to 痴.
    [3,253,8,0,4],[7,272,319,1],[9,231,7,0,10],
    // P10 03:45 shows the lit forearm under the sea. By P11 00:22
    // the palm crosses the two levels. The hidden pickup is estimated.
    [10,194,225,1],[16,8,48,0],
    [19,276,319,1],[20,171,213,0],[20,323,368,1],[22,4,47,0],
    [36,63,103,1]
  ],
  fly:[
    [3,20,53,.5],[7,274,340,0],[9,3,55,.5],
    [10,246,19.84,0,11],
    // P13, Ganzhou wide. The two 3-row bays travel together at first.
    // The 2-row leaf stays up. The main slot is ~1.6 m at 20 s and
    // ~6.2 m at 66 s, then narrows to ~3 m just before the break.
    [13,2,66,.5],[13,215.7,246.68,.275],[13,249,273,0],
    [16,10,46,.5],[19,282,337,.79],[20,194,237,.61],
    [20,311,366,.5],[20,380,9,0,21],[22,5,46,.5],
    [36,51,87,0]
  ],
  lift:[
    [6,0,5,1],[6,146,162,0],
    // Ganzhou: above the fixed lower leaf, the lit edge rises from
    // ~1.3 m at 20 s through ~2.4 m at 31 s to ~2.9 m at 39 s.
    // Match the velocity at first light. The hidden pickup is inferred.
    [13,0,11.04,.526,13,0,.012],[13,11.04,39.46,1,13,.012,0],[13,251,273,0],
    [32,147,170,1],[32,203,226,0],
    [36,76,92,.82],[36,110,133,0]
  ],
  // The dwell between the old city and the ruins crosses a file boundary.
  gap:[[13,212,222,.19],[13,249,258,0],[19,272,337,1],[20,220,264,0],[32,14.8,29.4,1],[32,287.9,291.6,0],
    [35,81,105,1],[35,336,350,0]],
  // Never cycle the unloaded cradles between songs. Lower in the dark
  // and return above the sightline before the next open-floor number.
  platform:[
    [2,122,168,.48],[3,198,245,1],
    [8,109,168,.36],[9,167,219,1],
    [11,148,182,.6],[12,362,388,1],
    [14,32,78,.52],[15,162,212,1],
    [21,38,87,.57],[21,132,183,1]
  ]
}
export function machinery(tracks){
  const curves=Object.entries(movements).map(([name,keys])=>{
    let value=({flip:1,fly:0,lift:0,gap:0,platform:1})[name]
    let end=-1
    const points=keys.map(([n,start,stop,to,m=n,v0=0,v1=0])=>{
      const a=tracks[n-1].start+start,b=tracks[m-1].start+stop
      if(!(end<=a&&a<b&&start<tracks[n-1].duration&&stop<=tracks[m-1].duration))throw Error('Bad cue '+name+' P'+n)
      const point={a,b,from:value,to,v0,v1}
      value=to;end=b
      return point
    })
    return {name,points}
  })
  return t=>{
    const result={}
    for(const {name,points} of curves){
      let value=points[0].from
      for(const {a,b,from,to,v0,v1} of points){
        if(t<=a)break
        if(t>=b){value=to;continue}
        const x=(t-a)/(b-a),r=.09
        if(name==='lift'){
          // Cubic Hermite. Zero terminal velocities give a soft stop.
          value=from+(to-from)*x*x*(3-2*x)+(b-a)*x*(1-x)*(v0*(1-x)-v1*x)
        }else{
          // Constant cruise with short acceleration and braking ramps.
          const u=x<r?x*x/(2*r*(1-r)):x>1-r?1-(1-x)**2/(2*r*(1-r)):(x-r/2)/(1-r)
          value=from+(to-from)*u
        }
        break
      }
      result[name]=value
    }
    return result
  }
}
