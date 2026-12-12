process.env.MONGO_URI='mongodb://x/x'; process.env.JWT_SECRET='x'.repeat(40); process.env.PUBLIC_URL='http://site.test';
process.env.WHATSAPP_NUMBER='201055789537';
const path=require('path').join(__dirname,'..')+'/';
const bcrypt=require(path+'node_modules/bcryptjs');
const Admin=require(path+'models/Admin'), Product=require(path+'models/Product'), Category=require(path+'models/Category');
const hash=bcrypt.hashSync('correct-horse-9',10);
Admin.findOne=()=>({select:async()=>({_id:'a'.repeat(24),email:'admin@x.com',passwordHash:hash})});
Admin.findById=()=>({select:async()=>({email:'admin@x.com'})});
Product.findOne=(q)=>({lean:async()=>q.slug==='argan-oil'?{slug:'argan-oil',nameAr:'زيت الأرجان',nameEn:'Argan Oil',descriptionAr:'وصف <b>"x"</b>',minPriceEGP:150,images:['/uploads/placeholders/oil-bottle.svg','/uploads/products/a.jpg']}:null});
const Media=require(path+'models/Media');
const MEDIA_ID='e'.repeat(24);
Media.create=async()=>({_id:MEDIA_ID});
Media.findById=(id)=>({select:()=>({lean:async()=>id===MEDIA_ID?{_id:MEDIA_ID,contentType:'image/webp',data:Buffer.from('webp-bytes')}:null})});
Media.deleteMany=async()=>({deletedCount:0});
const app=require(path+'app');
const results=[];const t=(n,ok,x='')=>{results.push((ok?'PASS ':'FAIL ')+n+(x?'  '+x:''));};
(async()=>{
 const srv=app.listen(0);const b=`http://localhost:${srv.address().port}`;
 const j=async(m,u,body,h={})=>{const r=await fetch(b+u,{method:m,headers:{'content-type':'application/json',...h},body:body&&JSON.stringify(body)});return {r,d:await r.json().catch(()=>null)}};
 let x=await j('GET','/api/config');t('config exposes whatsapp',x.d.whatsappNumber==='201055789537');
 x=await j('GET','/api/products?sort=bad');t('bad sort -> 400',x.r.status===400);
 x=await j('GET','/api/nope');t('unknown api -> 404 json',x.r.status===404&&x.d.error==='NOT_FOUND');
 x=await j('POST','/api/products',{});t('create product without cookie -> 401',x.r.status===401);
 x=await j('DELETE','/api/categories/'+'a'.repeat(24));t('delete category without cookie -> 401',x.r.status===401);
 x=await j('POST','/api/auth/login',{email:'bad',password:''});t('login invalid body -> 400',x.r.status===400);
 x=await j('POST','/api/auth/login',{email:'admin@x.com',password:'wrong-password'});t('login wrong pw -> 401',x.r.status===401);
 x=await j('POST','/api/auth/login',{email:'admin@x.com',password:'correct-horse-9'});
 const sc=x.r.headers.get('set-cookie')||'';t('login ok sets httpOnly cookie',x.r.status===200&&/HttpOnly/i.test(sc)&&/SameSite=Lax/i.test(sc),sc.split(';').slice(0,1)[0].slice(0,25)+'...');
 const cookie=sc.split(';')[0];
 x=await j('GET','/api/auth/me',null,{cookie});t('me with cookie -> 200',x.r.status===200);
 x=await j('POST','/api/products',{slug:'Bad Slug',options:[]},{cookie});t('product invalid body -> 400 w/ details',x.r.status===400&&x.d.details.length>3);
 x=await j('POST','/api/products/validate-cart',{items:[{productId:'zz',optionId:'1',qty:0}]});t('cart check invalid -> 400',x.r.status===400);
 // upload
 const up=async(buf,type,name='a.png')=>{const f=new FormData();f.append('images',new Blob([buf],{type}),name);const r=await fetch(b+'/api/uploads',{method:'POST',headers:{cookie},body:f});return {r,d:await r.json()}};
 const sharp=require(path+'node_modules/sharp');
 const png=await sharp({create:{width:64,height:64,channels:3,background:{r:180,g:160,b:120}}}).png().toBuffer();
 x=await up(png,'image/png');t('valid png upload -> 201',x.r.status===201&&/^\/media\/[a-f\d]{24}$/.test(x.d.images[0]),JSON.stringify(x.d));
 const saved=x.d.images&&x.d.images[0];
 if(saved){const g=await fetch(b+saved);t('uploaded image is served',g.status===200);}
 x=await up(Buffer.from('<script>alert(1)</script>'),'image/png');t('fake png (text) -> 400',x.r.status===400,x.d.error);
 x=await up(png,'image/svg+xml','a.svg');t('svg mime -> 400',x.r.status===400,x.d.error);
 x=await up(Buffer.concat([png,Buffer.alloc(5*1024*1024)]),'image/png');t('>5MB -> 413',x.r.status===413,x.d.error);
 let r=await fetch(b+'/api/uploads',{method:'POST',body:new FormData()});t('upload without cookie -> 401',r.status===401);
 // OG
 r=await fetch(b+'/product/argan-oil');let h=await r.text();
 t('OG product 200 w/ title',r.status===200&&h.includes('<title>زيت الأرجان | Argan Oil — Eternal</title>'));
 t('OG tags + escaped desc + absolute image',h.includes('og:title')&&!h.includes('<b>')&&h.includes('og:image" content="http://site.test/uploads/products/a.jpg"')&&!h.includes('placeholders/oil-bottle'));
 r=await fetch(b+'/product/nothing');t('OG unknown product -> 404 html',r.status===404);
 // category protection
 const mongoose=require(path+'node_modules/mongoose');mongoose.model('Product').countDocuments=async()=>3;
 const c=new Category({slug:'x',nameAr:'a',nameEn:'b'});
 try{await c.deleteOne();t('category delete blocked',false)}catch(e){t('category with products cannot be deleted',e.status===409&&e.code==='CATEGORY_NOT_EMPTY',e.message)}
 // product model derived price + validation
 const p=new Product({slug:'a',nameAr:'a',nameEn:'a',mainIngredientAr:'a',mainIngredientEn:'a',category:'a'.repeat(24),options:[{size:'60ml',priceEGP:170},{size:'30ml',priceEGP:120}]});
 await p.validate();t('minPriceEGP derived',p.minPriceEGP===120);
 const p2=new Product({slug:'a',nameAr:'a',nameEn:'a',mainIngredientAr:'a',mainIngredientEn:'a',category:'a'.repeat(24),options:[]});
 t('product requires >=1 option',!!(await p2.validate().catch(e=>e)));
 // login rate limit (fresh process IP shared): already 2 failed above (wrong pw) -> keep failing until 429
 let last;for(let i=0;i<9;i++){last=await j('POST','/api/auth/login',{email:'admin@x.com',password:'wrong-password'});if(last.r.status===429)break;}
 t('login rate limited -> 429',last.r.status===429);
 console.log(results.join('\n'));srv.close();process.exit(results.some((r)=>r.startsWith('FAIL'))?1:0);
})();
