// The 3D mouth: every shape is generated here, so there is no model file and no third-party licence.
;(() => {
  const $ = (s) => document.querySelector(s)
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches
  let stage = 0
  function showCard(k) {
    const c = $('#card')
    c.querySelector('strong').textContent = KINDS[k][0]
    c.querySelector('ul').replaceChildren(
      ...KINDS[k][1].map((t) => Object.assign(document.createElement('li'), { textContent: t }))
    )
    c.classList.add('open')
  }
  $('#card button').onclick = () => {
    $('#card').classList.remove('open')
    picked = -1
    wake()
  }
  const tabs = [...document.querySelectorAll('.tabs button')]
  tabs.forEach((b) =>
    b.addEventListener('click', () => {
      stage = +b.dataset.stage
      tabs.forEach((o) => o.setAttribute('aria-pressed', o === b))
      wake()
    })
  )
  /* ---------- WebGL ---------- */
  const canvas = $('#gl'),
    poster = $('#poster'),
    KINDS = JSON.parse($('#kinds').textContent)
  const gl = canvas.getContext('webgl', { antialias: true, alpha: true })
  let picked = -1,
    wake = () => {}
  if (gl) {
    start()
    poster.hidden = true
  } else $('#poster button').hidden = true

  function start() {
    const sh = (t, src) => {
      const s = gl.createShader(t)
      gl.shaderSource(s, src)
      gl.compileShader(s)
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw gl.getShaderInfoLog(s)
      return s
    }
    const pg = gl.createProgram()
    gl.attachShader(
      pg,
      sh(
        gl.VERTEX_SHADER,
        `attribute vec3 p,n,k;uniform mat4 M,VP;varying vec3 N,W,K;void main(){vec4 w=M*vec4(p,1.);W=w.xyz;K=k;N=mat3(M)*n;gl_Position=VP*w;}`
      )
    )
    gl.attachShader(
      pg,
      sh(
        gl.FRAGMENT_SHADER,
        `precision mediump float;varying vec3 N,W,K;uniform vec3 col,eye,flatCol;uniform float gloss,soft,glow,isFlat;
void main(){if(isFlat>.5){gl_FragColor=vec4(flatCol,1.);return;}
vec3 n=normalize(N),v=normalize(eye-W);if(dot(n,v)<0.)n=-n;
vec3 a=pow(col*K,vec3(2.2)),l1=normalize(vec3(.45,.65,.75)),l2=normalize(vec3(-.8,.15,.35)),l3=normalize(vec3(.2,-.7,.5));
float d=clamp((dot(n,l1)+soft)/(1.+soft),0.,1.),f=max(dot(n,l2),0.),b=max(dot(n,l3),0.),h=.5+.5*n.y,nv=max(dot(n,v),0.);
vec3 c=a*(mix(vec3(.11,.07,.08),vec3(.34,.37,.42),h)+d*vec3(.9,.86,.8)+f*vec3(.12,.18,.28)+b*vec3(.16,.09,.07));
c+=a*soft*(1.-nv)*vec3(.35,.08,.05);
vec3 r=reflect(-v,n);float fr=.04+.96*pow(1.-nv,5.);
c+=gloss*(pow(max(dot(n,normalize(l1+v)),0.),90.)*.7+pow(max(dot(n,normalize(l2+v)),0.),24.)*.12+smoothstep(.86,.99,dot(r,normalize(vec3(-.35,.55,.75))))*.22);
c+=fr*gloss*mix(vec3(.1,.09,.12),vec3(.6,.68,.8),.5+.5*r.y)*.7;
c=mix(c,vec3(.75,.42,.05),glow*.55);
c=c/(1.+c*.16)*1.1;
gl_FragColor=vec4(pow(c,vec3(1./2.2)),1.);}`
      )
    )
    gl.linkProgram(pg)
    gl.useProgram(pg)
    const loc = (n) => gl.getUniformLocation(pg, n),
      U = {
        M: loc('M'),
        VP: loc('VP'),
        col: loc('col'),
        eye: loc('eye'),
        flat: loc('flatCol'),
        gloss: loc('gloss'),
        soft: loc('soft'),
        glow: loc('glow'),
        isFlat: loc('isFlat'),
      }
    const aP = gl.getAttribLocation(pg, 'p'),
      aN = gl.getAttribLocation(pg, 'n'),
      aK = gl.getAttribLocation(pg, 'k')
    for (const a of [aP, aN, aK]) gl.enableVertexAttribArray(a)

    /* mesh from a (u,v) surface. fn returns [x, y, z, shade?]; normals are averaged from faces */
    function surface(nu, nv, fn, wrap = true) {
      const P = [],
        C = [],
        I = []
      for (let j = 0; j <= nv; j++)
        for (let i = 0; i <= nu; i++) {
          const [x, y, z, k = [1, 1, 1]] = fn(i / nu, j / nv)
          P.push(x, y, z)
          C.push(...k)
        }
      for (let j = 0; j < nv; j++)
        for (let i = 0; i < nu; i++) {
          const a = j * (nu + 1) + i,
            b = a + 1,
            c = a + nu + 1,
            d = c + 1
          I.push(a, c, b, b, c, d)
        }
      const N = new Float32Array(P.length)
      for (let k = 0; k < I.length; k += 3) {
        const [a, b, c] = [I[k] * 3, I[k + 1] * 3, I[k + 2] * 3],
          u = [0, 1, 2].map((x) => P[b + x] - P[a + x]),
          w = [0, 1, 2].map((x) => P[c + x] - P[a + x])
        const n = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]]
        for (const q of [a, b, c]) for (let x = 0; x < 3; x++) N[q + x] += n[x]
      }
      // Join the seam, and give each collapsed ring (a pole) a single normal.
      const merge = (ids) => {
        const sum = [0, 1, 2].map((x) => ids.reduce((t, q) => t + N[q * 3 + x], 0))
        for (const q of ids) N.set(sum, q * 3)
      }
      for (let j = 0; j <= nv; j++) {
        const row = j * (nu + 1)
        if (wrap) merge([row, row + nu])
        const same = [0, 1, 2].every(
          (x) => Math.abs(P[row * 3 + x] - P[((row + nu) >> 1) * 3 + x]) < 1e-4
        )
        if (same) merge(Array.from({ length: nu + 1 }, (_, i) => row + i))
      }
      const buf = (t, d) => {
        const b = gl.createBuffer()
        gl.bindBuffer(t, b)
        gl.bufferData(t, d, gl.STATIC_DRAW)
        return b
      }
      return {
        p: buf(gl.ARRAY_BUFFER, new Float32Array(P)),
        n: buf(gl.ARRAY_BUFFER, N),
        k: buf(gl.ARRAY_BUFFER, new Float32Array(C)),
        i: buf(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(I)),
        c: I.length,
      }
    }
    const pw = (x, e) => Math.sign(x) * Math.abs(x) ** e
    const clamp = (x) => Math.max(0, Math.min(1, x))
    const smooth = (x) => clamp(x) ** 2 * (3 - 2 * clamp(x))
    const bump = (x) => Math.exp(-x * x)
    const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t)

    /* crown: side wall from neck to shoulder, then a biting face shaped per tooth type.
       +y is the biting side, +z faces the lips. */
    function crown(w, d, h, type) {
      const shoulder = h * { incisor: 0.08, canine: 0.28, premolar: 0.2, molar: 0.22 }[type]
      const sharp = type === 'incisor' || type === 'canine'
      const half = (t) => {
        const belly = Math.sin(clamp(t * (sharp ? 0.9 : 1.05) + 0.04) * Math.PI)
        return [
          (w / 2) * (0.7 + 0.3 * smooth(t * 1.5)) * (sharp ? 1 : 0.95 + 0.05 * belly),
          (d / 2) * (0.76 + 0.24 * belly) * (sharp ? 1 - 0.68 * smooth((t - 0.25) / 0.75) : 1),
        ]
      }
      const ring = (th, t) => {
        const [sx, sz] = half(t),
          e = sharp ? 0.72 : 0.62,
          x = pw(Math.cos(th), e) * sx
        let z = -pw(Math.sin(th), e) * sz
        // the tongue side of front teeth is scooped
        if (sharp && z < 0) z *= 1 - 0.4 * Math.sin(Math.PI * t) * Math.cos(th) ** 2
        return [x, z]
      }
      const top = (x, z) => {
        const u = x / w,
          v = z / d
        if (type === 'incisor') return [h / 2 - h * 0.02 * bump(Math.sin(u * 9) * 3), 0]
        if (type === 'canine') return [h / 2 + h * 0.1 * clamp(1 - Math.abs(u) * 2.2), 0]
        if (type === 'premolar') {
          const cusp = (c, k) => k * bump(u / 0.3) * bump((v - c) / 0.17)
          const groove = bump(v / 0.05) * bump(u / 0.3)
          return [h * (0.4 + cusp(0.24, 0.2) + cusp(-0.24, 0.14) - groove * 0.05), groove]
        }
        let y = 0.39
        for (const [a, b] of [
          [-0.25, -0.24],
          [0.25, -0.24],
          [-0.25, 0.24],
          [0.25, 0.24],
        ])
          y += 0.17 * bump((u - a) / 0.16) * bump((v - b) / 0.16)
        const groove = Math.max(bump(u / 0.035), bump(v / 0.035)) * bump((u * u + v * v) / 0.09)
        return [h * (y - groove * 0.06), groove]
      }
      const neck = [1, 0.95, 0.86],
        body = [1, 1, 1],
        tip = sharp ? [0.9, 0.95, 1] : [1, 1, 0.98]
      const tint = (t, x) =>
        mix(mix(neck, body, smooth(t * 2.2)), tip, smooth((t - 0.6) / 0.4)).map(
          (v) => v * (1 - 0.16 * smooth((Math.abs(x) / (w / 2) - 0.72) / 0.28))
        )
      const split = 0.62
      const mesh = surface(48, 34, (u, v) => {
        const th = u * Math.PI * 2
        if (v <= split) {
          const t = v / split,
            [x, z] = ring(th, t)
          return [x, -h / 2 + (h - shoulder) * t, z, tint(t * 0.9, x)]
        }
        const r = 1 - (v - split) / (1 - split),
          [rx, rz] = ring(th, 1),
          x = rx * r,
          z = rz * r,
          base = h / 2 - shoulder,
          [y, groove] = top(x, z)
        return [
          x,
          base + (y - base) * Math.sqrt(1 - r ** 4),
          z,
          tint(0.9 + 0.1 * (1 - r), x).map((c, i) => c * (1 - groove * [0.22, 0.3, 0.38][i])),
        ]
      })
      // where the lip side sits at mid height, for the brace bracket
      mesh.front = half(clamp(h / 2 / (h - shoulder)))[1]
      return mesh
    }
    const root = (w, d, len) =>
      surface(20, 12, (u, v) => {
        const th = u * Math.PI * 2,
          r = Math.max(0.02, Math.cos(((v * Math.PI) / 2) * 0.96))
        return [
          ((Math.cos(th) * w) / 2) * r,
          -v * len,
          ((-Math.sin(th) * d) / 2) * r,
          [0.93, 0.85, 0.7],
        ]
      })
    const bracket = surface(24, 12, (u, v) => {
      const th = u * Math.PI * 2,
        ph = (v - 0.5) * Math.PI,
        r = pw(Math.cos(ph), 0.4)
      const x = pw(Math.cos(th), 0.45) * r * 0.085,
        y = pw(Math.sin(ph), 0.4) * 0.075
      return [
        x,
        y,
        -pw(Math.sin(th), 0.45) * r * 0.035,
        Math.abs(y) < 0.02 ? [0.55, 0.55, 0.6] : [1, 1, 1],
      ]
    })
    const screw = surface(24, 64, (u, v) => {
      const th = u * Math.PI * 2,
        r =
          v < 0.001 || v > 0.999
            ? 0
            : (0.16 - 0.07 * v) * (v < 0.14 ? 0.8 : 1 + 0.17 * Math.sin((v * 10 + u) * Math.PI * 2))
      return [Math.cos(th) * r, -v * 0.95, -Math.sin(th) * r]
    })

    /* arch: z = 1.7 - .42x² */
    const K = 0.42,
      TOP = 1.7,
      zAt = (x) => TOP - K * x * x
    function along(s) {
      let x = 0,
        l = 0
      while (l < s) {
        l += 0.005 * Math.hypot(1, 2 * K * x)
        x += 0.005
      }
      return x
    }
    /* point at signed arc length s, pushed `out` towards the lips */
    function arch(s, out) {
      const x = along(Math.abs(s)) * (Math.sign(s) || 1),
        sl = -2 * K * x,
        L = Math.hypot(1, sl)
      return [x - (sl / L) * out, zAt(x) + out / L]
    }

    /* width, depth, height, crown type, root length, card: midline outwards */
    const SPEC = [
      [0.66, 0.42, 0.84, 'incisor', 0.8, 'front'],
      [0.52, 0.4, 0.74, 'incisor', 0.75, 'front'],
      [0.58, 0.54, 0.84, 'canine', 1, 'mid'],
      [0.54, 0.66, 0.68, 'premolar', 0.8, 'mid'],
      [0.52, 0.64, 0.64, 'premolar', 0.78, 'mid'],
      [0.8, 0.78, 0.6, 'molar', 0.75, 'molar'],
      [0.74, 0.74, 0.56, 'molar', 0.7, 'molar'],
      [0.64, 0.66, 0.5, 'molar', 0.6, 'wisdom'],
    ]
    const teeth = [],
      spans = [[], []]
    for (const up of [1, 0]) {
      let s = 0
      const k = up ? 1 : 0.9
      SPEC.forEach(([w, d, h, type, rl, kind], i) => {
        const ww = w * k,
          mid = s + ww / 2
        spans[up].push({ a: s, mid, b: (s += ww + 0.004), h, d: d * k })
        const cm = crown(ww, d * k, h, type),
          rm = root(ww * 0.6, d * k * 0.56, rl * 0.55)
        for (const side of [-1, 1]) {
          const x = along(mid) * side
          teeth.push({
            up,
            i,
            side,
            kind,
            h,
            d: d * k,
            cm,
            rm,
            x,
            z: zAt(x),
            yaw: Math.atan(2 * K * x),
          })
        }
      })
    }

    /* gum: follows each neck, with a pointed papilla between neighbouring teeth */
    function gum(list) {
      const end = list[list.length - 1].b + 0.12
      const at = (s, key) => {
        if (s <= list[0].mid) return list[0][key]
        for (let i = 1; i < list.length; i++)
          if (s <= list[i].mid) {
            const p = list[i - 1],
              q = list[i]
            return p[key] + (q[key] - p[key]) * smooth((s - p.mid) / (q.mid - p.mid))
          }
        return list[list.length - 1][key]
      }
      return surface(40, 440, (u, v) => {
        const s = (v * 2 - 1) * end,
          as = Math.abs(s),
          t = list.find((q) => as < q.b) || list[list.length - 1],
          between = Math.abs(clamp((as - t.a) / (t.b - t.a)) * 2 - 1) ** 3.5,
          depth = at(as, 'd'),
          margin = at(as, 'h') - 0.05 - 0.17 * between,
          far = 1.3
        const e = Math.min(v, 1 - v) / 0.025,
          cap = e < 1 ? Math.sqrt(1 - (1 - e) ** 2) : 1
        const a = u * Math.PI * 2,
          g = (margin + far) / 2 - ((far - margin) / 2) * pw(Math.sin(a), 0.75) * cap,
          up = g - margin,
          wide = depth * 0.41 + 0.012 + 0.13 * smooth(up / 0.32) - 0.05 * smooth((g - 1) / 0.3)
        const root = 0.022 * bump((as - t.mid) / 0.11) * smooth(up / 0.25)
        const out = pw(Math.cos(a), 0.55) * (wide + (Math.cos(a) > 0 ? root : 0)) * cap
        const [x, z] = arch(s, out),
          shade = mix(
            mix([1.1, 0.92, 0.92], [1, 1, 1], smooth(up / 0.12)),
            [0.8, 0.62, 0.66],
            smooth((up - 0.25) / 0.5)
          )
        const fleck = 1 + 0.025 * Math.sin(x * 41 + g * 17) * Math.sin(z * 37 - g * 29)
        return [x, g, z, shade.map((c) => c * fleck)]
      })
    }
    const gums = [gum(spans[0]), gum(spans[1])]

    /* palate (upper) and floor of the mouth (lower): the sheet inside each arch */
    const sheet = (list, near, dome) =>
      surface(
        64,
        16,
        (u, v) => {
          const s = (u * 2 - 1) * (list[list.length - 1].b - 0.1),
            [x, z] = arch(s, -0.3),
            mz = -1.5 + (zAt(0) - 0.3 + 1.5) * (1 - Math.abs(u * 2 - 1)) ** 1.5
          const g = near + dome * Math.sin((v * Math.PI) / 2),
            ridge =
              dome > 0.2
                ? 0.025 *
                  Math.sin((z + Math.abs(x) * 0.4) * 17) *
                  bump(x / 0.9) *
                  smooth((z - 0.3) / 0.5)
                : 0
          return [
            x * (1 - v),
            g + ridge,
            z + (mz - z) * v,
            [1 - v * 0.22, 1 - v * 0.34, 1 - v * 0.32],
          ]
        },
        false
      )
    const palate = sheet(spans[1], 0.92, 0.36),
      floor = sheet(spans[0], 1.02, 0.12)
    const tongue = surface(48, 40, (u, v) => {
      const th = u * Math.PI * 2,
        ph = (v - 0.5) * Math.PI,
        f = Math.sin(ph), // -1 back, 1 tip
        r = Math.max(0, Math.cos(ph)) ** 0.75
      const wide = 1.22 - 0.42 * smooth((f - 0.1) / 0.9),
        x = Math.cos(th) * r * wide,
        lift = Math.sin(th),
        groove = lift > 0 ? 0.07 * bump(x / 0.13) * r : 0
      const y =
        lift * r * (lift > 0 ? 0.3 : 0.2) * (1 - 0.35 * smooth(f)) - groove + 0.12 * (1 - f * f)
      const grain = 1 + 0.05 * Math.sin(x * 57) * Math.sin(f * 71)
      return [
        x,
        -0.82 + y,
        -0.25 + f * 1.38,
        [grain * (1 - groove * 2), grain * (1 - groove * 3), grain * (1 - groove * 2.6)],
      ]
    })

    /* archwire threaded through the brackets */
    const wires = [0, 1].map((up) => {
      const pts = teeth
        .filter((t) => t.up === up && t.i < 6)
        .sort((a, b) => a.x - b.x)
        .map((t) => {
          const f = t.cm.front + 0.07
          return [
            t.x + Math.sin(t.yaw) * f,
            (up ? 1 : -1) * (t.h / 2 + 0.04),
            t.z + Math.cos(t.yaw) * f,
          ]
        })
      return surface(10, (pts.length - 1) * 8, (u, v) => {
        const s = v * (pts.length - 1),
          i = Math.min(pts.length - 2, s | 0),
          t = s - i
        const [a, b, c, d] = [-1, 0, 1, 2].map(
          (o) => pts[Math.max(0, Math.min(pts.length - 1, i + o))]
        )
        const q = b.map(
          (_, k) =>
            0.5 *
            (2 * b[k] +
              (c[k] - a[k]) * t +
              (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t * t +
              (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t * t * t)
        )
        const th = u * Math.PI * 2,
          n = Math.hypot(q[0], q[2] + 0.6)
        return [
          q[0] + (q[0] / n) * Math.cos(th) * 0.017,
          q[1] + Math.sin(th) * 0.017,
          q[2] + ((q[2] + 0.6) / n) * Math.cos(th) * 0.017,
        ]
      })
    })

    /* tiny matrices (column major) */
    const mul = (a, b) => {
      const o = new Float32Array(16)
      for (let c = 0; c < 4; c++)
        for (let r = 0; r < 4; r++)
          for (let k = 0; k < 4; k++) o[c * 4 + r] += a[k * 4 + r] * b[c * 4 + k]
      return o
    }
    const T = (x, y, z) => new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, x, y, z, 1])
    const Rx = (a) => {
      const c = Math.cos(a),
        s = Math.sin(a)
      return new Float32Array([1, 0, 0, 0, 0, c, s, 0, 0, -s, c, 0, 0, 0, 0, 1])
    }
    const Ry = (a) => {
      const c = Math.cos(a),
        s = Math.sin(a)
      return new Float32Array([c, 0, -s, 0, 0, 1, 0, 0, s, 0, c, 0, 0, 0, 0, 1])
    }
    const S = (x, y, z) => new Float32Array([x, 0, 0, 0, 0, y, 0, 0, 0, 0, z, 0, 0, 0, 0, 1])
    const chain = (...m) => m.reduce(mul)

    /* one pose per page section */
    const POSE = [
      { open: 0.2, yaw: -0.24, pitch: 0.14, white: 0, braces: 0, implant: 0, dist: 11 },
      { open: 0.06, yaw: 0, pitch: 0.02, white: 1, braces: 0, implant: 0, dist: 8.6 },
      { open: 0.16, yaw: 0.2, pitch: 0.08, white: 0.6, braces: 1, implant: 0, dist: 9 },
      { open: 0.66, yaw: -0.62, pitch: 0.52, white: 0.6, braces: 0, implant: 1, dist: 10.4 },
      { open: 0.1, yaw: 0.12, pitch: 0.05, white: 1, braces: 0, implant: 0, dist: 11.5 },
    ]
    const now = { ...POSE[0], open: reduced ? POSE[0].open : 0, yaw: reduced ? POSE[0].yaw : -0.9 }
    let dragYaw = 0,
      dragPitch = 0,
      raf = 0,
      pickAt = null,
      t0 = performance.now()

    function bind(m) {
      gl.bindBuffer(gl.ARRAY_BUFFER, m.p)
      gl.vertexAttribPointer(aP, 3, gl.FLOAT, false, 0, 0)
      gl.bindBuffer(gl.ARRAY_BUFFER, m.n)
      gl.vertexAttribPointer(aN, 3, gl.FLOAT, false, 0, 0)
      gl.bindBuffer(gl.ARRAY_BUFFER, m.k)
      gl.vertexAttribPointer(aK, 3, gl.FLOAT, false, 0, 0)
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, m.i)
    }
    function draw(mesh, M, col, gloss, glow, id, soft = 0.12) {
      bind(mesh)
      gl.uniformMatrix4fv(U.M, false, M)
      gl.uniform3fv(U.col, col)
      gl.uniform1f(U.gloss, gloss)
      gl.uniform1f(U.glow, glow)
      gl.uniform1f(U.soft, soft)
      gl.uniform3f(U.flat, id / 255, 0, 0)
      gl.drawElements(gl.TRIANGLES, mesh.c, gl.UNSIGNED_SHORT, 0)
    }

    function scene(flat) {
      gl.clearColor(0, 0, 0, 0)
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT)
      gl.enable(gl.DEPTH_TEST)
      gl.uniform1f(U.isFlat, flat ? 1 : 0)
      const asp = canvas.width / canvas.height,
        fov = 0.58,
        f = 1 / Math.tan(fov / 2),
        n = 0.5,
        far = 40
      const P = new Float32Array([
        f / asp,
        0,
        0,
        0,
        0,
        f,
        0,
        0,
        0,
        0,
        (far + n) / (n - far),
        -1,
        0,
        0,
        (2 * far * n) / (n - far),
        0,
      ])
      const dist = now.dist * Math.max(1, 1.3 / asp)
      gl.uniformMatrix4fv(U.VP, false, mul(P, T(0, 0, -dist)))
      gl.uniform3f(U.eye, 0, 0, dist)
      const world = chain(Rx(now.pitch + dragPitch), Ry(now.yaw + dragYaw), T(0, 0, -0.35))
      const jaw = (up) =>
        chain(
          world,
          T(0, 0, -2),
          Rx((up ? -0.3 : 0.7) * now.open),
          T(0, 0, 2),
          T(0, up ? 0.02 : -0.02, 0)
        )
      const jaws = [jaw(0), jaw(1)]
      const enamel = mix([0.92, 0.89, 0.8], [0.97, 0.98, 0.99], now.white)
      teeth.forEach((t, id) => {
        const sg = t.up ? 1 : -1,
          chosen = t.up === 0 && t.i === 5 && t.side === 1
        const lift = chosen ? now.implant : 0
        const base = chain(jaws[t.up], T(t.x, sg * (t.h / 2 + 0.04), t.z), Ry(t.yaw), S(1, -sg, 1))
        const M = chain(base, T(0, lift * 1.25, 0)),
          glow = (picked === id ? 1 : 0) + lift * 0.5
        draw(t.cm, M, enamel, 0.75, glow, id + 1, 0.3)
        if (!lift || lift < 0.5)
          draw(t.rm, chain(M, T(0, -t.h * 0.36, 0)), [0.9, 0.82, 0.66], 0.2, 0, id + 1)
        if (lift > 0.02)
          draw(
            screw,
            chain(
              base,
              T(0, 0.42, 0),
              Ry((performance.now() / 900) * (reduced ? 0 : 1) * (1 - lift)),
              S(lift, lift, lift)
            ),
            [0.66, 0.7, 0.76],
            1.6,
            0.1,
            0,
            0
          )
        if (now.braces > 0.02 && t.i < 6) {
          const b = now.braces
          draw(
            bracket,
            chain(M, T(0, 0, t.cm.front + 0.03), S(b, b, b)),
            [0.68, 0.72, 0.78],
            1.8,
            0,
            id + 1,
            0
          )
        }
      })
      for (const up of [0, 1]) {
        // gum and sheet are built upwards; the lower jaw mirrors them
        const M = chain(jaws[up], S(1, up ? 1 : -1, 1))
        draw(gums[up], M, [0.82, 0.42, 0.44], 0.55, picked === 99 ? 0.6 : 0, 100, 0.55)
        draw(up ? palate : floor, M, up ? [0.76, 0.38, 0.4] : [0.6, 0.23, 0.27], 0.3, 0, 0, 0.5)
        if (now.braces > 0.6) draw(wires[up], jaws[up], [0.62, 0.66, 0.72], 1.8, 0, 0, 0)
      }
      draw(tongue, jaws[0], [0.77, 0.34, 0.37], 0.35, 0, 0, 0.6)
    }

    function frame() {
      raf = 0
      const dpr = Math.min(devicePixelRatio || 1, 1.75),
        w = (canvas.clientWidth * dpr) | 0,
        h = (canvas.clientHeight * dpr) | 0
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w
        canvas.height = h
      }
      gl.viewport(0, 0, w, h)
      if (pickAt) {
        scene(true)
        const px = new Uint8Array(4)
        gl.readPixels(pickAt[0] * dpr, h - pickAt[1] * dpr, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px)
        pickAt = null
        const v = px[3] ? px[0] : 0
        if (v === 100) {
          picked = 99
          showCard('gum')
        } else if (v) {
          picked = v - 1
          showCard(teeth[picked].kind)
        }
      }
      const target = POSE[stage],
        k = reduced ? 1 : 0.06
      let moving = false
      for (const key in target) {
        const d = target[key] - now[key]
        now[key] += d * k
        if (Math.abs(d) > 0.002) moving = true
      }
      const sway = reduced ? 0 : Math.sin((performance.now() - t0) / 3200) * 0.05
      now.yaw += sway
      scene(false)
      now.yaw -= sway
      if ((!reduced || moving) && !document.hidden) wake()
    }
    let visible = true
    wake = () => {
      if (visible) raf ||= requestAnimationFrame(frame)
    }
    // Stop drawing while the model is off screen.
    new IntersectionObserver((e) => {
      visible = e[0].isIntersecting
      wake()
    }).observe(canvas)
    let down = null
    canvas.addEventListener('pointerdown', (e) => {
      down = { x: e.clientX, y: e.clientY, lx: e.clientX, ly: e.clientY }
      canvas.setPointerCapture(e.pointerId)
    })
    canvas.addEventListener('pointermove', (e) => {
      if (!down) return
      dragYaw += (e.clientX - down.lx) * 0.008
      dragPitch = Math.max(-0.6, Math.min(0.8, dragPitch + (e.clientY - down.ly) * 0.005))
      down.lx = e.clientX
      down.ly = e.clientY
      wake()
    })
    canvas.addEventListener('pointerup', (e) => {
      if (down && Math.hypot(e.clientX - down.x, e.clientY - down.y) < 6) {
        const r = canvas.getBoundingClientRect()
        pickAt = [e.clientX - r.left, e.clientY - r.top]
        wake()
      }
      down = null
    })
    canvas.addEventListener('pointercancel', () => {
      down = null
    })
    addEventListener('resize', wake)
    document.addEventListener('visibilitychange', wake)
    wake()
  }
})()
