(function () {
  const aquarium = document.querySelector(".aquarium");
  if (!aquarium) return;

  const starField = aquarium.querySelector(".star-field");
  const cursorStar = aquarium.querySelector(".cursor-star");
  const starTrail = aquarium.querySelector(".star-trail");
  let starX = null;
  let starY = null;
  let starVX = 0;
  let starVY = 0;
  let starTargetX = 0;
  let starTargetY = 0;
  let lastTrailX = null;
  let lastTrailY = null;
  let lastTrailAt = 0;

  function rand(a, b) {
    return a + Math.random() * (b - a);
  }

  function buildStarField() {
    if (!starField) return;
    const count = 36;
    const frag = document.createDocumentFragment();
    for (let i = 0; i < count; i++) {
      const s = document.createElement("span");
      s.className = "star-field__star";
      s.style.left = rand(4, 96).toFixed(2) + "%";
      s.style.top = rand(6, 94).toFixed(2) + "%";
      s.style.setProperty("--s", rand(10, 20).toFixed(1) + "px");
      s.style.setProperty("--o", rand(0.35, 0.85).toFixed(2));
      s.style.setProperty("--r", rand(-25, 25).toFixed(1) + "deg");
      s.style.setProperty("--d", rand(3.2, 7.5).toFixed(2) + "s");
      frag.appendChild(s);
    }
    starField.appendChild(frag);
  }

  buildStarField();

  function spawnStarBurst() {
    if (!starField) return;
    const s = document.createElement("span");
    s.className = "star-field__burst";
    s.style.left = rand(6, 94).toFixed(2) + "%";
    s.style.top = rand(8, 92).toFixed(2) + "%";
    s.style.setProperty("--s", rand(28, 60).toFixed(1) + "px");
    s.style.setProperty("--r", rand(-18, 18).toFixed(1) + "deg");
    starField.appendChild(s);
    s.addEventListener(
      "animationend",
      () => {
        s.remove();
      },
      { once: true }
    );
  }

  // Occasional bigger stars that appear + disappear.
  // Kept low frequency to stay light on CPU/GPU.
  setInterval(() => {
    if (document.hidden) return;
    if (Math.random() < 0.65) spawnStarBurst();
  }, 1100);

  function spawnShootingStarPair() {
    if (!starField) return;

    const rect = aquarium.getBoundingClientRect();
    const w = rect.width;
    const h = rect.height;

    const y0 = rand(h * 0.12, h * 0.62);
    const y1 = Math.min(h - 20, y0 + rand(h * 0.12, h * 0.22));
    const rot = rand(10, 18);
    const dur = rand(3200, 4200); // slower so it's easy to see
    const size = rand(72, 110).toFixed(0) + "px";

    const a = document.createElement("span");
    a.className = "shooting-star";
    a.style.setProperty("--x0", "-160px");
    a.style.setProperty("--y0", `${y0.toFixed(0)}px`);
    a.style.setProperty("--x1", `${(w + 180).toFixed(0)}px`);
    a.style.setProperty("--y1", `${y1.toFixed(0)}px`);
    a.style.setProperty("--rot", `${rot.toFixed(2)}deg`);
    a.style.setProperty("--dur", `${dur.toFixed(0)}ms`);
    a.style.setProperty("--s", size);
    starField.appendChild(a);
    a.addEventListener("animationend", () => a.remove(), { once: true });

    // Opposite direction, slightly later
    setTimeout(() => {
      if (!starField || document.hidden) return;
      const b = document.createElement("span");
      b.className = "shooting-star shooting-star--reverse";
      const by0 = Math.min(h - 20, y0 + rand(h * 0.08, h * 0.16));
      const by1 = Math.max(20, y1 - rand(h * 0.08, h * 0.16));
      b.style.setProperty("--x0", `${(w + 180).toFixed(0)}px`);
      b.style.setProperty("--y0", `${by0.toFixed(0)}px`);
      b.style.setProperty("--x1", "-160px");
      b.style.setProperty("--y1", `${by1.toFixed(0)}px`);
      b.style.setProperty("--rot", `${(-rot).toFixed(2)}deg`);
      b.style.setProperty("--dur", `${(dur * rand(0.95, 1.15)).toFixed(0)}ms`);
      b.style.setProperty("--s", (parseFloat(size) * rand(0.9, 1.05)).toFixed(0) + "px");
      starField.appendChild(b);
      b.addEventListener("animationend", () => b.remove(), { once: true });
    }, 650);
  }

  // Rare, big yellow shooting star (largest).
  setInterval(() => {
    if (document.hidden) return;
    if (Math.random() < 0.2) spawnShootingStarPair();
  }, 2600);

  const drifts = Array.from(aquarium.querySelectorAll(".aquarium__drift")).slice(
    0,
    8
  );

  let targetX = 0;
  let targetY = 0;
  let currentX = 0;
  let currentY = 0;
  let ptrX = null;
  let ptrY = null;

  function parallaxForIndex(i, n) {
    const a = (i / Math.max(n, 1)) * Math.PI * 2 + 0.55;
    const mag = 14 + (i % 6) * 4;
    return { x: Math.cos(a) * mag, y: Math.sin(a) * mag };
  }

  const layers = drifts.map((el, i) => ({
    el,
    idx: i,
    ...parallaxForIndex(i, drifts.length),
    lx: 0,
    ly: 0,
  }));

  function onMove(event) {
    const rect = aquarium.getBoundingClientRect();
    const px = (event.clientX - rect.left) / rect.width;
    const py = (event.clientY - rect.top) / rect.height;
    targetX = Math.max(-1, Math.min(1, (px - 0.5) * 2));
    targetY = Math.max(-1, Math.min(1, (py - 0.5) * 2));
    ptrX = event.clientX;
    ptrY = event.clientY;

    starTargetX = event.clientX - rect.left;
    starTargetY = event.clientY - rect.top;
    if (starX === null) {
      starX = starTargetX;
      starY = starTargetY;
      lastTrailX = starX;
      lastTrailY = starY;
    }
    if (cursorStar) cursorStar.classList.add("is-visible");
  }

  function onLeave() {
    targetX = 0;
    targetY = 0;
    ptrX = null;
    ptrY = null;
    starX = null;
    starY = null;
    starVX = 0;
    starVY = 0;
    lastTrailX = null;
    lastTrailY = null;
    if (cursorStar) cursorStar.classList.remove("is-visible");
  }

  function spawnTrailStar(x, y) {
    if (!starTrail) return;
    const s = document.createElement("span");
    s.className = "star-trail__star";
    const size = 8 + Math.random() * 8;
    const rot = (Math.random() * 50 - 25).toFixed(1) + "deg";
    s.style.left = x.toFixed(2) + "px";
    s.style.top = y.toFixed(2) + "px";
    s.style.setProperty("--s", size.toFixed(1) + "px");
    s.style.setProperty("--r", rot);
    starTrail.appendChild(s);
    s.addEventListener(
      "animationend",
      () => {
        s.remove();
      },
      { once: true }
    );
  }

  aquarium.addEventListener("pointermove", onMove);
  aquarium.addEventListener("pointerleave", onLeave);

  function animate() {
    const t = performance.now() * 0.001;
    currentX += (targetX - currentX) * 0.1;
    currentY += (targetY - currentY) * 0.1;

    aquarium.style.setProperty("--hover-x", currentX.toFixed(4));
    aquarium.style.setProperty("--hover-y", currentY.toFixed(4));

    if (cursorStar && starX !== null && ptrX !== null) {
      starVX += (starTargetX - starX) * 0.14;
      starVY += (starTargetY - starY) * 0.14;
      starVX *= 0.82;
      starVY *= 0.82;
      starX += starVX;
      starY += starVY;
      cursorStar.style.left = `${starX.toFixed(2)}px`;
      cursorStar.style.top = `${starY.toFixed(2)}px`;

      const now = performance.now();
      if (lastTrailX !== null && lastTrailY !== null) {
        const dx = starX - lastTrailX;
        const dy = starY - lastTrailY;
        const dist = Math.hypot(dx, dy);
        if (dist > 18 && now - lastTrailAt > 55) {
          lastTrailAt = now;
          lastTrailX = starX;
          lastTrailY = starY;
          spawnTrailStar(starX, starY);
        }
      }
    }

    for (const layer of layers) {
      const { el, x, y, idx } = layer;
      const baseTx = currentX * x;
      const baseTy = currentY * y;

      let targetLx = 0;
      let targetLy = 0;
      let hot = false;

      if (ptrX !== null && ptrY !== null) {
        const r = el.getBoundingClientRect();
        const cx = r.left + r.width / 2;
        const cy = r.top + r.height / 2;
        const dx = ptrX - cx;
        const dy = ptrY - cy;
        const dist = Math.hypot(dx, dy);
        const hitR = Math.max(r.width, r.height) * 0.62 + 56;
        if (dist < hitR) {
          hot = true;
          const pull = 0.28;
          const wob = 12;
          targetLx =
            dx * pull + Math.sin(t * 2.5 + idx * 1.2) * wob;
          targetLy =
            dy * pull + Math.cos(t * 2.1 + idx * 0.85) * wob;
        }
      }

      layer.lx += (targetLx - layer.lx) * 0.16;
      layer.ly += (targetLy - layer.ly) * 0.16;

      const tx = baseTx + layer.lx;
      const ty = baseTy + layer.ly;
      el.style.translate = `${tx.toFixed(2)}px ${ty.toFixed(2)}px`;

      const idlePulse = 1 + 0.03 * Math.sin(t * 1.7 + idx * 0.9);
      const hotPulse = 1 + 0.1 * Math.sin(t * 7 + idx * 1.4);
      const scale = hot ? hotPulse : idlePulse;
      el.style.scale = scale.toFixed(4);

      el.classList.toggle("aquarium__drift--hot", hot);
    }

    requestAnimationFrame(animate);
  }

  requestAnimationFrame(animate);
})();
