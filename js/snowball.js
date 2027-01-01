(function () {
    "use strict";

    var canvas = document.getElementById("snowball-stage");
    if (!canvas || !canvas.getContext) return;

    var ctx = canvas.getContext("2d");
    var reducedMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    var width = 0;
    var height = 0;
    var radius = 18;
    var x = 0;
    var y = 0;
    var vx = 92;
    var rotation = 0;
    var squash = 1;
    var lastTime = 0;
    var particles = [];
    var running = true;
    var state = {
        x: 0,
        y: 0,
        rotation: 0,
        vx: 0,
        radius: 0,
        reducedMotion: reducedMotion
    };

    window.__snowballState = state;

    function isDarkScene() {
        if (window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches) return true;
        if (window.matchMedia && window.matchMedia("(prefers-color-scheme: light)").matches) return false;
        var bg = window.getComputedStyle(document.body).backgroundColor || "";
        var m = bg.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)/);
        if (!m) return true;
        return (Number(m[1]) * 0.299 + Number(m[2]) * 0.587 + Number(m[3]) * 0.114) < 140;
    }

    function resize() {
        width = window.innerWidth;
        height = canvas.clientHeight || 92;
        canvas.width = Math.round(width * dpr);
        canvas.height = Math.round(height * dpr);
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        radius = width < 480 ? 14 : width < 900 ? 16 : 18;
        y = height - radius - 10;
        if (x < radius + 8 || x > width - radius - 8) {
            x = Math.max(radius + 12, Math.min(width * 0.22, width - radius - 12));
        }
        syncState();
        if (reducedMotion) draw();
    }

    function syncState() {
        state.x = x;
        state.y = y;
        state.rotation = rotation;
        state.vx = vx;
        state.radius = radius;
        state.reducedMotion = reducedMotion;
        canvas.dataset.snowballX = String(Math.round(x));
        canvas.dataset.snowballRotation = rotation.toFixed(3);
        canvas.dataset.snowballVx = vx.toFixed(2);
    }

    function spawnPuff(dir) {
        if (reducedMotion) return;
        var count = 2 + Math.floor(Math.random() * 2);
        for (var i = 0; i < count; i++) {
            particles.push({
                x: x - dir * (radius * 0.35) + (Math.random() - 0.5) * 8,
                y: y + radius * 0.45 + (Math.random() - 0.5) * 4,
                vx: -dir * (12 + Math.random() * 22) + (Math.random() - 0.5) * 10,
                vy: -8 - Math.random() * 16,
                life: 1,
                size: 1.4 + Math.random() * 2.4
            });
        }
        if (particles.length > 48) particles.splice(0, particles.length - 48);
    }

    function updateParticles(dt) {
        for (var i = particles.length - 1; i >= 0; i--) {
            var p = particles[i];
            p.x += p.vx * dt;
            p.y += p.vy * dt;
            p.vy += 28 * dt;
            p.life -= dt * 1.35;
            if (p.life <= 0) particles.splice(i, 1);
        }
    }

    function step(dt) {
        var minX = radius + 10;
        var maxX = width - radius - 10;
        var edgeZone = Math.max(48, radius * 3.2);
        var dir = vx >= 0 ? 1 : -1;
        var distToEdge = dir > 0 ? maxX - x : x - minX;

        if (distToEdge < edgeZone) {
            var slow = Math.max(0.18, distToEdge / edgeZone);
            vx = dir * Math.max(28, Math.abs(vx) * (0.92 + 0.08 * slow));
            if (Math.abs(vx) > 36) vx *= 0.985;
        } else if (Math.abs(vx) < 92) {
            vx += dir * 48 * dt;
        }

        x += vx * dt;
        rotation += (vx * dt) / radius;

        if (x <= minX) {
            x = minX;
            vx = Math.abs(vx) * 0.72 + 38;
            squash = 0.82;
            spawnPuff(-1);
        } else if (x >= maxX) {
            x = maxX;
            vx = -(Math.abs(vx) * 0.72 + 38);
            squash = 0.82;
            spawnPuff(1);
        }

        squash += (1 - squash) * Math.min(1, dt * 10);
        if (Math.random() < dt * 8) spawnPuff(vx >= 0 ? 1 : -1);
        updateParticles(dt);
        syncState();
    }

    function drawSnowball(dark) {
        ctx.save();
        ctx.translate(x, y);
        ctx.scale(1 / squash, squash);

        ctx.beginPath();
        ctx.ellipse(0, radius * 0.78, radius * 0.92, radius * 0.22, 0, 0, Math.PI * 2);
        ctx.fillStyle = dark ? "rgba(0,0,0,0.28)" : "rgba(20,30,50,0.18)";
        ctx.fill();

        ctx.rotate(rotation);
        var grd = ctx.createRadialGradient(-radius * 0.32, -radius * 0.38, radius * 0.12, 0, 0, radius);
        if (dark) {
            grd.addColorStop(0, "#ffffff");
            grd.addColorStop(0.45, "#eef5ff");
            grd.addColorStop(0.82, "#c5d4ea");
            grd.addColorStop(1, "#9aafc8");
        } else {
            grd.addColorStop(0, "#ffffff");
            grd.addColorStop(0.5, "#f4f8ff");
            grd.addColorStop(0.85, "#d5e2f2");
            grd.addColorStop(1, "#b7c7dc");
        }
        ctx.beginPath();
        ctx.arc(0, 0, radius, 0, Math.PI * 2);
        ctx.fillStyle = grd;
        ctx.fill();
        ctx.lineWidth = 1.2;
        ctx.strokeStyle = dark ? "rgba(255,255,255,0.55)" : "rgba(90,110,140,0.35)";
        ctx.stroke();

        ctx.fillStyle = dark ? "rgba(255,255,255,0.55)" : "rgba(255,255,255,0.8)";
        ctx.beginPath();
        ctx.arc(-radius * 0.28, -radius * 0.3, radius * 0.16, 0, Math.PI * 2);
        ctx.fill();

        ctx.strokeStyle = dark ? "rgba(150,175,205,0.55)" : "rgba(120,145,175,0.4)";
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.arc(0, 0, radius * 0.62, 0.3, 1.7);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(radius * 0.1, radius * 0.05, radius * 0.38, 2.2, 3.6);
        ctx.stroke();
        ctx.restore();
    }

    function drawParticles(dark) {
        for (var i = 0; i < particles.length; i++) {
            var p = particles[i];
            ctx.beginPath();
            ctx.arc(p.x, p.y, p.size * p.life, 0, Math.PI * 2);
            ctx.fillStyle = dark
                ? "rgba(236,244,255," + (0.55 * p.life) + ")"
                : "rgba(255,255,255," + (0.8 * p.life) + ")";
            ctx.fill();
        }
    }

    function draw() {
        var dark = isDarkScene();
        ctx.clearRect(0, 0, width, height);
        drawParticles(dark);
        drawSnowball(dark);
    }

    function frame(now) {
        if (!running) return;
        if (!lastTime) lastTime = now;
        var dt = Math.min(0.033, (now - lastTime) / 1000);
        lastTime = now;
        if (!reducedMotion) step(dt);
        draw();
        requestAnimationFrame(frame);
    }

    window.addEventListener("resize", resize);
    if (window.matchMedia) {
        var mq = window.matchMedia("(prefers-reduced-motion: reduce)");
        var onMotionChange = function (e) {
            reducedMotion = !!e.matches;
            state.reducedMotion = reducedMotion;
            if (reducedMotion) {
                vx = 0;
                particles.length = 0;
                x = width * 0.5;
                rotation = 0;
                syncState();
            } else if (!vx) {
                vx = 92;
            }
        };
        if (mq.addEventListener) mq.addEventListener("change", onMotionChange);
        else if (mq.addListener) mq.addListener(onMotionChange);
    }

    resize();
    if (reducedMotion) {
        x = width * 0.5;
        vx = 0;
        rotation = 0;
        syncState();
        draw();
    } else {
        requestAnimationFrame(frame);
    }
})();
