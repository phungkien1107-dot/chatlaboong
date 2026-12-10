import { byProduct, money, products, searchProducts } from './catalog.mjs';

const get = id => document.getElementById(id);
const menu = get('menu-items');
const categoryBar = get('categories');
const search = get('search');
const budget = get('budget');
const chat = get('chat');
const chatInput = get('chat-input');
const messages = get('messages');
const latest = get('latest');
const sheet = get('sheet');
const content = get('sheet-content');
const toast = get('toast');
const cart = new Map();
let intakeAvailable=false;
let chatAvailable=false;
const storageKey='la-boong-choices-v1';
const choiceLimit=30;
function persistChoices(){try {sessionStorage.setItem(storageKey,JSON.stringify([...cart.values()]));} catch {}}
try {
  for(const row of JSON.parse(sessionStorage.getItem(storageKey)??'[]').slice(0,choiceLimit)){
    const item=byProduct.get(row.productId);
    if(item?.price!=null&&typeof row.id==='string'&&Number.isInteger(row.quantity)&&row.quantity>=1&&row.quantity<=30){
      cart.set(row.id,{id:row.id,productId:item.id,quantity:row.quantity,sugar:row.sugar,ice:row.ice});
    }
  }
} catch {}
let chatBusy=false;
let leadDraft;
let chatContactGranted=false;
let leadSource='website';
let intakeRecipient='LaBoong';
const mobile = matchMedia('(max-width: 530px)');
let category = '';
let chatOpener;
let sheetOpener;
let chatStarted = false;
let toastTimeout;
let receiptMethod = '';
let editingId;

function element(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text) node.textContent = text;
  return node;
}

function button(text, action, style='secondary') {
  const node=element('button','button '+style,text);
  node.type='button';
  node.addEventListener('click',action);
  return node;
}

function link(text,href,style='secondary') {
  const node=element('a','button '+style,text);
  node.href=href; return node;
}

function showToast(text) {
  clearTimeout(toastTimeout);
  toast.textContent=text;
  toast.hidden=false;
  toastTimeout=setTimeout(()=>{toast.hidden=true;},2200);
}

function photo(container, url, label, eager=false) {
  if (!url) { container.classList.remove('pending'); return; }
  const img = element('img');
  img.alt=label;
  img.width=480;
  img.height=480;
  img.loading=eager?'eager':'lazy';
  img.referrerPolicy='no-referrer';
  const complete=()=>container.classList.remove('pending');
  img.addEventListener('load',()=>{complete();container.querySelector('.photo-fallback').hidden=true;},{once:true});
  img.addEventListener('error',()=>{img.remove();complete();},{once:true});
  img.src=url;
  container.classList.add('pending');
  container.append(img);
}

function productPhoto(product,className='media') {
  const frame=element('div',className);
  frame.append(element('span','photo-fallback',product.image?'Ảnh chưa tải được':'Chưa có ảnh đúng món'));
  photo(frame,product.image,product.name);
  return frame;
}

function card(product) {
  const tile=element('article','card');
  const body=element('div','card-body');
  const footer=element('div','card-footer');
  const choose=button('Chọn món',event=>openProduct(product,event.currentTarget), 'primary');
  choose.disabled=product.price===null;
  footer.append(choose);
  body.append(element('h3','',product.name),element('p','',product.description),element('p','price',product.price===null?'Giá chưa xác nhận':money(product.price)));
  body.append(footer);
  if(product.image) tile.append(productPhoto(product));
  else tile.classList.add('card-text-only');
  tile.append(body);
  return tile;
}

function renderMenu() {
  const matches=searchProducts(search.value,category,budget.value?Number(budget.value):null).filter(p=>p.price!=null);
  get('menu-count').textContent=matches.length ? matches.length+' món' : '';
  get('filter-reset').hidden=!(search.value||category||budget.value);
  get('budget-active').textContent=budget.value?' · đến '+money(Number(budget.value)):'';
  menu.replaceChildren(...matches.filter(item=>item.image).map(card));
  get('menu-text-items').replaceChildren(...matches.filter(item=>!item.image).map(card));
  get('menu-empty').hidden=matches.length>0;
}

const highlight=element('span','pill-highlight');
highlight.setAttribute('aria-hidden','true');
categoryBar.append(highlight);
function positionHighlight() {
  const current=categoryBar.querySelector('[aria-pressed="true"]');
  if (!current) return;
  highlight.style.transform='translate('+current.offsetLeft+'px, '+current.offsetTop+'px)';
  highlight.style.width=current.offsetWidth+'px';
  highlight.style.height=current.offsetHeight+'px';
  categoryBar.classList.add('has-highlight');
}
const categories=[...new Set(products.filter(p=>p.price!=null).map(product=>product.category))];
for (const name of ['',...categories]) {
  const tab=button(name||'Tất cả',()=>{
    category=name;
    for (const option of categoryBar.querySelectorAll('button')) option.setAttribute('aria-pressed',String(option===tab));
    positionHighlight();
    renderMenu();
  },'subtle');
  tab.setAttribute('aria-pressed',String(!name));
  categoryBar.append(tab);
}
new ResizeObserver(positionHighlight).observe(categoryBar);
search.addEventListener('input',renderMenu);
budget.addEventListener('change',renderMenu);

get('filter-reset').addEventListener('click',()=>{
  search.value='';budget.value='';categoryBar.querySelector('button').click();search.focus();
});

function showSheet(title, opener) {
  if (!sheet.open) {
    sheetOpener=opener;
    sheet.showModal();
  }
  get('sheet-title').textContent=title;
  content.replaceChildren();
  get('sheet-close').focus();
}

get('sheet-close').addEventListener('click',()=>sheet.close());
sheet.addEventListener('close',()=>{
  if (sheetOpener?.isConnected && !sheetOpener.hidden) sheetOpener.focus();
  else (!chat.hidden ? (chatAvailable?chatInput:get('chat-close')) : !get('cart-open').hidden?get('cart-open'):search).focus();
  editingId=undefined;
});

function labeled(label,input) {
  const field=element('label','',label);
  field.append(input);
  return field;
}

function openProduct(product, opener, entry) {
  editingId=entry?.id;
  showSheet(product.name,opener);
  if(product.image) content.append(productPhoto(product,'media detail-photo'));
  content.append(element('p','',product.description));
  if (product.price===null) {
    content.append(element('p','', 'Giá và tình trạng phục vụ cần xác nhận trước khi chọn.'),link('Hỏi cửa hàng','tel:+84971794004'));
    return;
  }
  const form=element('form','sheet-form');
  const quantity=element('input');
  quantity.type='number'; quantity.min='1'; quantity.max='30'; quantity.required=true;
  quantity.value=entry?.quantity??1;
  const sugar=element('select');
  const ice=element('select');
  for (const [control,names] of [[sugar,['Theo công thức','Ít đường','Đề nghị không thêm đường']],[ice,['Theo công thức','Ít đá','Không thêm đá']]]) {
    for (const name of names) control.add(new Option(name));
  }
  sugar.value=entry?.sugar??'Theo công thức';
  ice.value=entry?.ice??'Theo công thức';
  const total=element('p','price');
  total.setAttribute('aria-live','polite');
  const showTotal=()=>{total.textContent=quantity.validity.valid?'Tiền món tham khảo '+money(product.price*Number(quantity.value)):'Chọn từ 1 đến 30 ly.';};
  quantity.addEventListener('input',showTotal);
  showTotal();
  if (product.custom) {
    form.append(labeled('Yêu cầu về đường',sugar),labeled('Yêu cầu về đá',ice),element('p','fine','Tùy chỉnh cần cửa hàng xác nhận.'));
  }
  const save=button(entry?'Lưu thay đổi':'Thêm vào giỏ',()=>{},'primary');
  save.type='submit';
  form.append(labeled('Số ly',quantity),total,save);
  form.addEventListener('submit',event=>{
    event.preventDefault();
    if (!form.reportValidity()) return;
    if(!editingId&&cart.size>=choiceLimit){showToast('Danh sách đã đủ 30 dòng. Hãy sửa các món đã chọn.');return;}
    const id=editingId??crypto.randomUUID();
    cart.set(id,{id,productId:product.id,quantity:Number(quantity.value),sugar:sugar.value,ice:ice.value});
    updateCount();
    if (editingId) {editingId=undefined;renderCart();showToast('Đã sửa lựa chọn.');}
    else {sheet.close();showToast('Đã thêm '+product.name+' vào giỏ.');}
  });
  content.append(form);
}

function updateCount() {
  const count=[...cart.values()].reduce((sum,line)=>sum+line.quantity,0);
  for (const node of document.querySelectorAll('[data-count]')) node.textContent=count;
  get('cart-open').hidden=count===0;
  get('chat-cart').hidden=count===0;
  persistChoices();
}

function cartTotal() {
  return [...cart.values()].reduce((sum,line)=>sum+line.quantity*byProduct.get(line.productId).price,0);
}

function updateQuantity(line,delta) {
  const next=line.quantity+delta;
  if (next<1 || next>30) return;
  line.quantity=next;
  updateCount();
  renderCart();
}

function renderCart(opener) {
  if(opener)leadSource=opener.id==='chat-cart'?'chatbot':'website';
  showSheet('Món đã chọn',opener);
  if (!cart.size) {content.append(element('p','', 'Chưa có món nào. Anh/chị có thể chọn từ menu.'));return;}
  for (const item of cart.values()) {
    const product=byProduct.get(item.productId);
    const row=element('article','cart-line');
    const info=element('div');
    const controls=element('div','actions');
    const minus=button('−',()=>updateQuantity(item,-1)),plus=button('+',()=>updateQuantity(item,1));
    minus.setAttribute('aria-label','Giảm số ly '+product.name);
    plus.setAttribute('aria-label','Tăng số ly '+product.name);
    minus.disabled=item.quantity===1; plus.disabled=item.quantity===30;
    controls.append(minus,element('span','',String(item.quantity)),plus,
      button('Sửa',event=>openProduct(product,event.currentTarget,item)),
      button('Xóa',()=>{cart.delete(item.id);updateCount();renderCart();},'subtle'));
    info.append(element('h3','',product.name),element('p','fine',[item.sugar,item.ice].join(' · ')),
      element('p','fine','Đơn giá tham khảo '+money(product.price)+' · Thành tiền '+money(product.price*item.quantity)),controls);
    if(product.image) row.append(productPhoto(product));
    else row.classList.add('cart-line-text');
    row.append(info);
    content.append(row);
  }
  content.append(element('p','price','Tổng tham khảo '+money(cartTotal())),
    element('p','fine','Danh sách này chưa phải đơn đặt hàng.'));
  if (intakeAvailable) content.append(button('Gửi yêu cầu tư vấn',()=>openLeadForm(leadSource),'primary'));
  else content.append(link('Gọi quán để xác nhận','tel:+84971794004'));
}

let staleScroll=false;
function stickToBottom() {
  messages.scrollTop=messages.scrollHeight;
  latest.hidden=true;
}
messages.addEventListener('scroll',()=>{
  staleScroll=messages.scrollHeight-messages.clientHeight-messages.scrollTop>55;
  if (!staleScroll) latest.hidden=true;
});
latest.addEventListener('click',stickToBottom);
function appendMessage(node) {
  const keepReading=staleScroll;
  messages.append(node);
  if (keepReading) latest.hidden=false;
  else stickToBottom();
}
function say(text,mine=false) {appendMessage(element('p',mine?'message mine':'message',text));}
function showMenuFromChat() {
  closeChat(false);
  document.getElementById('menu').scrollIntoView();
  search.focus({preventScroll:true});
}
function restrictBackground() {
  const restricted=!chat.hidden&&mobile.matches;
  for (const node of document.querySelectorAll('body > header,body > main,body > footer')) node.inert=restricted;
  document.body.classList.toggle('chat-open',!chat.hidden);
}
function openChat(opener) {
  if (chat.hidden) {
    chatOpener=opener;
    chat.hidden=false;
    get('chat-launch').setAttribute('aria-expanded','true');
    restrictBackground();
  }
  if (chatAvailable && !chatStarted) {
    chatStarted=true;
    say('Chào bạn, mình có thể giúp bạn xem menu hoặc chọn món theo khẩu vị.');
  }
  (mobile.matches||!chatAvailable?get('chat-close'):chatInput).focus();
}
function closeChat(restore=true) {
  chat.hidden=true;
  get('chat-launch').setAttribute('aria-expanded','false');
  restrictBackground();
  if (restore) (chatOpener?.isConnected?chatOpener:get('chat-launch')).focus();
}
document.querySelectorAll('[data-chat]').forEach(node=>node.addEventListener('click',()=>openChat(node)));
get('chat-close').addEventListener('click',()=>closeChat());
get('chat-menu').addEventListener('click',showMenuFromChat);
get('cart-open').addEventListener('click',event=>renderCart(event.currentTarget));
get('chat-cart').addEventListener('click',event=>renderCart(event.currentTarget));
mobile.addEventListener('change',restrictBackground);
chat.addEventListener('keydown',event=>{
  if (event.key==='Escape' && !sheet.open) {event.stopPropagation();closeChat();}
});
chatInput.addEventListener('input',()=>{
  chatInput.style.height='auto';chatInput.style.height=Math.min(chatInput.scrollHeight,112)+'px';
});
chatInput.addEventListener('keydown',event=>{
  if (event.key==='Enter' && !event.shiftKey && !event.isComposing) {event.preventDefault();get('chat-form').requestSubmit();}
});
async function api(path,body) {
  const response=await fetch(path,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body),signal:AbortSignal.timeout(32000)});
  const data=await response.json().catch(()=>({}));
  if(!response.ok)throw Object.assign(new Error('Request unavailable'),{code:data.error});
  return data;
}

get('chat-form').addEventListener('submit',async event=>{
  event.preventDefault();
  const value=chatInput.value.trim();
  if (!value||chatBusy||!chatAvailable) return;
  if (/(?:\+?84|0)(?:[ .-]*\d){8,11}\b|[^\s@]+@[^\s@]+\.[^\s@]+|(?:\d[ -]?){12,19}/.test(value)) {
    say('Bạn có thể hỏi về món mà không cần nhập thông tin cá nhân.');
    return;
  }
  say(value,true);
  chatInput.value='';chatInput.style.height='';
  chatBusy=true;
  const submit=event.currentTarget.querySelector('button[type=submit]');
  submit.disabled=true;
  const loading=element('p','message','Trợ lý đang trả lời…');
  appendMessage(loading);
  try {
    const answer=await api('/api/chat',{message:value,cart:[...cart.values()]});
    loading.remove();
    if(typeof answer.text!=='string')throw new Error('Invalid response');
    say(answer.text);
    const items=(Array.isArray(answer.products)?answer.products:[]).map(id=>byProduct.get(id)).filter(item=>item?.price!=null).slice(0,3);
    if(items.length){
      const grid=element('div','chat-cards');
      grid.append(...items.map(item=>card(item)));
      appendMessage(grid);
    }
  } catch(error) {
    loading.remove();
    if(!chatInput.value) chatInput.value=value;
    say(error.code==='rate'?'Bạn thử lại sau một lát nhé.':'Tư vấn tự động hiện chưa khả dụng. Bạn vẫn có thể xem menu và chọn món.');
  } finally {chatBusy=false;submit.disabled=false;}
});

function field(kind,name,max) {
  const input=element('input');input.type=kind;input.name=name;input.maxLength=max;
  return input;
}
function options(values,name) {
  const select=element('select');select.name=name;
  for(const [value,label] of values)select.add(new Option(label,value));
  return select;
}
function consentDialog(opener) {
  leadSource='chatbot';
  showSheet('Xin phép nhận thông tin',opener);
  const notice=element('p','','Bạn có đồng ý để '+intakeRecipient+' nhận tên và số điện thoại để xử lý yêu cầu này không? Bạn vẫn xem menu và hỏi món nếu chọn Không.');
  const status=element('p','fine');status.setAttribute('role','status');
  const accept=button('Đồng ý và tiếp tục',async()=>{
    accept.disabled=true;decline.disabled=true;
    try {
      const result=await api('/api/lead/consent',{agree:true});
      if(result.state!=='granted')throw Error('not granted');
      chatContactGranted=true;
      if(sheet.open&&accept.isConnected)renderLeadForm('chatbot');
    } catch {status.textContent='Chưa mở được bước gửi thông tin. Bạn có thể thử lại.';accept.disabled=false;decline.disabled=false;}
  },'primary');
  const decline=button('Không',()=>{leadDraft=undefined;chatContactGranted=false;sheet.close();});
  const actions=element('div','actions');actions.append(accept,decline);
  content.append(notice,actions,status);
}
function openLeadForm(source,opener){
  if(!intakeAvailable)return;
  if(source==='chatbot'&&!chatContactGranted){consentDialog(opener);return;}
  renderLeadForm(source,opener);
}
async function stopChatContact(){
  leadDraft=undefined;chatContactGranted=false;
  try {await api('/api/lead/consent',{agree:false});}
  catch {showToast('Chưa xác nhận được việc dừng trên máy chủ. Vui lòng đóng trang nếu không muốn tiếp tục.');return;}
  if(sheet.open)sheet.close();
  showToast('Đã dừng nhập thông tin.');
}
function renderLeadForm(source,opener) {
  if(!intakeAvailable)return;
  leadSource=source;
  showSheet('Gửi yêu cầu tư vấn',opener);
  const form=element('form','sheet-form');
  const name=field('text','name',80),phone=field('tel','phone',24),email=field('email','email',100);
  name.required=true;phone.required=true;
  name.autocomplete='name';phone.autocomplete='tel';email.autocomplete='email';
  const region=options([['other','Không chọn'],['hanoi','Hà Nội'],['hcm','TP. Hồ Chí Minh']],'region');
  const need=options([['menu','Hỏi về đồ uống'],['order','Hỏi về đặt món'],['support','Hỗ trợ yêu cầu']],'need');
  const summary=element('textarea');summary.name='summary';summary.maxLength=400;summary.rows=3;
  const marketing=field('checkbox','marketing',40);
  need.value=cart.size?'order':'menu';
  if(leadDraft?.source===source)for(const input of [name,phone,email,region,need,summary,marketing]){
    if(input.type==='checkbox') input.checked=Boolean(leadDraft[input.name]);
    else if(leadDraft[input.name]!==undefined) input.value=leadDraft[input.name];
  }
  const next=button('Xem lại yêu cầu',()=>{},'primary');next.type='submit';
  const note=element('p','fine');note.setAttribute('role','status');
  const emailRow=labeled('Email nhận ưu đãi',email);
  const syncEmail=()=>{emailRow.hidden=!marketing.checked;email.disabled=!marketing.checked;};
  marketing.addEventListener('change',syncEmail);syncEmail();
  const extras=element('details','lead-extras');extras.append(element('summary','','Thêm thông tin (không bắt buộc)'),labeled('Khu vực',region),labeled('Bạn cần gì?',need));
  form.append(labeled('Tên xưng hô',name),labeled('Số điện thoại liên hệ',phone),labeled('Nội dung muốn hỏi (không bắt buộc)',summary),extras,
    element('p','fine','Thông tin được gửi cho '+intakeRecipient+' để xử lý yêu cầu. Nhận email ưu đãi là tùy chọn.'),
    labeled('Tôi muốn nhận email ưu đãi (tùy chọn).',marketing),emailRow,note,next);
  content.append(form);
  if(source==='chatbot')content.append(button('Dừng và xóa thông tin đang nhập',stopChatContact,'subtle'));
  form.addEventListener('submit',async event=>{
    event.preventDefault();
    if(next.disabled)return;
    if(marketing.checked&&!email.value){note.textContent='Nhập email hoặc bỏ chọn nhận ưu đãi.';email.focus();return;}
    const data=Object.fromEntries(new FormData(form));
    leadDraft={...data,marketing:marketing.checked,source,receipt:receiptMethod,cart:[...cart.values()]};
    next.disabled=true;note.textContent='Đang kiểm tra thông tin…';
    try {const review=await api('/api/lead/review',leadDraft);if(sheet.open&&form.isConnected)showReview(review);}
    catch(error){if(error.code==='consent'&&source==='chatbot'){leadDraft=undefined;chatContactGranted=false;consentDialog();return;}note.textContent=error.code==='pending'?'Lượt trước chưa rõ kết quả. Vui lòng liên hệ LaBoong để kiểm tra.':'Chưa mở được bước xác nhận. Kiểm tra tên, điện thoại hoặc thử lại sau.';}
    finally{next.disabled=false;}
  });
}

function showReview(review) {
  showSheet('Xác nhận thông tin');
  const d=review.details,status=element('p','fine');status.setAttribute('role','status');
  content.append(element('p','',d.name+' · '+d.phone));
  if(d.email) content.append(element('p','',d.email));
  content.append(element('p','','Nhận email ưu đãi: '+(d.marketing?'Có':'Không')));
  if(d.summary)content.append(element('p','',d.summary));
  const labels={menu:'Hỏi về đồ uống',order:'Hỏi về đặt món',support:'Hỗ trợ yêu cầu',hanoi:'Hà Nội',hcm:'TP. Hồ Chí Minh',other:'Khu vực khác'};
  content.append(element('p','',labels[d.need]+(d.region==='other'?'':' · '+labels[d.region])));
  for(const item of d.cart)content.append(element('p','fine',item.quantity+' × '+item.name+' · '+item.sugar+' · '+item.ice));
  if(d.receipt)content.append(element('p','fine',d.receipt==='pickup'?'Hỏi về nhận tại cửa hàng':'Hỏi về giao hàng'));
  if(d.cart.length)content.append(element('p','fine','Tiền món tham khảo '+money(d.cart.reduce((sum,row)=>sum+row.referencePrice*row.quantity,0))));
  const confirm=button('Xác nhận và gửi',async()=>{
    if(confirm.disabled)return;
    confirm.disabled=true;back.disabled=true;status.textContent='Đang gửi yêu cầu…';
    try{
      const result=await api('/api/lead/confirm',{requestId:review.requestId,confirm:true});
      if(result.state==='saved'){status.textContent='Đã lưu yêu cầu. Mã tiếp nhận: '+result.id;leadDraft=undefined;chatContactGranted=false;return;}
      if(result.state==='unknown'){status.textContent='Chưa rõ kết quả. Liên hệ LaBoong để kiểm tra trước khi gửi lại. Mã gửi '+review.requestId;return;}
      status.textContent='Chưa gửi được yêu cầu. Bạn có thể thử lại.';confirm.disabled=false;back.disabled=false;
    }catch(error){if(error.code==='consent'&&leadSource==='chatbot'){leadDraft=undefined;chatContactGranted=false;consentDialog();return;}status.textContent='Chưa rõ kết quả. Liên hệ LaBoong để kiểm tra trước khi gửi lại. Mã gửi '+review.requestId;}
  },'primary');
  const back=button('Sửa thông tin',()=>openLeadForm(leadSource));
  content.append(status,confirm,back);
  if(leadSource==='chatbot')content.append(button('Dừng và xóa thông tin đang nhập',stopChatContact,'subtle'));
  if(review.state==='unknown'){confirm.disabled=true;back.disabled=true;status.textContent='Lần gửi này chưa rõ kết quả. Vui lòng liên hệ LaBoong để kiểm tra. Mã gửi '+review.requestId;}
}
get('chat-lead').addEventListener('click',event=>openLeadForm('chatbot',event.currentTarget));
fetch('/api/status',{cache:'no-store'}).then(r=>r.ok?r.json():null).then(data=>{
  chatAvailable=data?.chat===true;
  get('chat-form').hidden=!chatAvailable;
  get('chat-offline').hidden=chatAvailable;
  if(data?.intake!==true)return;
  intakeAvailable=true;
  intakeRecipient=typeof data.recipient==='string'?data.recipient:'LaBoong';
  get('chat-lead').hidden=false;
  const entry=button('Gửi yêu cầu tư vấn',event=>openLeadForm('website',event.currentTarget));
  document.querySelector('#cua-hang .actions').append(entry);
}).catch(()=>{get('chat-offline').hidden=false;});

if(window.visualViewport){
  const updateViewport=()=>{
    chat.style.setProperty('--chat-vh',Math.round(window.visualViewport.height)+'px');
    chat.style.setProperty('--chat-top',Math.round(window.visualViewport.offsetTop)+'px');
  };
  window.visualViewport.addEventListener('resize',updateViewport);
  window.visualViewport.addEventListener('scroll',updateViewport);
  updateViewport();
}
updateCount();
renderMenu();
