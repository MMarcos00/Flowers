
const canvas = document.querySelector('#garden');
const ctx = canvas.getContext('2d', { alpha: false });

const PI = Math.PI;
const TAU = PI * 2;

const W = 600;
const H = 850;

const mobile = matchMedia('(pointer: coarse)').matches || innerWidth <= 600;
const steps = mobile ? 15 : 21;

const reduced = matchMedia('(prefers-reduced-motion: reduce)');

let width, height, dpr, scale;
let last = -Infinity;

let targetFPS = 60;
let slowFrames = 0;
let fastFrames = 0;
let quality = 1;


// Adaptar a cualquier pantalla

function resize() {

    width = canvas.clientWidth;
    height = canvas.clientHeight;

    dpr = Math.min(
        devicePixelRatio || 1,
        mobile ? 1.25 : 1.75
    ) * quality;

    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);

    scale = Math.min(width / W, height / H) * 0.98;

    if (reduced.matches) render(0);
}


// Generador aleatorio

function rng(seed) {

    return () => {

        seed = (
            Math.imul(seed, 1664525) + 1013904223
        ) >>> 0;

        return seed / 4294967296;
    };
}


// Forma natural de los pétalos

function point(t, s, bend, curl) {

    const envelope = Math.pow(
        Math.max(0, Math.sin(PI * t)), 0.77
    );

    const w = 48 * envelope * (0.73 + 0.55 * t);

    return {

        x: bend * t * t +
            7 * Math.sin(PI * t) +
            s * (
                w + 3 * Math.sin(t * 29 + s) * envelope
            ),

        y: -178 * t +
            curl * Math.pow(t, 7) +
            12 * s * s * envelope
    };
}


function trace(g, b, c, s, from = 0, to = 1, move = true) {

    for (let i = 0; i <= 65; i++) {

        const p = point(
            from + (to - from) * i / 65,
            s, b, c
        );

        if (i === 0 && move) {
            g.moveTo(p.x, p.y);
        } else {
            g.lineTo(p.x, p.y);
        }
    }
}


// Texturas precalculadas de los pétalos

function texture(seed, bend, curl) {

    const r = rng(seed);

    const img = document.createElement('canvas');

    const res = mobile ? 1.25 : 1.5;

    img.width = 260 * res;
    img.height = 260 * res;

    const g = img.getContext('2d');

    g.scale(res, res);
    g.translate(130, 213);

    const petal = new Path2D();

    for (let i = 0; i <= 90; i++) {

        const p = point(
            i / 90, -1, bend, curl
        );

        if (!i) {
            petal.moveTo(p.x, p.y);
        } else {
            petal.lineTo(p.x, p.y);
        }
    }

    for (let i = 90; i >= 0; i--) {

        const p = point(
            i / 90, 1, bend, curl
        );

        petal.lineTo(p.x, p.y);
    }

    petal.closePath();


    // Resplandor exterior

    g.save();

    g.shadowColor = '#d9c7ff';
    g.shadowBlur = 9 * res;

    g.strokeStyle = 'rgba(232,210,255,.65)';
    g.lineWidth = 1.3;

    g.stroke(petal);

    g.restore();


    // Colores principales

    const base = g.createLinearGradient(
        0, 0, -bend * .15, -165
    );

    [
        '#a6b83b',
        '#b5b950',
        '#a8234e',
        '#8e0840',
        '#c41058',
        '#e32b78',
        '#a50748'

    ].forEach((color, i) => {

        base.addColorStop(
            [0, .12, .24, .40, .63, .84, 1][i],
            color
        );
    });

    g.fillStyle = base;
    g.fill(petal);

    g.save();
    g.clip(petal);


    // Pliegues y volumen

    for (let k = 0; k < 60; k++) {

        const s = -1 + k / 30;
        const next = s + 1 / 30;

        const light =
            Math.sin(s * 7 + .9) * .55 +
            Math.sin(s * 16) * .19 +
            Math.abs(s) * .36;

        g.beginPath();

        trace(g, bend, curl, s);
        trace(g, bend, curl, next, 1, 0, false);

        g.closePath();

        g.fillStyle = light > 0
            ? `rgba(255,170,211,${light * .43})`
            : `rgba(35,0,16,${-light * .72})`;

        g.fill();
    }


    // Iluminación natural

    const shade = g.createRadialGradient(
        bend * .4 - 14, -105, 3,
        bend * .4 - 14, -105, 76
    );

    shade.addColorStop(
        0, 'rgba(255,154,193,.20)'
    );

    shade.addColorStop(
        .56, 'rgba(255,80,140,.03)'
    );

    shade.addColorStop(
        1, 'rgba(35,0,18,.35)'
    );

    g.fillStyle = shade;

    g.fillRect(-130, -213, 260, 260);


    // Nervaduras de los pétalos

    for (let k = 0; k < 48; k++) {

        const s = r() * 2 - 1;

        g.beginPath();

        trace(g, bend, curl, s, .05, .99);

        g.strokeStyle = k % 3
            ? 'rgba(58,0,28,.12)'
            : 'rgba(255,168,210,.16)';

        g.lineWidth = .25 + r() * .45;

        g.stroke();
    }


    // Microtexturas optimizadas

    for (let i = 0; i < 2900; i++) {

        const p = point(
            r(),
            r() * 2 - 1,
            bend,
            curl
        );

        g.fillStyle = i % 3
            ? 'rgba(42,0,18,.14)'
            : 'rgba(255,200,220,.21)';

        const q = .25 + r() * 1.1;

        g.fillRect(
            p.x,
            p.y,
            q,
            q * 1.3
        );
    }


    // Manchas naturales del lirio

    for (let i = 0; i < 155; i++) {

        const t = .16 + r() * .69;

        const s = (r() * 2 - 1) * .86;

        const p = point(t, s, bend, curl);

        g.beginPath();

        g.ellipse(
            p.x,
            p.y,
            .45 + r() * 1.65,
            .65 + r() * 2.5,
            r() * PI,
            0,
            TAU
        );

        g.fillStyle =
            `rgba(64,0,23,${.22 + r() * .47})`;

        g.fill();
    }


    // Nervadura central

    const rib = g.createLinearGradient(
        0, 0, 0, -100
    );

    rib.addColorStop(0, '#d4e176');
    rib.addColorStop(.38, '#b7c64b');

    rib.addColorStop(
        1, 'rgba(238,130,154,0)'
    );

    g.beginPath();

    trace(g, bend, curl, 0, 0, .68);

    g.strokeStyle = rib;
    g.lineWidth = 2.6;

    g.stroke();

    g.restore();


    // Borde luminoso

    g.strokeStyle = 'rgba(246,218,255,.62)';
    g.lineWidth = .7;

    g.stroke(petal);


    // Filamentos de seda

    for (let i = 0; i < 650; i++) {

        const t = .06 + r() * .92;

        const s = r() < .5 ? -1 : 1;

        const p = point(t, s, bend, curl);

        const q = point(
            Math.min(1, t + .025),
            s,
            bend,
            curl
        );

        const a = Math.atan2(
            q.y - p.y,
            q.x - p.x
        ) + s * PI / 2;

        const len = 2 + r() * 15;

        const dx = Math.cos(a) * len;
        const dy = Math.sin(a) * len;

        g.beginPath();

        g.moveTo(p.x, p.y);

        g.quadraticCurveTo(
            p.x + dx * .5 + 2,
            p.y + dy * .5,
            p.x + dx,
            p.y + dy
        );

        g.strokeStyle =
            `rgba(224,215,255,${.12 + r() * .45})`;

        g.lineWidth = .32 + r() * .27;

        g.stroke();


        // Pequeñas conexiones

        if (i % 3 === 0) {

            g.beginPath();

            g.moveTo(
                p.x + dx,
                p.y + dy
            );

            g.lineTo(
                q.x + dx * .55,
                q.y + dy * .55
            );

            g.stroke();
        }
    }

    return img;
}


// Configuración de las tres flores

const specs = [

    [
        170, 190, 1.12, -.1, -2.8,

        [
            [-22, 165, 40, -22, 12],
            [43, 157, 43, 22, 23],
            [100, 108, 35, -18, 12],
            [158, 145, 43, 35, 20],
            [224, 128, 36, -27, 14],
            [286, 138, 39, 18, 17]
        ]
    ],

    [
        421, 335, 1.16, .12, .15,

        [
            [-21, 174, 42, 24, 16],
            [43, 139, 35, -27, 20],
            [100, 118, 31, 24, 12],
            [158, 151, 39, -36, 28],
            [219, 141, 43, 27, 13],
            [281, 146, 37, -26, 18]
        ]
    ],

    [
        180, 550, 1.14, -.19, 1.9,

        [
            [-6, 137, 38, -22, 16],
            [57, 155, 28, 43, 38],
            [116, 134, 30, 35, 22],
            [166, 144, 42, -19, 10],
            [228, 144, 37, 24, 17],
            [284, 173, 26, -42, 40]
        ]
    ]
];


const flowers = specs.map(

    ([x, y, size, rot, face, ps], f) => ({

        x, y, size, rot, face,

        phase: f * 1.9,

        petals: ps.map(

            ([a, l, w, b, c], i) => ({

                a: a * PI / 180,

                l: l / 178,

                w: w / 48,

                b, c,

                img: texture(
                    183 + f * 961 + i * 137,
                    b,
                    c
                ),

                id: f * 6 + i
            })
        )
    })
);


// Movimiento de las flores

function pose(f, t) {

    return {

        x: f.x +
            Math.sin(t * 1.15 + f.phase) * 12,

        y: f.y +
            Math.cos(t * .85 + f.phase) * 5,

        a: f.rot +
            Math.sin(t * .92 + f.phase) * .095,

        z: f.size * (
            1 + .025 * Math.sin(t * 1.3 + f.phase)
        )
    };
}


// Precalcular conexiones de la telaraña

const edges = [];
const rest = [];

for (const f of flowers) {

    for (const v of f.petals) {

        v.edge = [];

        for (let k = 1; k < steps; k++) {

            for (const side of [-1, 1]) {

                const p = point(
                    k / steps,
                    side,
                    v.b,
                    v.c
                );

                v.edge.push(p);

                const a = f.rot + v.a;

                const u = p.x * f.size * v.w;

                const w = p.y * f.size * v.l;

                rest.push({

                    x: f.x +
                        u * Math.cos(a) -
                        w * Math.sin(a),

                    y: f.y +
                        u * Math.sin(a) +
                        w * Math.cos(a),

                    id: v.id,

                    index: rest.length
                });
            }
        }
    }
}


rest.sort((a, b) => a.y - b.y);


for (let i = 0; i < rest.length; i++) {

    const p = rest[i];

    let count = 0;

    for (

        let j = i + 1;

        j < rest.length &&
        count < (mobile ? 4 : 5);

        j++

    ) {

        const q = rest[j];

        const dx = Math.abs(q.x - p.x);

        if (q.y - p.y > 15) break;

        if (
            p.id === q.id ||
            dx < 9 ||
            dx > 146
        ) continue;

        edges.push([

            p.index,
            q.index,
            i * .19 + p.id * .7

        ]);

        count++;
    }
}


const nodes = Array.from(

    { length: rest.length },

    () => ({
        x: 0,
        y: 0
    })
);


const whiskers = nodes.map((_, i) => {

    const a = Math.sin(i * 12.1) * TAU;

    return [
        Math.cos(a),
        Math.sin(a)
    ];
});


// Tallos

function stem(x, y, t, i) {

    ctx.beginPath();

    ctx.moveTo(295, 810);

    ctx.bezierCurveTo(

        270 + Math.sin(t + i) * 12,

        630,

        x + 36,

        y + 105,

        x,

        y
    );

    ctx.lineCap = 'round';

    ctx.lineWidth = 7;
    ctx.strokeStyle = '#163b19';

    ctx.stroke();

    ctx.lineWidth = 2;
    ctx.strokeStyle = '#47632a';

    ctx.stroke();
}


// Hojas optimizadas
// Se generan una sola vez

const leafCache = new Map();


function leaf(x, y, a, len, w, t) {

    const key = `${len}:${w}`;

    let img = leafCache.get(key);


    if (!img) {

        img = document.createElement('canvas');

        img.width = w * 2 + 4;

        img.height = len + 4;

        const g = img.getContext('2d');

        g.translate(w + 2, len + 2);

        const color = g.createLinearGradient(
            -w, 0, w, 0
        );

        color.addColorStop(0, '#10250e');
        color.addColorStop(.5, '#678a34');
        color.addColorStop(1, '#1c3915');

        g.beginPath();

        g.moveTo(0, 0);

        g.bezierCurveTo(
            -w, -len * .3,
            -w, -len * .75,
            0, -len
        );

        g.bezierCurveTo(
            w, -len * .75,
            w, -len * .3,
            0, 0
        );

        g.fillStyle = color;

        g.fill();


        // Nervadura sencilla

        g.beginPath();

        g.moveTo(0, 0);

        g.quadraticCurveTo(
            -3, -len * .5,
            0, -len
        );

        g.strokeStyle = '#82964a';

        g.lineWidth = .7;

        g.stroke();

        leafCache.set(key, img);
    }


    ctx.save();

    ctx.translate(x, y);

    ctx.rotate(
        a + Math.sin(t * 1.2 + x) * .07
    );

    ctx.drawImage(
        img,
        -w - 2,
        -len - 2
    );

    ctx.restore();
}


// Centro de las flores

function center(f, p, t) {

    ctx.save();

    ctx.translate(p.x, p.y);
    ctx.rotate(p.a);
    ctx.scale(p.z, p.z);

    const g = ctx.createRadialGradient(
        0, 0, 0,
        0, 0, 23
    );

    g.addColorStop(0, '#cedb66');
    g.addColorStop(.6, '#83942d');

    g.addColorStop(
        1, 'rgba(84,99,24,0)'
    );

    ctx.fillStyle = g;

    ctx.beginPath();

    ctx.arc(0, 0, 23, 0, TAU);

    ctx.fill();


    // Estambres

    for (let i = 0; i < 7; i++) {

        const a = f.face +
            (i - 3) * .27 +
            Math.sin(t * 1.8 + i) * .07;

        const l = i === 6
            ? 78
            : 49 + 11 * Math.sin(i * 1.6) + i * 2;

        const x = Math.cos(a) * l;
        const y = Math.sin(a) * l;

        ctx.beginPath();

        ctx.moveTo(0, 0);

        ctx.quadraticCurveTo(
            x * .42,
            y * .55 - 11,
            x,
            y
        );

        ctx.lineWidth = i === 6
            ? 3.6
            : 2.8;

        ctx.strokeStyle = i === 6
            ? '#cbdc73'
            : '#afc94e';

        ctx.stroke();


        ctx.save();

        ctx.translate(x, y);

        ctx.rotate(a + PI / 2);

        const pollen = ctx.createLinearGradient(
            -7, 0, 7, 0
        );

        pollen.addColorStop(0, '#713614');

        pollen.addColorStop(
            .5,
            i === 6 ? '#b4cd62' : '#d98e39'
        );

        pollen.addColorStop(1, '#8b401b');

        ctx.fillStyle = pollen;

        ctx.beginPath();

        ctx.ellipse(
            0,
            0,
            i === 6 ? 4 : 6.5,
            3,
            0,
            0,
            TAU
        );

        ctx.fill();

        ctx.restore();
    }

    ctx.restore();
}


// Telarañas luminosas optimizadas

function silk(nodes, t) {

    ctx.lineWidth = .55;

    ctx.strokeStyle = 'rgba(226,215,255,.39)';

    ctx.beginPath();

    for (const [i, j, phase] of edges) {

        const p = nodes[i];
        const q = nodes[j];

        const wave = Math.sin(
            t * 2 + phase
        ) * 3;

        ctx.moveTo(p.x, p.y);

        ctx.quadraticCurveTo(

            (p.x + q.x) / 2,

            (p.y + q.y) / 2 + wave,

            q.x,

            q.y
        );
    }

    ctx.stroke();
}


// Renderizado principal

function render(t) {

    ctx.setTransform(
        dpr, 0,
        0, dpr,
        0, 0
    );


    // Fondo completamente negro

    ctx.fillStyle = '#000';

    ctx.fillRect(
        0,
        0,
        width,
        height
    );


    ctx.save();

    ctx.translate(
        width / 2,
        height / 2
    );

    ctx.scale(scale, scale);

    ctx.translate(
        -W / 2,
        -H / 2
    );


    // Balanceo general

    ctx.translate(295, 810);

    ctx.rotate(
        Math.sin(t * .55) * .024
    );

    ctx.translate(-295, -810);


    const poses = flowers.map(
        f => pose(f, t)
    );

    const petals = [];

    let nodeIndex = 0;


    // Tallos principales

    poses.forEach(

        (p, i) => stem(
            p.x,
            p.y,
            t,
            i
        )
    );


    // Tallos secundarios

    stem(344, 177, t, 4);
    stem(390, 510, t, 5);


    // Hojas verdes

    leaf(390, 510, 2.78, 104, 22, t);

    leaf(390, 510, 3.05, 112, 20, t);

    leaf(390, 510, 3.32, 94, 17, t);

    leaf(295, 775, -.55, 178, 27, t);

    leaf(299, 747, .6, 185, 30, t);

    leaf(310, 552, .86, 143, 23, t);

    leaf(240, 451, -.63, 138, 25, t);

    leaf(344, 177, .21, 104, 26, t);


    // Movimiento de los pétalos

    flowers.forEach((f, j) => {

        const p = poses[j];

        f.petals.forEach((v, i) => {

            const wave = Math.sin(
                t * 1.9 + i * .87 + f.phase
            );

            const a = p.a + v.a + wave * .075;

            const sx = p.z * v.w *
                (1 + wave * .055);

            const sy = p.z * v.l *
                (1 - wave * .037);

            petals.push({
                v, p, a, sx, sy
            });


            // Actualizar posiciones sin recalcular texturas

            const cos = Math.cos(a);
            const sin = Math.sin(a);

            for (const e of v.edge) {

                const u = e.x * sx;
                const w = e.y * sy;

                const n = nodes[nodeIndex++];

                n.x = p.x + u * cos - w * sin;

                n.y = p.y + u * sin + w * cos;
            }
        });
    });


    // Dibujar las telarañas

    silk(nodes, t);


    // Dibujar los pétalos

    petals.forEach(({ v, p, a, sx, sy }) => {

        ctx.save();

        ctx.translate(p.x, p.y);

        ctx.rotate(a);

        ctx.scale(sx, sy);

        ctx.drawImage(
            v.img,
            -130,
            -213,
            260,
            260
        );

        ctx.restore();
    });


    // Centros de las flores

    flowers.forEach(

        (f, i) => center(
            f,
            poses[i],
            t
        )
    );


    // Filamentos animados

    ctx.beginPath();

    ctx.strokeStyle = 'rgba(235,222,255,.30)';

    ctx.lineWidth = .5;


    for (let i = 0; i < nodes.length; i += 3) {

        const p = nodes[i];

        const [c, s] = whiskers[i];

        const l = 4 + 3 * Math.sin(
            t * 2.7 + i * .81
        );

        ctx.moveTo(p.x, p.y);

        ctx.quadraticCurveTo(

            p.x + c * l * .5,

            p.y + s * l * .5 +
            Math.sin(t + i) * 2,

            p.x + c * l,

            p.y + s * l
        );
    }

    ctx.stroke();

    ctx.restore();
}


// Rendimiento adaptativo

let previousRAF = null;


function animate(ms) {

    requestAnimationFrame(animate);


    // No renderizar si la pestaña está oculta

    if (document.hidden || reduced.matches) {

        previousRAF = null;

        last = -Infinity;

        return;
    }


    const gap = previousRAF === null
        ? 0
        : ms - previousRAF;

    previousRAF = ms;


    const interval = 1000 / targetFPS;

    if (ms - last < interval - 1) return;

    last = ms;


    const start = performance.now();

    render(ms / 1000);

    const cost = performance.now() - start;


    // Detectar problemas de rendimiento

    if (
        cost > interval * .75 ||
        gap > interval * 1.3
    ) {

        slowFrames++;

        fastFrames = 0;

    } else if (
        cost < 8 &&
        gap < 20
    ) {

        fastFrames++;

        slowFrames = Math.max(
            0, slowFrames - 1
        );

    } else {

        slowFrames = Math.max(
            0, slowFrames - 1
        );

        fastFrames = 0;
    }


    // Reducir carga gráfica automáticamente

    if (slowFrames > 12) {

        if (targetFPS === 60) {

            targetFPS = 30;

        } else if (quality > 0.8) {

            quality = 0.8;

            resize();

            render(ms / 1000);
        }

        slowFrames = 0;

        fastFrames = 0;
    }


    // Recuperar fluidez en computadoras

    if (
        fastFrames > 180 &&
        targetFPS === 30
    ) {

        if (!mobile && quality === 1) {

            targetFPS = 60;
        }

        fastFrames = 0;
    }
}


// Eventos

window.addEventListener(
    'resize',
    resize
);


reduced.addEventListener('change', () => {

    if (reduced.matches) render(0);
});


// Iniciar animación

resize();

render(0);

requestAnimationFrame(animate);
