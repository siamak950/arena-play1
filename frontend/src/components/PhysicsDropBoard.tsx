import React,{useEffect,useRef,useState} from "react";
import {Pressable,StyleSheet,Text,View} from "react-native";
type Pt={x:number;y:number};
type Props={cupCount:5|10;targetCup:number|null;roundNo:number;onDone:()=>void;animate?:boolean;selectedCup?:number|null;onSelectCup?:(n:number)=>void;selectable?:boolean};
const W=400,H=600,R=7,P=5,C=["#e4572e","#f3a712","#2a9d8f","#8e5bd9","#e0457b"];
const fa=(n:number)=>n.toLocaleString("fa-IR");
const pegs:Pt[]=[];
for(let r=0;r<9;r++){const off=r%2?40:20;for(let x=off;x<W;x+=40)pegs.push({x,y:90+r*44});}
function makePath(target:number,count:number){
 const cw=W/count;
 for(let a=0;a<4000;a++){
  let x=180+Math.random()*40,y=R,vx=Math.random()-.5,vy=0,pts:Pt[]=[{x,y}],hits=0;
  for(let t=0;t<1000;t++){
   vy+=.06;x+=vx;y+=vy;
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
 const [width,setWidth]=useState(0),[pos,setPos]=useState<Pt|null>(null),[color,setColor]=useState(C[0]),[counts,setCounts]=useState<number[]>(Array(cupCount).fill(0)),[done,setDone]=useState(false);
 const raf=useRef<any>(null),callback=useRef(onDone);callback.current=onDone;
 useEffect(()=>{setCounts(Array(cupCount).fill(0));},[cupCount]);
 useEffect(()=>{
  if(width<100||targetCup===null||targetCup<0||targetCup>=cupCount)return;
  let cancelled=false; if(raf.current)clearInterval(raf.current);
  setDone(false);setPos(null);
  if(!animate){setPos({x:(targetCup+.5)*W/cupCount,y:585});setDone(true);return;}
  const path=makePath(targetCup,cupCount);setColor(path.color);
  const sx=width/W,sy=(width*1.5)/H;let i=0;
  setPos({x:path.pts[0].x*sx,y:path.pts[0].y*sy});
  raf.current=setInterval(()=>{
   if(cancelled)return;
   i=Math.min(i+2,path.pts.length-1);
   const p=path.pts[i];setPos({x:p.x*sx,y:p.y*sy});
   if(i>=path.pts.length-1){clearInterval(raf.current);setCounts(old=>old.map((n,k)=>k===targetCup?n+1:n));setDone(true);callback.current();}
  },16);
  return()=>{cancelled=true;if(raf.current)clearInterval(raf.current);};
 },[width,targetCup,roundNo,animate,cupCount]);
 const height=width*1.5,cw=width/cupCount,sx=width/W,sy=height/H;
 return <View style={s.shell} onLayout={e=>setWidth(e.nativeEvent.layout.width)}>
  <Text style={s.counter}>روی صفحه بزن تا توپ بیفتد. <Text style={s.bold}>{fa(counts.reduce((a,b)=>a+b,0))}</Text> توپ در لیوان‌ها</Text>
  <View style={[s.board,{height}]}>
   {pegs.map((p,i)=><View key={i} style={[s.peg,{left:p.x*sx-P*sx,top:p.y*sy-P*sy,width:2*P*sx,height:2*P*sy,borderRadius:P*sx}]}/>)}
   {pos&&<View style={[s.ball,{left:pos.x-R*sx,top:pos.y-R*sy,width:2*R*sx,height:2*R*sy,borderRadius:R*sx,backgroundColor:color}]}/>}
   {counts.map((n,i)=><Pressable key={i} disabled={!selectable} onPress={()=>onSelectCup?.(i)} style={[s.cup,{left:i*cw+6*sx,width:cw-12*sx,bottom:5*sy,height:90*sy},selectedCup===i&&s.selected,done&&targetCup===i&&s.winner]}>
    <View style={[s.fill,{height:Math.min(80,n*3)*sy}]}/><Text style={s.cupText}>{fa(n)}</Text>
   </Pressable>)}
  </View>
 </View>;
}
const s=StyleSheet.create({
 shell:{width:"100%",backgroundColor:"#eef3fb",borderRadius:10,padding:7,overflow:"hidden"},
 counter:{color:"#152238",fontSize:12,textAlign:"center",marginBottom:4},bold:{fontWeight:"900"},
 board:{width:"100%",backgroundColor:"#eef3fb",position:"relative",overflow:"hidden"},
 peg:{position:"absolute",backgroundColor:"#3d4f73"},
 ball:{position:"absolute",borderWidth:1,borderColor:"#fff",zIndex:3},
 cup:{position:"absolute",backgroundColor:"#d8e6f5",borderWidth:2,borderColor:"#2563a8",borderBottomWidth:4,borderBottomColor:"#174776",alignItems:"center",justifyContent:"flex-end",overflow:"hidden",borderBottomLeftRadius:8,borderBottomRightRadius:8},
 fill:{position:"absolute",bottom:0,left:3,right:3,backgroundColor:"#2563a8",opacity:.25},cupText:{color:"#152238",fontSize:12,fontWeight:"700",marginBottom:7},
 selected:{backgroundColor:"#f3d48b",borderColor:"#e4572e"},winner:{backgroundColor:"#76c9a5",borderColor:"#16845d"}
});