import { dice, bough, mirror } from './lake.js'
import { levels } from './levels.mjs'
const colors = [
  ['#492646', '#f38761', '#ffdb85', '#482336', '#fff2ac'],
  ['#102a4a', '#53a4a4', '#e0c88e', '#123747', '#fff4c6'],
  ['#311748', '#ba4763', '#fb9566', '#321632', '#ffc986'],
  ['#101544', '#3b65aa', '#7fc5df', '#0b1b3a', '#e1fcff'],
]
const circle = (c, x, y, r, ink) => {
  c.fillStyle = ink
  c.beginPath()
  c.arc(x, y, r, 0, Math.PI * 2)
  c.fill()
}
// The four painted miniature panoramas are also the letterhead of each print.
function panorama(c, i) {
  const act = i >> 2,
    [top, mid, low, ink, orb] = colors[act],
    rand = dice(i * 571 + 213)
  const bank = 263,
    sun = 680 + 60 * (i % 4),
    h = 340
  let g = c.createLinearGradient(0, 0, 0, h)
  for (const [at, col] of [
    [0, top],
    [0.49, mid],
    [0.77, low],
    [0.78, mid],
    [1, ink],
  ])
    g.addColorStop(at, col)
  c.fillStyle = g
  c.fillRect(0, 0, 1120, h)
  for (let j = 0; j < 100; j++)
    circle(c, rand() * 1120, rand() * 164, rand() * 1.75, orb + '96')
  for (let j = 0; j < 3; j++) circle(c, sun, 134, 126 - j * 14, orb + '18')
  circle(c, sun, 134, 79, orb)
  for (let j = 0; j < 3; j++) {
    c.fillStyle = ink + ['32', '48', '79'][j]
    c.beginPath()
    c.moveTo(0, bank)
    const phase = rand() * 5
    for (let x = 0; x <= 1130; x += 5)
      c.lineTo(
        x,
        151 +
          j * 29 +
          Math.sin(x * 0.012 + phase) * 24 +
          Math.cos(x * 0.029 + phase) * 8 +
          rand() * 6,
      )
    c.lineTo(1120, bank)
    c.fill()
  }
  function house(x, y, w, h, roof) {
    c.save()
    c.translate(x, y)
    c.fillStyle = ink
    c.fillRect(-w / 2, -h, w, h + 1)
    c.fillRect(-w * 0.58, -h, w * 1.16, 5)
    if (roof) {
      c.beginPath()
      c.moveTo(-w * 0.48, -h)
      c.bezierCurveTo(
        -w * 0.68,
        -h - w * 0.37,
        -w * 0.12,
        -h - w * 0.35,
        0,
        -h - w * 0.61,
      )
      c.bezierCurveTo(
        w * 0.12,
        -h - w * 0.35,
        w * 0.68,
        -h - w * 0.37,
        w * 0.48,
        -h,
      )
      c.fill()
      c.fillRect(-1, -h - w * 0.85, 2, w * 0.34)
      circle(c, 0, -h - w * 0.68, w * 0.042, ink)
    }
    for (let n = -1; n <= 1; n++) {
      c.fillStyle = rand() > 0.36 ? '#ffce8c' : mid
      c.beginPath()
      const x = w * n * 0.28,
        r = w * 0.073
      c.moveTo(x - r, -h * 0.23)
      c.lineTo(x - r, -h * 0.62)
      c.quadraticCurveTo(x - r, -h * 0.72, x, -h * 0.79)
      c.quadraticCurveTo(x + r, -h * 0.72, x + r, -h * 0.62)
      c.lineTo(x + r, -h * 0.23)
      c.fill()
    }
    c.restore()
  }
  for (let x = 0; x < 1120; x += 30)
    house(x, bank, 33 + rand() * 24, 16 + rand() * 40, rand() > 0.6)
  for (const x of [sun + 35, 231 + 35 * act]) {
    house(x, bank, 118, 79, true)
    for (const k of [-1, 1]) {
      house(x + k * 83, bank, 47, 104, true)
      house(x + k * 137, bank, 23, 70, true)
    }
  }
  for (let j = 0; j < 6; j++) {
    const x = 490 + rand() * 200,
      y = rand() * 72 + 60
    c.strokeStyle = ink
    c.lineWidth = 2
    c.beginPath()
    c.moveTo(x - 11, y - 4)
    c.quadraticCurveTo(x - 5, y - 6, x, y)
    c.quadraticCurveTo(x + 6, y - 7, x + 13, y - 4)
    c.stroke()
  }
  // The same blue doorway returns in each act. The last print has two lit panes.
  const x = 231 + 35 * act
  c.fillStyle = ink
  c.fillRect(x - 43, bank - 75, 86, 75)
  c.fillStyle = '#2787ac'
  c.beginPath()
  c.moveTo(x - 18, bank)
  c.lineTo(x - 18, bank - 27)
  c.quadraticCurveTo(x - 18, bank - 36, x, bank - 48)
  c.quadraticCurveTo(x + 18, bank - 36, x + 18, bank - 27)
  c.lineTo(x + 18, bank)
  c.fill()
  c.fillStyle = '#123550'
  c.fillRect(x - 1, bank - 46, 2, 46)
  for (const offset of [-10, 10]) {
    c.fillStyle = offset < 0 || i === 15 ? '#fff1ad' : '#211f35'
    c.fillRect(x + offset - 7, bank - 74, 14, 18)
  }
  mirror(c, 1120, h, bank, sun, 85, act === 3, true)
  bough(c, 0, -20, 1.15, 11, -1)
  bough(c, 1120, -22, 0.8, 22)
}
export function illustrate(i) {
  const v = document.querySelector('#view')
  panorama(v.getContext('2d'), i)
  v.parentElement.hidden = false
}
export function souvenir(stage, chapter, route, players, flawless, day) {
  const sheet = document.createElement('canvas')
  sheet.width = 1200
  sheet.height = 1500
  const c = sheet.getContext('2d')
  const ink = colors[stage >> 2][3],
    gold = '#e6b774'
  c.fillStyle = ink
  c.fillRect(0, 0, 1200, 1500)
  c.lineWidth = 2
  c.strokeStyle = gold
  for (const d of [30, 40]) c.strokeRect(d, d, 1200 - d * 2, 1500 - d * 2)
  c.save()
  c.translate(40, 40)
  c.beginPath()
  c.rect(0, 0, 1120, 340)
  c.clip()
  panorama(c, stage)
  c.restore()
  const center = (s, y, font, col = '#fff2cc', x = 600) => {
    c.fillStyle = col
    c.textAlign = 'center'
    c.font = font
    c.fillText(s, x, y, 1040)
  }
  center('P A R C H H A I    /    ' + chapter, 490, '30px J', gold)
  center(day?.boat ? 'Paper Boats' : day ? 'Daily Lake' : levels[stage][0], 633, '114px CG')
  // Draw the traversed route, including both paths if the Keepers took turns.
  const width = Math.max(...route.map((q) => q.x)),
    height = Math.max(...route.map((q) => q.z))
  const size = 313 / Math.max(height, width)
  const xy = (q) => [
    600 + (q.x - width / 2) * size,
    896 + (q.z - height / 2) * size,
  ]
  for (let j = players; j < route.length; j++) {
    const a = route[j - players],
      b = route[j]
    c.strokeStyle = j % players ? '#8addff' : '#ffcf83'
    c.lineWidth = 6
    c.beginPath()
    c.moveTo(...xy(a))
    c.lineTo(...xy(b))
    c.stroke()
  }
  for (const stone of new Set(route)) {
    const tone =
      stone.kind === 'T'
        ? '#8addff'
        : stone.kind === 'G'
          ? '#fffbd3'
          : '#ffcf83'
    circle(c, ...xy(stone), 13, tone)
    if (!'STG'.includes(stone.kind)) circle(c, ...xy(stone), 8, ink)
  }
  c.font = '49px CG'
  const prose = day?.line ?? levels[stage][2],
    words = prose.split(' ')
  let lines = [prose]
  if (c.measureText(prose).width > 920) {
    let balance = Infinity
    for (let k = 1; k < words.length; k++) {
      const a = words.slice(0, k).join(' '),
        b = words.slice(k).join(' ')
      const score =
        Math.abs(c.measureText(a).width - c.measureText(b).width) -
        (/[.!?]$/.test(a) ? 300 : 0)
      if (score < balance) {
        lines = [a, b]
        balance = score
      }
    }
  }
  lines.forEach((line, j) =>
    center(line, 1210 + 56 * (j - (lines.length - 1) * 0.5), '49px CG'),
  )
  center(
    route.length -
      players +
      ' CROSSINGS     /     ' +
      (flawless ? 'GOLD' : 'COMPLETE'),
    1387,
    '27px J',
    gold,
  )
  const save = document.createElement('a')
  save.href = sheet.toDataURL('image/png')
  save.download = 'Parchhai-' + chapter + '.png'
  save.click()
}

// A spoiler-free souvenir of the entire journey. Map dots encode only the
// printed board. No hint or winning move is ever written to the sheet.
export function atlas(cleared, gold) {
  const sheet = document.createElement('canvas')
  sheet.width = 1440
  sheet.height = 2000
  const c = sheet.getContext('2d')
  const paper = '#1b142b', gilt = '#efbf79', ivory = '#ffeac4'
  c.fillStyle = paper
  c.fillRect(0, 0, sheet.width, sheet.height)
  c.strokeStyle = gilt
  c.lineWidth = 2
  for (const m of [32, 43]) c.strokeRect(m, m, 1440 - 2*m, 2000 - 2*m)
  c.textAlign = 'center'
  function type(text, x, y, font, ink = ivory) {
    c.fillStyle = ink
    c.font = font
    c.fillText(text, x, y)
  }
  type('Parchhai', 720, 182, '125px CG')
  type('A T L A S    O F    T H E    L A K E', 720, 246, '26px J', gilt)
  const acts = ['Sunrise', 'Signs', 'Dusk', 'Twins']
  for (let act = 0; act < 4; act++) {
    const top = 308 + 375 * act
    const mini = document.createElement('canvas')
    mini.width = 1120
    mini.height = 340
    panorama(mini.getContext('2d'), act * 4 + 3)
    // Show the middle of the panoramic engraving at its original aspect ratio.
    c.drawImage(mini, 0, 94, 1120, 184, 92, top, 1256, 206)
    const shade = c.createLinearGradient(92, 0, 640, 0)
    shade.addColorStop(0, paper + 'f8')
    shade.addColorStop(1, paper + '00')
    c.fillStyle = shade
    c.fillRect(92, top, 550, 206)
    type(acts[act], 246, top + 122, '62px CG')
    for (let j = 0; j < 4; j++) {
      const i = act * 4 + j, [name, rows] = levels[i]
      const x = 249 + 314*j
      const ink = gold.has(i) ? gilt : cleared.has(i) ? ivory : '#af9398'
      for (let r = 0; r < rows.length; r++) {
        for (const [col, mark] of [...rows[r]].entries()) {
          if (mark === '.') continue
          circle(c, x + (col-(rows[r].length-1)/2)*20,
            top + 262 + (r-(rows.length-1)/2)*18, 'STG'.includes(mark) ? 6 : 3.8,
            mark === 'T' ? '#83e1ee' : mark === 'S' ? '#ff8e70' : ink)
        }
      }
      type(name, x, top+343, '34px CG', ink)
      if (cleared.has(i)) {
        c.save()
        c.translate(x + 70, top + 262)
        c.rotate(Math.PI/4)
        c.strokeStyle = c.fillStyle = ink
        if (gold.has(i)) c.fillRect(-7, -7, 14, 14)
        else c.strokeRect(-7, -7, 14, 14)
        c.restore()
      }
    }
  }
  type(cleared.size + '  /  16   C H A P T E R S       ·       ' +
    gold.size + '   G O L D', 720, 1904, '27px J', gilt)
  const a = document.createElement('a')
  a.href = sheet.toDataURL('image/png')
  a.download = 'Parchhai-Atlas.png'
  a.click()
}

// An invitation shows the question. Only a completed game prints the route.
export function boatCard(draft, code) {
  const card = document.createElement('canvas')
  card.width = 1080
  card.height = 1440
  const c = card.getContext('2d')
  const twin = draft.includes('T')
  const gold = '#ffd699'
  c.fillStyle = '#1a142b'
  c.fillRect(0,0,1080,1440)
  c.strokeStyle = '#c49964'
  c.lineWidth = 2
  for(const edge of [24,34]) c.strokeRect(edge,edge,1080-2*edge,1440-2*edge)
  const header=document.createElement('canvas')
  header.width=1120
  header.height=340
  panorama(header.getContext('2d'),twin?15:7)
  c.drawImage(header,44,44,992,301)
  c.textAlign='center'
  function center(text,y,font,col=gold) {
    c.font=font
    c.fillStyle=col
    c.fillText(text,540,y,940)
  }
  center('P A R C H H A I     /     P A P E R   B O A T S',425,'27px J')
  center(twin?'Carry two lights home':'A lake for you',537,'88px CG','#fff1d9')
  const count=Number(draft[16])
  center(count===0?'No long shadows':count===1?'One long shadow':'Two long shadows',605,'32px J')
  for(let i=0;i<16;i++) {
    const x=330+(i%4)*140, y=700+(i>>2)*124, mark=draft[i]
    if(mark==='.') {
      circle(c,x,y,4,'#956d7e')
      continue
    }
    const tone = 'Tx'.includes(mark) ? '#8ce4ff' : mark==='S' ? '#ff8b5c' : gold
    circle(c,x,y,46,tone)
    circle(c,x,y,43,'#302035')
    if (mark==='o') circle(c,x,y,14,gold)
    else {
      c.fillStyle=tone
      c.font='42px J'
      c.fillText(mark==='x'?'×':mark==='G'?'G':mark==='S'?'S':mark==='T'?'M':'+',x,y+14)
    }
  }
  center(code,1240,'70px J','#fff1d9')
  center('Open Paper Boats in Parchhai and enter this code.',1312,'34px J')
  center('S   Sun    /    '+(twin?'M   Moon    /    ':'')+'G   Gate    /    +   Straight    /    ×   Diagonal',1367,'25px J','#f2cebb')
  const a=document.createElement('a')
  a.href=card.toDataURL('image/png')
  a.download='Paper-Boat-'+code+'.png'
  a.click()
}
