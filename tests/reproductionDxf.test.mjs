import {test} from 'node:test'
import assert from 'node:assert/strict'
import {parseCadPlan,partDxf} from '../src/reproductionDxf.ts'
const part=()=>({name:'底板',material:'PLA',thickness:3,quantity:1,outline:[[0,0],[90,0],[90,60],[0,60]],holes:[{x:10,y:10,diameter:3}]})
test('DXF has native closed vector contour, true radius holes and millimetre units',()=>{
 const p=part(),plan=parseCadPlan({parts:[p],notes:'fixture'}),dxf=partDxf(plan.parts[0])
 assert.match(dxf,/\$INSUNITS\r\n70\r\n4/);assert.match(dxf,/LWPOLYLINE/);assert.match(dxf,/90\r\n4\r\n70\r\n1/)
 assert.match(dxf,/CIRCLE/);assert.match(dxf,/40\r\n1.5/);assert.match(dxf,/AcDbPolyline/);assert.ok(dxf.endsWith('0\r\nEOF\r\n'))
 assert.doesNotMatch(dxf,/IMAGE|NaN|Infinity/)
 p.outline[0][0]=5;assert.equal(plan.parts[0].outline[0][0],0)
})
test('invalid geometry and text cannot enter DXF',()=>{
 for(const edit of [p=>p.outline[0][0]=NaN,p=>p.name='part\n0\nEOF',p=>p.holes[0].x=100,p=>p.holes[0].diameter=30,p=>p.outline=[[0,0],[90,60],[0,60],[90,0]],p=>p.thickness=0]){
 const p=part();edit(p);assert.throws(()=>parseCadPlan({parts:[p],notes:''}))
 }
})
