// Pose the sitter in drawing coordinates. The chair, desktop and peripherals
// are the reference frame, so a weight shift never moves the furniture.
(() => {
  const desk = document.querySelector(".home-workspace");
  const get = id => desk.querySelector("#desk-" + id);
  const head = get("head");
  const left = get("left-hand");
  const right = get("right-hand");
  const fingers = [...desk.querySelectorAll(".digit")];
  const pivots = fingers.map(finger => finger.getAttribute("transform").slice(10,-1));
  const mouse = get("mouse-device");
  const pointer = get("pointer");
  const check = desk.querySelector(".desk-check");
  const { sin, cos, hypot, sqrt, PI } = Math;
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const path = id => {
    const part = get(id);
    return d => part.setAttribute("d", d);
  };
  const torso = path("torso"), back = path("back-line");
  const sleeve = path("sleeve"), silhouette = path("silhouette"), cuff = path("cuff");
  const underarm = path("underarm");
  const backWeave = get("back-weave"), upperWeave = get("upper-weave"), lowerWeave = get("lower-weave");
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
    const spine = `M${b(124,367)} C${b(112,305)} ${neck(-98,44)} ${neck(-62,-5)}`;
    const waist = `Q${b(418,517)} 433 615`;
    back(spine + `M${b(400,436)} ` + waist);
    // The visible back sits inside the chair rim. Its front edge is always
    // behind the near arm, including the moment the elbow leaves the desk.
    torso(spine + ` L${neck(55,8)} Q${s(27,-40)} ${b(400,436)} ` + waist +
      " Q395 585 370 600L351 546C331 482 338 466 330 427C313 363 262 366 124 367Z");
    backWeave.setAttribute("transform",
      `translate(${xy(95+dx*.68,dy-33)}) rotate(${num(dx*.09)} 190 310) scale(.59 .54)`);
    return [sx,sy,neck];
  }

  // Sleeve points are specified along each bone and perpendicular to it.
  // The cuff, hatching and elbow folds rotate with their respective segments.
  function along(x, y, dx, dy) {
    const length = hypot(dx,dy);
    return (t, width) => xy(x + t*dx + width*dy/length, y + t*dy - width*dx/length);
  }

  function arm(sx, sy, x, y, reach, lift, neck) {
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
    // The outside of the shirt is one uninterrupted stroke from collar to
    // cuff. Only the lower, shadowed part of the sleeve has an inside edge.
    const edge = `M${neck(55,8)} C${neck(87,47)} ${A(-.28,65)} ${A(.1,63)}
      C${A(.33,66)} ${A(.52,53)} ${A(.64,55)}
      Q${A(.73,60)} ${A(.78,48)}
      Q${F(.32,39)} ${F(.42,42)}
      Q${F(.66,43)} ${F(1,29)}
      Q${F(1.08,0)} ${F(1,-30)}
      Q${F(.65,-51)} ${F(.29,-51)}
      Q${F(.22,-55)} ${F(.15,-52)}
      C${F(-.09,-55)} ${A(1.01,-55)} ${A(.91,-56)}
      Q${A(.72,-61)} ${A(.58,-58)}`;
    silhouette(edge);
    sleeve(edge + ` Q${A(.02,-76)} ${neck(2,28)}Z`);
    underarm(`M${A(.57,-58)} Q${A(.87,-5)} ${F(.88,-16)}L${F(.85,-34)}
      Q${F(.48,-53)} ${F(.09,-52)}Q${A(1.12,-55)} ${A(.57,-58)}Z`);
    const upperAngle = Math.atan2(sx-ex,ey-sy)*180/PI;
    const lowerAngle = Math.atan2(y-ey,x-ex)*180/PI;
    upperWeave.setAttribute("transform",
      `translate(${xy(sx,sy)}) rotate(${num(upperAngle)}) scale(.59 ${sqrt(upper2)/370}) translate(-517 -695)`);
    lowerWeave.setAttribute("transform",
      `translate(${xy(ex,ey)}) rotate(${num(lowerAngle)}) scale(${sqrt(lower2)/322} .68) rotate(16) translate(-556 -1091)`);
    cuff(`M${F(.866,34)} Q${F(.95,1)} ${F(.866,-36)} L${F(1,-30)}
      Q${F(1.08,0)} ${F(1,29)}Z`);
  }
  const beats = [16,24,21,14,13,22,26,17];
  const ease = x => .5 - .5*cos(PI*Math.min(1,Math.max(0,x)));
  const shin = get("shin"), slide = get("slide"), farCalf = get("far-calf");
  const farSole = get("far-sole");
  function shiftWeight(hold) {
    // The far foot stays planted. The nearer leg extends to brace for the
    // reach, then relaxes once the weight is back over the seat.
    const brace = hold(4.15,4.96,7.85,8.76);
    const toe = hold(4.11,4.43,4.49,5.01) + .75*hold(7.84,8.09,8.18,8.74);
    const knee = -4.6*brace;
    const ankle = -knee - 2.8*toe;
    const shift = 2.7*hold(1.38,2.15,3.05,3.89) - 1.2*hold(4.68,5.25,7.4,8);
    const edge = num(644 + brace*30);
    farSole.setAttribute("d", `M628 1069Q${edge} 1078 ${edge+1} 1086L${edge+4} 1111L636 1113M637 1102L${edge+3} 1101`);
    shin.setAttribute("transform", `rotate(${num(knee)} 685 718)`);
    slide.setAttribute("transform", `translate(0 ${num(1.35*brace - 2.4*toe)}) rotate(${num(ankle)} 743 1121)`);
    farCalf.setAttribute("transform", `rotate(${num(shift)} 554 1060)`);
  }

  function pose(t) {
    const phase = t * PI / 5;
    const move = (start,end) => ease((t-start)/(end-start));
    const hold = (a,b,c,d) => move(a,b) - move(c,d);
    shiftWeight(hold);
    // Look first. Commit weight just before leaving the keys and take it
    // off the shoulder a fraction later than the hand lands on the return.
    const glance = hold(4.08,4.48,4.71,5.16) + .72*hold(6.95,7.28,7.43,7.98);
    const read = hold(1.08,1.62,2.17,2.89) + hold(5.45,6.09,6.67,7.25);
    const lean = hold(4.3,5.29,7.34,8.29);
    const roll = hold(4.45,5.21,7.18,7.98);
    const breath = sin(phase*2-.3);
    const [sx,sy,neck] = posture(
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
    const y = 535 - 7*reach + dy - 30*lift + typing*(3*sin(phase*20)+3*cos(phase*13));
    arm(sx,sy,x,y,reach,lift,neck);
    place(right,x,y,-10 + 10*grip - 6*lift + 3*typing*cos(phase*11));

    // The far hand stays over the keys even when the near shoulder turns.
    const lx = 467 + 6*lean + typing*9*sin(phase*7);
    const ly = 499 - 4*lean + typing*(5*sin(phase*19)-3);
    const edge = `M424 466L${xy(lx,ly-25)} Q${xy(lx+16,ly-2)} ${xy(lx+8,ly+24)}L429 540`;
    farSleeve(edge + "Z");
    farEdge(edge);
    farCuff(`M${xy(lx-20,ly-26)}q17 11 13 52l15-2q5-27-8-49Z`);
    place(left,lx,ly,-8+3*typing*sin(phase*9));
    place(mouse,820+dx,531+dy,0);
    place(pointer,936+dx*4.4,262+dy*4,0);
    pointer.style.opacity = String(grip);
    check.style.strokeDashoffset = reduced.matches ? "0" : String(1-hold(6.24,6.58,9.38,9.94));
    fingers.forEach((finger,i) => {
      const press = Math.max(0,sin(phase*beats[i] + i*4));
      const bend = typing*(12*press-3) + (i<4 ? 0 : 5*grip + (i===4 ? click*12 : 0));
      finger.setAttribute("transform", `rotate(${num(bend)} ${pivots[i]})`);
    });
  }

  let visible = false;
  let frame, previous, elapsed = 0;
  function tick(now) {
    // A preference change can arrive between two scheduled frames.
    if (reduced.matches || !visible || document.hidden) {
      sync();
      return;
    }
    if (previous === undefined) previous = now;
    if (now - previous >= 1000/60 - 1) {
      elapsed = (elapsed + Math.min(now-previous,100)) % 10000;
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
