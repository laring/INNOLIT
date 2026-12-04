import type {Concept} from './concepts'
import type {ModelSettings} from './modelGeneration'
import {requestModel,modelDevelopmentPath,hasModelSettings} from './modelGeneration'
import {engineeringInput} from './engineeringModel'
import {parseModelObject} from './modelJson'
import {engineeringReference} from './productWorkflowImages'
import type {SavedVisual} from './visualTypes'
import type {CadPlan} from './reproductionDxf'
import {parseCadPlan,partDxf} from './reproductionDxf'
import {workflowOf,workflowContext} from './productWorkflow'
import {zipFiles} from './productionFiles'
import {downloadBlob} from './conceptBoard'
import {useModelTask} from './useModelTask'
export function ReproductionPanel({concept,settings,hero,exploded,ready,onChange}:{concept:Concept;settings:ModelSettings;hero?:SavedVisual;exploded?:SavedVisual;ready:boolean;onChange:(update:(current:Concept)=>Concept)=>void}){
 const saved=concept.productWorkflow?.reproduction,key=JSON.stringify([workflowContext(concept,'exploded'),workflowOf(concept).assets.exploded]),fresh=saved?.key===key
 const {pending,notice,run,cancel}=useModelTask(300000)
 let plan:CadPlan|undefined;let error='';try{if(saved?.text.trim())plan=parseCadPlan(JSON.parse(saved.text))}catch(e){error=e instanceof Error?e.message:'图纸数据格式错误'}
 return <section className="studio-refinement"><h3>产品复现 DXF</h3><p>部件轮廓、孔位与尺寸，1:1 毫米。二维结构草稿，可编辑后导出。</p>
 <button className="studio-button primary" disabled={pending||!ready||!hero||!hasModelSettings(settings)} onClick={()=>void run(async signal=>{const reference=await engineeringReference(hero!.blob);const raw=await requestModel(modelDevelopmentPath,{...engineeringInput(concept,'reproduction-dxf'),reference},settings,signal);return parseCadPlan(parseModelObject(raw,'复现图纸模型'))},result=>onChange(current=>JSON.stringify([workflowContext(current,'exploded'),workflowOf(current).assets.exploded])===key?{...current,productWorkflow:{...workflowOf(current),reproduction:{key,text:JSON.stringify(result,null,2)}}}:current),'部件图纸草稿已生成，可核对修改。')}>AI 生成复现部件图纸</button>{pending&&<button className="studio-button" onClick={cancel}>取消</button>}
 {!ready&&<p>请先确认产品效果图并生成当前结构爆炸图。</p>}
 {saved&&<><details><summary>编辑部件与图纸数据</summary><textarea aria-label="复现图纸数据" maxLength={50000} rows={16} value={saved.text} disabled={pending} onChange={event=>{const text=event.target.value;onChange(current=>({...current,productWorkflow:{...workflowOf(current),reproduction:{key:saved.key,text}}}))}}/></details>{!fresh&&<p>产品或结构已更新，请重新生成图纸。</p>}</>}
 {plan&&<><p>{plan.notes}</p><ul>{plan.parts.map((part,index)=><li key={index}>{part.name} · {part.material} · 厚 {part.thickness} mm · {part.quantity} 件 <button className="studio-button" disabled={!fresh||pending} onClick={()=>downloadBlob(new Blob([partDxf(part)],{type:'application/dxf'}),`part-${index+1}.dxf`)}>下载 DXF</button></li>)}</ul><button className="studio-button" disabled={!fresh||pending} onClick={()=>void run(async()=>{const files: {name:string;data:string|Uint8Array}[]=plan!.parts.map((part,index)=>({name:`parts/part-${index+1}.dxf`,data:partDxf(part)}));files.push({name:'parts.json',data:JSON.stringify(plan,null,2)},{name:'README.txt',data:workflowOf(concept).productName+'\n二维复现结构草稿，单位mm，1:1。仅包含列明的平面部件；三维曲面、配合、公差及装配仍需工程核对。\n'+plan!.notes});for(const [name,record] of [['hero',hero],['exploded',exploded]] as const)if(record)files.push({name:name+(record.blob.type==='image/jpeg'?'.jpg':'.png'),data:new Uint8Array(await record.blob.arrayBuffer())});downloadBlob(new Blob([zipFiles(files)],{type:'application/zip'}),'产品复现资料.zip')},()=>{},'复现资料已导出。')}>下载效果图、爆炸图与 DXF 资料包</button></>}
 <p role="status">{error||notice}</p></section>
}
