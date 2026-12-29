import { plate, vista, ensurePainting, paintings } from './paintings.js'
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
function panorama(c, i) {
  vista(c, i >> 2, 0, 0, 1120, 340)
}
export function illustrate(i, story = false) {
  const v = document.querySelector('#view')
  v.parentElement.hidden = false
  v.parentElement.classList.toggle('scene', story)
  v.width = story ? 756 : 1120
  v.height = story ? 500 : 340
  const render = () => {
    if (v.dataset.page !== String(i) + story) return
    if (story) plate(v.getContext('2d'), i, 0, 0, 756, 500)
    else panorama(v.getContext('2d'), i)
  }
  v.dataset.page = String(i) + story
  v.ariaLabel = story ? levels[i][2] : 'The city across the lake'
  const key = story ? 'pages' : 'horizons'
  if (paintings[key]) render()
  else ensurePainting(key).then(render)
}
export async function souvenir(stage, chapter, route, players, flawless, day) {
  await Promise.all([ensurePainting('horizons'), ensurePainting('pages')])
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
  if (day) panorama(c, stage)
  else {
    // Surround the central miniature with a subdued glimpse of its shore.
    panorama(c, stage)
    c.fillStyle = '#170d23ab'
    c.fillRect(0, 0, 1120, 340)
    c.fillStyle = '#e6b774'
    c.fillRect(300, 0, 520, 340)
    plate(c, stage, 303, 0, 514, 340)
  }
  c.restore()
  const center = (s, y, font, col = '#fff2cc', x = 600) => {
    c.fillStyle = col
    c.textAlign = 'center'
    c.font = font
    c.fillText(s, x, y, 1040)
  }
  center('P A R C H H A I    /    ' + chapter, 490, '30px J', gold)
  center(
    day?.tug != null
      ? day.name
      : day?.boat
        ? 'Paper Boats'
        : day
          ? 'Daily Lake'
          : levels[stage][0],
    633,
    '114px CG',
  )
  // Draw the traversed route, including both paths if the Keepers took turns.
  const width = Math.max(...route.map((q) => q.x)),
    height = Math.max(...route.map((q) => q.z))
  const size = 313 / Math.max(height, width)
  const xy = (q) => [600 + (q.x - width / 2) * size, 896 + (q.z - height / 2) * size]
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
    const tone = stone.kind === 'T' ? '#8addff' : stone.kind === 'G' ? '#fffbd3' : '#ffcf83'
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
    route.length - players + ' CROSSINGS     /     ' + (flawless ? 'GOLD' : 'COMPLETE'),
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
export async function atlas(cleared, gold) {
  await ensurePainting('horizons')
  const sheet = document.createElement('canvas')
  sheet.width = 1440
  sheet.height = 2000
  const c = sheet.getContext('2d')
  const paper = '#1b142b',
    gilt = '#efbf79',
    ivory = '#ffeac4'
  c.fillStyle = paper
  c.fillRect(0, 0, sheet.width, sheet.height)
  c.strokeStyle = gilt
  c.lineWidth = 2
  for (const m of [32, 43]) c.strokeRect(m, m, 1440 - 2 * m, 2000 - 2 * m)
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
      const i = act * 4 + j,
        [name, rows] = levels[i]
      const x = 249 + 314 * j
      const ink = gold.has(i) ? gilt : cleared.has(i) ? ivory : '#af9398'
      for (let r = 0; r < rows.length; r++) {
        for (const [col, mark] of [...rows[r]].entries()) {
          if (mark === '.') continue
          circle(
            c,
            x + (col - (rows[r].length - 1) / 2) * 20,
            top + 262 + (r - (rows.length - 1) / 2) * 18,
            'STG'.includes(mark) ? 6 : 3.8,
            mark === 'T' ? '#83e1ee' : mark === 'S' ? '#ff8e70' : ink,
          )
        }
      }
      type(name, x, top + 343, '34px CG', ink)
      if (cleared.has(i)) {
        c.save()
        c.translate(x + 70, top + 262)
        c.rotate(Math.PI / 4)
        c.strokeStyle = c.fillStyle = ink
        if (gold.has(i)) c.fillRect(-7, -7, 14, 14)
        else c.strokeRect(-7, -7, 14, 14)
        c.restore()
      }
    }
  }
  type(
    cleared.size + '  /  16   C H A P T E R S       ·       ' + gold.size + '   G O L D',
    720,
    1904,
    '27px J',
    gilt,
  )
  const a = document.createElement('a')
  a.href = sheet.toDataURL('image/png')
  a.download = 'Parchhai-Atlas.png'
  a.click()
}

// An invitation shows the question. Only a completed game prints the route.
export async function boatCard(draft, code) {
  await ensurePainting('horizons')
  const card = document.createElement('canvas')
  card.width = 1080
  card.height = 1440
  const c = card.getContext('2d')
  const twin = draft.includes('T')
  const gold = '#ffd699'
  c.fillStyle = '#1a142b'
  c.fillRect(0, 0, 1080, 1440)
  c.strokeStyle = '#c49964'
  c.lineWidth = 2
  for (const edge of [24, 34]) c.strokeRect(edge, edge, 1080 - 2 * edge, 1440 - 2 * edge)
  const header = document.createElement('canvas')
  header.width = 1120
  header.height = 340
  panorama(header.getContext('2d'), twin ? 15 : 7)
  c.drawImage(header, 44, 44, 992, 301)
  c.textAlign = 'center'
  function center(text, y, font, col = gold) {
    c.font = font
    c.fillStyle = col
    c.fillText(text, 540, y, 940)
  }
  center('P A R C H H A I     /     P A P E R   B O A T S', 425, '27px J')
  center(twin ? 'Carry two lights home' : 'A lake for you', 537, '88px CG', '#fff1d9')
  const count = Number(draft[16])
  center(
    count === 0 ? 'No long shadows' : count === 1 ? 'One long shadow' : 'Two long shadows',
    605,
    '32px J',
  )
  for (let i = 0; i < 16; i++) {
    const x = 330 + (i % 4) * 140,
      y = 700 + (i >> 2) * 124,
      mark = draft[i]
    if (mark === '.') {
      circle(c, x, y, 4, '#956d7e')
      continue
    }
    const tone = 'Tx'.includes(mark) ? '#8ce4ff' : mark === 'S' ? '#ff8b5c' : gold
    circle(c, x, y, 46, tone)
    circle(c, x, y, 43, '#302035')
    if (mark === 'o') circle(c, x, y, 14, gold)
    else {
      c.fillStyle = tone
      c.font = '42px J'
      c.fillText(
        mark === 'x'
          ? '×'
          : mark === 'G'
            ? 'G'
            : mark === 'S'
              ? 'S'
              : mark === 'T'
                ? 'M'
                : '+',
        x,
        y + 14,
      )
    }
  }
  center(code, 1240, '70px J', '#fff1d9')
  center('Open Paper Boats in Parchhai and enter this code.', 1312, '34px J')
  center(
    'S   Sun    /    ' +
      (twin ? 'M   Moon    /    ' : '') +
      'G   Gate    /    +   Straight    /    ×   Diagonal',
    1367,
    '25px J',
    '#f2cebb',
  )
  const a = document.createElement('a')
  a.href = card.toDataURL('image/png')
  a.download = 'Paper-Boat-' + code + '.png'
  a.click()
}
