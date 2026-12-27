(function(RP){
  'use strict';
  RP.makeRecitalStage=function(THREE,girl){
    const group=parent=>{const node=new THREE.Group();parent.add(node);return node};
    const mesh=(parent,geometry,material,x,y,z)=>{
      const node=new THREE.Mesh(geometry,material);
      node.position.set(x,y,z);parent.add(node);return node;
    };
    const block=(parent,material,x,y,z,width,height,depth)=>
      mesh(parent,new THREE.BoxGeometry(width,height,depth),material,x,y,z);
    const rod=(parent,material,from,to,radius)=>{
      const start=new THREE.Vector3(...from),end=new THREE.Vector3(...to);
      const vector=end.clone().sub(start);
      const node=mesh(parent,new THREE.CylinderGeometry(radius,radius,vector.length(),10),material,0,0,0);
      node.position.lerpVectors(start,end,.5);
      node.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),vector.normalize());
      return node;
    };
    const solid=(parent,shape,material,depth,bevel=.008)=>mesh(parent,new THREE.ExtrudeGeometry(shape,{
      depth,bevelThickness:bevel,bevelSize:bevel,bevelSegments:3,curveSegments:20
    }),material,0,0,0);
    const lacquer=(color,shine=32)=>new THREE.MeshPhongMaterial({color,shininess:shine,specular:0x554370});
    const black=lacquer(0x201a35,75),gold=lacquer(0xf5b955),ivory=lacquer(0xfff4d7);
    const velvet=lacquer(0x873451),wood=lacquer(0x873a1c),maple=lacquer(0xf3a14a),dark=lacquer(0x3b1f27);
    const glow=new THREE.MeshBasicMaterial({color:0xffbe66});
    const partner=girl.clone(true),home=girl.position.clone(),joints={};
    girl.parent.add(partner);
    const colors={Hair:0x643743,Dress:0x268d93,Bow:0xf7ae46,Waistband:0x214965,Sleeve:0xd9fff0};
    const materials=new Map();
    partner.traverse(node=>{
      if(node.name.startsWith('J_'))joints[node.name.slice(2)]=node;
      if(node.name==='Mic'||node.name==='Mouth_Open'||node.name.startsWith('Expr_'))node.visible=node.name==='Expr_Open';
      if(node.name==='Mouth_Smile')node.visible=true;
      const material=node.material;
      if(material&&colors[material.name]){
        if(!materials.has(material)){
          const copy=material.clone();copy.color.setHex(colors[material.name]);materials.set(material,copy);
        }
        node.material=materials.get(material);
      }
    });
    function bench(parent){
      const seat=group(parent);
      block(seat,black,0,.298,-.043,.57,.075,.35);
      block(seat,velvet,0,.345,-.043,.58,.055,.36);
      for(const x of [-.235,.235])for(const z of [-.17,.085]){
        block(seat,black,x,.14,z,.046,.28,.046);block(seat,gold,x,.024,z,.05,.044,.05);
      }
      return seat;
    }
    const seat=bench(girl);
    bench(partner);
    const piano=group(girl),keys=[];
    const rim=new THREE.Shape();
    rim.moveTo(-.786,-.632);rim.lineTo(.786,-.632);rim.lineTo(.786,-1.5);
    rim.bezierCurveTo(.786,-1.93,.08,-1.97,-.06,-1.55);
    rim.bezierCurveTo(-.22,-1.13,-.786,-1.4,-.786,-.98);rim.closePath();
    function plate(parent,material,height,thickness){
      const body=solid(parent,rim,material,thickness);
      body.rotation.x=-Math.PI/2;body.position.y=height;
    }
    plate(piano,black,.414,.249);plate(piano,gold,.455,.009);plate(piano,maple,.665,.01);
    for(let index=0;index<28;index++){
      const x=-.66+index*.049;
      rod(piano,gold,[x,.69,.69],[x,.69,1.01+.4*(x+.66)],.003);
    }
    const lid=group(piano);
    lid.position.set(.79,.706,0);lid.rotation.z=-.215;
    const surface=group(lid);surface.position.x=-.79;
    surface.scale.z=.83;surface.position.z=.315;
    plate(surface,gold,0,.008);plate(surface,black,.016,.035);
    rod(piano,gold,[-.63,.67,1],[-.52,.996,1],.013);
    for(const [x,z] of [[-.693,.6],[.693,.6],[.394,1.59]]){
      mesh(piano,new THREE.CylinderGeometry(.065,.037,.42,8),black,x,.24,z);
      block(piano,gold,x,.075,z,.088,.05,.088);
      mesh(piano,new THREE.SphereGeometry(.044,12,8),gold,x,.044,z);
    }
    block(piano,black,0,.473,.525,1.59,.089,.254);
    block(piano,gold,0,.471,.392,1.58,.012,.008);
    block(piano,velvet,0,.546,.636,1.49,.018,.013);
    for(const side of [-1,1]){
      block(piano,black,side*.769,.562,.527,.056,.093,.261);
      rod(piano,black,[side*.062,.07,.45],[side*.062,.45,.65],.02);
    }
    for(const x of [-.044,0,.044])block(piano,gold,x,.056,.41,.028,.022,.13);
    const sharpNotes=[1,3,6,8,10],step=1.47/36;
    let whites=0;
    for(let pitch=31;pitch<=91;pitch++){
      const sharp=sharpNotes.includes(pitch%12),x=.735-(whites+(sharp?0:.5))*step;
      const material=sharp?black:ivory;
      const key=block(piano,material,x,sharp?.575:.54,sharp?.565:.52,step*(sharp?.6:.955),.044,sharp?.134:.225);
      if(!sharp)whites++;
      keys.push({key,material,pitch,height:key.position.y});
    }
    const score=group(piano);score.position.set(0,.695,.682);score.rotation.x=.18;
    block(score,black,0,.13,0,.5,.275,.016);
    for(const side of [-1,1]){
      const leaf=group(score);leaf.rotation.y=side*.115;
      block(leaf,ivory,side*.114,.137,-.016,.225,.251,.005);
      for(let line=0;line<4;line++)for(let index=0;index<5;index++)
        block(leaf,dark,side*.115,.061+line*.052+index*.006,-.02,.182,.0019,.001);
    }
    const guitar=group(girl);
    guitar.position.set(-.121,.61,.235);guitar.rotation.z=.29;
    const outline=new THREE.Shape();
    outline.moveTo(-.326,0);
    outline.bezierCurveTo(-.326,.21,-.152,.254,-.04,.169);
    outline.bezierCurveTo(.058,.101,.229,.28,.255,0);
    outline.bezierCurveTo(.229,-.28,.058,-.101,-.04,-.169);
    outline.bezierCurveTo(-.152,-.254,-.326,-.21,-.326,0);
    solid(guitar,outline,wood,.092);
    solid(guitar,outline,ivory,.006,.005).position.z=.095;
    solid(guitar,outline,maple,.007,.002).position.z=.103;
    block(guitar,dark,.433,0,.087,.615,.071,.055);
    block(guitar,wood,.797,0,.079,.143,.096,.06);
    for(let fret=0;fret<=17;fret++){
      const x=.732-.91*(1-Math.pow(2,-fret/12));
      block(guitar,fret===0?ivory:gold,x,0,.119,.004,.07,.004);
    }
    for(const side of [-1,1])for(let peg=0;peg<3;peg++){
      rod(guitar,ivory,[.754+peg*.043,side*.039,.079],[.754+peg*.043,side*.067,.079],.011);
    }
    mesh(guitar,new THREE.CircleGeometry(.075,40),dark,.025,0,.114);
    mesh(guitar,new THREE.TorusGeometry(.088,.006,6,48),ivory,.025,0,.116);
    block(guitar,dark,-.186,0,.115,.049,.165,.012);
    for(let string=0;string<6;string++){
      const offset=(string-2.5)*.011;
      rod(guitar,ivory,[-.191,1.58*offset,.125],[.84,offset,.125],.0016);
    }
    let lastMode='';
    return {partner,joints,update(player,time){
      const mode=player.active&&player.mode!=='vocal'?player.mode:'';
      if(mode!==lastMode){
        lastMode=mode;
        piano.scale.z=mode==='duet'?.72:1;
        piano.position.z=mode==='duet'?.14:0;
        if(guitar.parent!==(mode==='duet'?partner:girl))(mode==='duet'?partner:girl).add(guitar);
      }
      piano.visible=!!mode&&mode!=='guitar';
      guitar.visible=mode==='guitar'||mode==='duet';
      partner.visible=mode==='duet';
      seat.visible=!!mode;
      girl.position.copy(home);
      if(!mode)return;
      if(mode==='duet'){
        girl.position.set(-1.4,home.y,-.51);
        partner.position.set(1.24,home.y,.42);
        const blink=time%3.24<.14;
        partner.getObjectByName('Expr_Open').visible=!blink;
        partner.getObjectByName('Expr_Soft').visible=blink;
      }else if(mode==='piano')girl.position.set(-1.02,home.y,-.31);
      for(const item of keys){
        const down=player.keys.includes(item.pitch);
        item.key.material=down?glow:item.material;
        item.key.position.y=item.height-(down?.012:0);
      }
    }};
  };
})(window.RP);
