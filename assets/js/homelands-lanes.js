(function () {
  "use strict";

  const height = 172;
  const englishFamilies = [
    "Afroasiatic", "Indo-Anatolian", "Uralic", "Turkic",
    "Mongolic", "Basque", "Tyrsenian", "Nakh"
  ];
  let instance = 0;

  function pointY(branch, x) {
    if (x >= branch.arrival) return branch.y;
    return branch.origin + (branch.y - branch.origin) *
      (x - branch.start) / (branch.arrival - branch.start);
  }

  function layout(data, ordinal, width, fam) {
    const left = width < 600 ? 78 : 104;
    const right = Math.max(left, width - 9);
    const { start, end } = data.timeline;
    const first = ordinal(start);
    const span = ordinal(end) - first;
    const x = year => left + (right - left) *
      Math.max(0, Math.min(1, (ordinal(year) - first) / span));
    const homes = data.homes.filter(home => home.site === true);
    const stay = new Set(data.stay);
    const settled = new Set(Array.isArray(data.settled) ?
      data.settled : Object.keys(data.settled || {}));
    const shifts = data.events.filter(event => event.shift)
      .slice().sort((a, b) => a.y0 - b.y0);
    const lanes = [];
    let top = 13;

    for (let family = 1; family <= 8; family++) {
      const laneHeight = !fam ? 19.5 : fam === family ? 121 : 5;
      const bottom = top + laneHeight;
      const center = (top + bottom) / 2;
      const familyHomes = homes.filter(home => home.f === family);
      const homeIds = new Set(familyHomes.map(home => home.id));
      const routes = data.routes.filter(route => homeIds.has(route.h) && Number.isFinite(route.y0))
        .sort((a, b) => a.y0 - b.y0 || a.y1 - b.y1);
      const padding = fam === family ? 6 : 1.5;
      const trunks = familyHomes.map(home => {
        const departures = routes.filter(route => route.h === home.id);
        return {
          start: x(home.early?.y0 ?? home.y0),
          end: x(stay.has(home.id) ? end :
            departures.length ? Math.max(...departures.map(route => route.y0)) : home.y1)
        };
      });
      const branches = [];
      for (const [index, route] of routes.entries()) {
        const y = routes.length === 1 ? center :
          top + padding + index * (laneHeight - padding * 2) / (routes.length - 1);
        const startX = x(route.y0);
        const arrivalYear = route.y1 ?? route.y0;
        const afterArrival = arrivalYear + 400;
        const crossesZero = arrivalYear < 0 && afterArrival >= 0;
        const endYear = settled.has(route.id) ? end : afterArrival + Number(crossesZero);
        let parent = null;
        let best = 0;
        for (const candidate of branches) {
          if (candidate.route.y0 >= route.y0 || candidate.endYear < route.y0) continue;
          const exact = route.from && route.from === candidate.route.to;
          const near = route.a && candidate.route.b &&
            Math.hypot(route.a[0] - candidate.route.b[0], route.a[1] - candidate.route.b[1]) <= 6;
          const score = exact ? 2 : near ? 1 : 0;
          if (score && score >= best) {
            parent = candidate;
            best = score;
          }
        }
        branches.push({
          route, y, parent, start: startX, arrival: x(arrivalYear), end: x(endYear), endYear,
          origin: parent ? pointY(parent, startX) : center,
          shifts: shifts.filter(event => event.shift.routes.includes(route.id) &&
            event.y1 > route.y0 && event.y0 < endYear)
        });
      }
      lanes.push({ family, top, bottom, center, trunks, branches });
      top = bottom;
    }
    return { left, right, height, lanes, x };
  }

  function hlLanes({ root, data, TR, ordinal, years, onSeek, onPick }) {
    const prefix = "hllanes-" + ++instance;
    const document = root.ownerDocument;
    const names = !TR && data.lang === "tr" ? englishFamilies : data.fams;
    const routes = new Map();
    let state = { year: null, fam: 0, route: null };
    let geometry, svg, reveal, future, cursor, bracket, width, selected, hovered, drag;

    function el(parent, name, attrs, content) {
      const node = document.createElementNS("http://www.w3.org/2000/svg", name);
      for (const [key, value] of Object.entries(attrs)) node.setAttribute(key, value);
      if (content !== undefined) node.textContent = content;
      parent.appendChild(node);
      return node;
    }

    function path(branch) {
      return `M${branch.start},${branch.origin} L${branch.arrival},${branch.y} H${branch.end}`;
    }

    function branchColor(defs, branch, family, index) {
      let color = `var(--f${family})`;
      if (!branch.shifts.length || branch.start === branch.end) return color;
      const id = `${prefix}-gradient-${index}`;
      const gradient = el(defs, "linearGradient", {
        id, gradientUnits: "userSpaceOnUse", x1: branch.start, x2: branch.end, y1: 0, y2: 0
      });
      for (const event of branch.shifts) {
        const from = Math.max(branch.start, geometry.x(event.y0));
        const to = Math.min(branch.end, geometry.x(event.y1));
        el(gradient, "stop", { offset: (from - branch.start) / (branch.end - branch.start), "stop-color": color });
        color = `var(--f${event.shift.to})`;
        el(gradient, "stop", { offset: (to - branch.start) / (branch.end - branch.start), "stop-color": color });
      }
      return `url(#${id})`;
    }

    function drawBranch(defs, group, branch, lane) {
      const node = el(group, "g", { class: "hllanes-branch" });
      const color = branchColor(defs, branch, lane.family, routes.size);
      el(node, "path", { d: path(branch), class: "hllanes-route", stroke: color });
      let family = lane.family;
      for (const event of branch.shifts) {
        if (event.shift.share < 1) {
          const start = Math.max(branch.start, geometry.x(event.y0));
          const arrival = Math.max(branch.arrival, start);
          const direction = branch.y > lane.center ? -1 : 1;
          const offset = direction * (state.fam && state.fam !== lane.family ? 1 : 2);
          el(node, "path", {
            d: `M${start},${pointY(branch, start)} L${arrival},${branch.y + offset} H${branch.end}`,
            class: "hllanes-remnant", stroke: `var(--f${family})`
          });
        }
        family = event.shift.to;
      }
      return node;
    }

    function labelBranch(art, labels, branch, lane) {
      const name = branch.route.name.split(/[:(]/, 1)[0].trim();
      const label = el(svg, "text", { class: "hllanes-route-label" }, name);
      const measured = label.getBBox();
      const length = measured.width;
      const candidates = [
        [branch.end + 4, branch.y + 3, geometry.left],
        [branch.end - length, branch.y - 3, branch.arrival]
      ];
      for (const [x, y, minX] of candidates) {
        const box = { left: x + measured.x, right: x + measured.x + length,
          top: y + measured.y, bottom: y + measured.y + measured.height };
        if (box.left < minX || box.right > geometry.right || box.top < lane.top ||
            box.bottom > lane.bottom || labels.some(other =>
              box.left < other.right + 2 && box.right + 2 > other.left &&
              box.top < other.bottom && box.bottom > other.top)) continue;
        labels.push(box);
        label.setAttribute("x", x);
        label.setAttribute("y", y);
        art.appendChild(label);
        return;
      }
      label.remove();
    }

    function rebuild() {
      geometry = layout(data, ordinal, width, state.fam);
      routes.clear();
      selected = hovered = null;
      root.replaceChildren();
      svg = el(root, "svg", { width, height, "aria-hidden": "true",
        class: width < 600 ? "hllanes-narrow" : "" });
      const defs = el(svg, "defs", {});
      const clip = el(defs, "clipPath", { id: prefix + "-reveal" });
      reveal = el(clip, "rect", { x: geometry.left, y: 0, height });
      const futureClip = el(defs, "clipPath", { id: prefix + "-future" });
      future = el(futureClip, "rect", { y: 0, height });
      const art = el(defs, "g", { id: prefix + "-art" });
      const labels = [];
      const hits = [];

      for (const lane of geometry.lanes) {
        const { family, center } = lane;
        const color = `var(--f${family})`;
        const compact = state.fam && state.fam !== family;
        const group = el(art, "g", { opacity: compact ? 0.35 : 1 });
        for (const trunk of lane.trunks) {
          el(group, "path", {
            d: `M${trunk.start},${center} H${trunk.end}`, stroke: color, class: "hllanes-trunk"
          });
        }
        const label = el(svg, "g", {
          class: family === state.fam ? "hllanes-family hllanes-family-active" : "hllanes-family",
          "data-family": family
        });
        el(label, "rect", {
          width: geometry.left, y: lane.top, height: lane.bottom - lane.top,
          fill: "none", "pointer-events": "all"
        });
        el(label, "path", { d: `M3,${center} H11`, stroke: color, class: "hllanes-trunk" });
        if (!compact) {
          const text = el(label, "text", { x: 15, y: center, "dominant-baseline": "central" }, names[family - 1]);
          const available = geometry.left - 17;
          if (text.getComputedTextLength() > available) {
            text.setAttribute("textLength", available);
            text.setAttribute("lengthAdjust", "spacingAndGlyphs");
          }
        }

        for (const branch of lane.branches) {
          const node = drawBranch(defs, group, branch, lane);
          routes.set(branch.route.id, { branch, node, lane });
          if (family === state.fam) labelBranch(group, labels, branch, lane);
          if (!compact) hits.push({ branch, lane });
        }
      }

      el(svg, "use", {
        href: "#" + prefix + "-art", opacity: 0.34,
        "clip-path": `url(#${prefix}-future)`, "pointer-events": "none"
      });
      el(svg, "use", { href: "#" + prefix + "-art", "clip-path": `url(#${prefix}-reveal)`, "pointer-events": "none" });
      bracket = el(svg, "path", { class: "hllanes-bracket", "pointer-events": "none" });
      cursor = el(svg, "g", { class: "hllanes-cursor", "pointer-events": "none" });
      el(cursor, "line", { y1: 5, y2: height - 3 });
      el(cursor, "circle", { cx: 0, cy: 5, r: 4.5 });
      for (const { branch, lane } of hits) {
        const hit = el(svg, "path", {
          d: path(branch), class: "hllanes-hit", "data-route": branch.route.id,
          "stroke-width": lane.family === state.fam ? 14 : 6
        });
        el(hit, "title", {}, `${branch.route.name} · ${years(branch.route.y0, branch.route.y1 ?? branch.route.y0)}`);
      }
    }

    function updateRoute() {
      selected = routes.get(state.route) || null;
      for (const entry of routes.values()) {
        entry.node.classList.toggle("hllanes-selected", entry === selected);
        entry.node.classList.toggle("hllanes-muted", Boolean(selected &&
          entry !== selected && entry.lane === selected.lane));
      }
      bracket.toggleAttribute("hidden", !selected);
      if (!selected) return;
      const { start, arrival, y, origin } = selected.branch;
      const top = Math.max(7, Math.min(y, origin) - 4);
      bracket.setAttribute("d", `M${start},${top + 3} V${top} H${arrival} v3`);
    }

    function updateYear() {
      const x = state.year === null ? geometry.right : geometry.x(state.year);
      reveal.setAttribute("width", x - geometry.left);
      future.setAttribute("x", x);
      future.setAttribute("width", geometry.right - x);
      cursor.toggleAttribute("hidden", state.year === null);
      cursor.setAttribute("transform", `translate(${x} 0)`);
    }

    function draw(next) {
      const measure = root.clientWidth;
      const redraw = !geometry || measure !== width || next.fam !== state.fam;
      const routeChanged = next.route !== state.route;
      const yearChanged = next.year !== state.year;
      state = { year: next.year, fam: next.fam, route: next.route };
      if (redraw) {
        width = measure;
        rebuild();
      }
      if (redraw || routeChanged) updateRoute();
      if (redraw || yearChanged) updateYear();
    }

    function position(event) {
      const rect = svg.getBoundingClientRect();
      return [(event.clientX - rect.left) * width / rect.width,
        (event.clientY - rect.top) * height / rect.height];
    }

    function seek(event, final) {
      const [x] = position(event);
      if (geometry.right <= geometry.left) return;
      let low = data.timeline.start;
      let high = data.timeline.end;
      while (high - low > 1) {
        const mid = Math.floor((low + high) / 2);
        if (geometry.x(mid === 0 ? 1 : mid) < x) low = mid;
        else high = mid;
      }
      if (low === 0) low = -1;
      if (high === 0) high = 1;
      onSeek(x - geometry.x(low) < geometry.x(high) - x ? low : high, final);
    }

    function target(event) {
      const [x, y] = position(event);
      const lane = geometry.lanes.find(row => y >= row.top && y < row.bottom);
      if (lane && (x < geometry.left || (x <= geometry.right && state.fam && lane.family !== state.fam))) {
        return { route: null, family: lane.family };
      }
      if (!lane || x > geometry.right) return null;
      const radius = state.fam === lane.family ? 7 : 3;
      let closest = null;
      let distance = radius;
      for (const branch of lane.branches) {
        if (x < branch.start - radius || x > branch.end + radius) continue;
        const lineY = pointY(branch, Math.max(branch.start, x));
        const gap = Math.hypot(y - lineY, Math.max(branch.start - x, x - branch.end, 0));
        if (gap <= distance) {
          closest = branch;
          distance = gap;
        }
      }
      return closest ? { route: closest.route.id, family: lane.family } : null;
    }

    function setHover(hit) {
      const entry = routes.get(hit?.route) || null;
      if (entry === hovered) return;
      hovered?.node.classList.remove("hllanes-hover");
      entry?.node.classList.add("hllanes-hover");
      hovered = entry;
    }

    root.classList.add("hllanes");
    root.addEventListener("pointerdown", event => {
      if (drag || !event.isPrimary || event.button !== 0 || !svg.contains(event.target)) return;
      const [x] = position(event);
      const hit = target(event);
      const plot = x >= geometry.left && x <= geometry.right;
      if (!plot && !hit) return;
      drag = { id: event.pointerId, x: event.clientX, y: event.clientY,
        time: event.timeStamp, hit, plot, moving: false, vertical: false };
      root.setPointerCapture(event.pointerId);
    });

    function track(event) {
      const dx = Math.abs(event.clientX - drag.x);
      const dy = Math.abs(event.clientY - drag.y);
      if (!drag.moving && !drag.vertical && Math.hypot(dx, dy) > 4) {
        drag.vertical = event.pointerType === "touch" && dy > dx;
        drag.moving = !drag.vertical;
      }
    }

    root.addEventListener("pointermove", event => {
      if (!drag) {
        setHover(target(event));
        return;
      }
      if (drag.id !== event.pointerId) return;
      track(event);
      if (drag.plot && drag.moving) seek(event, false);
    });

    root.addEventListener("pointerup", event => {
      if (drag?.id !== event.pointerId) return;
      track(event);
      const press = drag;
      drag = null;
      if (root.hasPointerCapture(event.pointerId)) root.releasePointerCapture(event.pointerId);
      if (press.vertical) return;
      if (!press.moving && press.hit && event.timeStamp - press.time <= 300) {
        onPick(press.hit.route, press.hit.family);
      } else if (press.plot) {
        seek(event, true);
      }
    });

    for (const type of ["pointercancel", "lostpointercapture"]) {
      root.addEventListener(type, event => {
        if (drag?.id === event.pointerId) drag = null;
      });
    }
    root.addEventListener("pointerleave", () => setHover(null));

    draw(state);
    return {
      draw,
      resize: () => draw(state),
      plot: () => ({ left: geometry.left, right: geometry.right })
    };
  }

  hlLanes.layout = layout;
  window.hlLanes = hlLanes;
}());
