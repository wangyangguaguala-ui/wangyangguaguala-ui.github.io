import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import assert from 'node:assert/strict';

class Element {
 children=[]; style={}; rotation={}; position={set(){}};
 add(){} setAttribute(){}
 append(child){this.children.push(child)}
 replaceChildren(){this.children=[]}
 addEventListener(name,fn){this['on'+name]=fn}
 showModal(){this.open=true}
 close(){this.open=false;this.onclose()}
}
const body=new Element(),document={body,head:new Element(),createElement:()=>new Element()};
let receive,last,resolveMic,stopped=false;
const room={
 id:'b',code:'one',phase:'online',joinedAt:1,
 players:new Map([['c',{x:421,z:352,joinedAt:2}]]),
 onEvent(fn){receive=fn},send(event){last=structuredClone(event);return true}
};
const context={
 document,friends:{room,player:{profile:{name:'我'}}},
 T:new Proxy({},{get:()=>Element}),scene:new Element(),groundAt:()=>0,
 pos:{x:421,z:352},walk:false,travel:null,addEventListener(){},clearInterval,clearTimeout,setTimeout:()=>0,
 navigator:{mediaDevices:{getUserMedia:()=>new Promise(resolve=>{resolveMic=resolve})}},
 go(index){assert.equal(index,4)}
};
const activities=vm.runInNewContext(readFileSync(new URL('../activities.js',import.meta.url),'utf8')+'\nsetupActivities()',context);
const find=(label,parent=body)=>parent.textContent===label?parent:parent.children.map(child=>find(label,child)).find(Boolean);
const click=label=>find(label).onclick();
activities.tick(1,.016);
click('活动');click('图书馆 · 五子棋');click('加入棋局');
receive('c',{type:'seat'});
receive('c',{type:'move',cell:15});
assert.equal(last.state.moves.length,0);
for(const cell of [4,3,2,1,0]){
 const board=body.children.find(el=>el.className==='activity-modal').children.find(el=>el.className==='activity-board');
 assert.equal(board.children[cell].disabled,false);
 board.children[cell].onclick();
 if(cell)receive('c',{type:'move',cell:19-cell})
}
assert.equal(last.state.winner,'b');
room.players.set('a',{joinedAt:3});
activities.tick(2000,.016);
assert.equal(last.state.moves.length,9);
click('再来一局');
assert.deepEqual(last.state.seats,['c','b']);
assert.equal(last.state.moves.length,0);
room.players.delete('c');
activities.tick(4000,.016);
assert.equal(last.state.seats.length,0);
click('关闭');click('聊天');
const pending=click('录制语音（最多 8 秒）');
room.code='two';
activities.tick(4010,.016);
resolveMic({getTracks:()=>[{stop(){stopped=true}}]});
await pending;
assert.ok(stopped);
assert.equal(last.type,'state');
const feed=body.children.find(el=>el.className==='activity-feed');
room.players.set('d',{joinedAt:5});
room.public=true;room.code='hall';
activities.tick(4020,.016);
receive('d',{type:'chat',text:'你好'});
receive('d',{type:'chat',text:'刷屏'});
receive('d',{type:'voice',audio:'data:audio/webm;base64,AAAA'});
assert.equal(feed.children.length,1);
context.friends.muted=new Set(['d']);
await new Promise(resolve=>setTimeout(resolve,1250));
receive('d',{type:'chat',text:'已屏蔽'});
assert.equal(feed.children.length,1);
console.log('五子棋轮次、首格五连、旁观、换先、离房清场、换房取消录音、大厅限频与屏蔽通过');
