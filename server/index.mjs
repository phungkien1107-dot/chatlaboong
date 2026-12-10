import { createServer } from 'node:http';
import { createHmac, randomUUID, timingSafeEqual } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
import { parseArgs } from 'node:util';
import { createChat } from './chat.mjs';
import { canonicalCart, createZoho, validateLead } from './zoho.mjs';

const webFiles=new Map([['/','index.html'],['/index.html','index.html'],['/app.mjs','app.mjs'],['/style.css','style.css'],['/catalog.mjs','catalog.mjs']]);
const mime={html:'text/html; charset=utf-8',css:'text/css; charset=utf-8',mjs:'text/javascript; charset=utf-8'};
const ttl=30*60*1000;
const consentTtl=15*60*1000;
function json(res,status,data){
  res.writeHead(status,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'});
  res.end(JSON.stringify(data));
}

async function readJson(req) {
  if (req.headers['content-type']?.split(';')[0]!=='application/json') throw new Error('content_type');
  let bytes=0;
  const parts=[];
  for await(const data of req){
    bytes+=data.length;
    if(bytes>24000)throw new Error('size');
    parts.push(data);
  }
  const value=JSON.parse(Buffer.concat(parts).toString());
  if(!value||typeof value!=='object'||Array.isArray(value))throw new Error('shape');
  return value;
}
const personal=/[\w.+-]+@[\w.-]+\.[a-z]{2,}|(?:\+?84|0)(?:[ .-]*\d){8,11}\b|(?:\d[ -]?){12,19}/i;

export function createApp(env=process.env, dependencies={}){
  const chat=dependencies.chat??createChat(env),zoho=dependencies.zoho??createZoho(env);
  const sessions=new Map();
  const secret=env.SESSION_SECRET||randomUUID()+randomUUID();
  const signing=id=>createHmac('sha256',secret).update(id).digest('hex');
  const matches=(a,b)=>typeof a==='string'&&typeof b==='string'&&a.length===b.length&&timingSafeEqual(Buffer.from(a),Buffer.from(b));
  const configuredOrigin=env.PUBLIC_ORIGIN?new URL(env.PUBLIC_ORIGIN).origin:null;
  const validProduction=!!configuredOrigin&&configuredOrigin.startsWith('https://')&&typeof env.SESSION_SECRET==='string'&&env.SESSION_SECRET.length>=32;
  const intake=zoho.available&&validProduction;
  let windowStart=Date.now(),totalCalls=0,leadWindow=Date.now(),leadCalls=0;

  function session(req,res,origin){
    const raw=req.headers.cookie?.match(/(?:^|; *)lb_session=([^;]+)/)?.[1]??'';
    const [id,signature]=raw.split('.');
    const now=Date.now();
    for(const [key,s] of sessions)if(s.expires<=now&&!s.busy&&!s.pending?.busy)sessions.delete(key);
    if(id&&/^[a-f0-9-]{36}$/.test(id)&&/^[a-f0-9]{64}$/.test(signature??'')&&matches(signature,signing(id))&&sessions.has(id)){
      const found=sessions.get(id);found.expires=now+ttl;return found;
    }
    if(sessions.size>=500)return null;
    const key=randomUUID();
    const found={expires:now+ttl,history:[],after:0,total:0,leadTotal:0,pending:null,busy:false,chatConsentAt:null};
    sessions.set(key,found);
    const secure=origin.startsWith('https:')?'; Secure':'';
    res.setHeader('Set-Cookie','lb_session='+key+'.'+signing(key)+'; HttpOnly; SameSite=Strict; Path=/'+secure);
    return found;
  }

  const api=new Set(['/api/chat','/api/lead/consent','/api/lead/review','/api/lead/confirm']);
  return createServer(async (req,res)=>{
    let url;
    try{url=new URL(req.url,'http://localhost');}catch{return json(res,400,{error:'invalid'});}
    const path=url.pathname;
    const origin=configuredOrigin??'http://'+req.headers.host;
    if (path==='/api/status'&&req.method==='GET')return json(res,200,{chat:chat.available,intake,...(intake&&env.ZOHO_ORG_LABEL?{recipient:env.ZOHO_ORG_LABEL}:{})});
    if (!api.has(path)) {
      if (!['GET','HEAD'].includes(req.method)||!webFiles.has(path))return json(res,404,{error:'missing'});
      try{
        const file=webFiles.get(path);
        const body=await readFile(new URL('../dist/'+file,import.meta.url));
        res.writeHead(200,{'Content-Type':mime[file.split('.').at(-1)],'Content-Length':body.length,'X-Content-Type-Options':'nosniff',
          'Referrer-Policy':'no-referrer','Content-Security-Policy':"default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' https://imgproxy.be.com.vn https://media.be.com.vn; frame-ancestors 'self'; form-action 'self'; base-uri 'none'"});
        return res.end(req.method==='HEAD'?undefined:body);
      }catch{return json(res,404,{error:'missing'});}
    }
    if (req.method!=='POST'||req.headers.origin!==origin)return json(res,403,{error:'origin'});
    if (path==='/api/chat'&&!chat.available)return json(res,503,{error:'unavailable'});
    if (path!=='/api/chat'&&!intake)return json(res,503,{error:'unavailable'});
    let data;
    try{data=await readJson(req);}catch{return json(res,400,{error:'invalid'});}
    const s=session(req,res,origin);
    if(!s)return json(res,429,{error:'rate'});
    if (path==='/api/chat') {
      const message=typeof data.message==='string'?data.message.trim():'';
      const cart=canonicalCart(data.cart);
      if(!message||message.length>320||!cart)return json(res,400,{error:'invalid'});
      if(personal.test(message))return json(res,400,{error:'personal'});
      const now=Date.now();
      if(now-windowStart>=60000){windowStart=now;totalCalls=0;}
      if(s.busy||s.after>now||s.total>=30||totalCalls>=45)return json(res,429,{error:'rate'});
      s.after=now+1500;s.total+=1;totalCalls+=1;s.busy=true;
      try{
        const result=await chat.answer(s.history,message,cart,{intakeAvailable:intake});
        s.history=[...s.history,{role:'user',content:message},{role:'assistant',content:result.text}].slice(-12);
        return json(res,200,result);
      }catch(error){
        const kind=error.status===401?'auth':error.status===429?'quota_or_rate':error.name==='AbortError'||error.name==='TimeoutError'||error.name==='APIConnectionTimeoutError'?'timeout':error.kind??'upstream';
        console.warn('laboong_chat',kind);
        return json(res,503,{error:'unavailable'});
      }finally{s.busy=false;}
    }
    const consentValid=()=>s.chatConsentAt!==null&&Date.now()-s.chatConsentAt<=consentTtl;
    if (path==='/api/lead/consent'){
      if(Object.keys(data).length!==1||typeof data.agree!=='boolean')return json(res,400,{error:'invalid'});
      if(!data.agree){
        s.chatConsentAt=null;
        // Do not retry or discard a receipt after a request was already sent.
        if(s.pending?.lead.source==='chatbot'&&!s.pending.busy&&!s.pending.result)s.pending=null;
      }else if(!consentValid()) s.chatConsentAt=Date.now();
      return json(res,200,{state:data.agree?'granted':'revoked'});
    }
    if (path==='/api/lead/review'){
      if(data.source==='chatbot'&&!consentValid())return json(res,403,{error:'consent'});
      const lead=validateLead({...data,consent:data.source==='chatbot'?consentValid():data.consent},{requireConsent:data.source!=='website'});
      if(!lead)return json(res,400,{error:'invalid'});
      const key=signing(JSON.stringify(lead));
      if(s.pending?.busy || (s.pending?.result?.state==='unknown'&&s.pending.key!==key))return json(res,409,{error:'pending'});
      if(s.pending?.key!==key)s.pending={id:randomUUID(),key,lead,consentAt:lead.source==='chatbot'?new Date(s.chatConsentAt).toISOString():null,expires:Date.now()+15*60000,busy:false,result:null};
      return json(res,200,{requestId:s.pending.id,details:lead,state:s.pending.result?.state??'review'});
    }
    const intent=s.pending;
    if(data.confirm!==true||!intent||data.requestId!==intent.id||Date.now()>intent.expires)return json(res,409,{error:'review'});
    if(intent.result?.state==='saved')return json(res,200,{state:'saved',id:intent.result.id});
    if(intent.result?.state==='unknown')return json(res,200,{state:'unknown'});
    if(intent.lead.source==='chatbot'&&!consentValid())return json(res,403,{error:'consent'});
    if(intent.busy)return json(res,409,{error:'pending'});
    if(Date.now()-leadWindow>=60000){leadWindow=Date.now();leadCalls=0;}
    if(s.leadTotal>=8||leadCalls>=25)return json(res,429,{error:'rate'});
    s.leadTotal+=1;leadCalls+=1;
    intent.busy=true;intent.confirmedAt=new Date().toISOString();
    try{
      const result=await zoho.submit(intent.lead,intent);
      intent.result=result;
      if(result.state==='saved'&&intent.lead.source==='chatbot')s.chatConsentAt=null;
      if(result.state!=='saved')console.warn('laboong_zoho',result.reason??'unrecognized');
      return json(res,200,result.state==='saved'?{state:'saved',id:result.id}:{state:result.state});
    }finally{intent.busy=false;}
  });
}

if (process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url) {
  const {values}=parseArgs({options:{port:{type:'string'},host:{type:'string'},strictPort:{type:'boolean'}}});
  const port=Number(values.port??process.env.PORT??8080);
  createApp().listen(port,values.host??'0.0.0.0',()=>console.log('LaBoong listening on port '+port));
}
