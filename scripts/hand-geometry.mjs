// Procedural right hand: smooth union of tapered capsules, meshed with surface nets.
// Local axes: x = along the fingers from the wrist, y = towards the thumb, z = out of the palm.
export const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
export const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
export const norm=a=>{const l=Math.hypot(...a)||1;return a.map(c=>c/l)};
export const reject=(a,from)=>{const d=dot(a,from);return a.map((c,k)=>c-from[k]*d)};

// [start, end, startRadius, endRadius, flatten (thickness scale)]
const wrist=[[[-.018,0,0],[.014,0,0],.0150,.0162,.82]];
const palm=[
  ...[.0125,.0042,-.0042,-.0122].map(y=>[[.010,y*.55,0],[.050,y,0],.0105,.0082,.78]),
  [[.012,.010,.001],[.030,.017,.002],.0105,.0092,.9],
];
const finger=(y,len,spread,r=.0054)=>{const a=[.050,y,0],b=[.050+len*.55,y+spread*.55,.0012],c=[.050+len,y+spread,.0035];return [[a,b,r+.0004,r-.0002,1],[b,c,r-.0002,r-.0009,1]]};
const curled=(y,r=.0056)=>[[[.050,y,0],[.066,y,.006],r+.0004,r,1],[[.066,y,.006],[.054,y,.016],r,r-.0006,1],[[.054,y,.016],[.042,y,.014],r-.0006,r-.001,1]];
const thumbOpen=[[[.016,.016,.002],[.033,.031,.005],.0090,.0068,1],[[.033,.031,.005],[.052,.037,.008],.0068,.0052,1]];
const thumbTucked=[[[.016,.016,.002],[.034,.025,.012],.0090,.0068,1],[[.034,.025,.012],[.050,.012,.019],.0068,.0052,1]];

export function handShapes(){
  return {
    HandOpen:[...wrist,...palm,...finger(.0143,.043,.0045),...finger(.0047,.048,.0012),...finger(-.0048,.045,-.0016),...finger(-.0139,.035,-.0052,.0049),...thumbOpen],
    HandPoint:[...wrist,...palm,...finger(.0128,.047,.0006,.0058),...curled(.0040),...curled(-.0053),...curled(-.0140,.0050),...thumbTucked],
  };
}

function distance(p,parts,smooth){
  let d=1;
  for(const[a,b,ra,rb,flat]of parts){
    const q=[p[0],p[1],p[2]/flat],A=[a[0],a[1],a[2]/flat],B=[b[0],b[1],b[2]/flat];
    const ab=B.map((c,k)=>c-A[k]),ap=q.map((c,k)=>c-A[k]),t=Math.max(0,Math.min(1,dot(ap,ab)/dot(ab,ab)));
    const e=(Math.hypot(...ap.map((c,k)=>c-ab[k]*t))-(ra+(rb-ra)*t))*Math.min(1,flat);
    const k=smooth,h=Math.max(0,Math.min(1,.5+.5*(d-e)/k));d=d+(e-d)*h-k*h*(1-h); // smooth union
  }
  return d;
}

export function surfaceNets(parts,{step=.0018,smooth=.0032,lo=[-.04,-.045,-.025],hi=[.115,.058,.035],nails=true}={}){
  const n=lo.map((c,k)=>Math.ceil((hi[k]-c)/step)+1);
  const at=(i,j,k)=>i+n[0]*(j+n[1]*k),val=new Float32Array(n[0]*n[1]*n[2]),vid=new Int32Array(val.length).fill(-1);
  const pt=(i,j,k)=>[lo[0]+i*step,lo[1]+j*step,lo[2]+k*step];
  for(let k=0;k<n[2];k++)for(let j=0;j<n[1];j++)for(let i=0;i<n[0];i++)val[at(i,j,k)]=distance(pt(i,j,k),parts,smooth);
  const positions=[],normals=[],shade=[],indices=[];
  for(let k=0;k<n[2]-1;k++)for(let j=0;j<n[1]-1;j++)for(let i=0;i<n[0]-1;i++){
    const c=[];for(let b=0;b<8;b++)c.push(val[at(i+(b&1),j+((b>>1)&1),k+((b>>2)&1))]);
    if(c.every(v=>v<0)||c.every(v=>v>=0))continue;
    const sum=[0,0,0];let m=0;
    for(let a=0;a<8;a++)for(const bit of[1,2,4]){if(a&bit)continue;const b=a|bit;if((c[a]<0)===(c[b]<0))continue;const t=c[a]/(c[a]-c[b]);
      for(let ax=0;ax<3;ax++)sum[ax]+=((a>>ax)&1)+(((b>>ax)&1)-((a>>ax)&1))*t;m++}
    const p=pt(i+sum[0]/m,j+sum[1]/m,k+sum[2]/m);vid[at(i,j,k)]=positions.length/3;positions.push(...p);
    const e=.0006,g=[0,1,2].map(ax=>{const a=[...p],b=[...p];a[ax]+=e;b[ax]-=e;return distance(a,parts,smooth)-distance(b,parts,smooth)});const N=norm(g);normals.push(...N);
    // soft shading: warmer fingertips, pale nails on the back of each finger
    const tip=!nails?0:Math.max(0,Math.min(1,(p[0]-.078)/.012)),nail=nails&&p[0]>.082&&N[2]<-.8?1:0;
    shade.push(nail?[1.12,1.04,1.04]:[1,1-.07*tip,1-.07*tip]);
  }
  for(let axis=0;axis<3;axis++){const u=(axis+1)%3,v=(axis+2)%3,d=[[1,0,0],[0,1,0],[0,0,1]];
    for(let k=0;k<n[2]-1;k++)for(let j=0;j<n[1]-1;j++)for(let i=0;i<n[0]-1;i++){
      const q=[i,j,k];if(!q[u]||!q[v])continue;
      const a=val[at(i,j,k)],b=val[at(i+d[axis][0],j+d[axis][1],k+d[axis][2])];if((a<0)===(b<0))continue;
      const cell=(du,dv)=>vid[at(i-d[u][0]*du-d[v][0]*dv,j-d[u][1]*du-d[v][1]*dv,k-d[u][2]*du-d[v][2]*dv)];
      const quad=[cell(1,1),cell(0,1),cell(0,0),cell(1,0)];if(quad.some(x=>x<0))continue;
      if(!(a<0))quad.reverse();
      indices.push(quad[0],quad[1],quad[2],quad[0],quad[2],quad[3]);
    }}
  return {positions,normals,shade,indices};
}
