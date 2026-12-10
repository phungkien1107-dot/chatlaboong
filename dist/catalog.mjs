const photos = {
  "37": "https://imgproxy.be.com.vn/preset:sharp/rs:fit:1600/q:75/aHR0cDovL21lZGlh/LmJlLmNvbS52bi5z/dG9yYWdlLmdvb2ds/ZWFwaXMuY29tL2Jp/em9wcy9pbWFnZS82/ZWJjZTAzMi01ZDc4/LTExZjEtOGQxOC1k/YWRiYzY0Zjc5MTgv/b3JpZ2luYWw.webp",
  "38": "https://imgproxy.be.com.vn/preset:sharp/rs:fit:1600/q:75/aHR0cDovL21lZGlh/LmJlLmNvbS52bi5z/dG9yYWdlLmdvb2ds/ZWFwaXMuY29tL2Jp/em9wcy9pbWFnZS81/ZmJhMzY0Yy01ZDc4/LTExZjEtODY4My0z/YTM1MTAyOGI2MzMv/dGh1bWJuYWls.webp",
  "67": "https://imgproxy.be.com.vn/preset:sharp/rs:fit:1600/q:65/aHR0cDovL21lZGlh/LmJlLmNvbS52bi5z/dG9yYWdlLmdvb2ds/ZWFwaXMuY29tL2Jl/LWZvb2QvaW1hZ2Uv/NjFhOGEzNGEtZTMw/MC0xMWYxLThkMTgt/ZGFkYmM2NGY3OTE4/L3Jlc2l6ZWRfdGh1/bWJuYWlsX3c0ODBf/aDQ4MA.webp",
  "69": "https://imgproxy.be.com.vn/preset:sharp/rs:fit:1600/q:65/aHR0cDovL21lZGlh/LmJlLmNvbS52bi5z/dG9yYWdlLmdvb2ds/ZWFwaXMuY29tL2Jl/LWZvb2QvaW1hZ2Uv/NTdjOTZmNWYtZTMw/MC0xMWYxLThkMTgt/ZGFkYmM2NGY3OTE4/L3Jlc2l6ZWRfdGh1/bWJuYWlsX3c0ODBf/aDQ4MA.webp",
  "71": "https://imgproxy.be.com.vn/preset:sharp/rs:fit:1600/q:65/aHR0cDovL21lZGlh/LmJlLmNvbS52bi5z/dG9yYWdlLmdvb2ds/ZWFwaXMuY29tL2Jl/LWZvb2QvaW1hZ2Uv/NTY2MjRhZjUtZTMw/Mi0xMWYxLWFkNDIt/MTY2NDk2YTZiOGJi/L3Jlc2l6ZWRfdGh1/bWJuYWlsX3c0ODBf/aDQ4MA.webp",
  "78": "https://imgproxy.be.com.vn/preset:sharp/rs:fit:1600/q:65/aHR0cDovL21lZGlh/LmJlLmNvbS52bi5z/dG9yYWdlLmdvb2ds/ZWFwaXMuY29tL2Jp/em9wcy9pbWFnZS8x/ZmYxNjM2Ni1hYzAy/LTExZjEtOGQxOC1k/YWRiYzY0Zjc5MTgv/dGh1bWJuYWls.webp",
  "79": "https://imgproxy.be.com.vn/preset:sharp/rs:fit:1600/q:65/aHR0cDovL21lZGlh/LmJlLmNvbS52bi5z/dG9yYWdlLmdvb2ds/ZWFwaXMuY29tL2Jp/em9wcy9pbWFnZS85/YzM5MjBmOS1hNzhh/LTExZjEtOGQxOC1k/YWRiYzY0Zjc5MTgv/dGh1bWJuYWls.webp",
  "80": "https://imgproxy.be.com.vn/preset:sharp/rs:fit:1600/q:65/aHR0cDovL21lZGlh/LmJlLmNvbS52bi5z/dG9yYWdlLmdvb2ds/ZWFwaXMuY29tL2Jp/em9wcy9pbWFnZS8z/MWI2ODc5OS01ZDc3/LTExZjEtODY4My0z/YTM1MTAyOGI2MzMv/dGh1bWJuYWls.webp"
};

export const cover = photos[37];
export const brandPhoto = photos[38];
export const catalogSource={
  url:'https://food.be.com.vn/ha-noi/laboong-tra-o-long-lang-la-boong-ngo-44-nguyen-co-thach-94215',
  channel:'beFood', store:'Ngõ 44 Nguyễn Cơ Thạch, Hà Nội', checkedOn:'2026-12-09',
};

export const products = [
  { id:'nhai-sua', name:'Ô Long Nhài Sữa', category:'Trà sữa', description:'Trà ô long sữa mang hương nhài.', ingredients:'Trà ô long, sữa và hương nhài theo mô tả trên menu.', tags:['nhai','sua'], cream:null, price:40000, topping:'Chưa gồm topping.', custom:true, image:null },
  { id:'nhai-bong-benh', name:'Nhài Bồng Bềnh', category:'Săn Mây', description:'Hương nhài đi cùng một lớp kem mềm.', ingredients:'Hương nhài và lớp kem theo mô tả trên menu.', tags:['nhai','kem'], cream:true, price:47000, topping:'Chưa gồm topping thêm.', custom:true, image:photos[71] },
  { id:'gao-khoi', name:'Gạo Khói', alias:'Ô Long Gạo Khói', category:'Trà sữa', description:'Trà ô long sữa hương gạo rang.', ingredients:'Trà ô long, sữa và hương gạo rang theo mô tả trên menu.', tags:['gao','rang','sua'], cream:null, price:40000, topping:'Chưa gồm topping.', custom:true, image:null },
  { id:'o-long-sua', name:'Ô Long Sữa', category:'Trà sữa', description:'Ô long kết hợp với sữa.', ingredients:'Trà ô long và sữa theo mô tả trên menu.', tags:['sua'], cream:null, price:34000, topping:'Chưa gồm topping.', custom:true, image:null },
  { id:'nho-xanh', name:'Ô Long Nho Xanh', category:'Ô long hoa quả', description:'Trà ô long với nho xanh và thanh long.', ingredients:'Trà ô long, nho xanh và thanh long theo mô tả trên menu.', tags:['nho','thanh long','trai cay'], cream:null, price:43000, image:photos[78] },
  { id:'vai-thanh-long', name:'Ô Long Vải Thanh Long', category:'Ô long hoa quả', description:'Hương vải và thanh long trên nền trà ô long.', ingredients:'Trà ô long, vải và thanh long theo mô tả trên menu.', tags:['vai','thanh long','trai cay'], cream:null, price:40000, image:photos[79] },
  { id:'danh-danh-lac', name:'Ô Long Hoa Dành Dành Lắc', category:'Ô long hoa quả', description:'Trà ô long hương hoa dành dành, có lớp bọt nhẹ.', ingredients:'Trà ô long và hương hoa dành dành theo mô tả trên menu.', tags:['danh danh','hoa'], cream:null, price:25000, image:photos[80] },
  { id:'boong-do', name:'Boong Đỏ', category:'Ô long hoa quả', description:'Trà ô long hương lựu.', ingredients:'Trà ô long và hương lựu theo mô tả trên menu.', tags:['luu','trai cay'], cream:null, price:40000, topping:'Chưa gồm topping.', custom:true, image:null },
  { id:'sua-danh-danh', name:'Ô Long Sữa Hoa Dành Dành', category:'Cần đối chiếu', description:'Tên món trong tài liệu dự án. Chưa đối chiếu đúng món trên menu của chi nhánh.', tags:['danh danh'], cream:null, price:null, image:null },
  { id:'o-long-matcha', name:'Ô Long Matcha', category:'Cần đối chiếu', description:'Tên món trong tài liệu dự án. Chưa đối chiếu đúng món trên menu của chi nhánh.', tags:['matcha'], cream:null, price:null, image:null },
].map(product=>({
  sizes:null, toppingOptions:null, stock:null, source:product.price===null?null:catalogSource,
  approval:product.price===null?'pending_match':'channel_reference', imageRights:product.image?'unconfirmed':null,
  ...product,
}));

export const byProduct = new Map(products.map(product => [product.id, product]));
export const money = amount => new Intl.NumberFormat('vi-VN',{style:'currency',currency:'VND'}).format(amount);
export const fold = value => value.toLowerCase().normalize('NFD').replace(/\p{M}/gu,'').replaceAll('đ','d').trim();

function distance(a,b) {
  let previous = Array.from({length:b.length+1}, (_, index) => index);
  for (const [i,character] of [...a].entries()) {
    const current=[i+1];
    for (const [j, target] of [...b].entries()) {
      current.push(Math.min(current[j]+1,previous[j+1]+1,previous[j]+Number(character!==target)));
    }
    previous=current;
  }
  return previous[b.length];
}

export function searchProducts(query, category='', budget=null) {
  const terms = fold(query).split(/[^a-z0-9]+/).filter(Boolean);
  return products.filter(product => {
    if (category && category!==product.category) return false;
    if (budget!==null && (product.price===null || product.price>budget)) return false;
    const normalized = fold([product.name,product.alias??'',product.description,...product.tags].join(' '));
    return terms.every(term => normalized.includes(term) ||
      (term.length>=4 && normalized.split(/[^a-z0-9]+/).some(word=>distance(term,word)<=1)));
  });
}
