import React,{useEffect,useRef,useState} from "react";
import {Pressable,StyleSheet,Text,View} from "react-native";
type Pt={x:number;y:number};
type Props={cupCount:5|10;targetCup:number|null;roundNo:number;onDone:()=>void;animate?:boolean;selectedCup?:number|null;onSelectCup?:(n:number)=>void;selectable?:boolean};
const W=400,H=600,R=10,P=7,C=["#e4572e","#f3a712","#2a9d8f","#8e5bd9","#e0457b"];
const fa=(n:number)=>n.toLocaleString("fa-IR");
function sound(kind:"metal"|"glass"){
 if(typeof window==="undefined")return;
 try{const w=window as any,AC=w.AudioContext||w.webkitAudioContext;if(!AC)return;
 const ctx=soundContext||(soundContext=new AC());if(ctx.state==="suspended")void ctx.resume();
 const osc=ctx.createOscillator(),gain=ctx.createGain(),now=ctx.currentTime;
 osc.type=kind==="metal"?"triangle":"sine";osc.frequency.setValueAtTime(kind==="metal"?1450:880,now);osc.frequency.exponentialRampToValueAtTime(kind==="metal"?620:1320,now+.09);
 gain.gain.setValueAtTime(kind==="metal"?.075:.11,now);gain.gain.exponentialRampToValueAtTime(.001,now+(kind==="metal"?.11:.32));
 osc.connect(gain);gain.connect(ctx.destination);osc.start(now);osc.stop(now+.34);
 }catch{}
}
let soundContext:any=null;
const pegs:Pt[]=[];
for(let r=0;r<9;r++){const off=r%2?40:20;for(let x=off;x<W;x+=40)pegs.push({x,y:90+r*44});}
function makePath(target:number,count:number){
 const cw=W/count;
 for(let a=0;a<4000;a++){
  let x=180+Math.random()*40,y=R,vx=Math.random()-.5,vy=0,pts:Pt[]=[{x,y}],hits=0;
  for(let t=0;t<1000;t++){
   vy+=.06;x+=vx; y+=vy;
   if(x<R){x=R;vx*=-.7;}if(x>W-R){x=W-R;vx*=-.7;}
   for(const p of pegs){const dx=x-p.x,dy=y-p.y,d=Math.hypot(dx,dy),m=R+P;
    if(d<m&&d>0){const nx=dx/d,ny=dy/d,v=vx*nx+vy*ny;x=p.x+nx*m;y=p.y+ny*m;
     if(v<0){vx-=1.55*v*nx;vy-=1.55*v*ny;vx+=(Math.random()-.5)*.6;hits++;}
    }
   }
   if(y>500){const i=Math.min(count-1,Math.floor(x/cw)),l=i*cw+8+R,r=(i+1)*cw-8-R;if(x<l){x=l;vx=Math.abs(vx)*.5;}if(x>r){x=r;vx=-Math.abs(vx)*.5;}}
   if(t%2===0)pts.push({x,y});
   if(y>585){if(Math.min(count-1,Math.floor(x/cw))===target&&hits>=8)return {pts,color:C[Math.random()*C.length|0]};break;}
  }
 }
 return {pts:[{x:200,y:7},{x:(target+.5)*W/count,y:585}],color:C[Math.random()*C.length|0]};
}
export default function PhysicsDropBoard({cupCount,targetCup,roundNo,onDone,animate=true,selectedCup=null,onSelectCup,selectable=false}:Props){
 const [size,setSize]=useState({width:0,height:0}),[pos,setPos]=useState<Pt|null>(null),[color,setColor]=useState(C[0]),[counts,setCounts]=useState<number[]>(Array(cupCount).fill(0)),[done,setDone]=useState(false);
 const raf=useRef<any>(null),callback=useRef(onDone);callback.current=onDone;
 useEffect(()=>{setCounts(Array(cupCount).fill(0));},[cupCount]);
 useEffect(()=>{
  const {width,height}=size;if(width<100||height<150||targetCup===null||targetCup<0||targetCup>=cupCount)return;
  let cancelled=false;if(raf.current)clearInterval(raf.current);
  setDone(false);setPos(null);
  if(!animate){setPos({x:(targetCup+.5)*W/cupCount,y:585});setDone(true);return;}
  const path=makePath(targetCup,cupCount);setColor(path.color);
  const sx=width/W,sy=height/H;let i=0,lastPeg=-1;
  setPos({x:path.pts[0].x*sx,y:path.pts[0].y*sy});
  raf.current=setInterval(()=>{
   if(cancelled)return;
   i=Math.min(i+1,path.pts.length-1);const p=path.pts[i];
   const near=pegs.some((peg,k)=>Math.hypot(p.x-peg.x,p.y-peg.y)<R+P+2);
   if(near&&i-lastPeg>2){sound("metal");lastPeg=i;}
   setPos({x:p.x*sx,y:p.y*sy});
   if(i>=path.pts.length-1){clearInterval(raf.current);sound("glass");setCounts(old=>old.map((n,k)=>k===targetCup?n+1:n));setDone(true);callback.current();}
  },24);
  return()=>{cancelled=true;if(raf.current)clearInterval(raf.current);};
 },[size,targetCup,roundNo,animate,cupCount]);
 const {width,height}=size,sx=width/W,sy=height/H,cw=width/cupCount;
 return <View style={s.shell}>
  <Text style={s.counter}>۵ لیوان شیشه‌ای  •  برخورد توپ با میله‌های فلزی</Text>
  <View style={s.board} onLayout={e=>setSize({width:e.nativeEvent.layout.width,height:e.nativeEvent.layout.height})}>
   {pegs.map((p,i)=><View key={i} style={[s.peg,{left:p.x*sx-P*sx,top:p.y*sy-P*sy,width:2*P*sx,height:2*P*sy,borderRadius:P*sx}]}/>)}
   {pos&&<View style={[s.ball,{left:pos.x-R*sx,top:pos.y-R*sy,width:2*R*sx,height:2*R*sy,borderRadius:R*sx,backgroundColor:color}]}/>}
   {counts.map((n,i)=><Pressable key={i} disabled={!selectable} onPress={()=>onSelectCup?.(i)} style={[s.cup,{left:i*cw+3*sx,width:cw-6*sx,bottom:3*sy,height:82*sy},selectedCup===i&&s.selected,done&&targetCup===i&&s.winner]}>
    <View style={s.rim}/><View style={[s.fill,{height:Math.min(80,n*3)*sy}]}/><Text style={s.cupText}>{fa(i+1)}</Text>
   </Pressable>)}
  </View>
 </View>;
}
const s=StyleSheet.create({
 shell:{flex:1,width:"100%",minHeight:0,backgroundColor:"#eef3fb",borderRadius:10,padding:5,overflow:"hidden"},
 counter:{color:"#152238",fontSize:11,textAlign:"center",paddingVertical:3,fontWeight:"700"},
 board:{flex:1,width:"100%",minHeight:0,backgroundColor:"#eef3fb",position:"relative",overflow:"hidden"},
 peg:{position:"absolute",backgroundColor:"#71859a",borderWidth:1,borderColor:"#dce9f5",borderBottomWidth:3,borderBottomColor:"#35485d",shadowColor:"#dcecff",shadowOpacity:.45,shadowRadius:3,elevation:4},
 ball:{position:"absolute",borderWidth:1,borderColor:"#fff",zIndex:3,shadowColor:"#ff3d5d",shadowOpacity:.7,shadowRadius:5,elevation:5},
 cup:{position:"absolute",backgroundColor:"#b7c9d9",borderWidth:2,borderColor:"#e8f5ff",borderBottomWidth:5,borderBottomColor:"#526c83",alignItems:"center",justifyContent:"flex-end",overflow:"hidden",borderBottomLeftRadius:12,borderBottomRightRadius:12},
 rim:{position:"absolute",top:0,left:-2,right:-2,height:10,borderRadius:8,backgroundColor:"#f4fbff",borderWidth:1,borderColor:"#fff"},
 fill:{position:"absolute",bottom:0,left:3,right:3,backgroundColor:"#2563a8",opacity:.25},cupText:{color:"#152238",fontSize:12,fontWeight:"900",marginBottom:7},
 selected:{backgroundColor:"#f3d48b",borderColor:"#e4572e"},winner:{backgroundColor:"#76c9a5",borderColor:"#16845d"}
});