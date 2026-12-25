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
        `attribute vec3 p,n;uniform mat4 M,VP;varying vec3 N,W;void main(){vec4 w=M*vec4(p,1.);W=w.xyz;N=mat3(M)*n;gl_Position=VP*w;}`
      )
    )
    gl.attachShader(
      pg,
      sh(
        gl.FRAGMENT_SHADER,
        `precision mediump float;varying vec3 N,W;uniform vec3 col,eye,flatCol;uniform float gloss,glow,isFlat;
void main(){if(isFlat>.5){gl_FragColor=vec4(flatCol,1.);return;}vec3 n=normalize(N),v=normalize(eye-W);if(dot(n,v)<0.)n=-n;
vec3 l1=normalize(vec3(.5,.8,.7)),l2=normalize(vec3(-.8,.1,.3));
float d=max(dot(n,l1),0.),f=max(dot(n,l2),0.),h=.5+.5*n.y;
vec3 c=col*(mix(vec3(.16,.13,.2),vec3(.42,.5,.6),h)+d*.72+f*vec3(.1,.2,.34));
c+=pow(max(dot(n,normalize(l1+v)),0.),46.)*gloss;
c+=pow(1.-max(dot(n,v),0.),3.)*vec3(.55,.6,.7)*.22;
c=mix(c,vec3(.85,.66,.25),glow*.55);
gl_FragColor=vec4(c,1.);}`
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
        glow: loc('glow'),
        isFlat: loc('isFlat'),
      }
    const aP = gl.getAttribLocation(pg, 'p'),
      aN = gl.getAttribLocation(pg, 'n')
    gl.enableVertexAttribArray(aP)
    gl.enableVertexAttribArray(aN)

    /* mesh from a (u,v) surface; normals averaged from faces */
    function surface(nu, nv, fn) {
      const P = [],
        I = []
      for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) P.push(...fn(i / nu, j / nv))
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
      for (let j = 0; j <= nv; j++) {
        const a = j * (nu + 1) * 3,
          b = a + nu * 3
        for (let x = 0; x < 3; x++) {
          const s = N[a + x] + N[b + x]
          N[a + x] = N[b + x] = s
        }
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
        i: buf(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(I)),
        c: I.length,
      }
    }
    const pw = (x, e) => Math.sign(x) * Math.abs(x) ** e
    /* crown: rounded box with a neck taper and cusps on the biting face. +y is the biting side */
    function crown(w, d, h, cusps, edge) {
      return surface(32, 22, (u, v) => {
        const th = u * Math.PI * 2,
          ph = (v - 0.5) * Math.PI
        let x = pw(Math.cos(ph), 0.55) * pw(Math.cos(th), 0.7),
          y = pw(Math.sin(ph), 0.5),
          z = -pw(Math.cos(ph), 0.55) * pw(Math.sin(th), 0.7)
        const t = (y + 1) / 2,
          taper = 0.72 + 0.28 * Math.sin((Math.min(1, t * 1.15) * Math.PI) / 2)
        x *= (w / 2) * taper
        z *= (d / 2) * taper * (1 - edge * t * t * 0.62)
        let yy = (y * h) / 2
        if (y > 0 && cusps)
          yy +=
            h *
            0.13 *
            Math.cos((x / w) * Math.PI * 4) *
            Math.cos((z / d) * Math.PI * (cusps > 1 ? 4 : 2)) *
            t *
            t
        return [x, yy, z]
      })
    }
    const root = (w, d, len) =>
      surface(16, 10, (u, v) => {
        const th = u * Math.PI * 2,
          r = Math.max(0.02, Math.cos(((v * Math.PI) / 2) * 0.96))
        return [((Math.cos(th) * w) / 2) * r, -v * len, ((-Math.sin(th) * d) / 2) * r]
      })
    const box = crown(0.23, 0.13, 0.21, 0, 0)
    const screw = surface(20, 60, (u, v) => {
      const th = u * Math.PI * 2,
        r =
          (0.17 - 0.07 * v) *
          (1 + 0.18 * Math.sin((v * 9 + u) * Math.PI * 2)) *
          (v > 0.97 ? 0.02 : 1)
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
    const xEnd = along(5.05)
    const tube = (rx, ry, out, ext) =>
      surface(64, 16, (u, v) => {
        const x = (u * 2 - 1) * (xEnd + ext),
          sl = -2 * K * x,
          L = Math.hypot(1, sl),
          nx = -sl / L,
          nz = 1 / L
        const e = Math.min(u, 1 - u) / 0.05,
          cap = e < 1 ? Math.sqrt(1 - (1 - e) ** 2) : 1
        const a = v * Math.PI * 2,
          c = Math.cos(a) * rx * cap + out,
          s = Math.sin(a) * ry * cap
        return [x + nx * c, s, zAt(x) + nz * c]
      })
    const gum = tube(0.36, 0.45, -0.02, 0.12),
      wire = tube(0.032, 0.032, 0, -0.55)

    /* width, depth, height, cusps, incisal thinning, root length, kind: midline outwards */
    const SPEC = [
      [0.66, 0.5, 0.84, 0, 1, 0.8, 'front'],
      [0.52, 0.46, 0.76, 0, 1, 0.75, 'front'],
      [0.6, 0.58, 0.82, 0, 0.55, 1, 'mid'],
      [0.56, 0.66, 0.68, 1, 0, 0.8, 'mid'],
      [0.54, 0.64, 0.64, 1, 0, 0.78, 'mid'],
      [0.8, 0.8, 0.62, 2, 0, 0.75, 'molar'],
      [0.74, 0.76, 0.58, 2, 0, 0.7, 'molar'],
      [0.64, 0.68, 0.52, 2, 0, 0.6, 'wisdom'],
    ]
    const teeth = []
    for (const up of [1, 0]) {
      let s = 0
      const k = up ? 1 : 0.9
      SPEC.forEach(([w, d, h, c, e, rl, kind], i) => {
        const ww = w * k,
          mid = s + ww / 2
        s += ww + 0.012
        const cm = crown(ww * 0.98, d * k, h, c, e),
          rm = root(ww * 0.66, d * k * 0.6, rl * 0.55)
        for (const side of [-1, 1]) {
          const x = along(mid) * side,
            sl = -2 * K * x
          teeth.push({ up, i, side, kind, h, d: d * k, cm, rm, x, z: zAt(x), yaw: Math.atan(-sl) })
        }
      })
    }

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
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, m.i)
    }
    function draw(mesh, M, col, gloss, glow, id) {
      bind(mesh)
      gl.uniformMatrix4fv(U.M, false, M)
      gl.uniform3fv(U.col, col)
      gl.uniform1f(U.gloss, gloss)
      gl.uniform1f(U.glow, glow)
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
      const enamel = [0.86 + 0.1 * now.white, 0.79 + 0.18 * now.white, 0.62 + 0.36 * now.white]
      teeth.forEach((t, id) => {
        const sg = t.up ? 1 : -1,
          chosen = t.up === 0 && t.i === 5 && t.side === 1
        const lift = chosen ? now.implant : 0
        const base = chain(jaws[t.up], T(t.x, sg * (t.h / 2 + 0.04), t.z), Ry(t.yaw), S(1, -sg, 1))
        const M = chain(base, T(0, lift * 1.25, 0)),
          glow = (picked === id ? 1 : 0) + lift * 0.5
        draw(t.cm, M, enamel, 0.55, glow, id + 1)
        if (!lift || lift < 0.5)
          draw(t.rm, chain(M, T(0, -t.h * 0.36, 0)), [0.82, 0.72, 0.55], 0.1, 0, id + 1)
        if (lift > 0.02)
          draw(
            screw,
            chain(
              base,
              T(0, 0.42, 0),
              Ry((performance.now() / 900) * (reduced ? 0 : 1) * (1 - lift)),
              S(lift, lift, lift)
            ),
            [0.62, 0.7, 0.8],
            0.9,
            0.15,
            0
          )
        if (now.braces > 0.02 && t.i < 6) {
          const b = now.braces
          draw(box, chain(M, T(0, 0, t.d / 2 + 0.015), S(b, b, b)), [0.3, 0.37, 0.47], 1, 0, id + 1)
        }
      })
      for (const up of [0, 1]) {
        const sg = up ? 1 : -1
        draw(
          gum,
          chain(jaws[up], T(0, sg * 1.02, 0)),
          [0.83, 0.34, 0.4],
          0.3,
          picked === 99 ? 0.6 : 0,
          100
        )
        if (now.braces > 0.6) {
          const y = sg * 0.43
          draw(wire, chain(jaws[up], T(0, y, 0), T(0, 0, 0.34)), [0.33, 0.4, 0.5], 1, 0, 0)
        }
      }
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
