import React,{useEffect,useRef,useState} from "react";
import {Pressable,StyleSheet,Text,View} from "react-native";

type Point={x:number;y:number};
type Props={cupCount:5|10;targetCup:number|null;roundNo:number;onDone:()=>void;animate?:boolean;selectedCup?:number|null;onSelectCup?:(n:number)=>void;selectable?:boolean};
const W=400,H=600,R=7,P=5;
const COLORS=["#e4572e","#f3a712","#2a9d8f","#8e5bd9","#e0457b"];
const fa=(n:number)=>n.toLocaleString("fa-IR");
type Ball={x:number;y:number;vx:number;vy:number;color:string;done?:boolean};

function makePegs(){const a:Point[]=[];for(let r=0;r<9;r++){const off=r%2?40:20;for(let px=off;px<W;px+=40)a.push({x:px,y:90+r*44});}return a;}
const PEGS=makePegs();

function buildPath(target:number,count:number){
 const candidates:{points:Point[];hits:number}[]=[];
 for(let attempt=0;attempt<7000;attempt++){
  let b:Ball={x:Math.max(R,Math.min(W-R,180+Math.random()*40)),y:R,vx:Math.random()-.5,vy:0,color:COLORS[Math.random()*5|0]};
  const points:Point[]=[{x:b.x,y:b.y}];let hits=0;
  for(let t=0;t<900;t++){
   b.vy+=.06;b.x+=b.vx;b.y+=b.vy;
   if(b.x<R){b.x=R;b.vx*=-.7;}if(b.x>W-R){b.x=W-R;b.vx*=-.7;}
   for(const p of PEGS){const dx=b.x-p.x,dy=b.y-p.y,d=Math.hypot(dx,dy),m=R+P;
    if(d<m&&d>0){const nx=dx/d,ny=dy/d,v=b.vx*nx+b.vy*ny;b.x=p.x+nx*m;b.y=p.y+ny*m;
     if(v<0){b.vx-=1.55*v*nx;b.vy-=1.55*v*ny;b.vx+=(Math.random()-.5)*.6;hits++;}
    }
   }
   if(b.y>500){const i=Math.min(count-1,Math.floor(b.x/W*count)),cw=W/count,l=i*cw+8+R,r=(i+1)*cw-8-R;if(b.x<l){b.x=l;b.vx=Math.abs(b.vx)*.5;}if(b.x>r){b.x=r;b.vx=-Math.abs(b.vx)*.5;}}
   if(t%2===0)points.push({x:b.x,y:b.y});
   if(b.y>585){if(Math.min(count-1,Math.floor(b.x/W*count))===target)candidates.push({points,hits});break;}
  }
 }
 const good=candidates.filter(a=>a.hits>=9&&a.hits<=42);
 return (good.length?good:candidates)[Math.random()*(good.length?good:candidates).length|0]?.points||[{x:W/2,y:R},{x:(target+.5)*W/count,y:585}];
}

export default function PhysicsDropBoard({cupCount,targetCup,roundNo,onDone,animate=true,selectedCup=null,onSelectCup,selectable=false}:Props){
 const [width,setWidth]=useState(0),[ball,setBall]=useState<Point|null>(null),[finished,setFinished]=useState(false),[counts,setCounts]=useState<number[]>(Array(cupCount).fill(0));
 const raf=useRef(0),done=useRef(onDone);done.current=onDone;
 useEffect(()=>{setCounts(Array(cupCount).fill(0));},[cupCount]);
 useEffect(()=>{
  if(width<100||targetCup===null||targetCup<0||targetCup>=cupCount)return;
  let cancelled=false;cancelAnimationFrame(raf.current);setFinished(false);setBall(null);
  if(!animate){setBall({x:(targetCup+.5)*W/cupCount,y:585});setFinished(true);return;}
  const path=buildPath(targetCup,cupCount),sx=width/W,sy=276/H;let start=0,last=-1;
  const tick=(now:number)=>{if(cancelled)return;if(!start)start=now;const idx=Math.min(path.length-1,Math.floor((now-start)/16));
   if(idx!==last){last=idx;setBall({x:path[idx].x*sx,y:path[idx].y*sy});}
   if(idx<path.length-1)raf.current=requestAnimationFrame(tick);
   else{const x=path[path.length-1].x;setBall({x:x*sx,y:270});setCounts(old=>old.map((n,i)=>i===targetCup?n+1:n));setFinished(true);done.current();}
  };raf.current=requestAnimationFrame(tick);
  return()=>{cancelled=true;cancelAnimationFrame(raf.current);};
 },[width,targetCup,roundNo,animate,cupCount]);
 const cw=width/cupCount;
 return <View style={s.shell} onLayout={e=>setWidth(e.nativeEvent.layout.width)}>
  <Text style={s.counter}>روی صفحه بزن تا توپ بیفتد. <Text style={s.bold}>{fa(counts.reduce((a,b)=>a+b,0))}</Text> توپ در لیوان‌ها</Text>
  <View style={s.board}>
   {PEGS.map((p,i)=><View key={i} style={[s.peg,{left:p.x*width/W-P*width/W,top:p.y*276/H-P*276/H,width:2*P*width/W,height:2*P*276/H,borderRadius:P*width/W}]}/>)}
   {ball&&<View style={[s.ball,{left:ball.x-R*width/W,top:ball.y-R*276/H,width:2*R*width/W,height:2*R*276/H,borderRadius:R*width/W}]}/>}
  </View>
  <View style={s.cups}>{counts.map((n,i)=><Pressable key={i} disabled={!selectable} onPress={()=>onSelectCup?.(i)} style={[s.cup,{width:cw-2},selectedCup===i&&s.selected,finished&&targetCup===i&&s.winner]}><View style={[s.fill,{height:Math.min(80,n*3)}]}/><Text style={s.cupText}>{fa(n)}</Text></Pressable>)}</View>
  <View style={s.bar}>
   <Pressable onPress={()=>{}} style={s.button}><Text style={s.buttonText}>انداختن توپ</Text></Pressable>
   <Pressable onPress={()=>{}} style={s.button}><Text style={s.buttonText}>باران توپ</Text></Pressable>
   <Pressable onPress={()=>{setCounts(Array(cupCount).fill(0));setBall(null);setFinished(false);}} style={s.alt}><Text style={s.altText}>از اول</Text></Pressable>
  </View>
 </View>;
}
const s=StyleSheet.create({
 shell:{width:"100%",backgroundColor:"#eef3fb",borderRadius:10,padding:7,overflow:"hidden"},
 counter:{color:"#152238",fontSize:12,textAlign:"center",marginBottom:4},bold:{fontWeight:"900"},
 board:{height:276,width:"100%",backgroundColor:"#eef3fb",position:"relative",overflow:"hidden"},
 peg:{position:"absolute",backgroundColor:"#3d4f73"},
 ball:{position:"absolute",backgroundColor:"#e4572e",borderWidth:1,borderColor:"#fff"},
 cups:{height:72,flexDirection:"row",alignItems:"flex-end",justifyContent:"space-between",gap:2},
 cup:{height:64,backgroundColor:"#d8e6f5",borderWidth:2,borderColor:"#2563a8",borderBottomWidth:4,borderBottomColor:"#174776",alignItems:"center",justifyContent:"flex-end",overflow:"hidden",borderBottomLeftRadius:8,borderBottomRightRadius:8},
 fill:{position:"absolute",bottom:0,left:3,right:3,backgroundColor:"#2563a8",opacity:.25},cupText:{color:"#152238",fontSize:12,fontWeight:"700",marginBottom:7},
 selected:{backgroundColor:"#f3d48b",borderColor:"#e4572e"},winner:{backgroundColor:"#76c9a5",borderColor:"#16845d"},
 bar:{flexDirection:"row",gap:6,justifyContent:"center",paddingTop:9,flexWrap:"wrap"},
 button:{backgroundColor:"#e4572e",paddingVertical:8,paddingHorizontal:10,borderRadius:9},buttonText:{color:"#fff",fontWeight:"700",fontSize:11},
 alt:{borderWidth:2,borderColor:"#3d4f73",paddingVertical:6,paddingHorizontal:10,borderRadius:9},altText:{color:"#152238",fontWeight:"700",fontSize:11}
});
