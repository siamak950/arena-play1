import React,{useEffect,useRef,useState} from "react";
import {Pressable,StyleSheet,Text,View} from "react-native";
type Pt={x:number;y:number};
type Peg=Pt&{kind:"normal"|"soft"|"strong";phase:number};
type Props={cupCount:5|10;targetCup:number|null;roundNo:number;onDone:()=>void;animate?:boolean;selectedCup?:number|null;onSelectCup?:(n:number)=>void;selectable?:boolean};
const W=500,H=700,R=11,PR=7,C=["#ff5268","#ffc247","#3dd6b0","#a78bfa","#4da8ff"];
const fa=(n:number)=>n.toLocaleString("fa-IR");
let audio:any=null;
function sound(kind:"metal"|"glass"){
 if(typeof window==="undefined")return;
 try{const w=window as any,AC=w.AudioContext||w.webkitAudioContext;if(!AC)return;
 const a=audio||(audio=new AC());if(a.state==="suspended")void a.resume();
 const o=a.createOscillator(),g=a.createGain(),t=a.currentTime;
 o.type=kind==="metal"?"triangle":"sine";
 o.frequency.setValueAtTime(kind==="metal"?1450:880,t);
 o.frequency.exponentialRampToValueAtTime(kind==="metal"?620:1320,t+(kind==="metal"?.09:.25));
 g.gain.setValueAtTime(kind==="metal"?.045:.08,t);
 g.gain.exponentialRampToValueAtTime(.001,t+(kind==="metal"?.11:.28));
 o.connect(g);g.connect(a.destination);o.start(t);o.stop(t+.3);
 }catch{}
}
const pegs:Peg[]=[];let pegIndex=0;
for(let row=0;row<11;row++){const n=row+3,gap=42;for(let i=0;i<n;i++){const kind=pegIndex%17===0?"strong":pegIndex%6===0?"soft":"normal";pegs.push({x:W/2+(i-(n-1)/2)*gap,y:92+row*42,kind,phase:pegIndex*1.73});pegIndex++;}}
function pegPosition(p:Peg,t:number):Pt{return{x:p.x+(p.kind==="normal"?0:Math.sin(t*.075+p.phase)*(p.kind==="strong"?17:10)),y:p.y+(p.kind==="normal"?0:Math.sin(t*.045+p.phase)*3)};}
const trays=[{y:245,w:104,amp:142,speed:.026,phase:0},{y:365,w:96,amp:154,speed:.032,phase:2.1},{y:475,w:112,amp:132,speed:.038,phase:4.2}];
function trayPosition(tr:{y:number;w:number;amp:number;speed:number;phase:number},t:number){return W/2+Math.sin(t*tr.speed+tr.phase)*tr.amp;}
function makePath(target:number,count:number){
 const cw=W/count,aim=(target+.5)*cw;
 for(let attempt=0;attempt<220;attempt++){
  let x=W/2+(Math.random()-.5)*18,y=35,vx=(Math.random()-.5)*1.5,vy=0;
  const pts:Pt[]=[{x,y}];let hits=0;
  for(let t=0;t<1500;t++){
   vy=Math.min(vy+.16,5.2);x+=vx/5;y+=vy/5;
   if(x<R){x=R;vx=Math.abs(vx)*.75;}
   if(x>W-R){x=W-R;vx=-Math.abs(vx)*.75;}
   for(const p of pegs){
    const q=pegPosition(p,t);const dx=x-q.x,dy=y-q.y,d=Math.hypot(dx,dy),m=R+PR;
    if(d<m&&d>0){const nx=dx/d,ny=dy/d,v=vx*nx+vy*ny;x=q.x+nx*m;y=q.y+ny*m;
     if(v<0){const power=p.kind==="strong"?2.45:p.kind==="soft"?1.95:1.65;vx-=power*v*nx;vy-=power*v*ny;if(p.kind!=="normal")vx+=(Math.random()-.5)*(p.kind==="strong"?2.2:1.1);hits++;}
    }
   }
   for(const tr of trays){const tx=trayPosition(tr,t);if(vy>0&&Math.abs(y-tr.y)<9&&Math.abs(x-tx)<tr.w/2+R){y=tr.y-R-1;vy=-8.8;vx+=Math.cos(t*tr.speed+tr.phase)*tr.amp*tr.speed*.075;hits++;}}
   if(y>525){vx+=Math.max(-.13,Math.min(.13,(aim-x)*.0011));}
   if(t%2===0)pts.push({x,y});
   if(y>610){const landed=Math.max(0,Math.min(count-1,Math.floor(x/cw)));if(landed===target&&hits>=7)return pts;break;}
  }
 }
 // Keep the server-selected result authoritative while retaining a continuous physical fall.
 let x=W/2+(Math.random()-.5)*14,y=35,vx=(Math.random()-.5)*1.2,vy=0;
 const pts:Pt[]=[{x,y}];
 for(let t=0;t<1500;t++){
  vy=Math.min(vy+.16,5.2);x+=vx/5;y+=vy/5;
  if(x<R){x=R;vx=Math.abs(vx)*.75;}if(x>W-R){x=W-R;vx=-Math.abs(vx)*.75;}
  for(const p of pegs){const q=pegPosition(p,t),dx=x-q.x,dy=y-q.y,d=Math.hypot(dx,dy),m=R+PR;if(d<m&&d>0){const nx=dx/d,ny=dy/d,v=vx*nx+vy*ny;x=q.x+nx*m;y=q.y+ny*m;if(v<0){const power=p.kind==="strong"?2.45:p.kind==="soft"?1.95:1.65;vx-=power*v*nx;vy-=power*v*ny;}}}
  if(y>525)vx+=(Math.max(-.13,Math.min(.13,(aim-x)*.0011)));
  if(t%2===0)pts.push({x,y});
  if(y>610){pts.push({x:aim,y:612},{x:aim,y:620});break;}
 }
 return pts;
}
export default function PhysicsDropBoard({cupCount,targetCup,roundNo,onDone,animate=true,selectedCup=null,onSelectCup,selectable=false}:Props){
 const [size,setSize]=useState({width:0,height:0}),[pos,setPos]=useState<Pt|null>(null),[color,setColor]=useState(C[0]),[done,setDone]=useState(false),[tick,setTick]=useState(0);
 const timer=useRef<any>(null),callback=useRef(onDone);callback.current=onDone;
 useEffect(()=>{
  const {width,height}=size;if(width<100||height<150||targetCup===null||targetCup<0||targetCup>=cupCount)return;
  let cancelled=false;if(timer.current)clearInterval(timer.current);
  setDone(false);setPos(null);setColor(C[Math.floor(Math.random()*C.length)]);
  const path=makePath(targetCup,cupCount),sx=width/W,sy=height/H;let i=0,lastSound=-99;
  setPos({x:path[0].x*sx,y:path[0].y*sy});
  if(!animate){const p=path[path.length-1];setPos({x:p.x*sx,y:p.y*sy});setDone(true);callback.current();return;}
  timer.current=setInterval(()=>{
   if(cancelled)return;
   i=Math.min(i+1,path.length-1);const p=path[i];setTick(i);
   const near=pegs.some(q=>{const z=pegPosition(q,i);return Math.hypot(p.x-z.x,p.y-z.y)<R+PR+2;});
   if(near&&i-lastSound>3){sound("metal");lastSound=i;}
   setPos({x:p.x*sx,y:p.y*sy});
   if(i>=path.length-1){clearInterval(timer.current);sound("glass");setDone(true);callback.current();}
  },16);
  return()=>{cancelled=true;if(timer.current)clearInterval(timer.current);};
 },[size,targetCup,roundNo,animate,cupCount]);
 const {width,height}=size,sx=width/W,sy=height/H,cw=width/cupCount;
 return <View style={s.shell}>
  <View style={s.header}><Text style={s.heading}>⚽ فوتبال کهکشانی</Text><Text style={s.sub}>سقوط توپ میان میله‌های فلزی</Text></View>
  <View style={s.board} onLayout={e=>setSize({width:e.nativeEvent.layout.width,height:e.nativeEvent.layout.height})}>
   <View pointerEvents="none" style={s.glow}/>
   {pegs.map((p,i)=>{const q=pegPosition(p,tick*2);return <View key={i} style={[s.peg,{left:q.x*sx-PR*sx,top:q.y*sy-PR*sy,width:2*PR*sx,height:2*PR*sy,borderRadius:PR*sx,backgroundColor:p.kind==="strong"?"#ef4444":p.kind==="soft"?"#22c55e":"#d8e6f5",borderColor:p.kind==="strong"?"#fecaca":p.kind==="soft"?"#bbf7d0":"#fff"}]}/>;})}
   {trays.map((tr,i)=>{const tx=trayPosition(tr,tick*2);return <View key={"tray"+i} pointerEvents="none" style={[s.tray,{left:(tx-tr.w/2)*sx,top:(tr.y-5)*sy,width:tr.w*sx,height:10*sy}]}/>;})}
   {pos&&<View style={[s.ball,{left:pos.x-R*sx,top:pos.y-R*sy,width:2*R*sx,height:2*R*sy,borderRadius:R*sx,backgroundColor:color}]}><Text style={s.ballMark}>⚽</Text></View>}
   {Array.from({length:cupCount},(_,i)=><Pressable key={i} disabled={!selectable} onPress={()=>onSelectCup?.(i)} style={[s.cup,{left:i*cw+(i===Math.floor((cupCount-1)/2)?cw*.16:3*sx),width:i===Math.floor(cupCount/2)?cw*.68:cw-6*sx,bottom:3*sy,height:82*sy},selectedCup===i&&s.selected,done&&targetCup===i&&s.winner]}>
    <View style={s.rim}/><Text style={s.cupText}>{fa(i+1)}</Text>{i===Math.floor((cupCount-1)/2)&&<Text style={s.double}>۲×</Text>}{done&&targetCup===i&&<Text style={s.goal}>★</Text>}
   </Pressable>)}
  </View>
  <Text style={s.footer}>{done?"توپ وارد لیوان شد":"توپ را تماشا کن؛ برخوردها واقعی‌نما و پیوسته‌اند"}</Text>
 </View>;
}
const s=StyleSheet.create({
 shell:{flex:1,width:"100%",minHeight:0,backgroundColor:"#0b1430",borderRadius:13,padding:5,overflow:"hidden",borderWidth:1,borderColor:"#344b91"},
 header:{alignItems:"center",paddingVertical:4},heading:{color:"#ffd447",fontSize:19,fontWeight:"900"},sub:{color:"#b9c9f5",fontSize:10},
 board:{flex:1,width:"100%",minHeight:0,backgroundColor:"#101b46",position:"relative",overflow:"hidden",borderRadius:9},
 glow:{position:"absolute",top:0,left:"22%",width:"56%",height:"85%",backgroundColor:"#7937a5",opacity:.12,borderRadius:100},
 tray:{position:"absolute",zIndex:3,backgroundColor:"#ffb52e",borderWidth:2,borderColor:"#fff1a8",borderRadius:7,shadowColor:"#ffb52e",shadowOpacity:.95,shadowRadius:10,elevation:9},
 peg:{position:"absolute",backgroundColor:"#d8e6f5",borderWidth:1,borderColor:"#fff",borderBottomWidth:3,borderBottomColor:"#667b9c",shadowColor:"#8edcff",shadowOpacity:.8,shadowRadius:5,elevation:5},
 ball:{position:"absolute",zIndex:5,borderWidth:1.5,borderColor:"#fff",alignItems:"center",justifyContent:"center",shadowColor:"#fff",shadowOpacity:.9,shadowRadius:8,elevation:8},
 ballMark:{fontSize:15,color:"#17213b"},
 cup:{position:"absolute",backgroundColor:"#4b80b5aa",borderWidth:2,borderColor:"#9bdcff",borderBottomWidth:4,borderBottomColor:"#d4eaff",alignItems:"center",justifyContent:"flex-end",overflow:"hidden",borderBottomLeftRadius:13,borderBottomRightRadius:13,shadowColor:"#6bd5ff",shadowOpacity:.35,shadowRadius:8,elevation:4},
 rim:{position:"absolute",top:0,left:-2,right:-2,height:11,borderRadius:8,backgroundColor:"#d8f3ff",borderWidth:1,borderColor:"#fff"},
 cupText:{color:"#fff",fontSize:15,fontWeight:"900",marginBottom:8,textShadowColor:"#07152b",textShadowRadius:5},
 selected:{backgroundColor:"#e9bd5c88",borderColor:"#ffe38d",shadowColor:"#ffd447",shadowOpacity:.8},
 winner:{backgroundColor:"#29c98b99",borderColor:"#8affce",shadowColor:"#4dffba",shadowOpacity:1},
 goal:{position:"absolute",top:20,color:"#fff2a6",fontSize:22,fontWeight:"900"},
 double:{position:"absolute",top:17,color:"#ffe38d",fontSize:10,fontWeight:"900"},
 footer:{color:"#a9bde9",fontSize:9,textAlign:"center",paddingTop:4}
});