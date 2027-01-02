// 港湾下的老街。实体用世界坐标，指针与公开的 x、y 用屏幕坐标。
(() => {
  'use strict';
  const Hunt=typeof module!=='undefined'?require('./fishHunt.js'):window.TideHunt;
  const Run=typeof module!=='undefined'?require('./tideRun.js'):window.TideRun;
  const Coast=typeof module!=='undefined'?require('./coast.js'):window.TideCoast;
  const Pier=typeof module!=='undefined'?require('./pier.js'):window.TidePier;
  const Companion=typeof module!=='undefined'?require('./companion.js'):window.TideCompanion;
  const Rescue=typeof module!=='undefined'?require('./rescue.js'):window.TideRescue;
  const W = 640, H = 360, TAU = Math.PI * 2;
  const Migration=typeof module!=='undefined'?require('./migration.js'):window.TideMigration;
  const Shoals=typeof module!=='undefined'?require('./shoals.js'):window.TideShoals;
  const Throw=typeof module!=='undefined'?require('./castnet.js'):window.TideCastNet;
  const Wake=typeof module!=='undefined'?require('./heartWake.js'):window.TideHeartWake;
  const Duel=typeof module!=='undefined'?require('./rodDuel'):window.TideDuel;
  const XP = Shoals.xp, WEAPONS = ['', '渔网', '鱼叉', '声波炮', '潮汐之心'];
  const rankOf = xp => xp >= 30 ? 3 : xp >= 10 ? 2 : 1;
  const { abs, sin, cos, hypot, round, max, min } = Math;
  const clamp = (v, lo, hi) => max(lo, min(hi, v));
  const random = (a, b) => a + Math.random() * (b - a);
  const wrap = (v, n) => ((v % n) + n) % n;
  const pixel = (c, x, y, w = 1, h = 1) => c.fillRect(round(x), round(y), w, h);

  function line(c, x0, y0, x1, y1) {
    const n = max(1, Math.ceil(max(abs(x1 - x0), abs(y1 - y0))));
    for (let i = 0; i <= n; ++i)
      pixel(c, x0 + (x1 - x0) * i / n, y0 + (y1 - y0) * i / n);
  }
  function glow(c, x, y, r, color) {
    const gradient = c.createRadialGradient(x, y, 0, x, y, r);
    gradient.addColorStop(0, color);
    gradient.addColorStop(1, 'rgba(38,134,174,0)');
    c.fillStyle = gradient;
    pixel(c, x - r, y - r, 2 * r, 2 * r);
  }
  function glint(c, x, y, r) {
    pixel(c, x - r, y, r * 2 + 1);
    pixel(c, x, y - r, 1, r * 2 + 1);
  }
  function bubble(c, x, y, r) {
    c.fillStyle = '#b5f7ff96';
    pixel(c, x - r, y - r + 1, 1, 2 * r - 1);
    pixel(c, x + r, y - r + 1, 1, 2 * r - 1);
    pixel(c, x - r + 1, y + r, 2 * r - 1);
    c.fillStyle = '#eaffff';
    pixel(c, x - r + 1, y - r, 2 * r - 1);
    pixel(c, x - r + 1, y - r + 1);
  }

  // 远处的水母和小鱼群使用更慢的视差，轮廓与能捕捉的鱼区分开。
  function jelly(c, x, y, t) {
    const phase=t*2.11,beat=sin(phase),rad=round(9-1.65*beat),h=round(7+1.32*beat);
    y-=2*beat;
    glow(c,x,y,34,'#8abfff43');
    for(let i=-3;i<=3;i++){
      const count=round(14+4*cos(i*3.2)+3*beat);
      c.fillStyle=abs(i)%2?'#b3fffc7d':'#e2c5ffc4';
      for(let j=0;j<count;j++){
        const dx=i*rad*.24+sin(phase-j*.39+i)*j*.16;
        pixel(c,x+dx,y+j,j<7&&abs(i)%2?2:1,1)
      }
    }
    for(let j=0;j<=h;j++){
      const r=round(sqrt01(1-(j/h)**2)*rad);
      c.fillStyle=j===0?'#96e8ffaa':j>h*.64?'#d2dbffb0':'#8c8de376';
      pixel(c,x-r,y-j,r*2+1);
      c.fillStyle='#cbfdffc1';pixel(c,x-r,y-j,2,1);pixel(c,x+r,y-j);
      if(j>1&&j<h-1){
        c.fillStyle='#bdfcfb68';
        for(const d of [-1,1])pixel(c,x+d*r*.64,y-j,1,1)
      }
    }
    c.fillStyle='#9ceaffb6';
    for(let i=-2;i<3;i++)pixel(c,x+rad*.37*i-1,y,3,2);
    c.fillStyle='#fff4ffd9';
    for(let i=-1;i<2;i++)pixel(c,x-1+3*i,y-3+beat,2,2);
    pixel(c,x-3,y-h+1,4)
  }
  const sqrt01=v=>Math.sqrt(max(0,v));
  function minnow(c,x,y,d,t){
    const a=sin(t*5.6+x*.024),k=round(1.55*a);
    pixel(c,x-3,y-1,8,2);pixel(c,x-2,y-2,4);pixel(c,x-2,y,5);
    pixel(c,x-4*d,y-1+k*.5,1,2);
    pixel(c,x-5*d,y-2+k,1,4);pixel(c,x-6*d,y-3+k);pixel(c,x-6*d,y+1+k);
    if(a>.3)pixel(c,x-d,y+1)
  }

  function kelp(c, x, y, size, t) {
    for (let i = 0; i < size; ++i) {
      const bend = i * .13 * sin(t + i * .07);
      c.fillStyle = '#092640';
      pixel(c, x + bend, y - i, 3);
      if (i % 9 === 1) {
        const side = i % 2 ? -1 : 1;
        for (let j = 0; j < 12; ++j) {
          const dx = side * (j * .65 + 2 * sin(j * .25));
          c.fillStyle = j > 8 ? '#10516a' : '#0b3652';
          pixel(c, x + bend + dx, y - i - j, j > 8 ? 2 : 4, 2);
        }
      }
    }
  }

  const dyes = {
    '#':'#11223e', w:'#f7fff4', B:'#418ab0', b:'#8ee0e9', m:'#20b885', r:'#f0565c',
    g:'#ffe890', y:'#efa73b', d:'#a44c2b', t:'#572b32', O:'#ff7840', s:'#6f82a4'
  };
  function stamp(c, x, y, rows, scale = 1) {
    const ox = x - rows[0].length * scale / 2, oy = y - rows.length * scale / 2;
    rows.forEach((row, j) => {
      for (let i = 0; i < row.length; ++i) {
        const color = dyes[row[i]];
        if (color) { c.fillStyle = color; pixel(c, ox + i * scale, oy + j * scale, scale, scale); }
      }
    });
  }
  const box = [
    '..###########..', '.#ggyyyyyyygd#.', '#ggdOOOOOOOdyg#', '#gydddddddddyg#',
    '#gyttt###tttyy#', '#yygggwwwgggyy#', '#yttttg#gtttty#', '#yydddyyydddyy#',
    '#yddtttttttddy#', '#yggyyyyyyyggy#', '.#############.'
  ];
  const bottle = [
    '....#####....', '....#rrr#....', '....#wbb#....', '...##wbB##...', '..#wwbbbBB#..',
    '.#wbbbbbbBB#.', '.#wbbwwwbBB#.', '.#wbwwmwwBB#.', '.#wbwmmmwBB#.', '.#wbwwmwwBB#.',
    '.#bbbwwwbBB#.', '..#wbbbbbB#..', '.#wwbbbbbBB#.', '.#bbBBbbBBB#.', '..#########..'
  ];
  function marker(c, x, y, color) {
    c.fillStyle = '#173b50';
    for (let i = 0; i < 7; ++i) pixel(c, x - 6 + i, y + i, 13 - 2 * i);
    c.fillStyle = color;
    for (let i = 0; i < 4; ++i) pixel(c, x - 3 + i, y + 1 + i, 7 - 2 * i);
  }

  function water(c,t,cam,bg,zone,clarity,dust,mirror=false){
    const worldH=Shoals.height;
    const depth = max(0,cam) / (worldH - H);
    if (bg && (bg.naturalWidth ?? bg.width) && bg.complete !== false) {
      // 三张纵向海景的水线高度不同，将水面与世界的 0 米深度对齐。
      const lift=zone==='B'?91:zone==='C'?47:0;
      c.drawImage(bg,0,-cam-lift,W,worldH+lift);
    } else {
      const g = c.createLinearGradient(0, -cam, 0, worldH - cam);
      g.addColorStop(0, '#61d9ca'); g.addColorStop(.28, '#127997');
      g.addColorStop(.75, '#0e3968'); g.addColorStop(1, '#101b46');
      c.fillStyle = g; c.fillRect(0, 0, W, H);
    }
    const clear=clarity===1||mirror&&depth>.24;
    if(clarity===2){c.fillStyle='#38364c4b';c.fillRect(0,0,W,H)}
    c.fillStyle = clear ? 'rgba(5,150,193,.045)' : `rgba(4,27,64,${.12 + depth * .13})`;
    c.fillRect(0, 0, W, H);
    const shaftH = worldH * .83 - cam;
    if (shaftH > 0) {
      const beam = c.createLinearGradient(0, -cam, 0, shaftH);
      beam.addColorStop(0, '#c5fff82b');
      beam.addColorStop(1, '#a0fff500');
      c.fillStyle = beam;
      for (let i = 0; i < 10; ++i) {
        const x = 42 + i * 92 + 37 * sin(7 * i) + 12 * sin(t * .23 + i);
        const spread = i % 3 === 0 ? 31 : 9;
        c.beginPath(); c.moveTo(x, -cam); c.lineTo(x + spread, -cam);
        c.lineTo(x - 186 + spread * 1.8, shaftH); c.lineTo(x - 224, shaftH);
        c.closePath(); c.fill();
      }
    }
    for (let i = 0; i < 5; ++i) {
      const y = 96 + i * 187 - cam * .82;
      if (y < -32 || y > H + 32) continue;
      const d = i % 2 ? 1 : -1;
      const x = wrap(i * 273 + t * 12 * d, W + 150) - 60;
      c.fillStyle = '#06294e66';
      for (let j = 0; j < 7; ++j) {
        const fx = x + j * 12 + 4 * sin(j + t), fy = y + sin(6 * i + j * 4) * 17 + 4 * cos(j + t);
        minnow(c,fx,fy,d,t+j);
      }
    }
    for (let i = 0; i < 5; ++i) {
      const y = 343 + i * 168 - cam * .94 + 8 * sin(t + i);
      if (y > -35 && y < H + 32)
        jelly(c, 63 + (i * 211) % 514 + 11 * sin(t * .35 + i), y, t + i * 3.4);
    }
    for (const p of dust) {
      const x = wrap(p.x + 3 * t * p.speed + 8 * sin(t * .64 + p.phase), W);
      const y = wrap(p.y - cam * (.66 + p.speed * .34) - t * 5 * p.speed, H);
      const pulse = sin(p.phase + t * p.speed);
      c.fillStyle = pulse > .4 ? '#beffffa0' : '#adfaff4d';
      if (pulse > .986 && p.speed > 1.3) glint(c, x, y, 1);
      else pixel(c, x, y, p.speed > 1.58 ? 2 : 1);
    }
  }
  // 保持海域美术、水线和光束与实时潜水一致。尘埃固定采样，读档后不会漂动。
  const grains=Array.from({length:122},(_,i)=>({x:(i*271.7)%W,y:(i*i*17.34+i*77)%H,
    speed:.55+i*7.7%1.25,phase:i*1.37}));
  window.paintDiveWater=(c,bg,p)=>water(c,p.t/100,p.cam,bg,p.zone,p.clarity,grains);

  window.createDive = function createDive(options = {}) {
    const { bg, onCatch, onMessage, onFind, onExit } = options;
    const upgraded = !!options.level;
    // 地标深度固定，不随背景资源加载时机或图片宽高比变化。
    const worldH = Shoals.height, xp = options.xp || 0, ultimate = !!options.ultimate;
    const airTime = (upgraded ? 112 : 90) + (options.relaxed ? 30 : 0), reach = (upgraded ? 86 : 68)+(options.relaxed ? 18 : 0);
    const s = {
      x: 286, y: 144, oxygen: 100, airTime, capacity: options.capacity || 8,
      bag: [0, 0, 0, 0], depth: 4, near: -1, found: false,
      worldY: 144, camera: 0, lampNear: false, cooldown: 0,
      xp, rank: rankOf(xp), weapon: ultimate ? 4 : rankOf(xp), elite: 0, boss: 0, pulses: 0, chargedPulses:0, charging:false, charge:0, winding:false, sonic:0, waste: [...(options.waste || [])],
      chest: !!options.chest, chestNear: false, mark:null, hand:null, netHauls:0, netFish:0, trash: 0, rescue: ''
    };
    const lamp = options.hasLamp ? null : { x: 332, y: 816, range:reach };
    s.lampPickup=lamp;
    const chest = { x: 240, y: 480 };
    const zone=s.zone=Coast.zones.includes(options.zone)?options.zone:'D';
    const habitat=Coast.make(zone,options),waste=habitat.waste;
    const run=options.expedition&&!options.rescuePractice?Run.layout({zone,seed:options.seed,progress:options.expedition,
      anchors:[...waste,...(options.landmarks||[])],relaxed:options.relaxed}):null;
    if(run){s.run=run;s.hunting=options.expedition.sold>=2&&!options.trialRun}
    const roll=run?Run.rng(run.seed^0x295e3ad):random;
    const wake=options.trialRun&&ultimate&&zone==='D'?Wake.create(s,waste,options.steady,habitat.state.taken.filter(i=>!Coast.driftBottle(zone,i)).length):null;
    s.pier=zone==='D'?Pier.ladder:null;
    s.post=zone==='D'&&options.post?{x:options.post.x,y:options.post.y}:null;
    s.entering=s.pier&&options.arrive&&!options.steady?Pier.duration:0;
    function skipEntry(){const moving=s.entering;s.entering=0;s.atPier=Pier.near(s);if(moving)syncAim()}
    s.coast=habitat.state;s.maxDepth=s.depth;
    const tangled = options.elite ? [] : [Rescue.puffer()];
    if (!options.rescued) tangled.push(Rescue.giant());
    else if(!options.zone||options.zone==='D'){
      // 再访旧街能找到救下的巨鱼，不再触发战斗和经验。
      tangled.push({...Rescue.giant(),hp:0,phase:'free',broken:3,timer:6,dir:1,fromX:266,fromY:934,x:266,y:934});
    }
    s.beacons=tangled;
    s.partner=Companion.create(s,options.companion&&ultimate&&options.rescued);
    const hints = new Set(), sparks = [];
    const fish = [], bubbles = [];
    const dust = Array.from({length: 122}, () => ({
      x: random(0, W), y: random(0, H), speed: random(.55, 1.8), phase: random(0, TAU)
    }));
    let time = 0, vx = 0, vy = 0, dir = 1, camera = 0, breath = 0;
    let goal, lastTarget, nearest, net, sonicLock=null, lastMiss = -5, count = 0, ended = false;
    let warn = 25, damage = 0, flash = 0, nextHint = 0;

    const distance = p => hypot(p.x - s.x, p.y - s.worldY);
    const radii=[0,reach,options.harpoon?169:151,184,264];
    const range = () => radii[s.weapon] + (upgraded && s.weapon > 1 ? 14 : 0) + (Hunt.surround(s)?24:0) + (s.weapon===4?round(s.charge*100):s.weapon===2&&s.charging?round(s.charge*38):0);
    const visible = p => p.y - s.camera > 20 && p.y - s.camera < H - 22;
    const inRange = f => !f.caught && s.rank >= f.id && visible(f) && distance(f) <= range();
    function mark(id,picked=null){
      skipEntry();
      if(ended||s.hand||![-1,0,1,2,3].includes(id)||id>s.rank)return false;
      const choices=id<0?waste.filter(w=>!w.done):fish.filter(f=>!f.caught&&f.id===id);
      const ref=picked?choices.find(f=>f===picked):choices.sort((a,b)=>distance(a)-distance(b))[0];
      if(!ref)return false;
      cancelCharge();s.mark={id,ref};sense();return true
    }
    // 点一尾鱼只追这一尾。触屏命中区略大，人物、木梯、宝箱、救援和灯具仍优先。
    function markAt(x,screenY,touch=false){
      if(ended||s.hand||s.entering||s.winding||s.charging||![x,screenY].every(Number.isFinite)||
         x<0||x>W||screenY<0||screenY>H)return false;
      const y=screenY+s.camera;
      const within=(p,r)=>p&&hypot(p.x-x,p.y-y)<r;
      if(s.pier&&abs(x-s.pier.x)<26&&y<88||lamp&&!s.found&&within(lamp,25)||
        !s.chest&&within(chest,25)||tangled.some(m=>m.hp&&within(m,m.big?44:24)))return false;
      if(run?.nodes.some(o=>!o.done&&within(o,19)))return false;
      const tip=Pier.hanging(s,x,y);
      const attached=tip<0?null:waste.find(p=>p.point===tip&&!p.done);
      if(attached)return mark(-1,attached);
      let best=1,ref=null,id=-1;
      function candidate(f,kind,rx,ry){
        const score=hypot((f.x-x)/rx,(f.y-y)/ry);
        if(score>=best)return;
        best=score;ref=f;id=kind
      }
      for(const p of waste)if(!p.done)candidate(p,-1,touch?23:15,touch?23:15);
      if(count<s.capacity)for(const f of fish){
        if(!f.caught&&f.id<=s.rank)candidate(f,f.id,touch?28:18,touch?(f.first&&time<5?28:23):13)
      }
      if(!ref&&wake)ref=wake.pick(x,y,time,touch);
      return ref?mark(id,ref):false
    }
    function unmark(){
      if(s.mark){s.mark=null;sense()}
    }
    function rescueTarget(){
      if(s.hand||s.mark||s.lampNear||s.chestNear)return null;
      return tangled.filter(m=>m.hp&&visible(m)&&(m.big?s.rank>=m.need&&distance(m)<(s.weapon===4?range()+55:239+(upgraded?14:0)):s.rank>=2&&distance(m)<174))
       .sort((a,b)=>Number(b.big&&b.phase!=='drift')-Number(a.big&&a.phase!=='drift')||distance(a)-distance(b))[0]
    }
    function hint(text) {
      if (hints.has(text) || time < nextHint) return;
      hints.add(text);
      nextHint = time + 2.2;
      onMessage?.(text);
    }
    function catchOne(id, points, f, perfect=false) {
      Run?.record(run,f,perfect);
      if(s.strike){
        if(f.rare)s.strike.rare++;
        if(perfect){s.strike.perfect++;sparkle(f,'#9cffe7',34)}
      }
      ++count;
      ++s.bag[id];
      s.xp += points;
      onCatch?.(id);
    }
    function promote() {
      if (s.rank === rankOf(s.xp)) return;
      s.rank = rankOf(s.xp);
      if (s.weapon !== 4) s.weapon = s.rank;
      onMessage?.(`升至 Lv.${s.rank}  ·  已装备${WEAPONS[s.weapon]}`);
      nextHint = time + 2.4;
    }
    // 轻点和长按共用一次出招。瞄准、判定与潮波图形的半径来自同一处。
    function startCharge(){
      if(ended||s.hand||s.winding||s.charging||s.cooldown>0||count>=s.capacity||s.chestNear||s.lampNear||s.rescue)return false;
      if(s.hunting&&s.weapon===2){
        if(!nearest||s.mark&&!s.markReady)return false;
        s.sighting=nearest;s.linkAim=s.linkTime>0
      }else if(s.weapon!==4||s.mark&&!s.mark.ref?.rare)return false;
      s.charging=true;s.charge=0;return true
    }
    function advanceCharge(dt){
      if(!s.charging||!Number.isFinite(dt)||dt<=0)return false;
      const before=range();s.charge=clamp(s.charge+dt/(s.weapon===2?1.04:.84),0,1);
      if(s.charge>.999999)s.charge=1;
      if(before!==range()||s.sighting)syncAim();
      return s.charge===1
    }
    function cancelCharge(){
      const reset=s.charge>0||!!s.sighting;s.charge=0;s.charging=false;s.sighting=null;s.linkAim=false;s.winding=false;s.sonic=0;sonicLock=null;
      if(reset)syncAim()
    }
    function readyToAim(){
      if(!options.allowCastNet||ended||s.entering||count>=s.capacity||s.hand)return false;
      if(s.charging||s.winding||s.cooldown>0)return false;
      // 刺豚旁边仍能安静抛网，已经开始的警示或攻击不能靠切换模式跳过。
      return !tangled.some(m=>m.hp&&(m.phase!=='drift'||m.big&&distance(m)<194))
    }
    function beginNet(need,orders=false){
      if(!readyToAim())return false;
      const target=s.mark?.id>=0?s.mark.ref:null;
      const h=Throw.create(s,{need,orders,target,dir,relaxed:options.relaxed,upgraded});
      if(!h)return false;
      vx=vy=0;lastTarget=goal=null;s.mark=null;s.hand=h;
      h.eligible=Throw.targets(h,fish);sense();return true
    }
    function abortNet(){
      if(!s.hand)return false;
      s.hand=null;sense();return true
    }
    function pointNet(x,y){
      if(!s.hand||!Throw.place(s.hand,x,y+s.camera))return false;
      s.hand.eligible=Throw.targets(s.hand,fish);return true
    }
    function filterNet(){
      if(!s.hand||!Throw.cycle(s.hand))return false;
      s.hand.eligible=Throw.targets(s.hand,fish);return true
    }
    function takeNet(chosen){
      if(!chosen)return;
      s.strike={rare:0,perfect:0,stun:0,evade:false};
      s.netHauls++;s.netFish+=chosen.length;
      const caught=[0,0,0,0];
      for(const f of chosen){
        f.caught=true;caught[f.id]++;sparkle(f,'#ffef8b');catchOne(f.id,XP[f.id],f,Hunt.bonus(s,f,chosen.length,true,s.hand.wideCatch))
      }
      if(chosen.length)promote();
      else onMessage?.('空网 · 看准鱼游进圈再收');
      s.cooldown=s.hand.haul;options.onHaul?.(caught);
      sense()
    }
    function useNet(){
      if(ended||!s.hand||s.hand.phase==='haul')return false;
      const h=s.hand;
      if(h.phase==='aim')return Throw.toss(h);
      takeNet(Throw.close(h,fish));return true
    }
    function moveNet(dt,input){
      const h=s.hand,lit=h.glow;
      takeNet(Throw.step(h,dt,input,fish));
      if(h.glow&&!lit)options.onReady?.();
      if(abs(h.x-s.x)>8)dir=h.x<s.x?-1:1;
      if(h.phase==='stowed')s.hand=null
    }
    function equipWeapon(tool,notify=true) {
      if(ended||s.hand||!Number.isInteger(tool)||tool<1||(tool>s.rank&&!(tool===4&&ultimate)))return false;
      skipEntry();cancelCharge();if(s.weapon!==tool)s.linkTime=0;s.weapon=tool;
      if(notify)onMessage?.(s.rank===1&&!ultimate?'累计 10 点经验解锁鱼叉':'已装备 · '+WEAPONS[tool]);
      sense();return true
    }
    function switchWeapon() {
      if(s.hand){filterNet();return s.weapon}
      // 震停的锁定目标仍在眼前时，优先接网。常态继续按原有武器顺序轮换。
      equipWeapon(Hunt.toNet(s)?1:s.weapon<s.rank?s.weapon+1:ultimate&&s.weapon!==4?4:1);
      return s.weapon;
    }
    function sparkle(p, color, r = 24) {
      sparks.push({ x: p.x, y: p.y, color, start: time, r });
      for (let i = 0; i < 8; ++i) breathe(p.x, p.y, true);
    }
    function recycle(radius, wave=false) {
      const items = waste.filter(p => !p.done && distance(p) < radius);
      if (!items.length) return false;
      const before = s.coast.fixed.length;
      for (const item of items) {
        item.done = true;
        if (item.id >= 0) s.waste.push(item.id);
        Coast.collect(s.coast,item);
        wake?.collect(item,time,wave?radius:0);
        ++s.trash;
        sparkle(item, '#9affce');
      }
      const name = items.length > 1 ? items.length + ' 件垃圾' : items[0].bottle ? '塑料瓶' : '废渔网';
      onMessage?.(Coast.crossed(zone,before,s.coast.fixed.length) ?
        (ultimate?'旧街桥桩已清 5 处，银鳞鱼回来了！':'回收满 5 件，海水变清了！') :
        `已回收${name} · 本次 ${s.trash} 件`);
      nextHint = time + 1.6;
      return true;
    }

    fish.push(...Shoals.stock(zone,options.coast,options.firstNet,roll,(id,x,y,first=false)=>({
      id, x, y, homeX: x, homeY: y, first, phase: roll(0, TAU),
      dir: first || roll(0,1) < .5 ? -1 : 1, speed: roll(12, 22) + id * 2
    })));
    if(run)Run.populate(run,fish,options.coast,options.firstNet);
    // 第一网前只留这尾银鳞在出生点。挪动后随时可以网到外圈的鱼。
    function reserveStart(f){
      if(!options.firstNet||time>=5||f.first||fish[0].caught)return;
      const dx=f.x-286,dy=f.y-144,d=hypot(dx,dy);
      if(d>=91)return;
      f.x=286+(d?dx/d:1)*91;f.y=144+(d?dy/d:0)*91;f.dir=dx>0?1:-1
    }
    if(options.firstNet)fish.forEach(reserveStart);
    // 独立练习只改变起点与布景。判定、出招、蓄力和氧气都共用实战逻辑。
    if(options.rescuePractice==='puffer'||options.rescuePractice==='giant'){
      const large=options.rescuePractice==='giant';
      const m=large?Rescue.giant():Rescue.puffer();
      tangled.splice(0,tangled.length,m);fish.length=0;waste.length=0;
      s.x=m.homeX-(large?105:62);s.worldY=m.homeY;
      camera=s.camera=clamp(s.worldY-177,0,worldH-H);
      s.y=s.worldY-s.camera;s.maxDepth=s.depth=round((s.worldY-60)/21)
    }
    Pier.setPilots(fish,s.post);
    s.migration=Migration.create(s,fish,options);
    if(run)Hunt.init(run,fish,s.hunting,s.rank);
    const spread=Shoals.lanes(fish,57,worldH-36);
    if(!options.firstNet)spread(1,fish[0],true);
    function endTrail(){
      if(!s.post)return;
      s.post=null;Pier.scatter(fish);sense()
    }
    // 预览和出招共用这份排序。锁定的鱼先入篓，其余按距离，连续同距按出生顺序。
    const selected=[];
    const multi=()=>s.weapon===1||s.weapon===4;
    const catchLimit=()=>max(0,min(s.capacity-count,multi()?s.capacity:1));
    function inNet(){
      const targets=fish.filter(inRange);
      const ref=s.mark?.ref||s.sighting;
      return targets.sort((a,b)=>Number(ref===b)-Number(ref===a)||distance(a)-distance(b))
    }
    function takeable(pool){
      if(s.sighting&&pool[0]!==s.sighting)return [];
      return Hunt.choose(s,pool,catchLimit())
    }
    function catchBlock(){
      if(ended||count>=s.capacity)return 'full';
      if(s.hand)return 'hand';
      if(s.entering)return 'ladder';
      if(s.guard||s.winding)return 'rescue';
      if(s.lampNear||s.chestNear)return 'treasure';
      if(s.mark?.id===-1)return 'waste';
      if(s.cooldown>0)return 'wait';
      if(s.mark&&!s.markReady)return 'chasing';
      return ''
    }
    function fishingPoint(id){
      if(!Number.isInteger(id)||id<0||id>s.rank||ended||count>=s.capacity||s.hand||s.winding||s.charging)return null;
      if(s.mark?.id===id&&!s.mark.ref.caught)return s.mark.ref;
      let best=null,dist=Infinity;
      for(const f of fish)if(!f.caught&&f.id===id&&visible(f)){
        const d=distance(f);if(d<dist){best=f;dist=d}
      }
      return best
    }
    // 回传给鱼篓的小计只含数字和标志，不泄露会移动的鱼，也不消费氧气。
    function inspectAim(){
      const block=catchBlock(),pool=inNet(),targets=block?[]:takeable(pool);
      const rows=XP.map((xp,id)=>{
        const ref=fishingPoint(id);
        return {id,held:s.bag[id],open:id<=s.rank,threshold:Shoals.threshold[id],xp,
          visible:fish.filter(f=>f.id===id&&!f.caught&&visible(f)).length,
          pooled:pool.filter(f=>f.id===id).length,take:targets.filter(f=>f.id===id).length,
          focus:!!ref,marked:s.mark?.id===id,inRange:!!ref&&inRange(ref)}
      });
      return {rows,block,free:s.capacity-count,weapon:s.weapon,pooled:pool.length,
        take:targets.length,rank:s.rank,xp:s.xp,points:targets.reduce((n,f)=>n+XP[f.id],0),radius:range()}
    }
    // 上下木梯、蓄力松手和暂停可以落在两帧之间，也要立即刷新网圈。
    function syncAim(){
      const pool=inNet();
      nearest=pool[0]||null;
      s.prey=s.hunting?(s.mark?.ref||s.sighting||nearest):null;
      if(s.charging&&s.mark)s.markReady=inRange(s.mark.ref);
      s.near=nearest?.id??-1;
      selected.length=0;
      if(!catchBlock())selected.push(...takeable(pool));
      s.inSight=selected.length;
      s.recovery=s.cooldown&&net?min(1,s.cooldown/net.duration):0
    }
    function sense() {
      if(s.migration)s.migration.n=s.migration.pack.filter(o=>!o.caught).length;
      for (const f of fish) {
        if (f.caught) continue;
        const d = distance(f);
        if (d < 60 && s.rank < f.id) hint(f.id === 2 ?
          '月光鱿需 Lv.2 · 累计 10 点经验' : '金灯鱼需 Lv.3 · 累计 30 点经验');
      }
      if(s.mark?.ref.caught||s.mark?.ref.done)s.mark=null;
      s.markReady=!!(s.mark&&s.mark.id>=0&&inRange(s.mark.ref));
      s.atPier=Pier.near(s);
      s.lampNear = !s.hand && !s.mark && !!lamp && !s.found && distance(lamp) <= reach;
      s.chestNear = !s.hand && !s.mark && !s.chest && distance(chest) <= reach;
      s.guard=sonicLock||rescueTarget()||null;
      s.rescue=s.guard?.name||'';
      syncAim();
      s.rescueTip=!s.guard?'':s.guard.big?Rescue.guide(s.guard,s.weapon):Rescue.pufferGuide(s.guard,s);
      if (s.chestNear) hint('发现沉船宝箱，出招打开');
      if (s.lampNear) hint('发现旧鱼灯，出招打捞');
    }
    sense();
    function breathe(x, y, burst = false) {
      bubbles.push({
        x, y, life: burst ? random(.25, .62) : random(.8, 1.75),
        vx: random(-1, 1) * (burst ? 44 : 6), vy: random(22, 49),
        size: Math.random() < .68 ? 1 : 2
      });
    }
    function leave(reason) {
      if (ended) return;
      ended = true;
      onExit?.(reason);
    }
    function cast() {
      if(s.hand)return useNet();
      skipEntry();
      if (ended || s.winding || s.cooldown > 0 || count >= s.capacity || s.mark&&!s.markReady) return false;
      const enemy=rescueTarget();
      if(enemy&&(!enemy.opened||(enemy.big?s.weapon<3:s.weapon!==2)))return false;
      if(enemy?.big&&s.weapon===3){
        // 点一下便完成这次蓄力。保留已锁定的露扣时间，松手也能完成。
        sonicLock=enemy;s.winding=true;s.sonic=0;
        dir=enemy.x<s.x?-1:1;
        return true
      }
      return launch(enemy)
    }
    function windSonic(step){
      if(!s.winding)return;
      const m=sonicLock;
      if(!m?.opened||s.weapon!==3||!m.hp||s.mark||!visible(m)||distance(m)>239+(upgraded?14:0)){
        cancelCharge();return
      }
      s.sonic=min(1,s.sonic+step/.58);
      if(s.sonic>.999999)launch(m)
    }
    function launch(enemy){
      if(s.weapon===4){s.pulses++;if(s.charge===1)s.chargedPulses++}
      const weapon = s.weapon, gotLamp = s.lampNear, gotChest = s.chestNear;
      const recycled = recycle(weapon === 4 ? range() : reach + 16,weapon===4);
      const pool=enemy||gotLamp||gotChest?[]:inNet();
      const take=takeable(pool),focus=s.sighting||pool[0],grades=take.map(f=>Hunt.bonus(s,f,take.length));
      const counter=s.hunting&&weapon===3&&Hunt.counter(focus);
      const surround=Hunt.surround(s)&&take.length>=2;
      const link=s.hunting&&weapon===2&&!!grades[0];
      const stun=Hunt.reaction(s,fish,take,focus);
      const strike=s.strike={rare:0,perfect:0,stun,evade:!!focus&&!take.length&&!stun};
      if(counter)strike.counter=true;
      if(surround)strike.surround=true;
      if(link)strike.link=true;
      const hit = !!enemy || take.length > 0 || gotLamp || gotChest || recycled || !!stun;
      const target = enemy || take[0] || (gotChest ? chest : gotLamp ? lamp : focus);
      const tail=!enemy?null:enemy.big?Rescue.bucklePoint(enemy):
        {x:enemy.x-36*enemy.dir,y:enemy.y+(enemy.broken-1)*18};
      if (target) dir = target.x < s.x ? -1 : 1;
      const duration = weapon === 1 ? (hit ? .51 : .34) : weapon === 2 ? (grades[0]?.24:.39) : weapon === 3 ? (stun?.52:.28) : .56;
      net = { start: time, x: s.x, y: s.worldY, duration, hit, take, gotLamp, weapon,
        tx: tail?.x ?? target?.x ?? s.x + dir * range(), ty: tail?.y ?? target?.y ?? s.worldY, dir, radius: range() };
      s.cooldown = net.duration;
      if(s.hunting)s.linkTime=link?2:0;
      cancelCharge();
      if (hit) goal = null;
      if (gotLamp) {
        s.found = true;
        sparkle(lamp, '#fff491');
        onFind?.();
      }
      if (gotChest) {
        s.chest = true;
        sparkle(chest, '#fff491', 52);
        onMessage?.('获得料理图纸 · 墨汁面');
        nextHint = time + 2.5;
      }
      if (enemy) {
        if(enemy.big){
          Rescue.release(enemy,weapon);
          options.onBuckle?.(enemy.broken);
          if(enemy.hp)onMessage?.('网扣震开 '+enemy.broken+' / 3　·　留意下一次灯光')
        }else{
          Rescue.pufferRelease(enemy,weapon);
          options.onChain?.(enemy.broken);
          if(enemy.hp)onMessage?.('尾链挑开 '+enemy.broken+' / 3')
        }
        sparkle(tail||enemy, '#fbf5a6', enemy.hp ? 25 : 64);
        if (!enemy.hp) {
          enemy.timer = 0;
          if (enemy.big) { ++s.boss; s.xp+=30; }
          else { ++s.elite; s.xp+=14; }
          options.onRelease?.(enemy);
          onMessage?.(enemy.big?'三枚网扣全部震开 · 巨鱼照亮黑水管口 · +30 经验':'刺豚重获自由 · +14 经验');
          nextHint = time + 2.6;
        }
      }
      for (const [i,f] of take.entries()) {
        f.caught = true;
        if (weapon === 4||f.rare) sparkle(f, '#fcf8c8');
        catchOne(f.id, XP[f.id],f,grades[i]);
      }
      promote();
      if(strike.evade)onMessage?.(focus.rare?'异色鱼闪开了 · 等绿环，或用声波震停':'鱼群散开了 · 等它们重新靠拢');
      else if(!take.length&&stun)onMessage?.((counter?'反制 · ':'')+'震停 '+stun+' 尾 · 可换网合围');
      else if (!hit && time - lastMiss > 2.4) {
        const locked = tangled.find(m => m.hp && distance(m) < 190 && s.weapon < m.need);
        onMessage?.(locked ? '解救' + locked.name + '需要' + WEAPONS[locked.need] : '游近一点，鱼身亮起时再出招');
        lastMiss = time;
      }
      for (let i = 0; i < (hit ? 13 : 4); ++i) {
        const a = random(0, TAU), r = random(12, reach * .85);
        breathe(s.x + r * cos(a), s.worldY + r * sin(a), true);
      }
      sense();
      return hit;
    }

    function aim(input) {
      const p = input.target;
      if (!p) lastTarget = null;
      else if (!lastTarget || p.x !== lastTarget.x || p.y !== lastTarget.y) {
        // 点下的帧将坐标换到世界空间，镜头移动不再拖着目标跑。
        lastTarget = { x:p.x, y:p.y };
        const x = clamp(p.x, 28, W - 28), y = clamp(p.y + s.camera, 62, worldH - 64);
        let lock = null, best = 24;
        for (const f of fish) {
          const d = hypot(f.x - x, f.y - y);
          if (!f.caught && d < best) { lock = f; best = d; }
        }
        if (lamp && !s.found && hypot(lamp.x - x, lamp.y - y) < 25) lock = lamp;
        if (!s.chest && hypot(chest.x - x, chest.y - y) < 25) lock = chest;
        for (const p of waste) if (!p.done && hypot(p.x - x, p.y - y) < 16) lock = p;
        for (const m of tangled) if (m.hp && hypot(m.x - x, m.y - y) < (m.big ? 44 : 22)) lock = m;
        if(s.pier&&abs(x-s.pier.x)<26&&y<88)lock=s.pier;
        if(run)for(const n of run.nodes)if(!n.done&&hypot(n.x-x,n.y-y)<21)lock=n;
        goal = lock || {x:run?Run.project(run,x,y):x,y};
      }
      if (input.dx || input.dy || input.stop || goal?.done || goal?.caught) goal = null;
    }
    function swim(dt, input) {
      let dx = input.dx || 0, dy = input.dy || 0;
      if (goal) {
        const aim=goal.hp&&!goal.big?Rescue.approach(s,goal):goal;
        dx = aim?aim.x-s.x:0;dy = aim?aim.y-s.worldY:0;
        const distance = hypot(dx, dy), following = goal.id !== undefined || goal === lamp || goal === chest;
        if (distance < (goal.hp ? goal.big?112:1 : waste.includes(goal) ? 16 : following ? 39 : 3)) {
          dx = dy = 0;
          if (!following) goal = null;
        } else {
          dx /= max(16, distance);
          dy /= max(16, distance);
        }
      }
      const speed = run?Run.speed(run,s.x,s.worldY,dx,dy,options.stamp):
        (options.stamp&&(dy<0||zone==='B')?141:130)/max(1,hypot(dx,dy));
      const gain = 1 - Math.exp(-dt * (dx || dy ? 11 : 16));
      vx += (speed * dx - vx) * gain;
      vy += (speed * dy - vy) * gain;
      if (abs(vx) > 10) dir = vx < 0 ? -1 : 1;
      s.x = clamp(s.x + vx * dt, 28, W - 28);
      s.worldY = clamp(s.worldY + vy * dt, 62, worldH - 64);
      if(run)s.x=Run.project(run,s.x,s.worldY);
      const focus=(input.padCamera??options.padCamera)?Rescue.frame(s,tangled,input.course):s.worldY-177;
      const desired = clamp(focus, 0, worldH - H);
      camera += (desired - camera) * (1 - Math.exp(-dt * 7));
      s.camera = round(camera);
      s.y = s.worldY - s.camera;
      s.depth = round((s.worldY - 60) / 21);s.maxDepth=max(s.maxDepth,s.depth);
    }
    function moveFish(dt) {
      Migration.move(s.migration,time);
      const diver=run?{x:s.x,y:s.worldY,vx,vy}:null;
      for (const f of fish) {
        if (f.caught||s.migration&&f.migrant!=null) continue;
        if(f.lampIndex!=null&&s.post){Pier.pilot(f,f.lampIndex,options.steady?0:time,s.post);continue}
        if(run&&(!options.firstNet||time>5)&&Hunt.swim(f,diver,run,time,dt,s.hand||s.guard||s.entering)){
          continue
        }
        const phase = time + f.phase;
        const dist=hypot(s.x-f.x,s.worldY-f.y),close=dist<36;
        const respond=!s.hand&&!s.guard&&!s.entering&&time>1&&!options.relaxed&&!run?.calm&&
          !(options.firstNet&&time<5)&&!f.first&&dist<104;
        const beat=time*(.61+f.id*.054)+f.phase;
        const alert=respond?min(1,(104-dist)/42):0;
        const speed=1+(respond?(Duel.motion(f.id,beat)-1)*alert:0);
        f.surge=respond&&speed>1.32;
        if (f.first && time < 5) {
          f.x = f.homeX + 4 * sin(phase);
        } else {
          if (f.x < 32 || f.x < f.homeX - 128) f.dir = 1;
          else if (f.x > W - 32 || f.x > f.homeX + 128) f.dir = -1;
          f.x += f.dir * f.speed * speed * (1 + .32 * cos(1.7 * phase) + (close ? .45 : 0)) * dt;
        }
        const sink=f.id===1?10*(1-cos(TAU*beat)):f.id===2?9*sin(TAU*2*beat):0;
        f.dodge=(f.dodge||0)+(alert*sink-(f.dodge||0))*min(1,dt*12);
        // 手抛网、潮流和避让改变了鱼的位置。回到泳道有速度上限，蓄力的下一帧不能瞬移出圈。
        const waterY=f.homeY+9*sin(phase*1.23)+5*cos(phase*.71)+f.dodge;
        const from=f.swimY==null||abs(f.swimY-f.y)>18?f.y:f.swimY;
        f.swimY=from+clamp(waterY-from,-88*dt,88*dt);
        f.y=f.swimY;
      }
      spread(dt,time<5?fish[0]:null);
      if(run)for(const f of fish)if(!f.caught&&f.lampIndex==null&&f.migrant==null){
        const x=Run.project(run,f.x,f.y,23);
        if(x!==f.x){f.dir=x>f.x?1:-1;f.x=x}
      }
      if(options.firstNet&&time<5&&!fish[0]?.caught)fish.forEach(reserveStart);
    }
    const encounter={
      relaxed:options.relaxed,
      warn:m=>options.onWarning?.(m),
      ready:m=>options.onReady?.(m),
      impact:(m,n)=>{
        damage+=n;flash=.35;sparkle({x:s.x,y:s.worldY},'#ffbc99');
        onMessage?.((m.big?'被水流撞到':'尖刺擦伤')+' · 氧气 −'+n+'%')
      }
    };
    function moveTrapped(m, dt) {
      if(m.big){
        if(s.partner&&s.partner.mode!=='rest')Companion.tick(s,time,dt,waste,options.steady);
        else Rescue.tick(m,s,time,dt,encounter);
        return
      }
      const quiet=!!s.mark||!!s.hand||tangled.some(o=>o.big&&o.hp&&o.phase!=='drift');
      Rescue.pufferTick(m,s,time,dt,encounter,quiet);
      if(!quiet&&m.hp&&s.rank<2&&distance(m)<146)hint('解救刺豚需要 Lv.2 鱼叉');
    }
    function update(dt, input = {}) {
      if (ended || !Number.isFinite(dt) || dt <= 0) return;
      if(s.entering){
        if(input.dx||input.dy||input.target)skipEntry();
        else {
          const descent=min(s.entering,dt);s.entering-=descent;dt-=descent;
          if(!dt){if(!s.entering)syncAim();return}
        }
      }
      if(!s.hand)aim(input);
      // 大步长也保持和低帧率画面一致的加速与刹停距离。
      let remaining = min(dt, airTime + 1);
      while (remaining > 0 && !ended) {
        const step = min(1 / 30, remaining);
        remaining -= step;
        time += step;
        if (count < s.capacity) {
          if(!s.hand)swim(step, input);
          recycle(29);
          for (const m of tangled) moveTrapped(m, step);
          windSonic(step);
        }
        moveFish(step);
        if(s.hand)moveNet(step,input);
        flash = max(0, flash - step);
        while (sparks.length && time - sparks[0].start > .52) sparks.shift();
        breath -= step;
        if (breath <= 0) {
          breathe(s.x + dir * 19, s.worldY + 3);
          breath = random(.2, .55);
        }
        for (let i = bubbles.length - 1; i >= 0; --i) {
          const b = bubbles[i];
          b.x += (b.vx + 7 * sin(6 * b.life)) * step;
          b.y -= b.vy * step;
          b.life -= step;
          if (b.life <= 0) bubbles.splice(i, 1);
        }
        s.cooldown = max(0, s.cooldown - step);
        if(s.linkTime>0)s.linkTime=max(0,s.linkTime-step);
        if (s.cooldown < .000001) { net = null; s.cooldown = 0; }
        if(run){
          const previous=run.band;
          Run.advance(run,{x:s.x,y:s.worldY},step,(o,label)=>{
            sparkle(o,o.kind==='sample'?'#ffe17a':'#92ffec',36);
            onMessage?.(label);options.onGather?.(o);nextHint=time+1.5
          });
          if(run.band>previous&&run.best<Run.layers[run.band].from&&run.band>(run.noted||0)){
            run.noted=run.band;
            onMessage?.(Run.layers[run.band].name+' · 返港记下航线，下趟可沿索直达')
          }
          run.damage=damage;
          const used=100*run.spent/airTime+damage;
          run.air=min(run.air,used);
          s.oxygen=clamp(100-used+run.air,0,100)
        }else{
          s.oxygen = max(0, 100 * (1 - time / airTime) - damage);
          if (time >= airTime - .000001) s.oxygen = 0
        }
        if (count >= s.capacity) {
          if (!net&&!s.hand&&!wake?.pending(time)) leave('full');
        } else if (!s.oxygen) leave('oxygen');
        else if (warn && s.oxygen < warn) {
          onMessage?.(warn === 25 ? '氧气还剩四分之一，记得回港' : '氧气快用完了，渔获会随你回港');
          warn = warn === 25 ? 10 : 0;
        }
      }
      sense();
    }


    function habitatLife(c,t){
      const recovered=s.coast.fixed,n=s.coast.n;
      if(!recovered.length)return;
      c.save();
      for(const i of recovered){
        const [px,py]=Coast.sites[zone][i];
        if(py-s.camera< -100||py-s.camera>H+100)continue;
        const side=px<320?1:-1;
        const base=side>0?0:640,y=py+64;
        c.save();c.translate(base,y);c.scale(side,1);
        // 背着水流的岩台上长出海草与扇状珊瑚，边缘留出游泳通路。
        const w=42+i*23%31;
        c.fillStyle='#092e45';pixel(c,0,0,w,8);pixel(c,0,6,w-12,7);pixel(c,0,12,w-27,10);
        c.fillStyle='#16675d';pixel(c,0,-2,w,4);pixel(c,0,1,w-5,2);
        c.fillStyle='#58c79e';pixel(c,0,-3,w-9,2);pixel(c,w-15,-2,11,2);
        for(let k=0;k<3;k++)kelp(c,4+k*11,0,24+k*13,t*.68+i+.32*k);
        const twig=(x,y,dx,dy,sz)=>{
          c.fillStyle=zone==='B'?'#bf75da':'#eb786e';
          const steps=Math.max(Math.abs(dx),Math.abs(dy));
          for(let j=0;j<=steps;j++)pixel(c,x+j*dx/steps,y+j*dy/steps,sz,sz);
          c.fillStyle=zone==='B'?'#efb4fc':'#ffba8a';pixel(c,x+dx-1,y+dy,sz+1,2)
        };
        const x=w-13;
        twig(x,-5,1,-20,4);twig(x,-13,-8,-6,3);twig(x-8,-19,-1,-8,3);
        twig(x,-10,8,-4,3);twig(x+8,-14,2,-8,3);twig(x,-21,6,-5,2);
        for(let j=0;j<6;j++){
          const p=(t*.24+j/6)%1,ux=x+7*sin(5*p+j)+8*j,uy=-5-p*62;
          c.fillStyle='#acffd688';pixel(c,ux,uy,1,2)
        }
        c.restore();
      }
      if(recovered.length===n){
        c.globalAlpha=.53;
        for(let j=0;j<22;j++){
          const u=(j*73+t*33)%800-55,v=100+Math.floor(j/7)*247+sin(j*2.1)*21+6*sin(1.1*t+j);
          if(v-s.camera<0||v-s.camera>H)continue;
          // 远处的幼鱼群使用剪影，和近处可捕的鱼身区分。
          c.fillStyle=zone==='C'?'#ffe886':'#adfff0';minnow(c,u,v,1,t+j)
        }
      }
      c.restore()
    }
    function drawItems(c, t) {
      for (const p of waste) {
        if (p.done || !visible(p)) continue;
        const x = p.x, y = p.y + round(sin(t * 2 + p.x) * 2);
        glow(c, x, y, 26, '#62ffa491');
        if (p.bottle) stamp(c, x, y, bottle);
        else {
          c.fillStyle = '#122648';
          for (let i = -2; i <= 2; ++i) {
            line(c, x + i * 5, y - 5, x - 4 + i * 3, y + 7);
            line(c, x - 10, y + i * 3, x + 10, y - 3 + i * 3);
          }
          for (let i = -1; i <= 1; ++i)
            stamp(c, x + i * 9, y - i - 6, ['.###.','#wOO#','#rrr#','.###.']);
        }
        marker(c, x, y - 18, '#94ffc2');
      }
      if (!s.chest && visible(chest)) {
        const {x, y} = chest;
        glow(c, x, y, 54, '#ffd862c2');
        stamp(c, x, y, box, 2);
        for (let i = 0; i < 5; ++i) {
          const a = i * 1.26 + t * .5;
          c.fillStyle = '#fffea2';
          glint(c, x + 21 * sin(a), y + 15 * cos(a), round(1 + sin(3 * t + i)));
        }
        marker(c, x, y - 24 + 2 * sin(4 * t), '#ffea7a');
      }
    }
    function drawCreature(c, m, t) {
      const x = round(m.x), y = round(m.y);
      if (y - s.camera < -62 || y - s.camera > H + 62 || (!m.big && !m.hp && m.timer > 2.5)) return;
      const r = m.big ? 23 : 14, warning = m.big && m.phase === 'warn' && m.hp;
      c.save();
      if (!m.big && !m.hp) c.globalAlpha = min(1, 2.5 - m.timer);
      if (warning) {
        glow(c, x, y, r * 3, '#ff6746d8');
        c.fillStyle = options.steady || sin(t * 10) > 0 ? '#ffb57f' : '#ff6873';
        for (let j = 0; j < 16; ++j) {
          const v = (j + wrap(t * 8, 1)) / 16;
          pixel(c, x + (m.toX - x) * v, y + (m.toY - y) * v, 4, 2);
        }
        glint(c, m.toX, m.toY, 6);
      }
      if (m.big) window.Art.angler(c, x, y, m.dir, t);
      else {
        Rescue.pufferRing(c,m,t,options.steady);
        window.Art.puffer(c, x, y, m.dir, t, m.scale);
        Rescue.pufferTail(c,m);
      }
      if (m.hp && m.big) {
        // 金属绳扣在生物身上交叉，耐久下降时其中一根先崩开。
        for (const side of [-1, 1]) {
          if (side === 1 && m.hp <= (m.big ? 2 : 1)) continue;
          for (let i = -r + 2; i <= r; i += 5) {
            const xx = x + round(i * .48 * side), yy = y + i + (m.big ? 4 : 1);
            stamp(c, xx, yy, ['.###.', '#wBs#', '#s#s#', '#BBs#', '.###.']);
          }
        }
        Rescue.overlay(c,m,t,options.steady);
      } else if (!m.hp && m.timer < 2) window.Art.icon(c, 'heart', x, y - r - 15);
      if (m.hit) glow(c, x, y, r * 2, '#fffcccd9');
      c.restore();
    }
    function drawBurst(c, burst) {
      const p = (time - burst.start) / .52;
      c.save();
      c.globalAlpha = max(0, 1 - p * p);
      if (p < .55) {
        const rr = round(burst.r * (.28 + p * 1.15));
        c.fillStyle = '#fff9d0';
        for (let i = 0; i < 16; ++i) {
          const a = i * TAU / 16;
          pixel(c, burst.x + rr * cos(a), burst.y + rr * sin(a), 2, 2);
        }
        if (p < .26) {
          const cr = round(burst.r * .45 * (1 - p * 2.5));
          pixel(c, burst.x - cr, burst.y, cr * 2 + 1, 2);
          pixel(c, burst.x, burst.y - cr, 2, cr * 2 + 1);
        }
      }
      c.fillStyle = burst.color;
      for (let i = 0; i < 12; ++i) {
        const a = i * TAU / 12 + p * .35, r = burst.r * Math.sqrt(p) * (i % 2 ? 1 : .68);
        glint(c, burst.x + r * cos(a), burst.y + r * sin(a), i % 2 ? 1 : 2);
      }
      c.restore();
    }
    function drawCharge(c,t){
      const k=s.winding?s.sonic:s.charge,phase=options.steady?0:t;
      const x=s.x+dir*22,y=s.worldY+4;
      c.save();
      if(s.winding){
        const focus=Rescue.bucklePoint(sonicLock);
        for(let j=0;j<17;j++){
          const p=(j+(phase*3)%1)/17;
          c.fillStyle=p<=k?'#fff6c2':'#90ffffb3';
          pixel(c,x+(focus.x-x)*p,y+(focus.y-y)*p,3,2)
        }
        const d=round(17-10*k);c.strokeStyle='#fff49a';c.lineWidth=2;
        c.strokeRect(round(focus.x)-d,round(focus.y)-d,d*2,d*2)
      }
      glow(c,x,y,round(34+k*64),'#85fff690');
      for(let n=0;n<24;n++){
        const a=n*TAU/24+phase*2.6;
        const d=13+(28+12*(n%3))*(1-k);
        c.fillStyle=n%3?'#aefff1':'#ffdb72';
        glint(c,x+cos(a)*d,y+sin(a)*d,n%2?1:2)
      }
      // 靠近水面或海床时把量表保持在画面内。
      const px=round(clamp(s.x,40,W-40))-34,py=round(clamp(s.worldY-37,s.camera+24,s.camera+H-49));
      c.fillStyle='#142744';pixel(c,px-2,py-2,72,10);
      c.fillStyle='#faf6b0';pixel(c,px-1,py-1,70,8);
      c.fillStyle='#145771';pixel(c,px,py,68,6);
      if(s.weapon===2&&!s.winding){
        const {lo,hi}=Hunt.green(s);
        c.fillStyle='#7ff5b0';pixel(c,px+round(68*lo),py,round(68*hi)-round(68*lo),6);
        c.fillStyle='#172944';pixel(c,px+round(k*68)-2,py-2,5,10);
        c.fillStyle='#ffea81';pixel(c,px+round(k*68)-1,py-2,3,10);
        const f=s.sighting;
        if(f){
          for(let i=0;i<15;i++){
            const u=i/15;
            c.fillStyle=Hunt.charged(s)?'#87ffd7':'#feefbe';pixel(c,x+(f.x-x)*u,y+(f.y-y)*u,2,2)
          }
        }
      }else{
        c.fillStyle=k>.78?'#ffbc45':'#40f1e3';pixel(c,px,py,round(68*k),6);
        c.fillStyle='#fff6c2';pixel(c,px,py,round(68*k),2)
      }
      c.restore()
    }
    function drawShot(c, p) {
      const x = s.x + net.dir * 22, y = s.worldY + 5;
      const dx = net.tx - x, dy = net.ty - y;
      c.save();
      c.globalAlpha = min(1, 1.6 - p * 1.6);
      if (!options.steady) {
        if (net.weapon === 4) window.TidePaint?.frame(c,'tidal',net.x,net.y,p,Math.min(530,2*net.radius),wake?.pending(time) ? .34 : .68);
        if (net.weapon === 3) {
          window.TidePaint?.frame(c,'sonic',net.tx,net.ty,p,108,.66);
          if(s.strike?.stun){
            c.fillStyle='#90fff8';
            for(let j=0;j<72;j++){const a=j*TAU/72,r=93*min(1,p*1.75);pixel(c,net.tx+r*cos(a),net.ty+r*sin(a),3,2)}
          }
        }
        if (net.weapon === 2 && net.hit) window.TidePaint?.frame(c,'hit',net.tx,net.ty,p,53,.74)
      }
      if (net.weapon === 4) {
        const r = Wake.front(net.radius,p);
        glow(c, net.x, net.y, round(42 + r), '#72ffce80');
        for (let i = 0; i < 90; ++i) {
          const a = i / 90 * TAU + p * .5;
          const d = r * (.92 + .08 * sin(6 * a + p * TAU));
          const xx = net.x + d * cos(a), yy = net.y + d * sin(a);
          c.fillStyle = i % 3 ? '#acfff5' : '#ffefa1';
          glint(c, xx, yy, i % 6 ? 1 : 3);
          c.fillStyle = '#8bffecaf';
          line(c, xx, yy, xx - d * .12 * cos(a + .4), yy - d * .12 * sin(a + .4));
        }
      } else if (net.weapon === 2) {
        c.fillStyle = '#18304d';
        line(c, x, y + 1, net.tx, net.ty + 1);
        c.fillStyle = '#8ef4ff';
        line(c, x, y - 1, net.tx, net.ty - 1);
        c.fillStyle = '#fff9b8';
        line(c, x, y, net.tx, net.ty);
        glint(c, net.tx, net.ty, net.hit ? 6 : 4);
      } else {
        const a = Math.atan2(dy, dx), len = hypot(dx, dy);
        for (let i = 0; i < 5; ++i) {
          const r = len * (p + i) / 5;
          c.fillStyle = i % 2 ? '#73eeff' : '#e3feff';
          for (let j = -13; j <= 13; ++j) {
            const theta = a + j * .016;
            pixel(c, x + r * cos(theta), y + r * sin(theta), 2, 2);
          }
        }
        glow(c, net.tx, net.ty, 36, '#80fff7bc');
      }
      c.restore();
    }
    function drawNet(c) {
      const p = (time - net.start) / net.duration;
      const pull = clamp((p - .39) / .61, 0, 1) ** 1.6;
      const x = net.x + (s.x - net.x) * pull, y = net.y + (s.worldY - net.y) * pull;
      if (net.weapon !== 1) drawShot(c, p);
      else {
      const r = reach * min(1, .13 + p * 3.2) * (1 - pull);
      c.save();
      c.globalAlpha = min(1, 2 - p * 2);
      c.fillStyle = '#b9fff865';
      for (let i = -3; i <= 3; ++i) {
        const u = i * r / 4, v = Math.sqrt(max(0, r * r - u * u));
        line(c, x + u, y - v, x + u, y + v);
        line(c, x - v, y + u, x + v, y + u);
      }
      c.fillStyle = net.hit ? '#fff7a9' : '#d8ffffc0';
      for (let i = 0; i < 24; ++i) {
        const a = i / 24 * TAU, b = (i + 1) / 24 * TAU;
        line(c, x + r * cos(a), y + r * sin(a), x + r * cos(b), y + r * sin(b));
        if (i % 3 === 0) pixel(c, x + r * cos(a) - 1, y + r * sin(a) - 1, 3, 3);
      }
      c.restore();
      }
      c.save(); c.globalAlpha = min(1, 2 - p * 2);
      for (const f of net.take) {
        const fx = f.x + (s.x - f.x) * pull, fy = f.y + (s.worldY - f.y) * pull;
        window.Art.fish(c, f.id, round(fx), round(fy), f.dir, time * 2,1.4);
      }
      if (net.gotLamp) window.Art.icon(c, 'lamp', round(lamp.x + (s.x - lamp.x) * pull),
        round(lamp.y + (s.worldY - lamp.y) * pull), 2);
      c.restore();
    }
    // 渔网的虚线对应实际命中半径。只在初次下海、追踪或刚空网时辅助判断距离。
    function drawReach(c){
      if(s.weapon!==1||s.cooldown>0||s.mark?.id===-1||s.hand||s.rescue||s.lampNear||s.chestNear||s.entering||
        ended||count>=s.capacity||(!options.firstNet&&!s.mark&&time-lastMiss>2.4))return;
      const r=range(),x=s.x,y=s.worldY,ready=selected.length>0;
      c.save();
      for(let i=0;i<32;i++){
        const a=i*TAU/32,axis=i%8===0;
        const xx=round(x+r*cos(a)),yy=round(y+r*sin(a));
        const w=axis?(i%16===0?2:9):3,h=axis?(i%16===0?9:2):2;
        c.fillStyle=ready?'#0a4668a3':'#07324b74';pixel(c,xx-w/2-1,yy-h/2-1,w+2,h+2);
        c.fillStyle=ready?'#bcffcd':'#dcf7ffbc';pixel(c,xx-w/2,yy-h/2,w,h)
      }
      c.restore()
    }
    function draw(c, t = time, blocked=false) {
      c.save();
      c.imageSmoothingEnabled = false;
      c.beginPath(); c.rect(0, 0, W, H); c.clip();
      const entry=s.entering?Pier.animation(s.entering):null;
      const cam=entry?.cam??s.camera;
      water(c,t,cam,bg,zone,Coast.clarity(s,ultimate),dust,options.mirror);
      c.translate(0, -cam);
      if(run)window.TideRunArt.paint(c,run,options.steady?0:t,cam);
      Pier.paint(c,s,options.steady?0:t,cam);
      Pier.shine(c,s,options.steady?0:t);
      habitatLife(c,options.steady?1.5:t);
      wake?.draw(c,t,time);
      drawItems(c, t);
      if(s.camera>490)Rescue.pipes(c,tangled.find(m=>m.big),t,ultimate,!s.partner||s.partner.mode==='rest');
      if(s.partner)Companion.beam(c,s,t,options.steady);
      if (lamp && !s.found && abs(lamp.y - s.camera - 180) < 250) {
        const y = lamp.y + round(3 * sin(t * 2));
        glow(c, lamp.x, y, 66, '#ffbd36c4');
        glow(c, lamp.x, y, 30, '#fff3aada');
        window.Art.icon(c, 'lamp', lamp.x, y, 2);
        c.fillStyle = '#fff5a1';
        for (let i = 0; i < 6; ++i) {
          const a = t * .6 + i * TAU / 6;
          glint(c, lamp.x + 23 * cos(a), y + 21 * sin(a), round(1 + sin(t * 4 + i)));
        }
      }
      if(!blocked)drawReach(c);
      const front=s.mark?.ref&&s.mark.id>=0?s.mark.ref:!blocked&&nearest;
      // 后画被选中的一尾，避免被游过的鱼尾遮住。
      for (let i=0;i<=fish.length;i++) {
        const f=i===fish.length?front:fish[i];
        if(!f||i!==fish.length&&f===front)continue;
        if (f.caught || f.y < s.camera - 24 || f.y > s.camera + H + 24) continue;
        const x = round(f.x), y = round(f.y);
        if(f.surge&&!options.steady){
          c.fillStyle='#b7fcffd0';
          for(let j=-1;j<=1;j++)pixel(c,x-f.dir*(23+abs(j)*5)-4,y+j*4,8-abs(j)*4,1)
        }
        const inReach = !blocked && selected.includes(f);
        if (s.mark?.ref===f){
          marker(c,x,y-28,'#ffdd71');glow(c,x,y,43,'#ffd85894')
        }
        if(s.migration&&f.migrant!=null){
          glow(c,x,y,s.migration.tight?35:28,'#36efdfa8');
          Migration.glimmer(c,x,y,options.steady?0:t,f.migrant)
        }
        if(f.lampIndex!=null){
          glow(c,x,y,23,'#fff05d94');
          c.fillStyle='#ffffd8';glint(c,x-15,y-3,2)
        }
        if (inReach || f.id === 3) glow(c, x, y, 27, inReach ? '#b9ffbfb0' : '#ffcd5d80');
        const school=window.TideMarine;
        if(school)school.swim(c,f,school.common[f.id],x,y,t,options.steady);
        else window.Art.fish(c,f.id,x,y,f.dir,t+f.phase);
        if(f.ai)Hunt.rings(c,f,x,y,t,options.steady,s.prey===f);
        if (inReach) {
          c.fillStyle = '#fffaa1';
          glint(c, x + f.dir * (f.id===3?22:18), y - 9, round(1.5 + sin(t * 5 + f.phase)));
          if (f === nearest) {
            c.fillStyle = '#eeffff';
            const offset=round((f.id<2?21:24)+(options.steady?0:1.3*sin(6*t)));
            const radius=[12,15,16,18][f.id];
            for (const i of [-1, 1]) for (const j of [-1, 1]) {
              pixel(c, x + i * offset, y + j * radius, -4 * i);
              pixel(c, x + i * offset, y + j * radius, -i, -4 * j);
            }
          }
        }
      }
      for (const m of tangled) drawCreature(c, m, t);
      for (const b of bubbles) {
        c.globalAlpha = min(1, b.life * 3);
        bubble(c, b.x, b.y, b.size);
      }
      c.globalAlpha = 1;
      if (net) drawNet(c);
      if (s.hand) Throw.draw(c,s.hand,t,options.steady,line,pixel,glint,window.Art);
      for (const burst of sparks) drawBurst(c, burst);
      const x = round(s.x), y = entry?.head??round(s.worldY + 1.5 * sin(3 * t));
      const diverAct = flash > .12 ? 'hurt' : (net || s.charging || s.winding || s.hand) ? 'cast' : 'swim';
      const shakeX = !options.steady && flash > .12 ? round(sin(t * 72) * 3) : 0;
      glow(c,x,y,options.mirror?138:55,diverAct==='hurt'?'#ff6d5952':options.mirror?'#d6ffef45':'#c0fff538');
      if(entry?.walking)window.Art.person(c,'hero',x,y,dir,t,'walk',1.12);
      else window.Art.diver(c, x + shakeX, y, dir, t, 1, diverAct);
      if (s.weapon > 1&&!s.hand) {
        c.save(); c.translate(x + dir * 24, y + 5); c.scale(dir, 1);
        if (s.weapon === 2) stamp(c, 0, 0, ['.............#..','...######....wg.',
          '###swwwwwwwwwggg','..#sss###....yg.', '..#s#........#..', '..###...........']);
        else if (s.weapon === 4) {
          glow(c, 0, 0, 28, '#5affdfda');
          stamp(c, 0, 0, ['.gg...gg.', 'gyygggyyg','gybwwwbyg','gybwmwbyg',
            '.gbbwbbyg','..gbbbg..','...ggg...','....g....']);
          c.fillStyle = '#b1fff9';
          for (let j = 0; j < 3; ++j) glint(c, cos(3 * t + 2 * j) * 10, sin(3 * t + 2 * j) * 10, 1);
        } else stamp(c, 0, 0, ['...#####.##.', '.##wbbws#wb#', '#swbbbbs#bw#',
          '#BBmmBBs#bw#', '.##BsBBs#wb#', '...#####.##.']);
        c.restore();
      }
      if(s.charging||s.winding)drawCharge(c,t);
      if (flash && !options.steady) {
        c.fillStyle = `rgba(255,83,89,${flash * .5})`;
        c.fillRect(0, s.camera, W, H);
      }
      // 最近一层的草在镜头两侧掠过，中央保留给手感与识别。
      const floor = worldH + (worldH - H - s.camera) * .18;
      for (let i = 0; i < 12; ++i) {
        const sy = floor - (i % 3) * 345;
        if (sy < s.camera - 10 || sy > s.camera + H + 96) continue;
        const sx = i % 2 === 0 ? 2 + i * 2 : W - 2 - i * 2;
        kelp(c, sx, sy, 36 + (i * 23) % 47, t * .8 + i * .6);
      }
      c.restore();
    }
    function descend(i){
      if(!run||ended||run.usedLine||s.oxygen<=200/airTime||s.depth>8||s.hand||s.charging||s.winding||s.guard||s.cooldown||
         ![1,2].includes(i)||run.best<Run.layers[i].from)return false;
      const depth=Run.layers[i].from;
      skipEntry();run.usedLine=true;run.band=i;run.spent+=2;
      s.x=320;s.worldY=60+21*depth;s.depth=depth;s.maxDepth=max(s.maxDepth,depth);
      s.camera=camera=clamp(s.worldY-177,0,worldH-H);s.y=s.worldY-camera;
      s.mark=null;vx=vy=0;goal=lastTarget=null;
      s.oxygen=max(0,s.oxygen-200/airTime);sense();return true
    }
    function survey() {
      return {fish:fish.filter(f=>!f.caught),waste:waste.filter(p=>!p.done)};
    }
    const invite=()=>ended?'':Companion.switchMode(s,waste);
    return { update, draw, descend, cast, inspectAim, fishingPoint, invite, beginNet,abortNet,pointNet,filterNet,readyToAim,skipEntry, endTrail, startCharge, advanceCharge, cancelCharge, switchWeapon, equipWeapon, survey, get motion(){return {vx,vy,stamp:!!options.stamp}}, get elapsed(){return time}, mark, markAt, unmark, state: s };
  };
})();
