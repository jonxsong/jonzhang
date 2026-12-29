// Pose the sitter in drawing coordinates. The chair, desktop and peripherals
// are the reference frame, so a weight shift never moves the furniture.
(() => {
  const desk = document.querySelector(".home-workspace");
  const get = id => desk.querySelector("#desk-" + id);
  const head = get("head");
  const left = get("left-hand");
  const right = get("right-hand");
  const fingers = [...desk.querySelectorAll(".digit")];
  const roots = fingers.map(finger => finger.getAttribute("transform"));
  const mouse = get("mouse-device");
  const pointer = get("pointer");
  const check = desk.querySelector(".desk-check");
  const { sin, cos, hypot, sqrt, PI } = Math;
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const path = id => {
    const part = get(id);
    return d => part.setAttribute("d", d);
  };
  const torso = path("torso"), back = path("back-line"), shirt = path("shirt-shade"), creases = path("shirt-folds");
  const sleeve = path("sleeve"), folds = path("arm-folds"), hatching = path("arm-hatching"), cuff = path("cuff");
  const shadow = path("arm-shadow"), drape = path("drape");
  const farSleeve = path("left-sleeve"), farEdge = path("left-edge"), farCuff = path("left-cuff");
  const num = x => Math.round(x * 10) / 10;
  const xy = (x, y) => num(x) + " " + num(y);
  const place = (part, x, y, angle) => part.setAttribute("transform",
    `translate(${xy(x,y)}) rotate(${num(angle)})`);

  // A neck pivot drives the collar. The back and shoulder blade move with
  // different leverage, meeting the stationary seat at the same two points.
  function posture(dx, dy, pitch, roll) {
    const a = pitch * PI / 180;
    const nx = 286 + dx, ny = 224 + dy;
    const neck = (x, y) => xy(nx + x*cos(a) - y*sin(a), ny + x*sin(a) + y*cos(a));
    const sx = 375 + dx * .76 + roll, sy = 350 + dy * .73 + roll * .18;
    const s = (x, y) => xy(sx+x, sy+y);
    const b = (x, y) => xy(x + dx * (602-y)/378, y + dy * (602-y)/378);
    head.setAttribute("transform", `translate(${xy(dx,dy)}) rotate(${num(pitch)} 286 224)`);
    const outline = `M${b(124,367)} C${b(112,281)} ${neck(-101,48)} ${neck(-62,-5)}
      L${neck(57,7)} C${neck(72,32)} ${s(5,-77)} ${s(28,-36)}
      C${s(47,30)} ${b(421,538)} 433 615`;
    // Close along the top and side of the mesh chair for correct occlusion.
    torso(outline + " Q395 585 370 600L351 546C331 482 338 466 330 427C313 363 262 366 124 367Z");
    back(outline);
    drape(`M${b(129,365)}Q${b(114,283)} ${neck(-65,17)}Q${b(147,302)} ${b(156,367)}Z
      M${b(284,385)} Q${s(-61,-48)} ${s(5,-54)} L${b(428,520)} L429 578
      Q412 582 393 604L372 599L348 518Z`);
    shirt(`M${b(128,363)} Q${b(121,309)} ${neck(-99,53)} Q${b(135,329)} ${b(149,363)}Z
      M${b(166,365)} Q${b(157,298)} ${neck(10,30)} Q${b(192,286)} ${b(179,366)}Z
      M${b(209,365)} Q${b(239,279)} ${neck(66,35)} Q${b(256,290)} ${b(227,369)}Z
      M${b(257,370)} Q${s(-83,-36)} ${s(-6,-58)} Q${s(-71,-20)} ${b(269,376)}Z
      M${b(323,401)} Q${s(-32,-24)} ${s(20,-15)} L${b(421,491)}Q${b(380,584)} 350 531Z
      M369 597Q${b(406,569)} ${b(428,550)}L429 581Q409 590 395 601Z`);
    creases(`M${b(141,351)} Q${b(145,305)} ${neck(-67,41)}
      M${b(191,357)} Q${b(209,299)} ${neck(5,49)}
      M${b(274,359)} Q${s(-63,-33)} ${s(-28,-46)}
      M353 540Q${b(388,533)} ${b(411,506)}M371 577Q${b(409,549)} ${b(420,539)}`);
    return [sx,sy];
  }

  // Sleeve points are specified along each bone and perpendicular to it.
  // The cuff, hatching and elbow folds rotate with their respective segments.
  function along(x, y, dx, dy) {
    const length = hypot(dx,dy);
    return (t, width) => xy(x + t*dx + width*dy/length, y + t*dy - width*dx/length);
  }

  function arm(sx, sy, x, y, reach, lift) {
    // Two-link inverse kinematics. Project fixed bone lengths into the view
    // using their depth along the camera axis, then solve the elbow-down bend.
    const upper2 = 222**2 - (96 - 56*reach + 40*lift)**2;
    const lower2 = 232**2 - (146 - 98*reach + 24*lift)**2;
    const dx = x-sx, dy = y-sy, d = hypot(dx,dy);
    const u = (upper2 - lower2 + d*d) / (2*d);
    const h = sqrt(Math.max(0, upper2 - u*u));
    const ex = sx + (dx*u - dy*h)/d, ey = sy + (dy*u + dx*h)/d;
    const A = along(sx,sy,ex-sx,ey-sy);
    const F = along(ex,ey,x-ex,y-ey);
    sleeve(`M${A(.24,-60)}
      C${A(-.34,-63)} ${A(-.42,56)} ${A(0,61)}
      Q${A(.34,59)} ${A(.66,52)}
      Q${A(.76,49)} ${F(.37,42)}
      Q${F(.64,46)} ${F(1,29)}
      Q${F(1.08,0)} ${F(1,-30)}
      Q${F(.54,-53)} ${F(.07,-52)}
      C${F(-.11,-52)} ${A(1.01,-56)} ${A(.91,-55)}
      Q${A(.56,-64)} ${A(.24,-60)}Z`);
    shadow(`M${A(.05,-55)} Q${A(.36,-19)} ${A(.82,-29)}
      Q${F(.09,-46)} ${F(.94,-9)} L${F(1,-30)}Q${F(.54,-53)} ${F(.07,-52)}
      C${F(-.11,-52)} ${A(1.01,-56)} ${A(.91,-55)} Q${A(.55,-65)} ${A(.05,-55)}Z
      M${A(.55,53)} Q${A(.84,24)} ${F(.53,32)} L${F(.37,42)} Q${A(.76,49)} ${A(.55,53)}Z`);
    hatching(`M${A(.31,-57)} Q${A(.03,-13)} ${A(.09,37)} Q${A(.08,-5)} ${A(.41,-58)}Z
      M${A(.14,-57)} Q${A(-.23,-48)} ${A(-.21,14)}Q${A(-.20,-28)} ${A(.14,-57)}Z
      M${A(.67,-55)} Q${A(.46,-14)} ${A(.48,39)} Q${A(.53,-8)} ${A(.78,-53)}Z
      M${A(.96,-46)} Q${A(.86,7)} ${F(.29,39)} Q${A(.95,6)} ${F(-.1,-35)}Z
      M${F(.03,-48)} Q${F(.49,-34)} ${F(.9,3)} Q${F(.56,-48)} ${F(.07,-52)}Z
      M${F(.43,40)} Q${F(.67,32)} ${F(.78,4)} Q${F(.71,35)} ${F(.43,40)}Z`);
    folds(`M${A(.52,-55)} Q${A(.35,-30)} ${A(.33,-8)}
      M${A(.78,-38)} Q${A(.6,1)} ${A(.62,43)}
      M${F(-.1,-29)} Q${F(.15,-16)} ${F(.27,35)}
      M${F(.08,-39)} Q${F(.23,-31)} ${F(.34,13)}
      M${F(.13,-39)} Q${F(.3,-31)} ${F(.4,8)}
      M${F(.68,-31)} Q${F(.81,-5)} ${F(.71,33)}`);
    cuff(`M${F(.87,32)} Q${F(.95,1)} ${F(.87,-35)} L${F(1,-30)}
      Q${F(1.08,0)} ${F(1,29)}Z`);
  }
  const beats = [16,24,21,14,13,22,26,17];
  const ease = x => .5 - .5*cos(PI*Math.min(1,Math.max(0,x)));
  function pose(t) {
    const phase = t * PI / 5;
    const move = (start,end) => ease((t-start)/(end-start));
    const hold = (a,b,c,d) => move(a,b) - move(c,d);
    // Look first. Commit weight just before leaving the keys and take it
    // off the shoulder a fraction later than the hand lands on the return.
    const glance = hold(4.08,4.48,4.71,5.16) + .72*hold(6.95,7.28,7.43,7.98);
    const read = hold(1.08,1.62,2.17,2.89) + hold(5.45,6.09,6.67,7.25);
    const lean = hold(4.3,5.29,7.34,8.29);
    const roll = hold(4.45,5.21,7.18,7.98);
    const breath = sin(phase*2-.3);
    const [sx,sy] = posture(
      29*lean + 5*glance - 6*read + 4*breath,
      9*lean + 5*glance - 4*read - 3*breath,
      6.5*glance - 3.7*read + 1.6*sin(phase*3) + .8*breath,
      17*roll + 2.5*sin(phase*4)
    );
    const reach = hold(4.58,5.18,7.24,7.88);
    const lift = sin(PI*reach);
    const grip = hold(5.05,5.24,7.14,7.38);
    const typing = 1 - hold(4.28,4.56,7.92,8.24) - .84*hold(1.5,1.76,2.09,2.34);
    // Two deliberate moves and a stationary click, with no sliding at contact.
    const aim = hold(5.39,5.94,6.55,6.98);
    const adjust = hold(5.99,6.13,6.45,6.69);
    const click = hold(6.16,6.24,6.26,6.37);
    const dx = 18*aim - 4*adjust, dy = -8*aim + 5*adjust;
    const x = 588 + 183*reach + dx + typing*(9*sin(phase*8) + 4*sin(phase*3));
    const y = 535 - 3*reach + dy - 30*lift + typing*(3*sin(phase*20)+3*cos(phase*13));
    arm(sx,sy,x,y,reach,lift);
    place(right,x,y,-21 + 16*grip - 6*lift + 3*typing*cos(phase*11));

    // The far hand stays over the keys even when the near shoulder turns.
    const lx = 467 + 6*lean + typing*9*sin(phase*7);
    const ly = 499 - 4*lean + typing*(5*sin(phase*19)-3);
    const edge = `M393 464L${xy(lx,ly-25)} Q${xy(lx+16,ly-2)} ${xy(lx+8,ly+24)}L398 542`;
    farSleeve(edge + "Z");
    farEdge(edge);
    farCuff(`M${xy(lx-20,ly-26)}q17 11 13 52l15-2q5-27-8-49Z`);
    place(left,lx,ly,-13+3*typing*sin(phase*9));
    place(mouse,820+dx,531+dy,0);
    place(pointer,936+dx*4.4,262+dy*4,0);
    pointer.style.opacity = String(grip);
    check.style.strokeDashoffset = reduced.matches ? "0" : String(1-hold(6.24,6.58,9.38,9.94));
    fingers.forEach((finger,i) => {
      const press = Math.max(0,sin(phase*beats[i] + i*4));
      const bend = typing*(8-28*press) + (i<4 ? 0 : 16*grip + (i===5 ? click*15 : 0));
      finger.setAttribute("transform", roots[i] + " rotate(" + num(bend) + ")");
    });
  }

  let visible = false;
  let frame, previous, elapsed = 0;
  function tick(now) {
    if (previous === undefined) previous = now;
    if (now - previous >= 1000/60 - 1) {
      elapsed = (elapsed + Math.min(now-previous,64)) % 10000;
      previous = now;
      pose(elapsed/1000);
    }
    frame = requestAnimationFrame(tick);
  }
  function sync() {
    cancelAnimationFrame(frame);
    previous = undefined;
    if (reduced.matches) {
      elapsed = 0;
      pose(0);
    } else if (visible && !document.hidden) frame = requestAnimationFrame(tick);
  }
  pose(0);
  get("poster").setAttribute("display","none");
  get("figure").setAttribute("display","inline");
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    sync();
  }).observe(desk);
  document.addEventListener("visibilitychange",sync);
  reduced.addEventListener("change",sync);
})();
