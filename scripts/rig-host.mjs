// Builds public/models/navyasree-doll-web.glb from the untouched original:
// simplifies the mesh, adds a skeleton + skin weights and mouth/brow morph targets,
// separates the right forearm from the pocket so it can gesture (with newly modelled hands),
// and weights the legs for a short walk-in. At rest the character looks like the original.
import {NodeIO} from '@gltf-transform/core';
import {ALL_EXTENSIONS,KHRDracoMeshCompression} from '@gltf-transform/extensions';
import {weld,simplifyPrimitive,prune,quantize,meshopt,textureCompress} from '@gltf-transform/functions';
import {MeshoptSimplifier,MeshoptEncoder} from 'meshoptimizer';
import draco from 'draco3dgltf';import sharp from 'sharp';
import {handShapes,surfaceNets,dot,cross,norm,reject} from './hand-geometry.mjs';

const [,, input='public/models/navyasree-doll.glb', output='public/models/navyasree-doll-web.glb']=process.argv;
await MeshoptSimplifier.ready; await MeshoptEncoder.ready;
const io=new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({'draco3d.decoder':await draco.createDecoderModule(),'meshopt.encoder':MeshoptEncoder});
const doc=await io.read(input);
const root=doc.getRoot();
if(root.listSkins().length) throw new Error('Input already has a skeleton; use its own animations instead.');
for(const e of root.listExtensionsUsed()) if(e instanceof KHRDracoMeshCompression) e.dispose();
await doc.transform(weld());
const mesh=root.listMeshes()[0], prims=mesh.listPrimitives();
// primitive 0 = inner body, primitive 1 = outer shell with face, hair and shirt
[0.045,0.15].forEach((ratio,i)=>simplifyPrimitive(prims[i],{simplifier:MeshoptSimplifier,ratio,error:0.003}));
await doc.transform(prune());

const clamp=v=>Math.max(0,Math.min(1,v));
const ss=(a,b,v)=>{const t=clamp((v-a)/(b-a));return t*t*(3-2*t)};
const BONES=[['Hips',null,[0,.56,0]],['Spine','Hips',[0,.66,-.005]],['Chest','Spine',[0,.80,-.01]],['Neck','Chest',[.004,.962,-.008]],['Head','Neck',[.006,.992,0]],['ShoulderL','Chest',[.05,.90,-.01]],['ShoulderR','Chest',[-.045,.90,-.01]],
  ['UpperArmR','Chest',[-.118,.915,-.028]],['ForearmR','UpperArmR',[-.162,.755,-.042]],['HandR','ForearmR',[-.1305,.610,.0235]],
  ['ThighL','Hips',[.055,.52,-.008]],['ShinL','ThighL',[.075,.29,-.01]],['ThighR','Hips',[-.047,.52,-.008]],['ShinR','ThighR',[-.067,.29,-.01]]];
const J=Object.fromEntries(BONES.map((b,i)=>[b[0],i])), joint=n=>BONES[J[n]][2];
const WRIST=[-.128,.598,.028];
/** distance from p to segment a-b and the (unclamped) position along it */
function along(p,a,b){const d=b.map((c,k)=>c-a[k]),q=p.map((c,k)=>c-a[k]),t=(q[0]*d[0]+q[1]*d[1]+q[2]*d[2])/(d[0]**2+d[1]**2+d[2]**2),u=Math.max(0,Math.min(1,t));return [Math.hypot(...q.map((c,k)=>c-d[k]*u)),t]}
const isSkin=([r,g,b])=>r>60&&r-b>34&&g<r*.86&&b<160;
/** a triangle belongs to the bare right arm when it is skin-coloured and close to the arm's centre line */
function onArm(c,rgb){if(!isSkin(rgb)||c[0]>-.090||c[1]>.84)return false;
  const[du,tu]=along(c,joint('UpperArmR'),joint('ForearmR'));if(tu>.4&&tu<=1.05&&du<.050)return true;
  const[d,t]=along(c,joint('ForearmR'),WRIST);return t>=-.1&&t<1.1&&d<.045-.016*clamp(t)}
// The bare right arm moves into its own mesh. It is shown while the hand rests in the pocket and swapped
// for a clean, modelled arm and hand while he gestures.
const restParts=[]; const wristColours=[];
for(const p of prims){
  const tex=p.getMaterial().getBaseColorTexture();const{data,info}=await sharp(tex.getImage()).raw().toBuffer({resolveWithObject:true});
  const pos=p.getAttribute('POSITION'),uv=p.getAttribute('TEXCOORD_0'),idx=p.getIndices().getArray(),keep=[],arm=[];
  const sample=(u,v)=>{const o=(Math.min(info.height-1,Math.max(0,(v*info.height)|0))*info.width+Math.min(info.width-1,Math.max(0,(u*info.width)|0)))*info.channels;return [data[o],data[o+1],data[o+2]]};
  for(let t=0;t<idx.length;t+=3){const ids=[idx[t],idx[t+1],idx[t+2]];const ps=ids.map(i=>pos.getElement(i,[])),us=ids.map(i=>uv.getElement(i,[]));
    const c=[0,1,2].map(k=>(ps[0][k]+ps[1][k]+ps[2][k])/3),rgb=sample((us[0][0]+us[1][0]+us[2][0])/3,(us[0][1]+us[1][1]+us[2][1])/3);
    if(onArm(c,rgb)){arm.push(...ids);const[,k]=along(c,joint('ForearmR'),WRIST);if(k>.25&&k<.85)wristColours.push(rgb)}else keep.push(...ids)}
  p.setIndices(p.getIndices().clone().setArray(Uint32Array.from(keep)));
  if(arm.length)restParts.push([p,Uint32Array.from(arm)]);
  console.log('right-arm triangles moved',arm.length/3);
}
function weights(x,y,z){
  const spine=ss(.60,.72,y), chest=ss(.73,.85,y);
  const yb=.995+(.958-.995)*clamp((z+.04)/.11);           // jaw line is lower at the front
  const rmax=y<1.0?.050:.12;
  const radial=1-ss(rmax,rmax+.022,Math.abs(x-.006));     // keeps the collar on the chest
  const upper=ss(yb-.016,yb+.012,y)*radial;
  const head=ss(yb-.002,yb+.03,y)*radial;
  const sh=ss(.045,.11,Math.abs(x-.004))*ss(.76,.87,y)*(1-ss(.935,.975,y))*.7*(1-upper);
  const w=new Array(BONES.length).fill(0);
  w[4]=head; w[3]=Math.max(0,upper-head);
  const rest=1-upper; const s=sh*rest; w[x>0?5:6]=s;
  const body=rest-s; w[2]=body*chest; w[1]=body*(spine-chest>0?spine-chest:0); w[0]=Math.max(0,body-w[2]-w[1]);
  // legs: weighted below the pockets only, split left/right at the centre line
  const leg=1-ss(.43,.525,y);
  if(leg>0){const side=ss(-.012,.02,x-.004),knee=1-ss(.255,.33,y);
    for(let i=0;i<w.length;i++)w[i]*=1-leg;
    const l=leg*(y>.43?side:(x>.004?1:0)),r=leg-l;
    w[J.ThighL]+=l*(1-knee);w[J.ShinL]+=l*knee;w[J.ThighR]+=r*(1-knee);w[J.ShinR]+=r*knee;
  }
  // right upper arm and sleeve
  const[d,t]=along([x,y,z],joint('UpperArmR'),joint('ForearmR'));
  const lateral=(y>.875?ss(.094,.128,-x):ss(.092,.122,-x))*ss(.672,.757,y); // fade out so the shirt body stays put
  const up=(1-ss(.058,.095,d))*ss(-.02,.62,t)*(1-ss(1.12,1.3,t))*lateral;
  if(up>0){for(let i=0;i<w.length;i++)w[i]*=1-up;w[J.UpperArmR]+=up}
  return w;
}
const MOUTH=[.0097,1.0087];
const MORPHS={
  jawOpen(x,y,z){const face=ss(.062,.075,z);const wx=1-ss(.011,.034,Math.abs(x-MOUTH[0]));const below=1-ss(MOUTH[1]-.0042,MOUTH[1],y);const fade=ss(.955,.978,y);
    const up=ss(MOUTH[1],MOUTH[1]+.002,y)*(1-ss(MOUTH[1]+.003,MOUTH[1]+.009,y));return [0,face*wx*(-.0062*below*fade+.0007*up),face*wx*(-.0008*below*fade)]},
  mouthWide(x,y,z){const d=Math.hypot((Math.abs(x-MOUTH[0])-.016)/.016,(y-MOUTH[1])/.011);const w=(1-ss(0,1,d))*ss(.062,.075,z);return [Math.sign(x-MOUTH[0])*.0027*w,.0003*w,-.0006*w]},
  mouthRound(x,y,z){const dx=x-MOUTH[0];const d=Math.hypot(dx/.03,(y-MOUTH[1])/.014);const w=(1-ss(.35,1,d))*ss(.062,.075,z);return [-dx*.3*w,0,.0028*w]},
  mouthSmile(x,y,z){const dx=x-MOUTH[0];const d=Math.hypot((Math.abs(dx)-.018)/.019,(y-MOUTH[1]-.001)/.014);const w=(1-ss(0,1,d))*ss(.06,.073,z);return [Math.sign(dx)*.0016*w,.0033*w,0]},
  browUp(x,y,z){const wx=1-ss(.017,.027,Math.min(Math.abs(x+.019),Math.abs(x-.036)));const wy=ss(1.0605,1.0645,y)*(1-ss(1.069,1.082,y));return [0,.0024*wx*wy*ss(.062,.078,z),0]},
};
const buf=root.listBuffers()[0];
const acc=(type,arr,norm=false)=>doc.createAccessor().setType(type).setArray(arr).setNormalized(norm).setBuffer(buf);
for(const p of prims){
  const pos=p.getAttribute('POSITION'),n=pos.getCount(),JI=new Uint8Array(n*4),W=new Float32Array(n*4),v=[];
  const targets=Object.keys(MORPHS).map(()=>new Float32Array(n*3));
  for(let i=0;i<n;i++){pos.getElement(i,v);
    const top=weights(...v).map((w,j)=>[w,j]).sort((a,b)=>b[0]-a[0]).slice(0,4);const sum=top.reduce((s,t)=>s+t[0],0)||1;
    top.forEach(([w,j],k)=>{W[i*4+k]=w/sum;JI[i*4+k]=w>0?j:0});
    Object.values(MORPHS).forEach((f,t)=>targets[t].set(f(...v),i*3));
  }
  p.setAttribute('JOINTS_0',acc('VEC4',JI)).setAttribute('WEIGHTS_0',acc('VEC4',W));
  Object.keys(MORPHS).forEach((name,t)=>p.addTarget(doc.createPrimitiveTarget(name).setAttribute('POSITION',acc('VEC3',targets[t]))));
}
mesh.setWeights(Object.keys(MORPHS).map(()=>0)).setExtras({targetNames:Object.keys(MORPHS)});
const nodes={},ibm=new Float32Array(BONES.length*16);
BONES.forEach(([name,parent,wp],i)=>{const pp=parent?BONES.find(b=>b[0]===parent)[2]:[0,0,0];nodes[name]=doc.createNode(name).setTranslation(wp.map((c,k)=>c-pp[k]));if(parent)nodes[parent].addChild(nodes[name]);
  ibm.set([1,0,0,0,0,1,0,0,0,0,1,0,-wp[0],-wp[1],-wp[2],1],i*16)});
const skin=doc.createSkin('HostRig').setInverseBindMatrices(acc('MAT4',ibm)).setSkeleton(nodes.Hips);
BONES.forEach(([name])=>skin.addJoint(nodes[name]));
restParts.forEach(([p,indices],k)=>{const q=doc.createPrimitive().setMaterial(p.getMaterial()).setIndices(acc('SCALAR',indices));
  for(const sem of p.listSemantics())q.setAttribute(sem,p.getAttribute(sem));
  root.listScenes()[0].addChild(doc.createNode('ArmRest'+k).setMesh(doc.createMesh('ArmRest'+k).addPrimitive(q)).setSkin(skin))});
addArm(skin);
function addArm(skin){
  const med=k=>wristColours.map(c=>c[k]).sort((a,b)=>a-b)[wristColours.length>>1];
  const lin=c=>{c/=255;return c<=.04045?c/12.92:((c+.055)/1.055)**2.4};
  const skinRgb=[med(0),med(1),med(2)];console.log('hand skin colour',skinRgb);
  const material=doc.createMaterial('HandSkin').setBaseColorFactor([...skinRgb.map(lin),1]).setMetallicFactor(0).setRoughnessFactor(1);
  const W=joint('HandR'),E=joint('ForearmR'),S=joint('UpperArmR'),f=norm(W.map((c,k)=>c-E[k]));
  const nrm=norm(reject([1,0,0],f)),side=norm(reject(reject([0,0,1],f),nrm)); // palm faces the body, thumb forward
  const add=(name,mesh,place,turn,flip,bind)=>{
    const{positions,indices,normals,shade}=mesh,n=positions.length/3,P=new Float32Array(n*3),N=new Float32Array(n*3),JI=new Uint8Array(n*4),WT=new Float32Array(n*4),C=new Float32Array(n*3);
    for(let i=0;i<n;i++){const p=place(positions.slice(i*3,i*3+3));P.set(p,i*3);N.set(turn(normals.slice(i*3,i*3+3)),i*3);const[j,w]=bind(p);JI.set(j,i*4);WT.set(w,i*4);C.set(shade[i],i*3)}
    const I=Uint32Array.from(indices);if(flip)for(let t=0;t<I.length;t+=3){const k=I[t+1];I[t+1]=I[t+2];I[t+2]=k}
    const prim=doc.createPrimitive().setMaterial(material).setIndices(acc('SCALAR',I)).setAttribute('POSITION',acc('VEC3',P)).setAttribute('NORMAL',acc('VEC3',N))
      .setAttribute('COLOR_0',acc('VEC3',C)).setAttribute('JOINTS_0',acc('VEC4',JI)).setAttribute('WEIGHTS_0',acc('VEC4',WT));
    root.listScenes()[0].addChild(doc.createNode(name).setMesh(doc.createMesh(name).addPrimitive(prim)).setSkin(skin));
    console.log(name,'vertices',n);
  };
  const same=v=>v, local=v=>[0,1,2].map(k=>f[k]*v[0]+side[k]*v[1]+nrm[k]*v[2]);
  const top=S.map((c,k)=>c+(E[k]-c)*.46),mid=E.map((c,k)=>c+(W[k]-c)*.28),end=E.map((c,k)=>c+(W[k]-c)*1.02);
  const arm=surfaceNets([[top,E,.0196,.0258,1],[E,mid,.0268,.0272,1],[mid,end,.0272,.0150,1]],{step:.0030,smooth:.012,lo:[-.20,.575,-.080],hi:[-.095,.875,.065],nails:false});
  add('ArmGesture',arm,same,same,false,p=>{const[,t]=along(p,S,E),[,u]=along(p,E,W);const f2=u>0?.5+.5*ss(0,.22,u):.5*ss(.82,1,t);const h=ss(.82,1.02,u);return [[J.UpperArmR,J.ForearmR,J.HandR,0],[1-f2,f2*(1-h*.5),f2*h*.5,0]]});
  const flip=dot(cross(f,side),nrm)<0;
  for(const[name,shape]of Object.entries(handShapes()))
    add(name,surfaceNets(shape),v=>local(v).map((c,k)=>c+W[k]),local,flip,()=>[[J.HandR,0,0,0],[1,0,0,0]]);
}
const meshNode=root.listNodes().find(nd=>nd.getMesh()===mesh).setName('HostMesh').setSkin(skin);
const scene=root.listScenes()[0];scene.addChild(nodes.Hips);
for(const m of root.listMaterials()) m.setMetallicFactor(0).setRoughnessFactor(1);
// positions stay float32 so the face shader can work in model coordinates
await doc.transform(textureCompress({encoder:sharp,targetFormat:'webp',slots:/normal|metallic/,resize:[1024,1024]}),
  quantize({pattern:/^(NORMAL|TEXCOORD|WEIGHTS)(_\d+)?$/,patternTargets:/^$/}));
const {EXTMeshoptCompression}=await import('@gltf-transform/extensions');
doc.createExtension(EXTMeshoptCompression).setRequired(true).setEncoderOptions({method:EXTMeshoptCompression.EncoderMethod.QUANTIZE});
await io.write(output,doc);
for(const p of prims)console.log('triangles',p.getIndices().getCount()/3,'verts',p.getAttribute('POSITION').getCount());
