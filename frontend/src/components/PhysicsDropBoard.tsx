import React,{useEffect,useRef,useState} from "react";
import {Animated,Pressable,StyleSheet,Text,View} from "react-native";

type Point={x:number;y:number};
type Props={cupCount:5|10;targetCup:number|null;roundNo:number;onDone:()=>void;animate?:boolean;selectedCup?:number|null;onSelectCup?:(n:number)=>void;selectable?:boolean};

const ROWS=8,FIELD_H=276,STAGE_H=410,BALL_R=10,PEG_R=7;

function makePath(width:number,count:number,target:number):Point[]{
 const pegs:{x:number;y:number}[]=[];
 for(let row=0;row<ROWS;row++){
  const n=count===5?(row%2===0?7:6):(row%2===0?10:9);
  for(let col=0;col<n;col++)pegs.push({x:(col+.5)*width/n,y:22+row*33});
 }
 const run=(initialVx:number)=>{
  let x=width/2,y=2,vx=initialVx,vy=0,hits=0;
  const dt=1/240,points:Point[]=[{x,y}];
  for(let step=0;step<2400;step++){
   vy+=1650*dt;
   x+=vx*dt;y+=vy*dt;
   if(x<BALL_R){x=BALL_R;vx=Math.abs(vx)*.62;}
   if(x>width-BALL_R){x=width-BALL_R;vx=-Math.abs(vx)*.62;}
   for(const p of pegs){
    const dx=x-p.x,dy=y-p.y,dist=Math.hypot(dx,dy),min=BALL_R+PEG_R;
    if(dist>=min||dist<.001)continue;
    const nx=dx/dist,ny=dy/dist;
    x=p.x+nx*(min+.15);y=p.y+ny*(min+.15);
    const normal=vx*nx+vy*ny;
    if(normal<0){
     const tx=-ny,ty=nx,tangent=vx*tx+vy*ty;
     const bounce=-normal*(.62+Math.random()*.12);
     const slide=tangent*(.985+Math.random()*.01);
     vx=tx*slide+nx*bounce;
     vy=ty*slide+ny*bounce;
     hits++;
    }
   }
   if(step%3===0)points.push({x,y});
   if(y>=FIELD_H-3){
    const cup=Math.max(0,Math.min(count-1,Math.floor(x/width*count)));
    return {points,cup,hits,steps:step};
   }
  }
  return null;
 };
 const candidates:{points:Point[];cup:number;hits:number;steps:number}[]=[];
 for(let i=0;i<420;i++){
  const vx=(Math.random()*2-1)*(count===5?650:820);
  const r=run(vx);
  if(r&&r.cup===target)candidates.push(r);
 }
 if(!candidates.length){
  for(let v=-900;v<=900;v+=3){
   const r=run(v);
   if(r&&r.cup===target)candidates.push(r);
  }
 }
 const realistic=candidates.filter(c=>c.hits>=9&&c.hits<=42);
 const pool=realistic.length?realistic:candidates;
 const chosen=pool.length?pool[Math.floor(Math.random()*pool.length)]:null;
 const points=chosen?.points||[{x:width/2,y:2},{x:(target+.5)*width/count,y:FIELD_H}];
 points.push({x:points[points.length-1].x,y:FIELD_H+30});
 return points;
}

export default function PhysicsDropBoard({cupCount,targetCup,roundNo,onDone,animate=true,selectedCup=null,onSelectCup,selectable=false}:Props){
 const [width,setWidth]=useState(0),[finished,setFinished]=useState(false);
 const pos=useRef(new Animated.ValueXY({x:0,y:8})).current;
 const doneRef=useRef(onDone);doneRef.current=onDone;
 useEffect(()=>{
  if(width<100||targetCup===null||targetCup<0||targetCup>=cupCount)return;
  let cancelled=false,frame=0;
  setFinished(false);
  if(!animate){pos.setValue({x:(targetCup+.5)*width/cupCount-width/2,y:FIELD_H+30});setFinished(true);return;}
  const path=makePath(width,cupCount,targetCup);
  const duration=Math.max(3000,Math.min(5200,path.length*48));
  let start=0;
  const tick=(now:number)=>{
   if(cancelled)return;
   if(!start)start=now;
   const progress=Math.min(1,(now-start)/duration);
   const scaled=progress*(path.length-1),index=Math.floor(scaled),mix=scaled-index;
   const a=path[index],b=path[Math.min(index+1,path.length-1)];
   pos.setValue({x:a.x+(b.x-a.x)*mix-width/2,y:a.y+(b.y-a.y)*mix});
   if(progress<1)frame=requestAnimationFrame(tick);
   else{const last=path[path.length-1];pos.setValue({x:last.x-width/2,y:last.y});setFinished(true);doneRef.current();}
  };
  frame=requestAnimationFrame(tick);
  return()=>{cancelled=true;cancelAnimationFrame(frame);};
 },[width,targetCup,roundNo,animate,cupCount,pos]);
 const pegs=[];
 for(let row=0;row<ROWS;row++){
  const n=cupCount===5?(row%2===0?7:6):(row%2===0?10:9);
  for(let col=0;col<n;col++)pegs.push({key:row+"-"+col,x:(col+.5)*width/n,y:22+row*33,spring:(row*3+col)%7===0});
 }
 return <View style={z.shell} onLayout={e=>setWidth(e.nativeEvent.layout.width)}>
  <View style={z.header}><Text style={z.title}>ARENA • سقوط شانسی</Text><Text style={z.caption}>برخورد آزاد با میخ‌ها</Text></View>
  <View style={z.field}>
   {width>0&&pegs.map(p=><View key={p.key} style={[z.peg,p.spring?z.spring:null,{left:p.x-(p.spring?8:6),top:p.y-7}]}><View style={z.pegLight}/></View>)}
   {targetCup!==null&&<Animated.View style={[z.ball,{transform:[{translateX:pos.x},{translateY:pos.y}]}]}><Text style={z.football}>⚽</Text></Animated.View>}
  </View>
  <View style={z.cups}>{Array.from({length:cupCount},(_,i)=><Pressable key={i} disabled={!selectable} onPress={()=>onSelectCup?.(i)} style={[z.cup,selectedCup===i&&z.selected,finished&&targetCup===i&&z.winner]}><View style={z.rim}/><Text style={[z.cupText,selectedCup===i&&z.selectedText,finished&&targetCup===i&&z.winText]}>{i+1}</Text></Pressable>)}</View>
  <Text style={z.footer}>{targetCup===null?"یک جایگاه انتخاب کن":finished?"توپ وارد یکی از لیوان‌ها شد":"توپ با برخوردهای تصادفی پایین می‌آید"}</Text>
 </View>;
}

const z=StyleSheet.create({
 shell:{width:"100%",height:STAGE_H,backgroundColor:"#0b1424",borderRadius:22,borderWidth:1,borderColor:"#536b8e",padding:10,overflow:"hidden",shadowColor:"#8cbcff",shadowOpacity:.2,shadowRadius:16,elevation:10},
 header:{height:34,flexDirection:"row",alignItems:"center",justifyContent:"space-between"},title:{color:"#f6d995",fontWeight:"900",fontSize:12},caption:{color:"#9db3d1",fontSize:9},
 field:{height:FIELD_H,position:"relative",backgroundColor:"#0e1c30",borderRadius:15,borderWidth:1,borderColor:"#2c4667",overflow:"visible",zIndex:3},
 peg:{position:"absolute",width:12,height:14,borderRadius:8,backgroundColor:"#9fb4ca",borderWidth:1,borderColor:"#f0f7ff",borderBottomWidth:3,borderBottomColor:"#41556f",alignItems:"center",justifyContent:"center",shadowColor:"#d8eaff",shadowOpacity:.65,shadowRadius:5,elevation:5},
 spring:{width:16,height:16,borderRadius:7,backgroundColor:"#bd8137",borderColor:"#ffe0a2",borderBottomColor:"#70451f"},
 pegLight:{width:4,height:4,borderRadius:3,backgroundColor:"#fff"},
 ball:{position:"absolute",top:-14,left:"50%",marginLeft:-15,width:30,height:30,borderRadius:16,backgroundColor:"#f4f6fb",borderWidth:1,borderColor:"#fff",alignItems:"center",justifyContent:"center",shadowColor:"#fff",shadowOpacity:.85,shadowRadius:10,elevation:16,zIndex:20},football:{fontSize:27,lineHeight:30,textShadowColor:"#000",textShadowRadius:3},
 cups:{height:61,flexDirection:"row",gap:3,alignItems:"flex-end",paddingTop:5,zIndex:1},
 cup:{flex:1,height:49,borderRadius:6,borderBottomLeftRadius:14,borderBottomRightRadius:14,backgroundColor:"#8098b4",borderWidth:1,borderColor:"#e4f1ff",borderBottomWidth:5,borderBottomColor:"#344b68",alignItems:"center",justifyContent:"center",overflow:"hidden"},
 rim:{position:"absolute",top:0,left:-2,right:-2,height:9,borderRadius:7,backgroundColor:"#eaf5ff",borderWidth:1,borderColor:"#fff"},
 cupText:{color:"#f3f7ff",fontSize:11,fontWeight:"900",marginTop:8},selected:{backgroundColor:"#b18b43",borderColor:"#ffe2a1"},selectedText:{color:"#191b22"},winner:{backgroundColor:"#268f69",borderColor:"#b4ffda",borderBottomColor:"#15573f"},winText:{color:"#fff"},
 footer:{height:18,color:"#a9bfdc",fontSize:9,textAlign:"center",paddingTop:4}
});
