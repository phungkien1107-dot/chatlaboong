import assert from 'node:assert/strict';
import test from 'node:test';
import { once } from 'node:events';
import { createApp } from './index.mjs';
import { createChat,executeTool } from './chat.mjs';
import { createZoho,validateLead,mapLead } from './zoho.mjs';

const origin='https://laboong.invalid';
const env={SESSION_SECRET:'a-local-test-secret-of-adequate-length',PUBLIC_ORIGIN:origin,
  ZOHO_REQUEST_ID_FIELD:'Fixture_Unique_Request',ZOHO_ORG_LABEL:'LaBoong',ZOHO_PROJECT_NAME:'LaBoong yêu cầu',
  ZOHO_CLIENT_ID:'fixture',ZOHO_CLIENT_SECRET:'fixture',ZOHO_REFRESH_TOKEN:'fixture',ZOHO_INTAKE_ENABLED:'true'};
const payload={name:'Hồ Sơ Mẫu',phone:'0500000000',email:'',region:'hanoi',need:'order',source:'website',
  cart:[{productId:'nhai-sua',quantity:2,referencePrice:1}],summary:'Hỏi về trà',consent:true,marketing:false};
const http=(body,status=200)=>new Response(JSON.stringify(body),{status});

test('không cấu hình thì trang còn hoạt động và API từ chối thu dữ liệu',async t=>{
  const server=createApp({});server.listen(0,'127.0.0.1');await once(server,'listening');
  t.after(()=>server.close());
  const url='http://127.0.0.1:'+server.address().port;
  assert.equal((await fetch(url)).status,200);
  assert.deepEqual(await (await fetch(url+'/api/status')).json(),{chat:false,intake:false});
  const disabled=await fetch(url+'/api/lead/review',{method:'POST',headers:{Origin:url,'Content-Type':'application/json'},body:'{}'});
  assert.equal(disabled.status,503);
});

test('câu tự do đi qua SDK, lịch sử và công cụ có giới hạn',async()=>{
  const calls=[];
  const sdk={responses:{create:async request=>{
    calls.push(request);
    return calls.length===1?{output:[{type:'function_call',name:'search_products',arguments:'{"query":"nhai","category":null,"maximum_price":40000,"exclude_cream":true}',call_id:'fixture'}]}:
      {output:[],output_text:'Mình chưa xác nhận được lựa chọn không kem.'};
  }}};
  const chat=createChat({},sdk);
  const result=await chat.answer([{role:'user',content:'Chào shop, cho mình hỏi chút'}],'thích hương nhài',[]);
  assert.equal(calls[0].model,'gpt-5.4-mini');
  assert.equal(calls[0].store,false);
  assert.equal(calls[0].reasoning.effort,'none');
  assert.match(calls[0].input[0].content,/Chào shop/);
  assert.deepEqual(result.products,['nhai-sua']);
  assert.deepEqual(executeTool('submit_lead',{},[]),{error:'Công cụ hoặc đối số không hợp lệ'});
});

test('giá tin từ danh mục, khi từ chối tiếp thị vẫn gửi được, nguồn khác nhau',()=>{
  const web=validateLead(payload),chat=validateLead({...payload,source:'chatbot'});
  assert.equal(web.cart[0].referencePrice,40000);
  assert.equal(mapLead(web,{id:'id'},env).LB_Source,'Landing page');
  assert.equal(mapLead(chat,{id:'id'},env).LB_Source,'Chatbot');
  assert.equal(mapLead(web,{id:'id'},env).Email_Opt_Out,true);
  assert.equal(validateLead({...payload,consent:false}),null);
  assert.equal(validateLead({...payload,marketing:true}),null);
});

test('Zoho phân biệt lưu, lỗi, chưa rõ và mã gửi đã tồn tại',async()=>{
  let outcome;
  const seen=[];
  const request=async(url,init)=>{
    seen.push([url,init]);
    if(url.includes('accounts.zoho.com'))return http({access_token:'fixture',api_domain:'https://www.zohoapis.com'});
    if(outcome==='offline')throw new Error('offline');
    return http(outcome);
  };
  const zoho=createZoho(env,request);
  const lead=validateLead(payload),intent={id:'request-1',confirmedAt:'2026-12-09T00:00:00.000Z'};
  outcome={data:[{code:'SUCCESS',status:'success',details:{id:'7747937000000000001'}}]};
  assert.equal((await zoho.submit(lead,intent)).state,'saved');
  const body=JSON.parse(seen[1][1].body);
  assert.deepEqual(body.trigger,[]);
  assert.equal(body.data[0].Fixture_Unique_Request,'request-1');
  outcome={data:[{code:'DUPLICATE_DATA',details:{api_name:env.ZOHO_REQUEST_ID_FIELD,id:'7747937000000000001'}}]};
  assert.equal((await zoho.submit(lead,intent)).state,'saved');
  outcome={data:[{code:'INVALID_DATA'}]};
  assert.equal((await zoho.submit(lead,intent)).state,'failed');
  outcome='offline';
  assert.equal((await zoho.submit(lead,intent)).state,'unknown');
});

test('phải xem lại đúng phiên, bấm lặp chỉ tạo một lần',async t=>{
  let writes=0;
  const zoho={available:true,async submit(){writes++;await new Promise(resolve=>setTimeout(resolve,40));return {state:'saved',id:'7747937000000000001'};}};
  const server=createApp(env,{zoho,chat:{available:false}});server.listen(0,'127.0.0.1');await once(server,'listening');
  t.after(()=>server.close());
  const base='http://127.0.0.1:'+server.address().port;
  const post=(path,data,cookie,site=origin)=>fetch(base+path,{method:'POST',headers:{Origin:site,'Content-Type':'application/json',...(cookie?{Cookie:cookie}:{})},body:JSON.stringify(data)});
  assert.equal((await post('/api/lead/review',payload,'','https://other.invalid')).status,403);
  const review=await post('/api/lead/review',payload);
  const cookie=review.headers.get('set-cookie').split(';')[0];
  const {requestId}=await review.json();
  assert.equal(writes,0);
  assert.equal((await post('/api/lead/confirm',{requestId,confirm:true})).status,409);
  assert.equal((await post('/api/lead/confirm',{requestId,confirm:false},cookie)).status,409);
  const calls=await Promise.all([1,2].map(()=>post('/api/lead/confirm',{requestId,confirm:true},cookie)));
  assert.ok(calls.some(response=>response.status===200));
  assert.equal(writes,1);
  assert.equal((await (await post('/api/lead/confirm',{requestId,confirm:true},cookie)).json()).state,'saved');
  assert.equal(writes,1);
});

test('chat chỉ mở đường tiếp nhận khi đồng ý; từ chối hoặc dừng thì không lưu; form website không cần ô đồng ý riêng',async t=>{
  const writes=[];
  const zoho={available:true,async submit(lead,intent){writes.push([lead.source,intent.consentAt,lead.marketing]);return {state:'saved',id:'7747937000000000001'};}};
  const server=createApp(env,{zoho,chat:{available:false}});server.listen(0,'127.0.0.1');await once(server,'listening');t.after(()=>server.close());
  const base='http://127.0.0.1:'+server.address().port;
  const post=(path,body,cookie)=>fetch(base+path,{method:'POST',headers:{Origin:origin,'Content-Type':'application/json',...(cookie?{Cookie:cookie}:{})},body:JSON.stringify(body)});
  const review=(source,cookie)=>post('/api/lead/review',{...payload,source,consent:undefined},cookie);
  const confirm=(requestId,cookie)=>post('/api/lead/confirm',{requestId,confirm:true},cookie);
  assert.equal((await review('chatbot')).status,403);
  const declined=await post('/api/lead/consent',{agree:false});
  const cookie=declined.headers.get('set-cookie').split(';')[0];
  assert.equal((await review('chatbot',cookie)).status,403);
  assert.equal(writes.length,0);
  await post('/api/lead/consent',{agree:true},cookie);
  const ready=await review('chatbot',cookie);assert.equal(ready.status,200);
  const first=(await ready.json()).requestId;
  await post('/api/lead/consent',{agree:false},cookie);
  assert.equal((await confirm(first,cookie)).status,409);
  assert.equal(writes.length,0);
  await post('/api/lead/consent',{agree:true},cookie);
  const second=(await (await review('chatbot',cookie)).json()).requestId;
  assert.equal((await (await confirm(second,cookie)).json()).state,'saved');
  assert.equal((await (await confirm(second,cookie)).json()).state,'saved');
  assert.equal((await review('chatbot',cookie)).status,403);
  const form=await review('website',cookie);assert.equal(form.status,200);
  assert.equal(writes.length,1);
  assert.equal((await (await confirm((await form.json()).requestId,cookie)).json()).state,'saved');
  assert.deepEqual(writes.map(x=>[x[0],!!x[1],x[2]]),[['chatbot',true,false],['website',false,false]]);
});
