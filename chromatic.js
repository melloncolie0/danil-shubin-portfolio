// Chromatic. The print and the vinyl share one reversible, 12 second timeline.
const tau = Math.PI * 2;
const ink = '#11100f';
const paper = '#ff501b';
const lemon = '#e5ff54';
const smooth = (a,b,x) => {
  const u = Math.max(0, Math.min(1, (x-a)/(b-a)));
  return u*u*(3-2*u);
};

// Optical bounds for each glyph are 100 x 140. The counters stay open as
// each letter takes a different share of the line.
const letters = Object.fromEntries(Object.entries({
  C: 'M100 59H61V47Q61 31 51 31Q40 31 40 47V93Q40 109 51 109Q61 109 61 93V80H100V90Q100 140 50 140Q0 140 0 90V50Q0 0 50 0Q100 0 100 50Z',
  H: 'M0 2H39V52H61V2H100V138H61V86H39V138H0Z',
  R: 'M0 2H54Q98 2 98 40Q98 65 77 70Q96 75 97 99L100 138H60L58 102Q57 86 46 86H40V138H0ZM40 30V59H47Q59 59 59 44Q59 30 47 30Z',
  O: 'M50 0Q100 0 100 51V89Q100 140 50 140Q0 140 0 89V51Q0 0 50 0ZM50 31Q40 31 40 47V93Q40 109 50 109Q60 109 60 93V47Q60 31 50 31Z',
  M: 'M0 2H40L50 74L60 2H100V138H72V64L60 138H40L28 64V138H0Z',
  A: 'M0 138L21 2H79L100 138H61L59 118H41L39 138ZM43 90H57L50 31Z',
  T: 'M0 2H100V36H71V138H29V36H0Z',
  I: 'M0 2H100V138H0Z'
}).map(([ch, path])=>[ch,new Path2D(path)]));

function rosette(ctx,x,y,r,phase) {
  ctx.save();
  ctx.translate(x,y);
  ctx.rotate(phase);
  for(let i=0;i<20;i++){
    ctx.rotate(tau/20);
    ctx.beginPath();
    ctx.ellipse(0,-.55*r,.072*r,.46*r,.52,0,tau);
    ctx.fill();
  }
  ctx.restore();
}

function typeset(ctx,word,widths,x,y,w,h,phase) {
  const gap = h*.026;
  const measures = widths.map((weight,i)=>{
    const t = phase - i*.54;
    return weight*(1 + .185*Math.sin(t) + .09*Math.cos(2*t));
  });
  const unit = (w - gap*(word.length-1)) / measures.reduce((a,b)=>a+b,0);
  for(let i=0;i<word.length;i++){
    const width = measures[i]*unit;
    ctx.save();
    ctx.translate(x,y);
    ctx.scale(width/100,h/140);
    ctx.fill(letters[word[i]],'evenodd');
    ctx.restore();
    x+=width+gap;
  }
}

function makeLabel(){
  const label=document.createElement('canvas');
  label.width=label.height=768;
  const c=label.getContext('2d');
  c.translate(384,384);
  c.fillStyle=lemon;
  c.fillRect(-384,-384,768,768);
  c.fillStyle=ink;
  c.strokeStyle=ink;
  c.lineWidth=4;
  c.beginPath();
  c.arc(0,0,295,0,tau);
  c.stroke();
  rosette(c,0,0,244,0);
  c.textAlign='center';
  c.textBaseline='middle';
  c.font='bold 42px Arial, sans-serif';
  const text='CHROMATIC  +  BERLIN  +  CHROMATIC  +  BERLIN  +  ';
  for(const ch of text){
    c.fillText(ch,0,-333);
    c.rotate(tau/text.length);
  }
  return label;
}

function print(ctx,w,h,vertical,phase,open){
  const margin=.044*w;
  const start = (vertical ? .134:.183)*h;
  const titleH = (vertical ? .332:.639)*h;
  const titleW = (vertical ? .912:.474)*w;
  const rowGap = h*.008;
  const row = titleH*(.5+.04*Math.sin(phase*3)+.044*Math.pow(Math.cos(phase*12),8));
  const logoSize = (vertical ? .037:.047)*h;
  const top = (vertical ? .071:.095)*h;
  ctx.fillStyle=paper;
  ctx.fillRect(0,0,w,h);
  ctx.fillStyle=ink;
  rosette(ctx,margin+logoSize,top,logoSize,-phase);
  const size = (vertical ? .031:.039)*h;
  ctx.font='bold '+size+'px Arial, sans-serif';
  ctx.textBaseline='middle';
  ctx.textAlign='left';
  ctx.fillText('Electronic',margin+logoSize*2.45,top-size*.48);
  ctx.fillText('Music Festival',margin+logoSize*2.45,top+size*.49);
  ctx.textAlign='right';
  ctx.fillText('Berlin, DE',margin+titleW,top-size*.48);
  ctx.fillText('24.08.2027',margin+titleW,top+size*.49);

  const beat = phase*3 + open*1.5 + .18*Math.sin(phase*12);
  typeset(ctx,'CHRO',[1,1,1,1],margin,start,titleW,row-rowGap*.5,beat);
  typeset(ctx,'MATIC',[1.32,1.08,.92,.45,1.04],margin,start+row+rowGap*.5,titleW,titleH-row-rowGap*.5,-beat+1.3);

  // A travelling row of cuts echoes the frequency bands on the record.
  const count = vertical?24:73;
  const pitch=titleW*(vertical ? .257:1)/count;
  const base=h*(vertical ? .903:.912);
  for(let i=0;i<count;i++){
    const f=i/count;
    const wave=Math.sin(phase*4-f*6.28)*Math.cos(phase*2-f*12.56);
    const peak=.5+.5*Math.cos(phase*12-f*37.7);
    const amplitude=h*(vertical ? .047:.05)*(.13+.65*Math.abs(wave)+.22*peak);
    ctx.fillRect(margin+i*pitch,base-amplitude,pitch*.59,amplitude*2);
  }
}

// The fallback preserves the moving print and a spinning LP without WebGL.
function flatDisc(c,label,x,y,r,t){
  c.save();
  c.translate(x,y);
  c.scale(r*.94,r);
  c.rotate(t);
  c.fillStyle=ink;
  c.beginPath();
  c.arc(0,0,1,0,tau);
  c.fill();
  const light = c.createConicGradient(.5,0,0);
  ['#08070c','#24232e','#faaca6','#a887f1','#3655a3','#121118','#08070c','#22212b','#989fba','#565567','#161620','#08070c'].forEach((color,i)=>light.addColorStop(i/11,color));
  c.fillStyle=light;
  c.beginPath();
  c.arc(0,0,.986,0,tau);
  c.fill();
  c.strokeStyle='#060407a0';
  for(let i=0;i<142;i++){
    c.lineWidth=i%28?.0015:.008;
    c.beginPath();
    c.arc(0,0,.33+i*.00455,0,tau);
    c.stroke();
  }
  c.rotate(t*2);
  c.beginPath();
  c.arc(0,0,.314,0,tau);
  c.clip();
  c.drawImage(label,-.314,-.314,.628,.628);
  c.fillStyle=paper;
  c.beginPath();
  c.arc(0,0,.026,0,tau);
  c.fill();
  c.restore();
}

// In polar coordinates one axis runs down the ribbon, the other runs
// across it. Opening the spindle hole turns each groove into a closed path.
const vertexShader = `
  uniform float phase, opening;
  varying vec3 viewPoint, surfaceNormal;
  varying vec2 disc;
  // Every angle owns one radial strip. Its radius stays positive and
  // increases across the strip, even at the steepest point of the bend.
  vec3 surface(float a, float r) {
    float spread = smoothstep(.17,.94,opening);
    float fold = smoothstep(.32,.99,opening);
    vec2 axis = vec2(cos(a),sin(a));
    float wave = 2.*a + .17*sin(phase*2.+.8);
    float bend = fold * (1.02 + .33*cos(a-phase*2.));
    float mid = .825+.02*cos(wave+phase*2.);
    float width = mix(1.,.67,spread);
    float t = (r-.5115)*width;
    float radius = mix(.5115,mid,spread) + t*cos(bend);
    float z = .54*fold*sin(wave) + t*sin(bend);
    z += .075*r*r*sin(2.*a-3.*phase)*(1.-fold);
    return vec3(radius*axis,z);
  }
  void main() {
    disc = position.xy;
    float r = length(disc);
    float a = atan(disc.y, disc.x);
    vec3 p = surface(a,r);
    vec3 u = surface(a+.002,r)-surface(a-.002,r);
    vec3 v = surface(a,r+.002)-surface(a,r-.002);
    surfaceNormal = normalMatrix * normalize(cross(v,u));
    vec4 view = modelViewMatrix*vec4(p,1.);
    viewPoint = mat3(modelViewMatrix) * p / length(modelViewMatrix[0].xyz);
    gl_Position = projectionMatrix*view;
  }
`;

const fragmentShader = `
  uniform float opening,phase;
  uniform sampler2D label;
  varying vec3 viewPoint, surfaceNormal;
  varying vec2 disc;
  float band(float distance,float width) {
    return 1./(1.+distance*distance/(width*width));
  }
  void main() {
    vec3 n=normalize(surfaceNormal);
    vec3 eye=normalize(vec3(-viewPoint.xy*.085,1.));
    vec3 reflected=reflect(-eye,n);
    float r=length(disc);
    vec2 radial=disc/r;
    float slope=dot(radial,vec2(cos(phase+.4),sin(phase+.4)));
    float shift=.85*reflected.x+.52*reflected.y+.2*sin(phase*2.);
    float lighting=slope+shift*.44;
    float glint = band(lighting,.095) + .6*band(lighting-.142,.027);
    float wash = band(lighting+.075,.37);
    float horizon=reflected.y-.29*reflected.x;
    float softbox = band(horizon+.26,.085)+.9*band(shift-.63,.125);
    float edge=pow(max(0.,1.-abs(n.z)),2.);

    float track=sin(6.28318*(r*93.0+0.08*sin(r*144.)));
    float footprint=max(.0001,fwidth(r));
    float frequency=1.-smoothstep(.24,.67,93.*footprint);
    float cuts=abs(fract((r-.34)*8.)-.5);
    float feather=max(.012,6.*footprint);
    float gap=(1.-smoothstep(.0,.018+feather,cuts))*.024/(.012+feather);
    float grooves=.92-.08*frequency*track-gap*.485;
    grooves += .071*band(cuts-.045,.022)*(.025/feather);
    float hue=2.3*(4.8*lighting+.84*r+1.42*shift)+phase*5.;
    vec3 spectrum=.52+.48*cos(hue+vec3(.2,-1.9,-3.75));
    vec3 black=vec3(.027,.021,.039);
    vec3 silver=vec3(.91,.92,1.);
    vec3 glow=mix(silver,spectrum,.77);
    vec3 color=black + .07*wash + (.14*softbox+.42*edge)*silver;
    color += glow*(.46*wash + .93*glint + .57*opening*softbox);
    color += .27*opening*silver*band(horizon-.55,.12);
    color += .43*silver*band(lighting+.041,.019);
    color += vec3(.46,.15,.046)*band(shift+.82,.12);
    float depth = viewPoint.z;
    float front = smoothstep(-.6,.64,depth);
    float under = smoothstep(.15,.95,opening)*(1.-front);
    float sheen = band(shift+.38,.29)+.64*band(horizon-.28,.32);
    color += (.1+.265*sheen)*glow*opening;
    color *= grooves*mix(.91+.09*front,.63+.45*front,opening);
    color *= 1.-.5*under*exp(-13.*viewPoint.x*viewPoint.x);
    color += silver*opening*(.083*front+.33*edge);
    color += vec3(.22,.26,.46)*under*sheen*.36;
    // A soft highlight roll-off keeps the vinyl tracks visible on the folds.
    vec3 excess = max(color - .64,vec3(0.));
    color = min(color,vec3(.64)) + excess/(1.+2.65*excess);
    color += silver*(.28+.8*glint)*band(r-.984,.0025);
    color *= 1.-smoothstep(.985,.995,r)*.74;
    color += .42*silver*band(r-.996,.0028);
    float labelR=.323*(1.-smoothstep(.012,.31,opening));
    if (r<labelR+.014) {
      float s=sin(phase*3.);
      float c=cos(phase*3.);
      vec2 uv=mat2(c,s,-s,c)*disc/(2.*max(labelR,.001))+.5;
      vec3 center=texture2D(label,uv).rgb;
      center *= .91+.09*wash;
      float line = max(.002,.5*footprint);
      float fade = 1.-smoothstep(.19,.29,opening);
      color=mix(color,center,fade*(1.-smoothstep(labelR-line,labelR+line,r)));
      color += fade*.19*band(r-labelR-.008,.002);
    }
    color+=.4*silver*band(r-.026,.002+min(.006,footprint*.35));
    gl_FragColor=vec4(color,1.);
  }
`;

async function sculpture(canvas,label){
  const T=await import('three');
  const context=canvas.getContext('webgl2',{alpha:true,antialias:true,powerPreference:'low-power'});
  if(!context) return null;
  const renderer=new T.WebGLRenderer({canvas,context,alpha:true,antialias:true});
  const camera=new T.OrthographicCamera(-1,1,1,-1,1,4000);
  camera.position.z=2000;
  const scene=new T.Scene();
  const uniforms={phase:{value:0},opening:{value:0},label:{value:new T.CanvasTexture(label)}};
  const lp=new T.Mesh(
    new T.RingGeometry(.023,1,416,12),
    new T.ShaderMaterial({uniforms,vertexShader,fragmentShader,side:T.DoubleSide})
  );
  scene.add(lp);
  return {
    resize(w,h){
      renderer.setSize(w,h,false);
      camera.left=-w/2;
      camera.right=w/2;
      camera.top=h/2;
      camera.bottom=-h/2;
      camera.updateProjectionMatrix();
    },
    render(x,y,r,t,k){
      uniforms.phase.value=t;
      uniforms.opening.value=k;
      lp.position.set(x,-y,0);
      lp.rotation.set(
        .18+.16*Math.cos(t*2)+1.19*k,
        .32+.19*Math.sin(t*3)-.32*k,
        -.23+.16*Math.cos(t)+k*(.32+.58*Math.sin(2*t+.6)),
        'ZXY'
      );
      lp.scale.setScalar(r);
      renderer.render(scene,camera);
    }
  };
}

export function createPoster(board,refresh) {
  const base=board.querySelector('.print-layer');
  const vinyl=board.querySelector('.vinyl-layer');
  const ctx=base.getContext('2d',{alpha:false});
  const label=makeLabel();
  let model=null;
  let lost=false;
  let width=0,height=0;
  sculpture(vinyl,label).then(result=>{
    if(!result) return;
    model=result;
    model.resize(width,height);
    refresh();
  }).catch(error=>console.warn('Chromatic: Canvas 2D',error));
  vinyl.addEventListener('webglcontextlost',()=>{lost=true;refresh()});
  vinyl.addEventListener('webglcontextrestored',()=>{lost=false;refresh()});
  return {
    resize(w,h){
      const scale=Math.min(devicePixelRatio || 1, 2, 2160/Math.max(w,h));
      width=base.width=Math.round(w*scale);
      height=base.height=Math.round(h*scale);
      model?.resize(width,height);
    },
    draw(time){
      const vertical=width<height*1.25;
      const phase=tau*time/12;
      const open=smooth(1.15,4.65,time)*(1-smooth(7.1,10.95,time));
      const x=width*(vertical ? .633 : .758);
      const y=height*(vertical ? .728 : .5);
      const r=(vertical ? width*.301 : height*.418)*(1-.21*open+.092*open*open);
      print(ctx,width,height,vertical,phase,open);
      if(model && !lost) model.render(x-width/2,y-height/2,r,phase,open);
      else flatDisc(ctx,label,x,y,r,phase);
    }
  };
}

