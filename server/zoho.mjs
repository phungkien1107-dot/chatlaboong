import { byProduct } from '../dist/catalog.mjs';

const regions={hanoi:'Ha Noi',hcm:'Ho Chi Minh',other:'Khac'};
const needs={menu:'Hỏi về đồ uống',order:'Hỏi về đặt món',support:'Hỗ trợ yêu cầu'};
const drinkGroups={'Trà sữa':'Tra sua O Long','Ô long hoa quả':'Tra trai cay','Săn Mây':'San May'};
const verifiedFields=new Set(['Company','Last_Name','Phone','Email','Description','Lead_Source','Email_Opt_Out','LB_Project','LB_Source','LB_Consent','LB_Stage','LB_Area','LB_Drink_Interest','LB_Sample_ID']);
const safeLabel=/^[\p{L}\p{M} .’'-]{2,80}$/u;
const clean=(value,max)=>typeof value==='string'?value.trim().slice(0,max):'';

export function canonicalCart(cart) {
  if (!Array.isArray(cart)||cart.length>30)return null;
  const rows=[];
  for(const line of cart){
    const p=byProduct.get(line?.productId);
    const count=Number(line?.quantity);
    if(!p||p.price===null||!Number.isInteger(count)||count<1||count>30)return null;
    const sugars=['Theo công thức','Ít đường','Đề nghị không thêm đường'];
    const ice=['Theo công thức','Ít đá','Không thêm đá'];
    const s=line.sugar??sugars[0],d=line.ice??ice[0];
    if(!sugars.includes(s)||!ice.includes(d)||(!p.custom&&(s!==sugars[0]||d!==ice[0])))return null;
    rows.push({productId:p.id,name:p.name,quantity:count,sugar:s,ice:d,referencePrice:p.price});
  }
  return rows;
}

export function validateLead(input,{requireConsent=true}={}) {
  if (!input||typeof input!=='object'||Array.isArray(input))return null;
  const name=clean(input.name,80),phone=clean(input.phone,24).replace(/[ .-]/g,'').replace(/^\+84/,'0');
  const email=clean(input.email,100).toLowerCase(),summary=clean(input.summary,400);
  const region=input.region,need=input.need,source=input.source,receipt=input.receipt??'';
  const cart=canonicalCart(input.cart),marketing=input.marketing===true;
  if(!safeLabel.test(name)||!/^0[35789]\d{8}$/.test(phone)||
     (email&&!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))||(marketing&&!email)||
     !Object.hasOwn(regions,region)||!Object.hasOwn(needs,need)||!['website','chatbot'].includes(source)||!['','pickup','delivery'].includes(receipt)||
     !cart||(requireConsent&&input.consent!==true)||!([true,false].includes(input.marketing))||
     /(?:\+?84|0)(?:[ .-]*\d){8,11}\b|[^\s@]+@[^\s@]+\.[^\s@]+/.test(summary))return null;
  return {name,phone,email,region,need,source,cart,summary,marketing,receipt};
}

export function mapLead(lead, intent, env) {
  const items=lead.cart.map(row=>row.quantity+' × '+row.name+' ('+row.sugar+', '+row.ice+')');
  const groups=[...new Set(lead.cart.map(row=>drinkGroups[byProduct.get(row.productId)?.category]).filter(Boolean))];
  return {Company:env.ZOHO_ORG_LABEL,Last_Name:lead.name,Phone:lead.phone,
    ...(lead.email?{Email:lead.email}:{}),LB_Area:regions[lead.region],
    LB_Source:lead.source==='chatbot'?'Chatbot':'Landing page',
    Lead_Source:lead.source==='chatbot'?'Chat':'Online Store',
    LB_Consent:true,Email_Opt_Out:!lead.marketing,LB_Project:env.ZOHO_PROJECT_NAME,
    LB_Stage:'Lead',...(groups.length===1?{LB_Drink_Interest:groups[0]}:{}),
    [env.ZOHO_REQUEST_ID_FIELD]:intent.id,
    Description:[
      'Nhu cầu: '+needs[lead.need],
      lead.receipt?'Hỏi về hình thức nhận: '+(lead.receipt==='pickup'?'nhận tại cửa hàng':'giao hàng'):'',
      items.length?'Món quan tâm: '+items.join('; '):'',
      lead.summary?'Tóm tắt do khách xác nhận: '+lead.summary:'',
      lead.source==='chatbot'
        ? 'Đồng ý thu thông tin trong chat: '+intent.consentAt+'; xác nhận gửi: '+intent.confirmedAt+'.'
        : 'Khách tự xác nhận gửi biểu mẫu website để xử lý yêu cầu: '+intent.confirmedAt+'.',
      'Đồng ý email ưu đãi: '+(lead.marketing?'Có':'Không'),
    ].filter(Boolean).join('\n')};
}

export function createZoho(env, request=fetch) {
  const oauth=Boolean(env.ZOHO_CLIENT_ID&&env.ZOHO_CLIENT_SECRET&&env.ZOHO_REFRESH_TOKEN);
  const apiField=env.ZOHO_REQUEST_ID_FIELD;
  const available=env.ZOHO_INTAKE_ENABLED==='true' &&
    /^[a-zA-Z][a-zA-Z0-9_]{3,70}$/.test(apiField??'') && !verifiedFields.has(apiField) &&
    Boolean(env.ZOHO_ORG_LABEL&&env.ZOHO_PROJECT_NAME&&env.ZOHO_PROJECT_NAME!=='LaBoong DEMO') && oauth;
  let access;
  let refresh;
  async function getToken() {
    if(access&&access.expires>Date.now()+30000)return access.token;
    refresh??=(async()=>{
      const res=await request('https://accounts.zoho.com/oauth/v2/token',{
        method:'POST',redirect:'error',signal:AbortSignal.timeout(7000),
        body:new URLSearchParams({client_id:env.ZOHO_CLIENT_ID,client_secret:env.ZOHO_CLIENT_SECRET,
          refresh_token:env.ZOHO_REFRESH_TOKEN,grant_type:'refresh_token'}),
      });
      const data=await res.json();
      if(!res.ok||typeof data.access_token!=='string'||data.api_domain!=='https://www.zohoapis.com')throw new Error('zoho_auth');
      access={token:data.access_token,expires:Date.now()+Number(data.expires_in??3600)*1000};
      return access.token;
    })().finally(()=>{refresh=undefined;});
    return refresh;
  }

  return {available,async submit(lead,intent){
    if(!available)return {state:'failed',reason:'unconfigured'};
    let token;
    try{token=await getToken();}catch{return {state:'failed',reason:'auth'};}
    try{
      const res=await request('https://www.zohoapis.com/crm/v8/Leads',{
        method:'POST',redirect:'error',signal:AbortSignal.timeout(11000),
        headers:{Authorization:'Zoho-oauthtoken '+token,'Content-Type':'application/json'},
        body:JSON.stringify({data:[mapLead(lead,intent,env)],trigger:[],
          skip_feature_execution:[{name:'cadences'},{name:'connected_workflows'}]}),
      });
      if(res.status===401){access=undefined;return {state:'failed',reason:'auth'};}
      if(res.status>=500||res.status===408)return {state:'unknown',reason:'upstream'};
      const data=await res.json();
      const row=data.data?.[0],id=row?.details?.id;
      if(res.ok&&row?.code==='SUCCESS'&&row?.status==='success'&&/^\d{15,24}$/.test(id??'')){
        return {state:'saved',id};
      }
      if(row?.code==='DUPLICATE_DATA'&&row?.details?.api_name===apiField&&/^\d{15,24}$/.test(id??'')){
        return {state:'saved',id};
      }
      if(res.ok&&!row)return {state:'unknown',reason:'unrecognized'};
      return {state:'failed',reason:'rejected'};
    } catch {return {state:'unknown',reason:'transport'};}
  }};
}
