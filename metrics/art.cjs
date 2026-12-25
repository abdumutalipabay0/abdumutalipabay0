const { GIFEncoder } = require('gifenc')
const { PNG } = require('pngjs')
const assert = require('node:assert/strict')

// Each scene uses its own palette, seeded star field and integer pixel grid.
const scenes = { itwalks: [600, 129, 2, 48, 16], soup: [256, 116, 3, 30, 10], ayqyn: [256, 116, 3, 40, 10] }

function render(name, stats) {
  const [W, H, scale, N, fps] = scenes[name]
  const L = W * H,
    pal = [],
    lookup = new Map()
  let img = new Uint8Array(L),
    seed = 128,
    R = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296,
    ri = (a, b) => a + Math.floor(R() * (b - a + 1)),
    rnd = Math.round
  function color(a) {
    if (typeof a === 'number') return a
    if (!lookup.has(a)) {
      const i = pal.length
      pal.push(a.match(/../g).map((v) => parseInt(v, 16)))
      lookup.set(a, i)
    }
    return lookup.get(a)
  }
  function blend(a, b, t) {
    a = pal[color(a)]
    b = pal[color(b)]
    return color(
      a
        .map((v, i) =>
          rnd(v * (1 - t) + b[i] * t)
            .toString(16)
            .padStart(2, '0'),
        )
        .join(''),
    )
  }
  function pixel(x, y, c) {
    x = rnd(x)
    y = rnd(y)
    if (x >= 0 && x < W && y >= 0 && y < H) img[y * W + x] = color(c)
  }
  function rect(x, y, w, h, c) {
    x = rnd(x)
    y = rnd(y)
    w = rnd(w)
    h = rnd(h)
    let col = color(c)
    if (w < 1 || x >= W || x + w <= 0) return
    for (let j = Math.max(0, y); j < Math.min(H, y + h); j++)
      img.fill(col, j * W + Math.max(0, x), j * W + Math.min(W, x + w))
  }
  function ellipse(x, y, rx, ry, c) {
    x = rnd(x)
    y = rnd(y)
    for (let j = -Math.floor(ry); j <= ry; j++) {
      let k = rnd(rx * Math.sqrt(1 - (j * j) / (ry * ry)))
      rect(x - k, y + j, k * 2 + 1, 1, c)
    }
  }
  function line(x0, y0, x1, y1, c, r = 0) {
    let n = Math.max(1, Math.ceil(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0))))
    for (let i = 0; i <= n; i++) {
      let x = x0 + ((x1 - x0) * i) / n,
        y = y0 + ((y1 - y0) * i) / n
      if (r) ellipse(x, y, r, r, c)
      else pixel(x, y, c)
    }
  }
  function poly(pts, c) {
    let y = pts.map((p) => p[1])
    for (let j = Math.floor(Math.min(...y)); j <= Math.max(...y); j++) {
      let hits = []
      for (let i = 0; i < pts.length; i++) {
        let [a, b] = pts[i],
          [d, e] = pts[(i + 1) % pts.length]
        if ((b <= j && e > j) || (e <= j && b > j)) hits.push(a + ((d - a) * (j - b)) / (e - b))
      }
      hits.sort((a, b) => a - b)
      for (let i = 0; i < hits.length - 1; i += 2)
        rect(rnd(hits[i]), j, rnd(hits[i + 1]) - rnd(hits[i]) + 1, 1, c)
    }
  }
  const ink = '16162f',
    white = 'fff5d9',
    sun = 'ffd27a',
    light = 'ff9b56'
  const glyph = {
    A: '01110/11011/11011/11111/11011/11011/11011',
    b: '11000/11000/11110/11011/11011/11011/11110',
    d: '00011/00011/01111/11011/11011/11011/01111',
    u: '00000/00000/11011/11011/11011/11011/01111',
    m: '00000000/00000000/11101110/11011011/11011011/11011011/11011011',
    t: '0110/0110/1111/0110/0110/0110/0011',
    a: '00000/00000/01110/00011/01111/11011/01111',
    l: '110/110/110/110/110/110/011',
    i: '11/00/11/11/11/11/11',
    p: '00000/00000/11110/11011/11011/11011/11110/11000/11000',
  }
  const mono = {
    M: '10001/11011/10101/10001/10001/10001/10001',
    L: '1000/1000/1000/1000/1000/1000/1111',
    E: '1111/1000/1000/1110/1000/1000/1111',
    N: '10001/11001/11001/10101/10011/10011/10001',
    G: '01111/10000/10000/10111/10001/10001/01110',
    I: '111/010/010/010/010/010/111',
    R: '11110/10001/10001/11110/10100/10010/10001',
    A: '01110/10001/10001/11111/10001/10001/10001',
    T: '11111/00100/00100/00100/00100/00100/00100',
    Y: '10001/10001/01010/00100/00100/00100/00100',
    K: '10001/10010/10100/11000/10100/10010/10001',
    Z: '11111/00001/00010/00100/01000/10000/11111',
    ' ': '000',
    '/': '0001/0001/0010/0010/0100/1000/1000',
    ',': '00/00/00/00/00/01/01/10',
  }
  function type(str, x, y, s, col, font, spacing) {
    for (let ch of str) {
      const a = font[ch].split('/')
      for (let j = 0; j < a.length; j++)
        for (let k = 0; k < a[j].length; k++) if (a[j][k] === '1') rect(x + k * s, y + j * s, s, s, col)
      x += a[0].length * s + spacing
    }
    return x
  }
  Object.assign(glyph, {
    0: '01110/11011/11011/11011/11011/11011/01110',
    1: '0110/1110/0110/0110/0110/0110/1111',
    2: '11110/00011/00011/01110/11000/11000/11111',
    3: '11110/00011/00011/01110/00011/00011/11110',
    4: '11011/11011/11011/11111/00011/00011/00011',
    5: '11111/11000/11000/11110/00011/00011/11110',
    6: '01110/11000/11000/11110/11011/11011/01110',
    7: '11111/00011/00011/00110/01100/01100/01100',
    8: '01110/11011/11011/01110/11011/11011/01110',
    9: '01110/11011/11011/01111/00011/00011/01110',
    w: '00000000/00000000/11000011/11011011/11011011/11011011/01111110',
    k: '11000/11000/11011/11110/11100/11110/11011',
    s: '00000/00000/01111/11000/01110/00011/11110',
    S: '01111/11000/11000/01110/00011/00011/11110',
    o: '00000/00000/01110/11011/11011/11011/01110',
    y: '00000/00000/11011/11011/11011/11011/01111/00011/11110',
    q: '00000/00000/01111/11011/11011/11011/01111/00011/00011',
    n: '00000/00000/11110/11011/11011/11011/11011',
  })
  Object.assign(mono, {
    B: '11110/10001/10001/11110/10001/10001/11110',
    C: '01111/10000/10000/10000/10000/10000/01111',
    D: '11110/10001/10001/10001/10001/10001/11110',
    F: '1111/1000/1000/1110/1000/1000/1000',
    H: '10001/10001/10001/11111/10001/10001/10001',
    O: '01110/10001/10001/10001/10001/10001/01110',
    P: '11110/10001/10001/11110/10000/10000/10000',
    U: '10001/10001/10001/10001/10001/10001/01110',
    V: '10001/10001/10001/10001/10001/01010/00100',
    X: '10001/10001/01010/00100/01010/10001/10001',
    S: '01111/10000/10000/01110/00001/00001/11110',
    0: glyph[0],
    1: glyph[1],
    2: glyph[2],
    3: glyph[3],
    4: glyph[4],
    5: glyph[5],
    6: glyph[6],
    7: glyph[7],
    8: glyph[8],
    9: glyph[9],
  })
  let pi = Math.PI,
    cos = Math.cos,
    sin = Math.sin
  function title(s, x, y, col = white, sc = 3) {
    type(s, x, y + 2, sc, '13132b', glyph, sc)
    let end = type(s, x, y, sc, col, glyph, sc) + 6
    rect(end, y + 1, 9, 2, col)
    rect(end + 7, y + 1, 2, 9, col)
    for (let i = 0; i < 9; i++) rect(end + i - 1, y + 9 - i, 2, 2, col)
  }
  function grd(y1, y2, c1, c2, steps = 12) {
    for (let y = y1; y < y2; y++)
      rect(0, y, W, 1, blend(c1, c2, Math.floor(((y - y1) / (y2 - y1)) * steps) / steps))
  }
  function stroke(points, c, r) {
    for (let i = 1; i < points.length; i++) line(...points[i - 1], ...points[i], c, r)
  }
  function shine(x, y, c) {
    rect(x - 2, y, 5, 1, c)
    rect(x, y - 2, 1, 5, c)
    pixel(x, y, white)
  }
  function B(x, y, w, h, r, c) {
    rect(x + r, y, w - 2 * r, h, c)
    rect(x, y + r, w, h - 2 * r, c)
    for (let i = 1; i < r; i++) {
      let dx = r - rnd(Math.sqrt(r * r - (r - i) * (r - i)))
      rect(x + dx, y + i, w - 2 * dx, 1, c)
      rect(x + dx, y + h - i - 1, w - 2 * dx, 1, c)
    }
  }
  const dark = '0e122d',
    sky = '78dbf2',
    cyan = '5af5ea',
    lilac = 'c3baf5',
    red = 'ff5646',
    orange = 'ff972e',
    cheese = 'ffc348',
    leaf = '65c95d',
    pea = 'b6ed61',
    blue = '436599',
    cb = '23234c'
  // Shrink long counters and move the unit along with the last digit.
  function number(n, x, y, scale, color, width) {
    assert(Number.isSafeInteger(n) && n > 0, 'Expected a positive count')
    const text = String(n)
    const s = Math.min(scale, Math.floor(width / (text.length * 6)))
    assert(s > 0, 'Too many digits for panel')
    return type(text, x, y + Math.floor((scale - s) * 3.5), s, color, glyph, s)
  }
  function metric(x, n, unit, hi) {
    let end = number(n, x, 15, 2, hi, 60)
    type(unit, end + 6, 19, 1, white, mono, 2)
  }
  function hangar(t) {
    grd(0, 52, '171735', '242355')
    grd(52, 99, '242355', '725291')
    rect(0, 42, W, 3, dark)
    rect(0, 45, W, 1, '494375')
    for (let x = -1; x < W; x += 86) {
      rect(x, 46, 3, 51, '24234b')
      rect(x + 3, 46, 1, 48, '514881')
      rect(x + 26, 44, 39, 2, '4c5395')
      rect(x + 29, 44, 33, 1, sky)
      rect(x + 39, 46, 12, 1, '5257a5')
      line(x + 3, 61, x + 17, 46, '282653', 1)
    }
    for (let j = 0; j < 100; j++) {
      let x = ri(0, 599),
        y = ri(46, 91)
      pixel(x, y, '7973a9')
    }
    for (let i = 0; i < 100; i++) {
      let x = ri(0, 599),
        w = ri(5, 17),
        h = ri(4, 20),
        y = 99 - h
      rect(x, y, w, h, cb)
      if (i % 4 === 0) rect(x + 1, y - 3, 2, 3, cb)
      for (let yy = y + 3; yy < 98; yy += 4)
        for (let xx = x + 2; xx < x + w - 1; xx += 3)
          if (R() < 0.42) rect(xx, yy, 1, 2, R() < 0.5 ? 'c67586' : '6573aa')
    }
    rect(0, 96, W, 2, dark)
    rect(0, 98, W, 1, '7c81b6')
    grd(99, H, '34325e', '1d1d3c')
    for (let x = 0; x <= W; x += 43) line(x, 99, x - 9, 129, '171731')
    rect(0, 115, W, 1, '464470')
    rect(0, 123, W, 1, '171731')
    for (let x = 0; x < W; x += 86) {
      rect(x + 32, 121, 23, 1, '46476c')
      rect(x + 38, 125, 11, 1, '3b3867')
    }
    title('itwalks', 16, 10)
    metric(189, stats.robots, 'ROBOTS', light)
    metric(302, stats.servos, 'SERVOS', sun)
    metric(418, stats.simulations, 'SIMULATIONS', sky)
  }
  function actor(name, x, t, j) {
    let a = t * 2 + 1.55 * j,
      bounce = rnd(1.1 * cos(2 * a)),
      y = 80 + bounce
    let blink = (t + 1.14 * j) % (2 * pi) < 0.24
    ellipse(x, 110, 31, 4, '171630')
    ellipse(x, 110, 18, 2, '10112e')
    function leg(side, dx, sx, knee, ph, c, upper) {
      let u = a + ph,
        w = sin(u),
        v = Math.max(0, cos(u))
      let h = x + side * dx,
        k = x + side * knee + rnd(2 * w),
        ey = 108 - rnd(5 * v) - (upper ? 4 : 0),
        ex = x + side * sx + rnd(4 * w),
        ky = rnd((ey + y) / 2) - 2
      let pts = [
        [h, y + 1],
        [k, ky],
        [ex, ey],
      ]
      stroke(pts, dark, 4)
      stroke(pts, upper ? '5e5685' : c, 2)
      line(h, y + 1, k, ky, upper ? '403967' : white, 2)
      B(k - 4, ky - 4, 9, 9, 2, dark)
      B(k - 3, ky - 3, 7, 7, 2, upper ? '333254' : blue)
      rect(k - 1, ky - 1, 3, 3, upper ? '736697' : sky)
      B(ex - 4, ey - 2, 10, 5, 2, dark)
      rect(ex - 2, ey - 1, 5, 2, upper ? '4a476d' : c)
    }
    function legs(sx, knee, c) {
      for (let s of [-1, 1]) leg(s, 12, sx - 4, knee - 5, ((s + 1) * pi) / 2 + pi, c, true)
    }
    function face(xx, yy, size, c, b = false) {
      B(xx - size, yy - size, size * 2, size * 2 - 3, 4, dark)
      B(xx - size + 2, yy - size + 2, size * 2 - 4, size * 2 - 7, 3, c)
      if (!b) rect(xx - size + 4, yy - size + 2, 2 * size - 8, 2, white)
      for (let side of [-1, 1]) {
        let ex = xx + side * 4
        rect(ex - 1, yy - 3 + (blink ? 1 : 0), 3, blink ? 1 : 4, dark)
        if (!blink) pixel(ex, yy - 3, white)
      }
      rect(xx - 1, yy + 1, 3, 2, dark)
    }
    function chassis(c, lit) {
      B(x - 22, y - 11, 43, 22, 5, dark)
      B(x - 20, y - 9, 39, 17, 3, c)
      rect(x - 17, y - 9, 31, 3, lit)
      B(x - 10, y - 3, 14, 8, 1, cb)
      for (let k = 0; k < 3; k++) rect(x - 8 + k * 4, y - 1, 2, 4, lit)
    }
    if (name === 'cat' || name === 'dog') {
      const ca = name === 'cat',
        c = ca ? orange : cheese
      legs(16, 9, c)
      let tail = [
        [x - 16, y - 1],
        [x - 25, y - 4],
        [x - 28, y - 13],
        [x - 32 + rnd(sin(t) * 3), y - 15],
      ]
      stroke(tail, dark, 3)
      stroke(tail, c, 1)
      chassis(c, ca ? sun : white)
      for (let s of [-1, 1]) leg(s, 13, 15, s === -1 ? 17 : 7, s < 0 ? pi : 0, c, false)
      if (!ca) {
        B(x - 10, y - 17, 14, 8, 2, dark)
        rect(x - 8, y - 15, 10, 5, blue)
      }
      let xx = x + 17,
        yy = y - 8
      for (let side of [-1, 1]) {
        let p = xx + 7 * side
        if (ca) {
          poly(
            [
              [p - side * 8, yy - 6],
              [p + side * 3, yy - 17],
              [p + side * 5, yy - 4],
            ],
            dark,
          )
          poly(
            [
              [p - side * 4, yy - 6],
              [p + side * 2, yy - 13],
              [p + side * 3, yy - 6],
            ],
            'ff9771',
          )
        } else {
          B(p - 5, yy - 10, 10, 16, 2, dark)
          B(p - 3, yy - 9, 6, 13, 2, 'a45636')
        }
      }
      face(xx, yy, 10, c, true)
      if (!ca) {
        B(xx - 3, yy, 9, 6, 1, sun)
        rect(xx, yy, 4, 3, dark)
      } else {
        rect(xx - 1, yy + 1, 3, 2, 'ff7073')
        rect(xx - 12, yy + 1, 5, 1, dark)
        rect(xx + 7, yy + 1, 5, 1, dark)
      }
    } else if (name === 'dino') {
      let p = [
        [x - 9, y],
        [x - 21, y - 1],
        [x - 29, y - 7],
        [x - 34, y - 14 + bounce],
      ]
      stroke(p, dark, 4)
      stroke(p, leaf, 2)
      leg(1, 3, 4, 0, pi, leaf, true)
      for (let k = -2; k < 2; k++) {
        let xx = x + k * 7
        poly(
          [
            [xx - 4, y - 8],
            [xx, y - 19],
            [xx + 4, y - 8],
          ],
          cheese,
        )
      }
      B(x - 18, y - 13, 34, 24, 5, dark)
      B(x - 16, y - 11, 30, 20, 4, leaf)
      rect(x - 13, y - 11, 23, 3, pea)
      rect(x + 5, y, 11, 6, pea)
      leg(-1, 3, 8, 2, 0, leaf, false)
      line(x + 10, y - 1, x + 19, y + 2, leaf, 2)
      B(x + 6, y - 25, 19, 25, 4, dark)
      B(x + 8, y - 23, 15, 21, 3, leaf)
      B(x + 15, y - 19, 18, 14, 3, dark)
      B(x + 14, y - 17, 17, 9, 2, leaf)
      rect(x + 15, y - 8, 13, 2, pea)
      rect(x + 23, y - 11, 8, 1, dark)
      rect(x + 27, y - 16, 2, 2, dark)
      rect(x + 14, y - 20, 4, blink ? 1 : 5, dark)
      if (!blink) pixel(x + 15, y - 19, white)
    } else if (name === 'crab' || name === 'spider' || name === 'cola') {
      let bug = name === 'spider',
        iscrab = name === 'crab',
        c = bug ? '916bbb' : iscrab ? 'ff6452' : white
      for (let s of [-1, 1])
        for (let i = bug ? 3 : 2; i >= 0; i--) {
          let px = x + s * (19 + 5 * i) + rnd(cos(a + i) * 2),
            py = y + (bug ? -6 : -1) + i * 3,
            ex = x + s * (18 + 6 * i) + rnd(2 * sin(a + i * 2 + s)),
            ey = 109 - (i % 2) * 3 - rnd(4 * Math.max(0, sin(a + s + i * 2)))
          let p = [
            [x + s * 9, y + 7],
            [px, py],
            [ex, ey],
          ]
          stroke(p, dark, 3)
          stroke(p, i % 2 ? blue : c, 1)
          B(px - 3, py - 3, 7, 7, 2, dark)
          rect(px - 1, py - 1, 3, 3, c)
          rect(ex - 2, ey - 1, 5, 3, dark)
          rect(ex - 1, ey - 1, 3, 1, bug ? red : c)
        }
      if (iscrab) {
        B(x - 20, y - 5, 41, 21, 6, dark)
        B(x - 18, y - 3, 37, 17, 5, red)
        rect(x - 14, y - 3, 29, 3, 'ffa267')
        rect(x - 5, y + 7, 11, 2, 'a52f36')
        for (let s of [-1, 1]) {
          let a1 = x + s * 9
          line(a1, y + 3, a1, y - 9, red, 2)
          ellipse(a1, y - 10, 6, 6, dark)
          ellipse(a1, y - 10, 4, 4, white)
          ellipse(a1 + 1, y - 10, 2, blink ? 1 : 3, dark)
          let xx = x + s * 28,
            yy = y - 4 + rnd(s * 2 * sin(a))
          line(x + s * 13, y + 11, xx, yy + 2, dark, 4)
          line(x + s * 13, y + 11, xx, yy + 2, red, 2)
          ellipse(xx, yy, 7, 7, dark)
          ellipse(xx, yy, 5, 5, red)
          for (let k of [-1, 1]) {
            line(xx + 4 * k, yy - 2, xx + k * 5, yy - 11, dark, 3)
            line(xx + 4 * k, yy - 2, xx + k * 5, yy - 10, 'ff8155', 2)
          }
        }
      } else if (bug) {
        ellipse(x, y - 4, 14, 14, dark)
        ellipse(x, y - 5, 11, 11, '3c3268')
        rect(x - 6, y - 14, 12, 2, '8868bd')
        poly(
          [
            [x - 4, y - 11],
            [x + 4, y - 11],
            [x, y - 3],
          ],
          red,
        )
        B(x - 14, y, 29, 18, 6, dark)
        B(x - 11, y + 2, 23, 13, 4, '33254e')
        for (let s of [-9, -4, 4, 9]) ellipse(x + s, y + 7, 2, blink ? 1 : 3, 'ff5368')
      } else {
        B(x - 18, y, 37, 12, 3, dark)
        rect(x - 16, y + 2, 33, 5, white)
        rect(x - 16, y - 4, 9, 7, blue)
        rect(x + 9, y - 4, 9, 7, leaf)
        B(x - 9, y - 22, 19, 25, 2, dark)
        rect(x - 7, y - 20, 15, 21, 'c02046')
        rect(x - 6, y - 18, 4, 17, 'f43c47')
        rect(x - 7, y - 21, 15, 2, white)
        rect(x - 7, y - 1, 15, 2, white)
        line(x - 5, y - 7, x + 5, y - 14, white, 1)
      }
    } else {
      legs(20, 16, pea)
      for (let s of [-1, 1]) leg(s, 12, 17, 16, s === 1 ? pi : 0, pea, false)
      ellipse(x, y + 1, 25, 17, dark)
      ellipse(x, y, 23, 14, '479952')
      ellipse(x - 3, y - 4, 19, 10, '6cbe4c')
      rect(x - 13, y - 12, 18, 2, pea)
      for (let s of [-1, 1]) {
        line(x + s * 7, y - 11, x + s * 13, y + 3, '36896a', 1)
      }
      B(x - 25, y + 4, 50, 10, 4, dark)
      rect(x - 23, y + 6, 46, 5, cheese)
      face(x + 24, y + 5, 9, pea)
    }
  }
  function soup(t) {
    grd(0, 96, '22132f', '532040', 15)
    for (let i = 0; i < 24; i++) {
      let x = ri(115, 254),
        y = ri(6, 88)
      rect(x, y, 1, ri(1, 2), '843658')
    }
    for (let i = 0; i < 5; i++) {
      let x = 134 + i * 29
      rect(x, 0, 4, 91, '2d162f')
      rect(x + 1, 0, 1, 91, '662449')
    }
    rect(121, 43, 135, 3, '401833')
    rect(133, 68, 125, 17, '27152f')
    for (let x of [146, 174, 204, 234]) {
      line(x, 0, x, 15, '985174')
      rect(x - 6, 3, 13, 3, '1c122a')
      B(x - 9, 6, 19, 21, 7, 'c54442')
      B(x - 7, 7, 15, 18, 5, 'fa6044')
      B(x - 5, 8, 10, 16, 4, 'ff9351')
      for (let y of [10, 14, 18, 22]) rect(x - 7, y, 15, 1, 'e85442')
      rect(x - 6, 26, 13, 3, dark)
      line(x, 29, x, 34, 'c54442')
    }
    grd(85, H, '904046', '381935')
    for (let y of [85, 87, 100, 111]) rect(0, y, 256, 1, y === 85 ? 'e28555' : '34172e')
    for (let j = 0; j < 70; j++)
      rect(ri(0, 250), ri(88, 115), ri(2, 22), 1, ['b55845', '824042', '572139'][j % 3])
    ellipse(188, 99, 54, 6, '271329')
    // porcelain bowl
    B(165, 95, 47, 9, 4, '29112e')
    rect(168, 98, 41, 4, 'f1a366')
    for (let j = 0; j <= 39; j++) {
      let wid = rnd(51 * Math.sqrt(Math.max(0, 1 - (j / 42) ** 2)))
      let col = ['d84b3b', 'f56840', 'ee5738', 'd8413b', 'a72c3e', '80213a'][Math.floor(j / 7)]
      rect(187 - wid, 60 + j, wid * 2 + 1, 1, '23112c')
      if (j < 37) rect(190 - wid, 60 + j, 2 * wid - 5, 1, col)
    }
    for (let i = -3; i <= 3; i++) {
      let x = 187 + i * 12,
        y = 82 - rnd(i * i * 0.45)
      poly(
        [
          [x - 4, y],
          [x, y - 4],
          [x + 4, y],
          [x, y + 4],
        ],
        'ffcd87',
      )
      pixel(x, y, 'ba3046')
    }
    ellipse(187, 59, 52, 13, dark)
    ellipse(187, 59, 50, 11, 'ffeed2')
    ellipse(187, 59, 46, 9, 'e6a061')
    ellipse(187, 60, 45, 8, 'ac422c')
    for (let i = 0; i < 17; i++) {
      let x = ri(151, 212),
        y = ri(56, 62)
      for (let k = 0; k < 11; k++) pixel(x + k, y + 2 * sin(k / 2), 'ffb848')
    }
    // nori, egg, scallions
    poly(
      [
        [193, 54],
        [188, 34],
        [206, 30],
        [211, 55],
      ],
      dark,
    )
    poly(
      [
        [194, 51],
        [191, 36],
        [204, 33],
        [209, 54],
      ],
      '32605b',
    )
    line(195, 38, 197, 47, '508471', 1)
    ellipse(169, 54, 13, 10, '8f372d')
    ellipse(169, 53, 12, 9, white)
    ellipse(170, 54, 7, 6, orange)
    ellipse(171, 54, 6, 5, cheese)
    rect(169, 51, 4, 2, white)
    for (let j = 0; j < 13; j++) {
      let x = ri(185, 216),
        y = ri(51, 61)
      ellipse(x, y, 3, 2, '388055')
      rect(x - 2, y - 2, 5, 2, pea)
    }
    for (let i of [0, 1]) {
      line(210 + i * 7, 56, 249, 12 + i * 11, dark, 2)
      line(210 + i * 7, 56, 249, 11 + i * 11, 'ffca76', 1)
      line(239 + i, 22 + i * 10, 249, 11 + i * 11, 'ff884b', 1)
    }
    for (let j = 0; j < 3; j++) {
      for (let i = 0; i < 24; i++) {
        let x = 165 + j * 10 + sin(i * 0.32 + t * 2 + j) * 3,
          y = 43 - i + sin(t + j) * 2
        if (i > 17 && i % 3 === 1) continue
        rect(x, y, i < 16 ? 2 : 1, 1, i < 8 ? 'ffddd4' : i < 18 ? 'df98a4' : 'a35e86')
      }
    }
    title('Soup', 14, 12)
    const label = number(stats.merged, 14, 49, 4, 'ffad66', 60) + 5
    type('MERGED', label, 52, 1, 'ffe4bc', mono, 2)
    type('PRS', label, 65, 1, 'ffe4bc', mono, 2)
  }
  function garden(t) {
    grd(0, 75, '0d2434', '1e5555', 18)
    for (let i = 0; i < 60; i++) pixel(ri(107, 255), ri(0, 74), ['245b5c', '327574', '659b81'][i % 3])
    ellipse(203, 46, 36, 36, '2f776d')
    ellipse(203, 46, 30, 30, '72b285')
    ellipse(203, 46, 26, 26, 'ffd688')
    rect(173, 43, 56, 1, 'ffedac')
    rect(171, 50, 61, 2, 'fbaa69')
    for (let i = 0; i < 2; i++)
      for (let x = 112; x < W; x++) {
        let y = 74 + i * 9 - 7 * Math.sin(x * 0.052 + 2 * i) - 0.12 * (x - 112) - Math.sin(x * 0.102) * 4
        rect(x, y, 1, 121 - y, ['226360', '1a4647'][i])
      }
    for (let i = 0; i < 2; i++) {
      for (let x = 0; x < W; x++) {
        let y = 96 + i * 10 - 13 * (x / W) + Math.sin(0.055 * x + i * 2) * 3 + R() * 3
        rect(x, y, 1, 120 - y, ['113b3d', '0f2836'][i])
        if (x % 2) line(x, y, x + ri(-6, 6), y - ri(2, 10), R() > 0.5 ? '245043' : '18715a')
      }
    }
    for (let i = 0; i < 55; i++) {
      let x = ri(0, W),
        y = ri(0, 18) + 96 - (x / W) * 18
      rect(x, y, ri(1, 3), ri(1, 2), ['e9cf7a', '5daf6a', 'ef9053', 'f6a5a8'][i % 4])
    }
    let branch = (x, y, r, c, mid, id) => {
      let l = rnd(cos(t + id) * 1.6)
      let stem = [
        [x - 6, 117],
        [x + 4, y + 22],
        [x + l, y],
      ]
      stroke(stem, '142f32', 2)
      stroke(stem, '83b95b', 1)
      for (let j = 0; j < 2; j++) {
        let s = j ? 1 : -1,
          k = y + 24 + j * 10
        poly(
          [
            [x + 3, k],
            [x + 6 + s * 9, k - 13],
            [x + 5 + s * 18, k - 14],
            [x + 4 + s * 11, k - 4],
            [x + 2, k + 3],
          ],
          j ? '579859' : '6eab52',
        )
        line(x + 4, k, x + 4 + s * 13, k - 10, '31694e')
      }
      x += l
      for (let j = 0; j < 7; j++) {
        let a = (j * 2 * pi) / 7 + 0.2,
          u = x + r * 0.77 * cos(a),
          v = y + r * 0.77 * sin(a)
        ellipse(u, v, r * 0.53, r * 0.5, mid)
        ellipse(u, v - 2, r * 0.52, r * 0.46, c)
      }
      ellipse(x, y, r * 0.6, r * 0.52, 'a34b35')
      ellipse(x, y - 1, r * 0.5, r * 0.47, cheese)
      for (let i = 0; i < 6; i++)
        pixel(x + rnd((R() - 0.5) * r * 0.6), y - 1 + rnd((R() - 0.5) * r * 0.5), white)
    }
    branch(129, 87, 6, 'ff957e', 'bd5163', 1)
    branch(234, 56, 12, 'ff7446', 'd64049', 2)
    branch(162, 63, 14, 'fff3d5', 'f9af6c', 3)
    branch(195, 83, 10, 'ff9c54', 'bc5946', 2)
    branch(249, 99, 11, 'ffeac1', 'd68744', 1)
    let bx = 193 + 10 * sin(t),
      by = 33 + 4 * cos(2 * t),
      dy = 4 + 3 * cos(6 * t)
    for (let j of [-1, 1]) {
      ellipse(bx + j * 4, by - dy / 2, 4, dy, '201934')
      ellipse(bx + j * 4, by - dy / 2, 3, dy * 0.77, 'ec6754')
      ellipse(bx + j * 3, by + 2, 2, 2, 'ffbe65')
      rect(bx + j * 4, by - dy / 2, 2, 1, white)
    }
    rect(bx - 1, by - 2, 3, 6, dark)
    pixel(bx - 2, by - 3, dark)
    pixel(bx + 2, by - 3, dark)
    for (let k = 0; k < 16; k++) {
      let x = ri(117, 254),
        y = ri(14, 105)
      if (cos(x + 2 * t) > 0.6) shine(x, y, sun)
      else pixel(x, y, 'b0c88a')
    }
    title('Ayqyn', 14, 12)
    const daysEnd = number(stats.days, 14, 47, 3, 'aceda4', 60)
    type('DAYS', daysEnd + 5, 55, 1, white, mono, 2)
    const taxaEnd = number(stats.taxa, 14, 75, 2, 'ffdd89', 54)
    type('TAXA', taxaEnd + 5, 79, 1, white, mono, 2)
  }
  let frames = Array.from({ length: N }, (_, idx) => {
    seed = 1716
    img = new Uint8Array(L)
    const t = (idx / N) * 2 * pi
    if (name === 'itwalks') {
      hangar(t)
      ;['dino', 'crab', 'dog', 'cat', 'turtle', 'spider', 'cola'].forEach((n, i) =>
        actor(n, 43 + i * 85.5, t * 2, i),
      )
    } else if (name === 'soup') {
      soup(t)
    } else garden(t)
    return img.slice()
  })

  if (pal.length > 254) throw Error('palette')
  const png = new PNG({ width: W * scale, height: H * scale })
  for (let y = 0; y < H * scale; y++)
    for (let x = 0; x < W * scale; x++) {
      const color = pal[frames[0][Math.floor(y / scale) * W + Math.floor(x / scale)]]
      let pos = 4 * (y * W * scale + x)
      png.data.set(color, pos)
      png.data[pos + 3] = 255
    }
  let gi = GIFEncoder(),
    index = pal.length
  pal.push([0, 0, 0])
  for (let j = 0; j < N; j++) {
    let fr = frames[j],
      last = frames[j - 1],
      buf = new Uint8Array(L * scale * scale)
    for (let y = 0; y < H; y++)
      for (let x = 0; x < W; x++) {
        let i = y * W + x,
          v = last && last[i] === fr[i] ? index : fr[i],
          p = (y * scale * W + x) * scale
        for (let k = 0; k < scale; k++) {
          for (let w = 0; w < scale; w++) buf[p + w] = v
          p += W * scale
        }
      }
    gi.writeFrame(buf, W * scale, H * scale, {
      ...(j ? {} : { palette: pal }),
      transparent: !!j,
      transparentIndex: index,
      delay: (rnd(((j + 1) * 100) / fps) - rnd((j * 100) / fps)) * 10,
      repeat: 0,
      dispose: 1,
    })
  }
  gi.finish()
  return { gif: Buffer.from(gi.bytes()), png: PNG.sync.write(png, { colorType: 2 }) }
}
module.exports = { render }
