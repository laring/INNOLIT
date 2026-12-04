export type CadPart={name:string;material:string;thickness:number;quantity:number;outline:[number,number][];holes:{x:number;y:number;diameter:number}[]}
export type CadPlan={parts:CadPart[];notes:string}
export function parseCadPlan(value:unknown):CadPlan{
 const data=value as CadPlan
 if(!data||!Array.isArray(data.parts)||!data.parts.length||data.parts.length>30||typeof data.notes!=='string'||data.notes.length>4000)throw new Error('部件数据不完整。')
 const text=(v:unknown)=>typeof v==='string'&&v.trim().length>0&&v.length<=200&&!Array.from(v).some(c=>c.charCodeAt(0)<32)
 const num=(v:unknown)=>typeof v==='number'&&Number.isFinite(v)&&Math.abs(v)<=10000
 for(const part of data.parts){
 if(!text(part.name)||!text(part.material)||!num(part.thickness)||part.thickness<=0||!Number.isInteger(part.quantity)||part.quantity<1||part.quantity>1000||!Array.isArray(part.outline)||part.outline.length<3||part.outline.length>300||!Array.isArray(part.holes)||part.holes.length>200)throw new Error('请检查部件名称、材料、厚度、数量与轮廓。')
 if(part.outline.some(p=>!Array.isArray(p)||p.length!==2||!p.every(num)))throw new Error('轮廓坐标无效。')
 let area=0;for(let i=0;i<part.outline.length;i++){const a=part.outline[i],b=part.outline[(i+1)%part.outline.length];if(a[0]===b[0]&&a[1]===b[1])throw new Error('轮廓含重复相邻点。');area+=a[0]*b[1]-b[0]*a[1]}
 for(let i=0;i<part.outline.length;i++)for(let j=i+2;j<part.outline.length;j++){
 if(i===0&&j===part.outline.length-1)continue
 const a=part.outline[i],b=part.outline[(i+1)%part.outline.length],c=part.outline[j],d=part.outline[(j+1)%part.outline.length]
 const cross=(p:number[],q:number[],r:number[])=>(q[0]-p[0])*(r[1]-p[1])-(q[1]-p[1])*(r[0]-p[0])
 if(Math.max(Math.min(a[0],b[0]),Math.min(c[0],d[0]))<=Math.min(Math.max(a[0],b[0]),Math.max(c[0],d[0]))&&Math.max(Math.min(a[1],b[1]),Math.min(c[1],d[1]))<=Math.min(Math.max(a[1],b[1]),Math.max(c[1],d[1]))&&cross(a,b,c)*cross(a,b,d)<=0&&cross(c,d,a)*cross(c,d,b)<=0)throw new Error('轮廓自相交。')
 }
 if(Math.abs(area)<.001)throw new Error('轮廓面积无效。')
 for(const hole of part.holes){
 if(![hole.x,hole.y,hole.diameter].every(num)||hole.diameter<=0)throw new Error('孔位或孔径无效。')
 let inside=false
 for(let i=0,j=part.outline.length-1;i<part.outline.length;j=i++){
 const a=part.outline[j],b=part.outline[i]
 if((a[1]>hole.y)!==(b[1]>hole.y)&&hole.x<(b[0]-a[0])*(hole.y-a[1])/(b[1]-a[1])+a[0])inside=!inside
 const dx=b[0]-a[0],dy=b[1]-a[1],t=Math.max(0,Math.min(1,((hole.x-a[0])*dx+(hole.y-a[1])*dy)/(dx*dx+dy*dy)))
 if(Math.hypot(hole.x-a[0]-t*dx,hole.y-a[1]-t*dy)<hole.diameter/2)throw new Error('孔与轮廓边界相交。')
 }
 if(!inside)throw new Error('孔位不在部件轮廓内。')
 }
 }
 return structuredClone({parts:data.parts,notes:data.notes})
}
const cadText=(s:string)=>Array.from(s).map(c=>c.charCodeAt(0)>127?'\\U+'+c.charCodeAt(0).toString(16).padStart(4,'0'):c).join('')
export function partDxf(part:CadPart){
 parseCadPlan({parts:[part],notes:''})
 const out:(number|string)[]=[0,'SECTION',2,'HEADER',9,'$ACADVER',1,'AC1015',9,'$INSUNITS',70,4,9,'$MEASUREMENT',70,1,0,'ENDSEC',0,'SECTION',2,'ENTITIES']
 const text=(x:number,y:number,s:string)=>out.push(0,'TEXT',100,'AcDbEntity',8,'ANNOTATION',100,'AcDbText',10,x,20,y,30,0,40,2.5,1,cadText(s))
 const line=(x:number,y:number,a:number,b:number)=>out.push(0,'LINE',100,'AcDbEntity',8,'DIMENSIONS',100,'AcDbLine',10,x,20,y,30,0,11,a,21,b,31,0)
 out.push(0,'LWPOLYLINE',100,'AcDbEntity',8,'OUTLINE',100,'AcDbPolyline',90,part.outline.length,70,1)
 for(const [x,y] of part.outline)out.push(10,x,20,y)
 for(const h of part.holes){out.push(0,'CIRCLE',100,'AcDbEntity',8,'HOLES',100,'AcDbCircle',10,h.x,20,h.y,30,0,40,h.diameter/2);text(h.x+h.diameter/2+1,h.y,`D${h.diameter} @ ${h.x},${h.y}`)}
 const xs=part.outline.map(p=>p[0]),ys=part.outline.map(p=>p[1]),l=Math.min(...xs),r=Math.max(...xs),b=Math.min(...ys),t=Math.max(...ys)
 line(l,b-8,r,b-8);line(l,b,l,b-10);line(r,b,r,b-10);text(l,b-6,`${r-l} mm`)
 line(r+8,b,r+8,t);line(r,b,r+10,b);line(r,t,r+10,t);text(r+10,(b+t)/2,`${t-b} mm`)
 text(l,t+6,`${part.name} | ${part.material} | T=${part.thickness} mm | QTY=${part.quantity} | 1:1 mm`)
 out.push(0,'ENDSEC',0,'EOF');return out.join('\r\n')+'\r\n'
}
