/* Little residents of the fishing port. Every stamp is drawn looking right.
   Dots in a pattern leave the layer below intact. The last pass inks the silhouette. */
(() => {
  'use strict';
  const paint = {
    '#':'#121d37', x:'#222d4d', X:'#354568', d:'#535f84',
    W:'#fffeeb', w:'#ffe4b8', g:'#c2d5db', G:'#849eb7',
    k:'#ffcf94', h:'#ffedbb', s:'#ec9467', u:'#b65c50', r:'#ff886f',
    b:'#602f37', B:'#974538', c:'#c66b3e', C:'#ec9b49',
    R:'#ad3043', o:'#f55232', O:'#ff892e', Y:'#ffce42', y:'#fff798',
    j:'#103765', J:'#185484', H:'#297db3', l:'#50b9df', L:'#abf4ff',
    v:'#245368', t:'#127e88', T:'#21bcae', a:'#73f9dc',
    i:'#423563', I:'#654788', p:'#9663bd', P:'#db9cfa', q:'#ffcfef',
    m:'#8f3159', M:'#df5278', n:'#ff92a0', N:'#ffc2ac',
    f:'#30685c', F:'#529452', e:'#9fd14c', E:'#d7f975'
  };
  const cache = new Map();
  const round = Math.round;
  const flip = d => d < 0 ? -1 : 1;
  const tick = (s, rate, n) => (Math.floor(s * rate) % n + n) % n;

  // Compile each distinct animation cel once, keeping the anchor in sprite pixels.
  function stamp(ctx, key, x, y, dir, scale, render) {
    let sprite = cache.get(key);
    if (!sprite) {
      const grid = new Map();
      const put = (x,y,c) => {
        if (!paint[c]) throw Error('Unknown pigment ' + c + ' in ' + key);
        grid.set((y+64)*128+x+64,c);
      };
      const rows = (x,y,...lines) => lines.forEach((line,j) => {
        for (let i=0; i<line.length; i++) if (line[i]!=='.') put(x+i,y+j,line[i]);
      });
      render(rows,put);
      const rim = new Set();
      let minX=64,minY=64,maxX=-64,maxY=-64;
      for (const pos of grid.keys()) {
        const px=(pos%128)-64, py=Math.floor(pos/128)-64;
        minX=Math.min(minX,px-1); minY=Math.min(minY,py-1);
        maxX=Math.max(maxX,px+1); maxY=Math.max(maxY,py+1);
        for(const n of [pos-128,pos-1,pos+1,pos+128]) if(!grid.has(n)) rim.add(n);
      }
      rim.forEach(pos=>grid.set(pos,'#'));
      const runs = [];
      for(let j=minY;j<=maxY;j++) {
        for(let i=minX;i<=maxX;) {
          const pos=(j+64)*128+i+64, col=grid.get(pos);
          if (!col) { i++; continue; }
          let w=1;
          while(grid.get(pos+w)===col) w++;
          runs.push([paint[col],i-minX,j-minY,w]);
          i+=w;
        }
      }
      const blit = c => {
        for(const [color,i,j,w] of runs) {
          c.fillStyle=color;
          c.fillRect(i,j,w,1);
        }
      };
      let bitmap;
      if(typeof document!=='undefined') {
        bitmap=document.createElement('canvas');
        bitmap.width=maxX-minX+1; bitmap.height=maxY-minY+1;
        blit(bitmap.getContext('2d'));
      }
      sprite={bitmap,blit:bitmap?null:blit,minX,minY};
      cache.set(key,sprite);
    }
    ctx.save();
    ctx.imageSmoothingEnabled=false;
    ctx.translate(round(x),round(y));
    ctx.scale(flip(dir)*scale,scale);
    if (sprite.bitmap) ctx.drawImage(sprite.bitmap,sprite.minX,sprite.minY);
    else {
      ctx.translate(sprite.minX,sprite.minY);
      sprite.blit(ctx);
    }
    ctx.restore();
  }

  const clothes = {
    // dark cloth, mid-tone, lit seams, detail, neckerchief, shoes
    hero:   'jJHloB',
    chef:   'GgwWtc',
    crew:   'vtTaYJ',
    girl:   'mMnnWm',
    sailor: 'JHlgWb',
    // 沿用旧角色代号，同一位老罗在码头、来客、宴会都穿黄雨衣。
    aunt:   'cCYYyb',
    granny: 'fFegnb',
    father: 'jJHlgx',
    owner:  'xiIYYb',
    youth:  'fFtTOB',
    neighbor:'fFeEyB',
    carpenter:'bBcCwg'
  };

  function resident(r,id,act,phase,blink) {
    const walk=act==='walk', cook=act==='cook', eat=act==='eat';
    const hero=id==='hero', chef=id==='chef', crew=id==='crew', girl=id==='girl',
      sailor=id==='sailor', aunt=id==='aunt';
    const boot=clothes[id][5];
    // 12 帧步态与起伏，走路与颠勺过渡更丝滑，仍只编译一次缓存位图。
    const steps=[0,1,2,2,1,0,-1,-2,-2,-1,0,0];
    const lean=walk ? [0,-1,-1,-1,0,0,0,-1,-1,-1,0,0][phase] : phase<6?0:-1;
    const sy=-18+lean;
    const flick=[0,0,-1,-1,-1,0,1,1,1,0,0,0][phase];
    const armSwing=walk?-steps[phase]*2:0;
    const bob=eat||cook ? (phase>=6?1:0) : 0;
    const top = (x,y,...lines) => r(x,sy+y,...lines);
    const fabric = (x,y,...lines) => r(x,y,...lines.map(row=>row.replace(/[123456]/g,n=>clothes[id][n-1])));

    // Far arm, cuffs and boots, with alternating heel lifts.
    fabric(4-armSwing,sy+3,'11','212','212','112','1#','kk','ss');
    for(const side of [1,-1]) {
      const step = walk ? steps[phase]*side : 0;
      const lift=walk && ((side>0 && phase>=6 && phase<=10)||(side<0 && phase>=1 && phase<=5))?1:0;
      const leg=side===1?1:-5;
      r(leg,-9,'xXddx','xXXdx','xXXXx');
      r(leg+Math.sign(step),-7,'xXXdx','xXXdx','xxXXx');
      r(leg+step,-5-lift,'xXXXx','x'+boot+boot+'cx','b'+boot+'cCcx','xxxXXX');
    }
    // Coats, aprons and the leather waist strap.
    fabric(-6,sy,
      '..#1111111#',
      '.11223333221',
      '1122333333321',
      '1222333333321',
      '1122333333321',
      '1122233333321',
      '1122233333321',
      '1122233333321',
      '1112222222221',
      '1111222222221',
      '.11111111111');
    if(hero) {
      // 主角工装斜背带与铜扣高光，边缘更利落。
      top(-3,2,'#cc#....#c','#cC#...#cc','.#cY#.#cc#','..#cc#cc#','...#cYc#','....#c#');
      top(-6,8,'#bbccbbbbcYb#','#BcCBbcYyBYb#','.bbbB#bb#bbb');
    } else if(chef||sailor) {
      // 老摊主与阿海：围裙明暗褶皱、口袋高光与船员金徽章细节
      top(-3,3,'#w....#w','xw....#w','xgWWWWWwg','xgwWWWwwg','xgwWwwWgg','xgwWWwwgg','xggwwgggG','xGggggggG');
      top(-1,7,'GGGGG','gWwwg');
      if(chef) top(0,2,'cYYc');
      if(sailor) top(0,5,'JgHgJ','JglgJ','JgHgJ','JgHgJ');
    } else if(aunt) {
      // 守灯人老罗：黄雨衣兜帽反光边、双排铜扣与风摆下摆高光
      top(-6,0,'cCCYYYYYYYCcc','cCYyyYYyYYYCc','.cCYyYccYyYc','.ccCYcCCcYc','..ccYCcCYc','...ccYcYC');
      top(-3,5,'b...c..b','C...c..C','....c','..ccCcc','..CYyYC','..ccCcc');
      top(-1,3,'y','C','y');
    } else if(id==='carpenter'){
      // 木工围裙、腰袋和折尺（铜钉高光）。老陈和阿涛在清滩时会一起出场。
      top(-4,2,'B#.....#B','C#.....#C','CCBBBBBCC','cbCCCCCbc','cbCYYCCbc','cbY##CCbc','bbY##bbbb','ccYeCCCcc');
      top(4,4,'xYc','xCc','xYc','xCc','xYc','xCc','xbc');
    } else if (crew) {
      top(-3,3,'Y#..#Y','y#..#y','Y#..#Y','T#..#Y','T#..#Y','xxYwwYxx','xxYccYxx');
    } else {
      top(-2,2,'g#.....#W','wg#...#Wg','.wg#.#Wg','..wg#Wg','...wgW','....g');
      top(-5,7,'bYYYyYYyyYYY','bcCYCcYccCYc');
    }
    if(hero) {
      // 双层橘红头巾尾端随脚步呈波浪飘动，增加高光层。
      const wave2=walk?Math.round(Math.sin(phase*Math.PI/6)):0;
      top(-14,2+flick,'ooRR','..oOYRRR','....ooOoRRR','......oORR');
      top(-11,5+flick+wave2,'..oRRR','.oOYRR','oRR');
      top(-6,0,'RooOOORRooooo','RoooOOYOOooRR','.RRooooRRRRR','...RRRRR');
    } else if(!aunt) {
      fabric(-5,sy,'.55555555555','..155555551','...1115511');
    }
    // Hair behind the cheeks.
    if(id==='granny') {
      top(-10,-15,'...Ggwgg','..GgWWWgg','.GgwWWwwgg','.GgggggGGg','..GGGGGGG','...ooRR');
      top(-9,-10,'.gggg','.Gggg','GGggg','GGggg','.GGgg','.GGGg','..GGg','...GG');
    }
    if(girl) {
      top(-9,-9,'bbbbbb','bBcbBb','bBbbBb','bBbbBb','bbBbbb','.bBBbb','.bBbbb','..bBbb','...bb');
      top(-12,-10+flick,'.bBccbb','bBcCCcb','bBcCCb','bBccb','bBccB','bBBbB','.bBbb','..bb');
    }
    // Skin, independent eye highlights, cheeks and mouth.
    const face=(x,y,...rows)=>top(x,y,...(sailor?rows.map(row=>row.replace(/[hksu]/g,c=>({h:'k',k:'s',s:'c',u:'B'}[c]))):rows));
    face(-7,-12,
      '..ussssssssss',
      '.uskkkkkkkkkss',
      'uskkkhhhhhhhkks',
      'uskkkhhhhhhhhkk',
      'uskkkhhhhhhhhkk',
      'usskkhhhhhhhhkk',
      'uskkkhhhhhhhhkk',
      'usskkkhhhhhhhkk',
      '.usskkkhhhhhkks',
      '..usskkkkkkkks',
      '...usskkkkkks',
      '.....uussuus');
    top(-7,-6,'ssku','skku','uskx');
    top(-2,-8,'xx......xx');
    if(blink) top(-2,-6,'###....###');
    else top(-2,-7,'#W.....#W','##.....##','xx.....xx');
    top(-3,-4,'rr.......r');
    top(2,-3,eat&&bob?'bb':chef?'suu':'ub');
    if(hero) {
      top(-9,-15,
        '....xxxxxxxxxxx',
        '..xXddddXXXddXXXx',
        '.xXXddXXxxXXdXXXxx',
        'xXddXXXxxxXXXxxXXx',
        'xXXXxxXxxXXxx.xx.x',
        'xXXxxXxxXXxx...x',
        'xXxxXxxx..x',
        'xxXxxxXx',
        'xXxxx.Xx',
        '.xx...x',
        '.xx',
        '..xx',
        '...xxx');
      top(-10,-9+flick,'xXx','xXXXx','.xXXx','..xxx','..xx','...x');
      top(-9,-18,
        '......RooOOOO',
        '....RoOOOYYOOOo',
        '..RoOOOYOOOooooo',
        '.RoOOOOoooooRoooR',
        'RoooooRRRRRRRRRRRR',
        'RRRRRoooOOOOOOOYOO',
        'RooooOOOOYYOOOOooo',
        'RoooRRRRRRRRRRRRRR',
        '.RRR');
      top(-12,-11,'oOOoo','RoOoR','RRRRR');
      top(-12,-10+flick,'RRoo','.Roo','..RR','...R');
      top(-5,-7,'YY','Yy');
      top(3,-13,'yY','YO');
    } else if (chef) {
      top(-8,-13,
        '..Gggggggggggg',
        '.GgWWWWWWWWWWgg',
        'GgwWggggWggggWgg',
        'GgggGg......gGgg',
        'GggGg.........gg',
        'GgGg',
        'GGGg');
      top(-9,-18,
        '...XgggXggggXggg',
        '..XgWWgWWWWWgWWWg',
        '.XgWWWWWWWWWWWWgg',
        '.XggWWgWWWWWWgggG',
        '..XGgggggggggggG',
        '...XgWWWWWWWWWg',
        '...Xggggggggggg');
      top(-2,-9,'WWg....gWW','gg.....ggg');
      top(-5,-5,'gG....ss','gg..gWsugWg','ggggWWWgWWWg','.gWWWg#ggggg','..ggggbgggg','...gWWWwgg','....gwggg','.....ggG');
    } else if(crew) {
      top(-8,-15,
        '....vvtttvtvv',
        '..vttTaTTttTvt',
        '.vtTaTTTTtTTttv',
        'vTtTTTttTttttvvv',
        'vtTTttvtttttvvvv',
        'vtttvtvvtvv...vv',
        'vttvvvv.vv',
        'vvtvvv..v',
        'vvvvv');
      top(-9,-15,'...xxxxxx##x####','..xYJlLllJ#JlLlJY','.xOYJlllJJ#JllJJY','xYOOxJJJxxxxJJJxO','YOOO###########','OOO');
      top(-9,-13,'xY','xY','xY','xC','xC','xO','xO');
    } else if(id==='carpenter'){
      top(-9,-15,'.....xXXGGGXXx','...XGGGggGGGXXXx','..XGGgGGGggGGGXXXx',
        '.xXGGGGGXXXXXxxxXXx','.XGGGgGxXx.xxx..XX','.GGGxGG..x','xGggX','XGggX','XGGGX','XgGG');
      top(-9,-13,'....xXGGGGXGXXx','..xwwwwwwwwwwwwgx','xWggwwggwwggwwggx',
        'XggXXgXXxgXXxgXX','xww...');
      top(-9,-10,'Yc','Yc','Cc','Yc','Yc','cw');
      top(-3,-4,'..xXXXx','XGGG#GggG','.XX....XX');
      top(0,-1,'XXGgXX','..XGX');
    } else if(id==='neighbor') {
      // 街坊的葱绿短衫和红色针织帽。沿用街坊的步幅、眨眼和吃饭动作。
      top(-8,-12,'...bxxxXXXXxxx','..bXXdddXXXXxxX','bbXXdXx.XXXXXX','bXXxx.........x','bXXx','bxx','bx');
      top(-9,-17,'......bbbbbb','....bRRRoorRRb','...bRooOoOoooRb','..bRoOoOoOooORRb',
       '.bRooOoOoOooORRRb','bRRRRRRRRRRRRRRRRb','bRoOoOoOoOoOoOoORb','bRRRRRRRRRRRRRRRRb','.bb');
      top(-6,-12,'fEEf','FEeF','ffef');
      top(-5,-4,'sC..','ss..');
    } else if (girl) {
      top(-8,-16,
        '.....bBBBBBbb',
        '...bBccCCccBBb',
        '..bBcCCCCCCCcBb',
        '.bBCwCCwCCCCccBb',
        'bBCwCCCccCcCCcBb',
        'bBcCccBcBccBccBb',
        'bBcccBBbBcB.BcBb',
        'bBccBB..Bb...BB',
        'bBccBb..b.....B',
        'bBcBb',
        'bBBb',
        '.bBb',
        '..bb');
      top(-9,-14,'.Ww','WwYw','wYyw','.ww');
      top(-6,-4,'W','Y');
    } else if (sailor) {
      top(-8,-13,'..bbBBBBBBBBbbb','.bBcccccCCCCcBbb','bBcBBBBBBBBBBBBb','bBBBBBbbbbbbbbbb','bBbbb.........b','bBBb','bBBb','bbb');
      top(-8,-17,
        '....Gggggwwwggg',
        '..GgWWWWWWWWWWgg',
        '.GgWWWWWWjYjWWWgg',
        'GgggWWWWjYYYjWWgg',
        'GggggggggjYjggggG',
        'jjJJJJJJJJJJJJJJJJJ',
        'jjjjjjjjjjjjjjjjjj');
      top(-4,-4,'b.....CC','bb..bbbbbbB','bBBbbb..bbb','.bBBbCbbCb','..bBBBBBb','...bbbbb');
    } else if(id==='father'){
      top(-8,-15,'....XGgggGGG','..XGgWggggggGG','.XGggggggGgggGG','XGggggGGGGGGgggX','XGGgGGGGG.....GG','XGggG..........G','XgggG','XGgGg','.GGG');
      top(-3,-9,'GggG...Ggg');top(-3,-4,'.....ss','.GGggggggG','GggG..Gggg','.GG.uu.GG','...ggggg');
      top(-4,3,'..gg','..g','..gYyG','..g','..g','..gYyG');
    } else if(id==='owner'){
      // 与钱万顺的对白立绘一致，向后梳的头发、紫色风衣、金色滚边与袖扣高光。
      top(-9,-17,'.....########','...##xXXXXXXxx##','..xxXddddXXXXXXx#','.xxXddXXXXxxxxxxx#','xxXddXXxxxx###xxx#','xXXXxxxx##...###x','xXXxxxx#........#','xXxxx#....','xXxxx','xxXx','xx#');
      top(-4,-9,'xxx##....##','...xxx..xx');top(-1,-3,'..bbbbbb','.bWWWWWb','..bbbb');
      top(-6,0,'.ip...ix...YI','.iIY...i..YiI','..iiY..i.YII.','..YIiY.iYIpY','..iYIYYyIIYI','..YIp.YYiYI','..iYI.IIYI','..iY...YiI');
      top(-1,3,'yY');
    } else if(id==='youth'){
      top(-9,-16,'.....bBBccBcbb','..bBBCcCCccBBbb','.bBcCccBBcBbBbbb','bBCccccbbBBbbbbb','bBccBBb...bbb.bbb','bBbbcBb....b..bb','bbb.bb..........b','bBbb...........b','bbb','bb');
      top(-7,-7,'Ll...','l....','.....','...l.','...L.');top(-7,0,'..OOOoOOoOOOoO','..oooOOOOoOooo','...ooOoOOOOOO','.....oOOooo');
    } else if(aunt) {
      top(-9,-17,
        '.....x......x',
        '....xx##..x#x..x',
        '..xx#xx####xx##x',
        '.##XXxxxxxXXxxx##',
        'x#XXXXxxXXXxxxxxx#',
        'xxXXXxx##xxx###xx#',
        'x#xxx##xx#x##x##xx',
        '###xxx##.xx##..##x',
        'xx##x##...x#....#',
        '.x##x#....x.....#',
        '.#xx#',
        '..##');
      top(-3,-8,'..xx....xx','.....s','.....k','.....k','.uu.....uu');
      top(-1,-3,'...ubb');
      top(-8,-1,'cCYyY','cCYYyY','ccCYY','..ccC');
    } else {
      top(-8,-15,
        '....Gggwwwwgg',
        '..GggwwWWWWwwg',
        '.GgWWWWWggwWWwg',
        'GgwWWwwggggwWwwg',
        'GggwwgggGGGggggg',
        'GgGggggG.....Ggg',
        'GggGGgg.......GG',
        'ggGGgg.........G',
        'ggGgg',
        'GGGg',
        '.GGg');
      top(-6,-9,'.....gg.....gg','...Xx..x..x..x','..xW#W..xx.#Wx','..x.##.x..x##x','...x..x....xx','....xx.uu');
      top(-6,0,'nMMnnnMMnnnn','MnnMMnnnnMMM','.MnnnMMnMMM','..nnn');
      top(-5,-4,'Y','y');
    }

    // The nearer hand carries the pan or bowl during a meal.
    if(cook||eat) {
      // 12 帧颠勺：下压蓄力 -> 抛锅翻鱼 -> 绿葱花与油星微闪 -> 稳稳落锅。
      const lift=cook?[0,1,1,0,-1,-2,-2,-1,0,0,1,0][phase]:bob?-2:0;
      const toss=cook?[1,1,2,4,6,7,6,4,2,1,1,1][phase]:0;
      const y=sy+6+lift;
      fabric(-6,sy+3,'#1321','#12321','#1222211','.1123333','.1111222');
      r(-3,y,'xXXx#','dxkkkss','xXssssk');
      if(cook) {
        r(2,y,'.bccBBx','..bbbxxXXXXXdxxX','......xjJHHHHJx','.......xxjjjxx');
        if(phase>=4&&phase<=7)r(8,y+4,'..O.Y','oOYyO');
        r(9,y-toss,phase>=4&&phase<=6?'eYceEw':'Yceew',phase>=4&&phase<=6?'wOOYEF':'cwOOYF');
        if(phase===5||phase===6)r(11,y-toss-2,'y.E');
      } else {
        r(2,y-2,'..WWWw','gWWWWWWg','jJHlHHJj','.jJHHJj','..xjjx');
        r(6,y-6-lift,'b','cb','.cb','..cb','...c');
      }
    } else {
      const ax=-6+armSwing, y=sy+3+(Math.abs(armSwing)>2?-1:0);
      fabric(-7,sy+2,'.##11','#12231','#12332','#12222','.11221');
      if(!aunt){
        fabric(ax-1,y+2,'#12321','#12321','#11221','#11111','.4545#');
        r(ax,y+7,'skkk','skhk','.ss');
      }else{
        fabric(ax-2,y,'#12321','#11221','.4545#');
        r(ax-1,y+3,'skkk','skhk','.ss');
        // 手提灯的提梁跟着手，灯芯在行走时轻微摇晃。
        const fx=ax-3+(walk?Math.sign(armSwing):0);
        r(fx,y+4,'...bbb','..b...b','.b.....b','..bCCCbb','.bcYYYcb','bcccCcccb','bYyyYyyYb',
          phase%3?'bYyWWWyYb':'bYYyWyYYb','bcYyyyYcb','.bccCccb','..bbbbB');
      }
    }
  }

  function person(ctx,id,x,y,dir=1,t=0,action='idle',scale=1,portrait=false) {
    if(!Object.hasOwn(clothes,id)) id='hero';
    if(!['walk','cook','eat'].includes(action)) action='idle';
    const offset=Object.keys(clothes).indexOf(id)*0.71;
    const phase=tick(t+(action==='idle'?offset:0), action==='walk'?14:action==='idle'?5:11,12);
    const blink=!portrait&&tick(t+offset,12,44)>=42;
    stamp(ctx,'p'+id+action+phase+Number(blink),x,y,dir,scale,
      r=>resident(r,id,action,phase,blink));
  }

  function diver(ctx,x,y,dir=1,t=0,scale=1,act='swim') {
    const mode=act==='cast'||act==='hurt'?act:'swim';
    const phase=tick(t,mode==='cast'?14:12,12);
    stamp(ctx,'d'+mode+phase,x,y,dir,scale,r=>{
      // 12 帧丝滑打腿；甩杆(cast)前倾出臂发力，受击(hurt)后仰紧缩抖动闪白。
      const kick=mode==='hurt'?[-1,1,-2,1,-1,0,1,-1,2,-1,1,0][phase]:[0,1,3,4,3,1,0,-1,-3,-4,-3,-1][phase];
      const leanY=mode==='hurt'?-2+(phase%2):mode==='cast'?1:0;
      const leanX=mode==='hurt'?-2+(phase%3===0?-1:0):mode==='cast'?2:0;
      for(const leg of [-1,1]) {
        const k=leg*kick;
        const foot=leg*2+k+(mode==='hurt'?leg:0);
        const ankle=leg*2+Math.round(k/2);
        if(k>0) {
          r(-23,foot-2,'........xjJ','......xjlHx','...JHllHjxx','.JHlLHjxx','JHJJjx','jjx');
        } else if(k<0) {
          r(-23,foot-2,'jjx','JHJJjx','.JHlLHjxx','...JHllHjxx','......xjlHx','........xjJ');
        } else {
          r(-23,foot-1,'JHlLlHHHjjx','jJHlllHHHxx','..jJHHjjxx','.....xxx');
        }
        r(-16,ankle-2,'..xxxxxxx','.xJHHJJjxx','xJJJjjjxxx','.xxxxxxx');
        r(-11,leg*2-2,'..xxxxx','xJHHJJJJjx','jJJJJjjjxx','xjjjjxxxxx');
        r(-17,foot-1,'oOYk','RoOo','RooR');
      }
      // 潜水服躯干与金属背带细节
      r(-7+leanX,-5+leanY,
        '...xxxxxx',
        '.xJJJHHHHHHHJJj',
        'xJJjjJJlJJJJjjjx',
        'xjjjxjjjjjjjjxjjx',
        'xJJJxJlllllHJxJJjx',
        'xJjjxJJHHHHHJxJjjx',
        'xjjjYjjjJJJJjYjjjx',
        'xxxxCxxxxxxxxCxxx',
        '.xxxBxxxxxxxBxx');
      // 氧气瓶高光与阀门金属件
      r(-10+leanX,-9+leanY,
        '...CCCCCCCCCC',
        '.wYyyxYYYYyxYYC',
        'kYyyYxWWYYYxYYOgg',
        'wYYYYxOOOOOxOOOGGX',
        '.kOOOxOOOOOxOOOdXx',
        '..RcBxBBBBBxBBbxx',
        '.....x.....x');
      // 飘动橘红头巾、高清护目镜反光、呼吸阀与动作手臂
      const scarfY=mode==='cast'?-6:mode==='hurt'?-3:-5+(phase<6?0:-1);
      r(2+leanX,scarfY+leanY,'RRoooOO','..RRrOo','....RRR');
      r(5+leanX,-10+leanY,
        '....Rooooooo',
        '..RoOOOYYOOOOo',
        '.RoOOOyYOOOOooo',
        'RooooOOOOooooooR',
        'RRRooRRRRRRRRRRR',
        'xXXX####xxxxxxx#',
        mode==='hurt'?'xXxxjJl#WWWWWW#WH':'xXxxjJl#lWWWll#lH',
        mode==='hurt'?'xJllJl#WWWWWW#WJ':'xJllJl#LWLLlHl#LJ',
        'xjjjjj#LLlHHJl#Hj',
        'xXXxx#k#######s#',
        'xxXx#skkkrrkkku',
        '.xx#skkksxxxxxx',
        '..xxussuxdGXdGGx',
        '...xuxxxxXXXdGGx',
        '....xxx..xxxxxx');
      r(6+leanX,1+leanY,'xx..xxx','xX..xXd','xX..xXd','xx..xxd','.xxxxx');
      if(mode==='cast'){
        // 甩杆/出招前伸张臂 + 手腕高光发力点
        r(3,1,
          'xxJHHHj',
          'xJJHHHJxxjjJHHJ',
          '.xJJJJJJJJHHllJOOYskhhk',
          '..xxjJJJJJJJJJYYOskkhk',
          '....xxxxxxxxjjjOosssk',
          '.............xxxxxx');
      }else if(mode==='hurt'){
        // 受击双臂收紧护胸
        r(0,0,
          'xxJHHHj',
          'xJJHHHJx',
          'xJJJJjOOOksk',
          '.xjjjYOOsskk',
          '..xxxxOosss');
      }else{
        r(2,1,
          'xxJHHHj',
          'xJJHHHJx',
          '.xJJJjjxx',
          '..xxjJHHJJjjOOOkskhhk',
          '...xxjJJJJjjYOOskkhk',
          '....xxxxxjjjOooossk',
          '........xxxxxxxx');
      }
    });
  }

  function fish(ctx,id,x,y,dir=1,t=0,scale=1) {
    id=Number(id);
    if(!Number.isInteger(id) || id<0 || id>3) id=0;
    const phase=tick(t,9,8);
    const wave=[0,-1,-1,0,0,1,1,0][phase];
    const wide=[0,1,2,1,0,1,2,1][phase];
    stamp(ctx,'f'+id+phase,x,y,dir,scale,r=>{
      if(id===0) {
        // Silver shad. A cold back, white belly and a broken gold lateral line.
        r(-12+wide,-4+wave,'lH','JllH','.JllH','..JHHJj','...JJHHl','..JlHlJ','.JllH','JllH','lH');
        r(-3,-6,'..lH','..lHH','.JlllH','JHHHHHH');
        r(-7,-4,
          '......JHHHHHJ',
          '....HHlllllllHH',
          '..JlLaLWLlLlLlHl',
          '.HllTllHllHlHLYW#',
          'JHlllYyYyyyYlW##W',
          '.lLWLLLHHlLWLgggLW',
          '..gWWggllWWWWWgg',
          '...GGgWWWWWWWGg',
          '......GGggggG');
        r(-2,-1+wave,'JHlH','JHllL','..HH');
        r(-4,4,'GH','JH');
      } else if (id===1) {
        // Tangerine bream. Bright scales, comb-like dorsal fin.
        r(-14+wide,-5+wave,
          'oO','ROYOO','.RoOYOC','..RoOoR','...RoOOR','....RooRR',
          '...RoOoR','..RoOoR','.RoOOC','RoOO','oO');
        r(-6,-8,'....o..Oo','..o.Oo.OOoo.R','.RoOOoOOOooRoR','RooooooooooooRR');
        r(-5,4,'RooooORRo','RoOoRRRo','RooR','.R');
        r(-9,-6,
          '......RrooooRo',
          '....RoOOYooYYOoR',
          '...oOYOYOYOOoOoOR',
          '..oOOYrOOYrrOOYOkO',
          '.oOOoOYkoOOoOYkOOOYO',
          'ooOYoOOoOYOoYOOYW#yO',
          'RoOooROOYYOkwOOW##yO',
          '.RoOOroOOoOkkyOrOOOkW',
          '..RRookOkkywkkOrOkky',
          '...RrrkwwwwwwwkOkwk',
          '....urkkwwWWWwwwkr',
          '......uskkkkkkks');
        r(-3,-1+wave,'..RoO','RoOYY','RoOO','.RR');
      } else if (id===2) {
        // Moon squid. Loose tentacles stream behind the body.
        r(-14,-6+wave,'Pp','..PPp','....qPPPp','.......PpPp');
        r(-12,-2-wave,'..PPqqPpPP','PqPPppIp');
        r(-14,2+wave,'.....pPPPpp','...qPPp','..Pp','qP');
        r(-10,4-wave,'....PpPp','..Ppp','PPp');
        r(-7,-7,
          '.....pPp',
          '..pPPqqqPp',
          '.pPqPpppPqPpp',
          '.PppPqqqWqqqqPp',
          'pPqqqWqPqqqWqqPpp',
          'pWWqPqqqqPqqPqPqPp',
          'P##WqPPPPqPqPqPPppP',
          'P##WqpppPpPPPPppPIp',
          'pWWqpPPpppPpppIpI',
          'IpPqppppppIpppI',
          '.IppPpIIIIpPI',
          '..IpPPPPppp',
          '....pPpII',
          '......I');
        r(-5,4+wave,'PPPpp','..Pp');
      } else {
        // Gold lanternfish. The lure is part of the silhouette, never a HUD marker.
        const glowBulb=phase%4<2;
        r(-14+wide,-4+wave,'Y','yYC','YyYC','..YYYCC','...OYOOO','..YYYCC','YyYC','yYC','Y');
        r(-6,-6,'..OyYCYC','.OYOYoYOYC','OYOYOOOCOO');
        r(-4,4,'OYoYOYO','YoYOY','OCY');
        r(-9,-5,
          '.......COOOOOC',
          '.....OYYyYYYYYO',
          '...OYYywYyYyyYyO',
          '..YYwwYYCCYOYYYyY',
          '.CYYYOYOOYOYYYyWWW',
          'OYYCCOBBYOOOYYW##W',
          'COYyYyOOYOYOOYW##yC',
          '.OYYOCCOYYyYYYOYyYCY',
          '..COYYyyyyywwYYCCYO',
          '....COyywwwwwYYOOO',
          '......COYYYYyyOOC',
          '........COOOOOC');
        if(glowBulb)r(-4,-2,'yW','.y');
        r(-3,-1+wave,'..YO','YYyY','OYyY','COO');
        r(2,-9,'...YYYYYY','..YC.....Y','.YO......YO',glowBulb?'CO......WWyY':'CO......yWyY',glowBulb?'........yWyO':'........YyyO','.........OC');
      }
    });
  }

  // 14×14 interiors, plus a one-pixel border. A common foot on the
  // serving bowls keeps even the most different recipes visually related.
  const bowl = [
    'gwWWWWWWWWWwwg',
    'jJllHllllllHjj',
    '.JHLLLHHlHlHj',
    '.jHGgHgHgHGHj',
    '..jJJHHHHJJj',
    '...xjjjjjjx',
    '....GggGGG'
  ];
  const badges = {
    coin:[
      '....CCCCCC',
      '..OCYYyYYYCO',
      '.OYyWWYYYYyOC',
      '.OYyYCCCCYyYB',
      'CYyYCYyyOCYYOB',
      'CYyyCYyYOCYYOB',
      'CYyYCYyYOCYYOB',
      'CYYYCYyYOCYYOB',
      'CYYYCYYYOCYYOB',
      'OYYYOCCCCYYOCB',
      '.OYyYYYYYYOCB',
      '.COYYYYYYOCCB',
      '..bCOOOOCCBb',
      '....bbbbbb'
    ],
    bag:[
      '....bccccb',
      '...bc....cb',
      '..bCCCCCCCCb',
      '.cCYYwwYYCCCc',
      '.cCCYYYYCCccc',
      'bBccCCCCcBbbBb',
      'bBBbbbbbbbBCCb',
      'cCCccCYycCCcCb',
      'cCccbCYObccBCb',
      'bcBCcccccccBcb',
      'bcBcCCCCCccBcb',
      'bBBcccccccBBBB',
      '.bBBbbbbbbbbB',
      '..bbbbbbbbbb'
    ],
    sun:[
      '......YY',
      '.YY...YY...YY',
      '.YY........YY',
      '....OYYYYO',
      '...OYYyyyYO',
      '...YYYyyYYO',
      'YY.YyyWYYYO.YY',
      'YY.YyYYYYYO.YY',
      '...OYYYYYOC',
      '...COYYYOOC',
      '....OCCCCO',
      '.YY........YY',
      '.YY...YY...YY',
      '......YY'
    ],
    moon:[
      '.....gWW',
      '...gWWW',
      '..gWWW.....y',
      '.gWWW.....yWy',
      '.gWWW......y',
      'gWWWw',
      'gWWWw.....L',
      'gWWWWw',
      'gWWWWWww....ww',
      '.gWWWWWWWWWWg',
      '.GgWWWWWWWWgG',
      '..GggwwwwwgG',
      '...GGggggGG',
      '.....GGGG'
    ],
    net:[
      '......CCCCC',
      '.....CYYyyYC',
      '....CYaaLaaYC',
      '....CYTtttTCY',
      '....CYtatatTC',
      '....cCtttattC',
      '....bCYtatatC',
      '....bcCYaaYC',
      '....CbbCCCC',
      '...CYb',
      '..CYb',
      '.CYb',
      'CYb',
      'bb'
    ],
    book:[
      '..ccccccccccc',
      '.cYYYYYYYYYYC',
      '.YooORooOooOc',
      '.YRYYyyyyYYOc',
      '.YRoORyOOOoOc',
      '.YRooyWyoooOc',
      '.YRoORyOORoOc',
      '.YRYYyyyyYYOc',
      '.YROOOOOOOoOc',
      '.cRRRRRRRRRRb',
      '.bggwwwwwwww',
      '.cwwWWWWTTWw',
      '.bBBBBBBTTBBb',
      '........tt'
    ],
    lamp:[
      '......Y',
      '.....C.C',
      '....C...C',
      '...bCCCCCb',
      'OO..RYYYYR',
      'RYOOYYyYyyY',
      '.OYooYwYyW#Y',
      '..oYYyWYyYyYO',
      '.OYOoYwYyYYO',
      'RYO.oYYYOOO',
      'Oo..bCCCCb',
      '......Y',
      '.....oOo',
      '.....RRR'
    ],
    bowl:[
      '....W....g',
      '...g....g',
      '....W....W',
      '.....g..g',
      '...ggwwwwgg',
      '.gYYyCYeYyyYg',
      'wCYOFyOwYFFYCw',
      ...bowl
    ],
    shell:[
      '....nq..qn',
      '..nnqWqqWqnn',
      '.nWqWqnnqWqWn',
      'nqqnWqnnqWnqqn',
      'nWqnqWqqWqnqWn',
      'nqqnqWqqWqnqqn',
      '.nqnMqnqMqnnM',
      '.MnnMqnqMnnM',
      '..MnMqnqMnM',
      '...MnMMMnnM',
      '....MMnnMM',
      '....qqWWqq',
      '...nqqnnqqn',
      '...MMMMMMMM'
    ],
    anchor:[
      '.....gggg',
      '....gW..Wg',
      '....gW..Wg',
      '.....GggG',
      '...gggWWggg',
      '..gWWWWWWWWg',
      '......gW',
      '.g....gW....g',
      'gWg...gW...gWg',
      'GWgg..gW..ggWG',
      '.GWg..gW..gWG',
      '..GWWgWWgWWG',
      '....GgWWgG',
      '......GG'
    ],
    heart:[
      '',
      '..nnn....nnn',
      '.nWWnn..nnnnn',
      'nWWnnnMMnnnnnM',
      'nWnnnnnnnnnnnM',
      'MnnnnnnnnnnnnM',
      'MnnnnnnnnnnnMM',
      '.MnnnnnnnnnMm',
      '..MnnnnnnnMm',
      '...MnnnnnMm',
      '....MnnnMm',
      '.....MnMm',
      '......Mm'
    ],
    dish0:[
      '.........g',
      '....g...g',
      '...g.....g',
      'EE......yY',
      '.ee..Fe.YYy',
      'COFFFEOeFFOOC',
      'YYOYcYOcYOYw#O',
      '.COYcOOcOOOOCc',
      'YYoOOcooOoCcrO',
      'wCccccccccCCww',
      'gWWWWWWWWWWWgg',
      '.GGgggGGgggGG',
      '..jJHHHHHHJj',
      '....jjjjjj'
    ],
    dish1:[
      '........YYyY',
      '.....F.YWYWYY',
      '....eF.YYYYYY',
      '..OoRokOrYyY',
      '.kOokOOkoOrOr',
      'gWkookOOkOoOWg',
      'wWgWWWeeEgWWww',
      ...bowl
    ],
    dish2:[
      '.........C..C',
      '....g...C..C',
      '...g...C..C',
      '....g.EexCx',
      '...xxXdXx#xx',
      '.xXdxxxqPpXdX',
      'xXxgnXdpPqPdXx',
      ...bowl
    ],
    dish3:[
      '...g.....g',
      '....g...g',
      '...g.....g',
      '....e.F',
      '..YYYYFYYyYY',
      '.YyYWYYOYYyYy',
      'YYwwYYEyYwwYyY',
      ...bowl
    ],
    dish4:[
      '.....g....ee',
      '....g....FF',
      '.....g..EEFF',
      '...CYCbcbCYYc',
      '..YccwYYckkYY',
      '.wWwYkCYkYYkWg',
      'gwWWWWwWwWWWWg',
      ...bowl
    ],
    dish5:[
      '....a....P',
      '...t....I',
      '..pP...PI..a',
      '...a...t..T',
      '...PqqpTTTt',
      '.pIvTPqPtviPI',
      'IiTaTtTtPIqPpi',
      ...bowl
    ]
  };

  function icon(ctx,id,x,y,scale=1) {
    if (!Object.hasOwn(badges,id)) return;
    stamp(ctx,'i'+id,x,y,1,scale,r=>r(-7,-7,...badges[id]));
  }
  // A few span tools for the larger fish. Their palettes are shared with
  // the tiny fish so a school remains coherent at different depths.
  function shapes(p) {
    function dot(x,y,w,h,c) {
      for(let j=-h;j<=h;j++) {
        const width=round(w*Math.sqrt(1-(j/(h+.18))**2));
        for(let i=-width;i<=width;i++) p(x+i,y+j,c);
      }
    }
    function line(x1,y1,x2,y2,c) {
      const steps=Math.max(1, Math.abs(x1-x2), Math.abs(y1-y2));
      for(let i=0;i<=steps;i++) p(round(x1+(x2-x1)*i/steps),round(y1+(y2-y1)*i/steps),c);
    }
    function wedge(x1,y1,x2,y2,x3,y3,c) {
      const steps=Math.max(1, Math.abs(x1-x2),Math.abs(y1-y2));
      for(let i=0;i<=steps;i++) {
        line(round(x1+(x2-x1)*i/steps),round(y1+(y2-y1)*i/steps),x3,y3,c);
      }
    }
    return {dot,line,wedge};
  }

  function puffer(ctx,x,y,dir=1,t=0,scale=1) {
    const phase=tick(t,8,12);
    stamp(ctx,'pf'+phase,x,y,dir,scale,(r,p)=>{
      const {dot,line,wedge}=shapes(p);
      const wave=round(1.7*Math.sin(phase*Math.PI/6));
      const pump=wave>0?1:0;
      const tip=-19+Math.abs(wave);
      wedge(tip,-6+wave,tip,6+wave,-7,0,'R');
      wedge(tip,-5+wave,tip,4+wave,-7,0,'O');
      for(let i=-4;i<=4;i+=4) line(tip,i+wave,-9,0,'Y');
      dot(2,0,15,14+pump,'B');
      dot(2,-1,14,13+pump,'o');
      dot(2,-2,13,12+pump,'O');
      dot(3,4,13,9+pump,'k');
      dot(4,4,11,8+pump,'w');
      dot(4,4,10,6+pump,'W');
      dot(1,-4,13,9+pump,'O');
      dot(0,-6,11,7+pump,'Y');
      dot(-3,-8,6,3,'y');
      for(let i=0;i<16;i++) {
        if ([0,1,8,15].includes(i)) continue;
        const a=i*Math.PI/8, co=Math.cos(a), si=Math.sin(a);
        const tx=2+round(co*(17+(i%2))), ty=round(si*(17+pump));
        const xb=2+round(co*12), yb=round(si*(12+pump));
        const dx=round(-si*2),dy=round(co*2);
        wedge(xb-dx,yb-dy,xb+dx,yb+dy,tx,ty,i<8?'C':'o');
        wedge(xb,yb,xb+dx,yb+dy,tx,ty,i<8?'w':'Y');
        line(xb,yb,tx,ty,i<8?'W':'y');
      }
      for(const [i,j] of [[-9,-4],[-4,-8],[1,-6],[-5,-3],[-2,0],[2,2],[6,-9]]) {
        r(i,j,'OYY','oOY','.Ro');
      }
      dot(11,-2,4,5,'b');dot(11,-2,3,4,'W');
      dot(12,-2,2,3,'#');
      if(phase===9) r(7,-6,'..YYYYY','.YYYYYYY','YYYYYYYY','YYYYYYYY','xXXXXXXx','xxxxxxYY','.YYYYYY','..YYYY');
      else r(11,-4,'WW','W','..l','.ll');
      r(9,3,'Mnnn','nnM');
      r(15,1,'rnnM','Mrrrn','.bbR','MrrrM','.RRM');
      wedge(-10,1+wave,-9,7+wave,2,3,'b');
      wedge(-10,wave,-8,6+wave,2,3,'o');
      for(let j=1;j<=5;j+=2) line(-9,j+wave,0,3,'Y');
      r(-1,3,'kww','ss');
    });
  }

  function angler(ctx,x,y,dir=1,t=0,scale=1) {
    const phase=tick(t,9,16);
    stamp(ctx,'af'+phase,x,y,dir,scale,(r,p)=>{
      const {dot,line,wedge}=shapes(p);
      const wave=round(3*Math.sin(phase*Math.PI/8));
      const pulse=phase<8;
      const tx=-45+Math.abs(wave);
      // Forked tail and folds of violet membrane.
      for(const side of [-1,1]) {
        wedge(tx,side*15+wave,tx+5,wave,-16,1,'i');
        wedge(tx+1,side*13+wave,tx+6,wave,-16,1,'I');
        for(let i=0;i<4;i++) {
          const xx=tx+6-2*i, yy=side*(i*4+1)+wave;
          line(xx,yy,-18,1,'P');
          line(xx,yy+side,-18,2,'p');
          r(xx-1,yy-1,'aLL','TLa','tt');
        }
      }
      // A scalloped fringe underneath, and a comb of bioluminescent spines.
      for(let i=0;i<6;i++) {
        const xx=-20+i*6, yy=-11-round(10*Math.sin(i*.47))+(wave<0?-1:0);
        wedge(xx-2,-4,xx+11,-7,xx-5,yy,'p');
        wedge(xx-2,-3,xx+11,-7,xx-4,yy+3,'I');
        line(xx-5,yy,xx+7,-5,'P');
        r(xx-6,yy-1,'aLL','TTa');
      }
      for(let i=0;i<5;i++) {
        const xx=-15+i*6, yy=24+round(5*Math.sin(i*.6));
        wedge(xx,14,xx+10,14,xx-3,yy,'i');
        wedge(xx,14,xx+8,14,xx-2,yy-1,'p');
        line(xx-2,yy,xx+8,14,'P');
      }
      // Body silhouette, belly and reflective shoulder.
      dot(7,4,35,22,'#');dot(8,3,34,22,'i');
      dot(6,1,33,20,'j');dot(7,-1,30,18,'J');
      dot(10,-3,26,16,'H');dot(11,-5,24,14,'J');
      dot(13,-7,22,12,'H');
      dot(15,-12,17,6,'l');dot(15,-13,13,4,'L');
      dot(19,3,22,15,'J');dot(26,5,14,13,'j');
      dot(23,15,20,11,'x');dot(24,16,19,10,'I');
      dot(24,15,18,9,'p');dot(24,15,17,7,'P');
      dot(23,14,17,6,'m');dot(26,14,15,5,'b');
      // The smile is tipped upward at the corner, with miniature uneven fangs.
      wedge(16,9,40,10,39,14,'#');
      dot(31,13,12,4,'#');
      for(let j=0;j<6;j++) {
        const k=22+j*4;
        wedge(k,10,k+2,10,k+1,13+(j%2),'g');
        line(k+1,10,k+1,12,'W');
        if(j<5) wedge(k+1,17,k+3,17,k+2,15,'W');
      }
      r(39,7,'vttl','TlllL','tlLl','vttt');
      for(let j=0;j<3;j++) line(12+j*4,20+j,18+j*4,23+j,'I');
      // Suspended lure, moving separately from the tail.
      const bulbX=39+round(wave*.5),bulbY=-16+round(wave*.5);
      for(let i=0;i<=40;i++) {
        const a=i*Math.PI/40;
        const px=round(16+(bulbX-16)*(.5-.5*Math.cos(a)));
        const py=round(-16-14*Math.sin(a));
        r(px-1,py-1,'jTl','jTl','jTl');
      }
      dot(bulbX,bulbY,5,6,'t');
      dot(bulbX,bulbY,5,5,'a');
      dot(bulbX,bulbY,4,5,pulse?'y':'Y');
      dot(bulbX,bulbY,pulse?4:3,4,'y');
      dot(bulbX-1,bulbY-1,pulse?3:2,3,'W');
      r(bulbX-2,bulbY-7,'lLlt','jjJJJ');
      // Tiny reflective scales. The large eye is kept unbroken by this texture.
      for(let row=0;row<4;row++) for(let col=0;col<6;col++) {
        const i=-25+col*6+(row%2)*3, j=5+row*4-round(13*Math.sin(.12*(i+25)));
        if(i>8 || j>14) continue;
        r(i,j,'.lL','tll','Jt');
      }
      for(const [i,j] of [[-22,6],[-18,7],[-14,8],[-9,8],[-5,8],[-1,7],[3,6],[6,4],[9,1]]) {
        r(i,j,'tLt','aWa','Tal');
      }
      dot(25,-3,10,10,'j');dot(25,-3,9,9,'#');
      dot(26,-3,8,8,'Y');dot(26,-3,7,7,'y');
      dot(27,-3,6,7,'#');dot(28,0,4,3,'J');
      dot(25,-6,2,2,'W');
      r(29,-3,'LL','WW');
      r(27,1,'aTTa','tTTl');
      if(phase===13) {
        dot(25,-3,9,9,'J');
        dot(25,-3,9,7,'H');
        line(17,-4,25,-2,'#'); line(25,-2,34,-3,'#');
      }
      r(14,-11,'.....LLL','..LLLa','Tll');
      // Electric fan-shaped pectoral fin.
      for(let i=0;i<4;i++) {
        const fx=-10+i*3, fy=11+i*3+wave;
        wedge(fx,fy-4,fx+5,fy+2,10,7,'i');
        wedge(fx+1,fy-2,fx+4,fy+1,9,7,'p');
        line(fx,fy,9,7,'P');
        r(fx-1,fy-1,'La','aT');
      }
      r(8,5,'..TTa','Taaa','TaT','Tt');
    });
  }
  function sea(ctx,id,x,y,dir=1,t=0,scale=1) {
    const phase=tick(t,7,16);
    const king=id==='king';
    stamp(ctx,'s'+(king?'k':'t')+phase,x,y,dir,scale,(r,p)=>{
      const wave=round(1.6*Math.sin(phase*Math.PI/8));
      const blink=phase===13;
      const {dot,line,wedge}=shapes(p);
      if(king) {
        // Ceremonial fork, coral cape and an independently swishing tail.
        const fork=wave<0?1:0;
        const glint=phase%8<2;
        for(let j=-5;j<16;j++) r(12,j+fork,j%5===0?'yC':'YC');
        r(9,-13+fork,
          glint?'...Wy':'...yY',
          glint?'W..Wy..W':'Y..yY..Y',
          'Y..YY..Y',
          'YC.YC.YC',
          'YCCYCYYC',
          '.YYYYYC',
          '..CYCC',
          '...YY');
        r(12,15+fork,'YY','CO');
        r(-13,0,
          '.....Rooooo',
          '....RnnMoooR',
          '...RooOMooRR',
          '...RMooMoRRR',
          '..RMoRooRRRR',
          '..RoRRoRRRR',
          '.RoRmRRRRR',
          'RoRmmRRR',
          'RRmmRRR');
        wedge(-17,8+wave,-13,7+wave,-10,15,'T');
        wedge(-10,7+wave,-7,9+wave,-10,15,'t');
        line(-16,8+wave,-10,14,'a');
        line(-9,9+wave,-10,15,'a');
        r(-12,11,
          '........vtaaaaaatt',
          '..vv....vTaTaTaTat',
          '..vtTtvvTtTtTtTtt',
          '...tTaTaTtTtTttt',
          '....tttTttttttv',
          '.....vtttttvv',
          '.......vvvv');
        r(-6,-1,
          '...ooooooor',
          '.OYkYkkYkYOo',
          'cCYkYooYkYCYo',
          'CYOoYOoYoOYCO',
          'oRoYYOOYYORoo',
          'RRRYoYYoYRRRO',
          'RRRYoYYoYRRRR',
          '.rRRoYYoRRRR',
          '..BCCCCCCCb',
          '..YyYRRYYYC',
          '..CCCrRCCCB',
          '..vtttttttv');
        r(-8,2,'YYYc','OooR','oRRR','oRRR','vTTt','TLaT','vTLaTt','.vtTTt');
        r(6,2+fork,'YOO','ORRo..tTt','ooRR.TTLat','RRoYaaTTa','RRYYtttt');
        // Curled blue hair, swept-up brows and a tiny handlebar moustache.
        dot(-1,-7,10,9,'j'); dot(-1,-7,9,8,'H');
        dot(1,-7,7,7,'T');dot(2,-7,6,6,'a');
        r(-13,-9+round(wave*.4),'LLll','lLlllH','.llHHH','..lHJJ','...JJ');
        r(-10,-13,
          '..JHlllHHllllllll',
          '.JlLLLHlllHHHllHHH',
          '.JLLllHllHH..JHHHH',
          '.JHlHHlHHH.....JHH',
          'JHlHJHHH........JH',
          'JHHJHHH',
          'JHJHJH',
          'JHHHJJ',
          '.JJHHJ',
          '..JJJ');
        r(-3,-10,'JJ......JJ','.JJ....JJ','..J....J');
        r(-2,-7,...(blink?['###....###']:['#W.....#W','##.....##','xx.....xx']));
        r(-4,-5,'nn......T.nn','...JjjjJjjj','J.JjjJ..JjjJ.J','JJJJ..v...JJJJ','......vv');
        r(-7,-19,
          '......yY',
          'Y..y..YY..Y..y',
          'YY.YC.YC.YY.YY',
          'YYCYYCYYCYYCYY',
          '.YyyYYYYYYYyY',
          '.CCYYCrRYYCCC',
          '.YYyYOoRYYyYC',
          '..CCCCCCCCCC');
        if(glint)r(-1,-14,'W');
      } else {
        // A turtle courier with a leather postbag and a little sealed envelope.
        wedge(-11,3,-12,8-wave,-7,2,'F');
        wedge(-7,4,-2,9-wave,-5,1,'f');
        dot(-4,-1,9,7,'f');dot(-4,-1,8,6,'F');
        dot(-4,-3,7,4,'e');
        r(-13,-5,
          '....fFFfFFFeFf',
          '...fFeeFfeFFeFf',
          '..FeFFEeFFFFeeFf',
          '.feFffeFfefeFFef',
          'fFFeeFfFfFFeffef',
          'ffFeFFFFfFFFFfff',
          'ffFfffffFffFffff',
          'CYyYyYYyYYyYYYyYC',
          '.CCYYYYYyYyYYYCC',
          '..skkkhhhhhhhkks',
          '....skskkskkss');
        r(-14,1,'ffF','FFf');
        dot(8,-1,5,5,'F');dot(9,-1,5,4,'e');
        r(5,-3,'...#WE....','...##EEeE','...xxeeEE','..rreFFFf','..ekkkhk','..skkkk');
        if(blink) r(8,-3,'eee','###','eee');
        r(2,-9,
          '...HHlHHJ',
          '.JHHLyLHHJ',
          'JHHHYYYHHJ',
          'JJJjjjjjjjjj',
          '.jJHHHHHHHJJJ');
        wedge(2,1,6,3,9,8+wave,'f');
        wedge(2,1,5,3,8,7+wave,'F');
        line(4,2,8,7+wave,'e');
        // Satchel, strap, brass catch & wax seal glint.
        r(-9,-6,
          '.......bCB',
          '......bCB',
          '.....bCB',
          '....bCB',
          '...bCB',
          'bCCCCCCCc',
          'cwwwwwwwB',
          'cWgWWWgWB',
          'cWWgWgWWB',
          'bBcCoCCBb',
          phase%6<2?'bBByWcBBb':'bBBcycBBb',
          'bBBBBBBBb',
          '.bbbbbbb');
      }
    });
  }
  // 招手以后，姿势按取景时的相位保留。摸过头是心形泡，互吹或错过闲聊则是圆泡。
  function pufferPose(ctx,x,y,dir,t,style){
    puffer(ctx,x,y,dir,t,1+.09*Math.sin(t*4));
    for(let i=0;i<3;i++){
      const z=(i/3+t/Math.PI)%1;
      const u=round(x+dir*(22+14*z+3*Math.sin(i+5*z))),v=round(y+4-36*z);
      ctx.save();ctx.globalAlpha*=Math.min(1,(1-z)*6);
      if(style===2)icon(ctx,'heart',u,v,.59+.28*z);
      else{
        const r=round(3+4*z);
        ctx.strokeStyle='#97faff';ctx.lineWidth=1.5;
        ctx.beginPath();ctx.arc(u,v,r,0,2*Math.PI);ctx.stroke();
        ctx.fillStyle='#d2ffff';ctx.fillRect(u-2,v-r+1,3,2)
      }
      ctx.restore()
    }
  }
  window.Art=Object.freeze({ person,diver,fish,icon,puffer,pufferPose,angler,sea });
})();
