// Each articulated part is baked into a single vertex-colored mesh.
const Wardrobe=(()=>{
 const T=THREE, shirts=['#127e76','#eb6842','#5580cd','#9470bd','#e7a536','#dc7192'],
 tones=['#ffdab4','#ecb58e','#bb7955','#865439'], hair=['#37282a','#633c2a','#27293a','#884b36'];
 const material=new T.MeshPhongMaterial({vertexColors:true,shininess:6,specular:0x12100e,emissive:0x171210});
 const sphere=new T.SphereGeometry(1,14,10),cylinder=new T.CylinderGeometry(1,1,1,18),box=new T.BoxGeometry(),torus=new T.TorusGeometry(1,.12,6,24);
 const circle=new T.CircleGeometry(.44,32),shade=new T.MeshBasicMaterial({color:0x183132,opacity:.27,transparent:true,depthWrite:false});
 function make(style){
  const root=new T.Group(),body=new T.Group(),arms=[],legs=[],eyes=[];
  root.add(body);
  const coat=shirts[style.color],skin=tones[style.tone],dark=hair[style.cut],cream='#fff3d9',navy='#253757',tan='#a4653e';
  function part(parent,x,y,z,fn){
   const pos=[],col=[],nor=[],vec=new T.Vector3(),mat=new T.Matrix4(),nm=new T.Matrix3(),q=new T.Quaternion();
   function form(g,c,x,y,z,w,h,d,rz=0,rx=0,ry=0){
    q.setFromEuler(new T.Euler(rx,ry,rz));mat.compose(new T.Vector3(x,y,z),q,new T.Vector3(w,h,d));nm.getNormalMatrix(mat);
    const color=new T.Color(c),v=g.attributes.position,n=g.attributes.normal;
    for(let i=0;i<g.index.count;i++){
     const j=g.index.getX(i);
     vec.fromBufferAttribute(v,j).applyMatrix4(mat);pos.push(vec.x,vec.y,vec.z);
     vec.fromBufferAttribute(n,j).applyNormalMatrix(nm);nor.push(vec.x,vec.y,vec.z);
     col.push(color.r,color.g,color.b)
    }
   }
   fn(form.bind(null,sphere),form.bind(null,cylinder),form.bind(null,box),form.bind(null,torus));
   const geo=new T.BufferGeometry();
   for(let [attr,data] of [['position',pos],['color',col],['normal',nor]])geo.setAttribute(attr,new T.Float32BufferAttribute(data,3));
   const mesh=new T.Mesh(geo,material);mesh.position.set(x,y,z);parent.add(mesh);return mesh
  }
  part(body,0,0,0,(s,c,b)=>{
   s(navy,0,.66,0,.24,.14,.18);s(coat,0,.985,0,.298,.366,.219);
   c(coat,0,.843,0,.277,.25,.203);s(coat,0,.726,0,.28,.077,.207);
   s(cream,0,1.228,0,.181,.082,.18);s(coat,0,1.232,-.13,.31,.107,.208);
   s('#d49b62',0,.963,-.234,.263,.34,.15);s(tan,0,.82,-.32,.227,.16,.092);
   s('#f1c182',0,1.107,-.329,.222,.139,.082);b('#704328',0,1,-.409,.08,.125,.02);
   s(cream,0,1,-.425,.018,.018,.009);
   for(let k of [-1,1]){
    s(navy,k*.194,1.036,.129,.042,.228,.056,-k*.13);
    c(cream,k*.05,1.124,.204,.009,.16,.009,k*.11);
    s(cream,k*.048,1.046,.217,.014,.018,.012)
   }
   s('#f8cc60',.112,.97,.211,.049,.049,.014);
   s(cream,.112,.97,.225,.021,.021,.006)
  });
  let head=part(body,0,1.61,0,(s,c,b,r)=>{
   s(skin,0,-.009,0,.381,.359,.35);
   for(let k of [-1,1]){
    s(skin,k*.365,-.054,0,.067,.086,.063);
    s('#f09281',k*.213,-.109,.273,.064,.029,.018,0,0,k*.58);
    s(dark,k*.14,.066,.324,.055,.013,.013,k*.09);
    if(style.glasses)r('#4d3831',k*.144,-.029,.349,.101,.095,.084)
   }
   if(style.glasses)b('#4d3831',0,-.019,.351,.105,.014,.016);
   for(let i=-3;i<=3;i++)s('#893f36',i*.016,-.143+.0022*i*i,.321,.013,.012,.012);
   s(dark,0,.17,-.044,.426,.292,.403);s(dark,0,.017,-.172,.414,.329,.258);
   for(let k of [-1,1])s(dark,k*.341,.106,.057,.069,.161,.161,k*.32);
   for(let i=-2;i<=2;i++){
    let x=i*.13;
    s(dark,x,.226-.01*Math.abs(i),.252-.021*(i*i),.111,.145+.024*Math.sin(i*2+style.cut),.095,-.46+style.cut*.22)
   }
   if(style.cut===1){
    s(dark,0,.373,-.273,.218,.212,.21);s(coat,0,.285,-.29,.209,.059,.181);
    s(dark,.03,.55,-.3,.083,.066,.094)
   }else if(style.cut===2){
    for(let k of [-1,1])s(dark,k*.323,-.094,-.08,.112,.234,.24,k*.1);
    s(dark,0,-.17,-.198,.396,.188,.201)
   }else if(style.cut===3){
    s(coat,0,.289,-.04,.455,.242,.435);
    s(coat,0,.232,.318,.391,.052,.25,0,-.075);s(cream,0,.526,-.04,.048,.031,.051);
    s(cream,0,.355,.379,.06,.061,.023)
   }else{
    s(dark,.076,.405,-.029,.111,.124,.113,-.8);
    s(dark,-.073,.399,.02,.119,.08,.124,.21)
   }
  });
  for(let k of [-1,1]){
   eyes.push(part(head,k*.143,-.03,.326,s=>{s('#322629',0,0,0,.035,.054,.025);s('#fff8dc',.009,.021,.022,.012,.015,.009)}));
   arms.push(part(body,k*.268,1.155,0,(s,c)=>{
    s(coat,0,-.146,0,.104,.237,.112);c(cream,0,-.338,0,.085,.057,.09);
    s(skin,0,-.422,0,.078,.097,.086);s(skin,-k*.052,-.402,.054,.038,.055,.047)
   }));
   legs.push(part(body,k*.13,.693,0,(s,c)=>{
    c(navy,0,-.218,0,.107,.415,.113);s(navy,0,-.203,0,.12,.243,.129);
    c(cream,0,-.438,0,.094,.1,.102);s(cream,0,-.553,.049,.123,.104,.194);
    s('#c0ad94',0,-.603,.049,.125,.048,.198);s(coat,0,-.53,.098,.101,.051,.08)
   }))
  }
  const shadow=new T.Mesh(circle,shade);root.add(shadow);shadow.rotation.x=-Math.PI/2;shadow.position.y=.015;
  let stride=0,swing=0;
  function pose(dt,t,speed,waving){
   const runMix=Math.min(Math.max((speed-7)/7,0),1);
   swing+=(Math.min(speed/3,1)-swing)*(1-Math.exp(-dt*14));
   stride+=dt*(6+Math.min(speed,15)*(runMix>0?1.15:.95));
   let step=Math.sin(stride)*swing;
   body.position.y=.023+Math.abs(step)*(.055+.035*runMix)+Math.sin(t*2.6)*.008;
   body.rotation.y=-.095*step;
   body.rotation.x=.14*runMix;
   head.rotation.z=.027*Math.sin(t*2)+(waving?.101:0);
   head.rotation.y=.064*Math.sin(t*1.36);
   eyes.forEach(e=>e.scale.y=t%4.2<.134?.12:1);
   for(let i=0;i<2;i++){
    let k=i?1:-1;
    legs[i].rotation.x=k*(.68+.28*runMix)*step;arms[i].rotation.x=-k*(.59+.34*runMix)*step;
    arms[i].rotation.z=k*(waving&&i?2.42+.34*Math.sin(13*t):.176+.043*Math.sin(t*2.6))
   }
  }
  return {root,pose,dispose(){root.removeFromParent();root.traverse(m=>{if(m.geometry&&m!==shadow)m.geometry.dispose()})}}
 }
 return {make,shirts,tones}
})();
