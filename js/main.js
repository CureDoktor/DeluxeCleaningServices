(() => {
  "use strict";

  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const finePointer = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
  const $ = (s, root = document) => root.querySelector(s);
  const $$ = (s, root = document) => Array.from(root.querySelectorAll(s));

  /* ---------- Intro (only once per session) ---------- */
  const intro = $(".intro");
  const finishIntro = () => {
    document.body.classList.remove("is-loading");
    if (intro) intro.classList.add("is-done");
  };
  if (reduceMotion || sessionStorage.getItem("dcs-intro")) {
    if (intro) intro.classList.add("is-done");
    // let the hero words animate in on the next frame
    requestAnimationFrame(() => requestAnimationFrame(() => document.body.classList.remove("is-loading")));
  } else {
    sessionStorage.setItem("dcs-intro", "1");
    // pane wipe ends at 450ms + 1100ms; release the hero slightly before for overlap
    setTimeout(() => document.body.classList.remove("is-loading"), 1150);
    setTimeout(finishIntro, 1650);
  }

  /* ---------- Split headings into characters ---------- */
  $$(".split-reveal").forEach((el) => {
    const text = el.textContent.trim();
    el.setAttribute("aria-label", text);
    el.textContent = "";
    let i = 0;
    text.split(" ").forEach((word, wi, arr) => {
      const w = document.createElement("span");
      w.className = "w";
      w.setAttribute("aria-hidden", "true");
      [...word].forEach((char) => {
        const wrap = document.createElement("span");
        wrap.className = "ch-wrap";
        const ch = document.createElement("span");
        ch.className = "ch";
        ch.style.setProperty("--c", i++);
        ch.textContent = char;
        wrap.appendChild(ch);
        w.appendChild(wrap);
      });
      el.appendChild(w);
      if (wi < arr.length - 1) el.appendChild(document.createTextNode(" "));
    });
  });

  /* ---------- Reveal on scroll ---------- */
  const revealEls = $$(".reveal-up, .reveal-card, .reveal-clip, .split-reveal").filter(
    (el) => !el.closest(".hero")
  );
  const io = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add("is-in");
        io.unobserve(entry.target);
      });
    },
    { rootMargin: "0px 0px -12% 0px", threshold: 0.12 }
  );
  revealEls.forEach((el) => io.observe(el));

  /* ---------- Counter ---------- */
  $$("[data-count]").forEach((el) => {
    const target = Number(el.dataset.count);
    if (reduceMotion) return;
    el.textContent = "0";
    const counterIO = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        counterIO.disconnect();
        const start = performance.now();
        const dur = 1600;
        const tick = (now) => {
          const t = Math.min(1, (now - start) / dur);
          const eased = 1 - Math.pow(1 - t, 4); // ease-out quart
          el.textContent = Math.round(eased * target);
          if (t < 1) requestAnimationFrame(tick);
        };
        requestAnimationFrame(tick);
      },
      { threshold: 0.6 }
    );
    counterIO.observe(el);
  });

  /* ---------- Nav: solid after hero, hide on scroll down ---------- */
  const nav = $("[data-nav]");
  const progress = $(".progress");
  let lastY = window.scrollY;

  /* ---------- Mobile menu ---------- */
  const burger = $(".nav__burger");
  const menu = $(".menu");
  const setMenu = (open) => {
    burger.setAttribute("aria-expanded", String(open));
    burger.setAttribute("aria-label", open ? "Close menu" : "Open menu");
    menu.classList.toggle("is-open", open);
    menu.setAttribute("aria-hidden", String(!open));
    document.body.style.overflow = open ? "hidden" : "";
  };
  burger.addEventListener("click", () => setMenu(burger.getAttribute("aria-expanded") !== "true"));
  $$(".menu__link").forEach((a) => a.addEventListener("click", () => setMenu(false)));
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && menu.classList.contains("is-open")) setMenu(false);
  });

  /* ---------- Marquee with scroll-velocity boost ---------- */
  const marquee = $("[data-marquee]");
  let marqueeX = 0;
  let velocity = 0;
  let direction = 1;

  /* ---------- Pinned horizontal gallery (desktop) ---------- */
  const work = $("[data-work]");
  const track = $("[data-work-track]");
  const workBar = $("[data-work-bar]");
  const workCurrent = $("[data-work-current]");
  const shots = $$(".shot", track);
  const pinMQ = window.matchMedia("(min-width: 900px)");
  let pinned = false;
  let travel = 0;

  const layoutWork = () => {
    pinned = pinMQ.matches && !reduceMotion;
    work.classList.toggle("is-pinned", pinned);
    if (pinned) {
      track.style.transform = "";
      travel = Math.max(0, track.scrollWidth - window.innerWidth);
      work.style.height = `${window.innerHeight + travel}px`;
    } else {
      work.style.height = "";
      track.style.transform = "";
      shots.forEach((s) => (s.firstElementChild.style.transform = ""));
    }
  };

  const updateWork = () => {
    let p;
    if (pinned) {
      const rect = work.getBoundingClientRect();
      p = Math.min(1, Math.max(0, -rect.top / (travel || 1)));
      track.style.transform = `translate3d(${-p * travel}px,0,0)`;
      // inner parallax on each photo
      const vw = window.innerWidth;
      shots.forEach((s) => {
        const r = s.getBoundingClientRect();
        if (r.right < -50 || r.left > vw + 50) return;
        const offset = (r.left + r.width / 2 - vw / 2) / vw; // -1..1
        s.firstElementChild.style.transform = `translate3d(${offset * -40}px,0,0) scale(1.18)`;
      });
    } else {
      const max = track.scrollWidth - track.clientWidth;
      p = max > 0 ? track.scrollLeft / max : 0;
    }
    workBar.style.transform = `scaleX(${p})`;
    const idx = Math.min(shots.length, Math.round(p * (shots.length - 1)) + 1);
    workCurrent.textContent = String(idx).padStart(2, "0");
  };
  track.addEventListener("scroll", updateWork, { passive: true });

  /* ---------- Footer mega text fill ---------- */
  const mega = $("[data-mega]");
  const megaFill = $(".footer__fill");

  /* ---------- Hero parallax ---------- */
  const heroBg = $("[data-parallax]");
  const hero = $("[data-hero]");

  /* ---------- One rAF loop for scroll-driven work ---------- */
  let ticking = false;
  const onScroll = () => {
    const y = window.scrollY;
    const dy = y - lastY;

    // nav
    nav.classList.toggle("is-solid", y > 40);
    if (!menu.classList.contains("is-open")) {
      nav.classList.toggle("is-hidden", dy > 4 && y > window.innerHeight * 0.8);
      if (dy < -4) nav.classList.remove("is-hidden");
    }

    // progress
    const max = document.documentElement.scrollHeight - window.innerHeight;
    progress.style.transform = `scaleX(${max > 0 ? y / max : 0})`;

    if (!reduceMotion) {
      // hero parallax
      if (y < hero.offsetHeight) heroBg.style.transform = `translate3d(0,${y * 0.3}px,0)`;
      velocity += dy * 0.04;
      if (dy !== 0) direction = dy > 0 ? 1 : -1;
    }

    // footer fill
    const r = mega.getBoundingClientRect();
    const fp = Math.min(1, Math.max(0, (window.innerHeight - r.top) / (r.height + 40)));
    megaFill.style.clipPath = `inset(0 ${(1 - fp) * 100}% 0 0)`;

    updateWork();
    lastY = y;
    ticking = false;
  };
  window.addEventListener(
    "scroll",
    () => {
      if (!ticking) {
        ticking = true;
        requestAnimationFrame(onScroll);
      }
    },
    { passive: true }
  );

  const marqueeLoop = () => {
    const half = marquee.scrollWidth / 2;
    velocity *= 0.92;
    marqueeX -= (0.6 + Math.abs(velocity)) * direction;
    if (marqueeX <= -half) marqueeX += half;
    if (marqueeX > 0) marqueeX -= half;
    marquee.style.transform = `translate3d(${marqueeX}px,0,0)`;
    requestAnimationFrame(marqueeLoop);
  };
  if (!reduceMotion) requestAnimationFrame(marqueeLoop);

  const onResize = () => {
    layoutWork();
    onScroll();
  };
  window.addEventListener("resize", onResize);
  pinMQ.addEventListener("change", onResize);
  window.addEventListener("load", onResize);
  layoutWork();
  onScroll();

  /* ---------- Pointer-only flourishes ---------- */
  if (finePointer && !reduceMotion) {
    // cursor glow
    const glow = $(".cursor-glow");
    let gx = 0,
      gy = 0,
      tx = 0,
      ty = 0;
    window.addEventListener(
      "pointermove",
      (e) => {
        tx = e.clientX;
        ty = e.clientY;
        glow.classList.add("is-on");
      },
      { passive: true }
    );
    document.addEventListener("pointerleave", () => glow.classList.remove("is-on"));
    const glowLoop = () => {
      gx += (tx - gx) * 0.12;
      gy += (ty - gy) * 0.12;
      glow.style.transform = `translate3d(${gx}px,${gy}px,0)`;
      requestAnimationFrame(glowLoop);
    };
    requestAnimationFrame(glowLoop);

    // magnetic buttons
    $$(".magnetic").forEach((btn) => {
      btn.addEventListener("pointermove", (e) => {
        const r = btn.getBoundingClientRect();
        const x = (e.clientX - r.left - r.width / 2) * 0.25;
        const y = (e.clientY - r.top - r.height / 2) * 0.35;
        btn.style.transition = "transform 120ms linear";
        btn.style.transform = `translate3d(${x}px,${y}px,0)`;
      });
      btn.addEventListener("pointerleave", () => {
        btn.style.transition = "transform 600ms cubic-bezier(0.23, 1, 0.32, 1)";
        btn.style.transform = "";
      });
    });

    // tilt cards
    $$(".fact").forEach((card) => {
      card.addEventListener("pointermove", (e) => {
        if (!card.classList.contains("is-in")) return;
        const r = card.getBoundingClientRect();
        const px = (e.clientX - r.left) / r.width - 0.5;
        const py = (e.clientY - r.top) / r.height - 0.5;
        card.style.transform = `perspective(900px) rotateX(${py * -8}deg) rotateY(${px * 10}deg) translateY(-4px)`;
      });
      card.addEventListener("pointerleave", () => {
        card.style.transform = "";
      });
    });
  }

  /* ---------- Lightbox ---------- */
  const lb = $(".lightbox");
  const lbImg = $(".lightbox__figure img");
  const lbCount = $(".lightbox__count");
  let current = 0;

  const show = (i, swap) => {
    current = (i + shots.length) % shots.length;
    const src = shots[current].querySelector("img");
    const apply = () => {
      lbImg.src = src.src;
      lbImg.alt = src.alt;
      lbCount.textContent = `${String(current + 1).padStart(2, "0")} / ${shots.length}`;
      lbImg.classList.remove("is-swapping");
    };
    if (swap && !reduceMotion) {
      lbImg.classList.add("is-swapping");
      setTimeout(apply, 160);
    } else apply();
  };

  shots.forEach((shot, i) =>
    shot.addEventListener("click", () => {
      show(i, false);
      lb.showModal();
    })
  );
  $(".lightbox__close").addEventListener("click", () => lb.close());
  $(".lightbox__nav--prev").addEventListener("click", () => show(current - 1, true));
  $(".lightbox__nav--next").addEventListener("click", () => show(current + 1, true));
  lb.addEventListener("click", (e) => {
    if (e.target === lb) lb.close();
  });
  lb.addEventListener("keydown", (e) => {
    if (e.key === "ArrowRight") show(current + 1, true);
    if (e.key === "ArrowLeft") show(current - 1, true);
  });
  let touchX = null;
  lb.addEventListener("touchstart", (e) => (touchX = e.touches[0].clientX), { passive: true });
  lb.addEventListener("touchend", (e) => {
    if (touchX === null) return;
    const dx = e.changedTouches[0].clientX - touchX;
    if (Math.abs(dx) > 50) show(current + (dx < 0 ? 1 : -1), true);
    touchX = null;
  });

  /* ---------- Copy to clipboard + toast ---------- */
  const toast = $(".toast");
  let toastTimer;
  const showToast = (msg) => {
    toast.textContent = msg;
    toast.classList.add("is-on");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toast.classList.remove("is-on"), 1800);
  };
  $$("[data-copy]").forEach((btn) =>
    btn.addEventListener("click", async () => {
      try {
        await navigator.clipboard.writeText(btn.dataset.copy);
        showToast(`Copied ${btn.dataset.copy}`);
      } catch {
        showToast("Could not copy, please select it manually");
      }
    })
  );

  /* ---------- Year ---------- */
  const year = $("[data-year]");
  if (year) year.textContent = new Date().getFullYear();
})();
