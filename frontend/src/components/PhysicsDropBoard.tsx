import React,{useEffect,useRef,useState} from "react";
import {Animated,Pressable,StyleSheet,Text,View} from "react-native";

type Point={x:number;y:number};
type Props={cupCount:5|10;targetCup:number|null;roundNo:number;onDone:()=>void;animate?:boolean;selectedCup?:number|null;onSelectCup?:(n:number)=>void;selectable?:boolean};

const ROWS=8, FIELD_H=276, STAGE_H=410, BALL_R=9, PEG_R=6;

function makePath(width:number,count:number,target:number):Point[]{
 const pegs:{x:number;y:number}[]=[];
 for(let row=0;row<ROWS;row++){
  const n=count===5?(row%2===0?7:6):(row%2===0?10:9);
  const y=22+row*33;
  for(let col=0;col<n;col++)pegs.push({x:(col+.5)*width/n,y});
 }
 const run=(initialVx:number)=>{
  let x=width/2,y=8,vx=initialVx,vy=0;
  const dt=1/120,points:Point[]=[{x,y}];
  for(let step=0;step<1200;step++){
   vy+=1550*dt;x+=vx*dt;y+=vy*dt;
   if(x<BALL_R){x=BALL_R;vx=Math.abs(vx)*.72;}
   if(x>width-BALL_R){x=width-BALL_R;vx=-Math.abs(vx)*.72;}
   for(const p of pegs){
    const dx=x-p.x,dy=y-p.y,dist=Math.sqrt(dx*dx+dy*dy),min=BALL_R+PEG_R;
    if(dist<min&&dist>.001){
     const nx=dx/dist,ny=dy/dist;x=p.x+nx*min;y=p.y+ny*min;
     const dot=vx*nx+vy*ny;
     if(dot<0){vx-=1.72*dot*nx;vy-=1.72*dot*ny;vx*=.994;vy*=.994;}
    }
   }
   if(step%2===0)points.push({x,y});
   if(y>=FIELD_H-2){
    const cup=Math.max(0,Math.min(count-1,Math.floor(x/width*count)));
    return {points,cup,score:Math.abs(initialVx)*.003+step*dt*.04};
   }
  }
  return null;
 };
 let best:{points:Point[];cup:number;score:number}|null=null;
 const limit=count===5?390:560,increment=count===5?10:16;
 for(let v=-limit;v<=limit;v+=increment){
  const result=run(v);
  if(result&&result.cup===target&&(!best||result.score<best.score))best=result;
 }
 if(!best){
  for(let v=-limit;v<=limit;v+=increment){
   const result=run(v);
   if(result&&(!best||Math.abs(result.cup-target)*100+result.score<Math.abs(best.cup-target)*100+best.score))best=result;
  }
 }
 const points=best?.points||[{x:width/2,y:8},{x:(target+.5)*width/count,y:FIELD_H}];
 const endX=(target+.5)*width/count;
 points.push({x:points[points.length-1].x,y:FIELD_H+28});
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
  const endX=(targetCup+.5)*width/cupCount-width/2;
  if(!animate){pos.setValue({x:endX,y:FIELD_H+30});setFinished(true);return;}
  const path=makePath(width,cupCount,targetCup);
  const duration=Math.max(2200,Math.min(4300,path.length*34));
  let start=0;
  const tick=(now:number)=>{
   if(cancelled)return;
   if(!start)start=now;
   const progress=Math.min(1,(now-start)/duration);
   const scaled=progress*(path.length-1),index=Math.floor(scaled),mix=scaled-index;
   const a=path[index],b=path[Math.min(index+1,path.length-1)];
   pos.setValue({x:a.x+(b.x-a.x)*mix-width/2,y:a.y+(b.y-a.y)*mix});
   if(progress<1)frame=requestAnimationFrame(tick);
   else{pos.setValue({x:endX,y:FIELD_H+30});setFinished(true);doneRef.current();}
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
  <View style={z.header}><Text style={z.title}>ARENA • سقوط فیزیکی</Text><Text style={z.caption}>ضربه‌های واقعی و مسیر متغیر</Text></View>
  <View style={z.field}>
   {width>0&&pegs.map(p=><View key={p.key} style={[z.peg,p.spring?z.spring:null,{left:p.x-(p.spring?8:6),top:p.y-7}]}><View style={z.pegLight}/></View>)}
   {targetCup!==null&&<Animated.View style={[z.ball,{transform:[{translateX:pos.x},{translateY:pos.y}]}]}><View style={z.ballShadow}/><View style={z.ballShine}/></Animated.View>}
  </View>
  <View style={z.cups}>{Array.from({length:cupCount},(_,i)=><Pressable key={i} disabled={!selectable} onPress={()=>onSelectCup?.(i)} style={[z.cup,selectedCup===i&&z.selected,finished&&targetCup===i&&z.winner]}><View style={z.rim}/><Text style={[z.cupText,selectedCup===i&&z.selectedText,finished&&targetCup===i&&z.winText]}>{i+1}</Text></Pressable>)}</View>
  <Text style={z.footer}>{targetCup===null?"یک جایگاه انتخاب کن":finished?"توپ داخل جایگاه فرود آمد":"توپ در حال برخورد با میله‌هاست"}</Text>
 </View>;
}

const z=StyleSheet.create({
 shell:{width:"100%",height:STAGE_H,backgroundColor:"#0b1424",borderRadius:22,borderWidth:1,borderColor:"#536b8e",padding:10,overflow:"hidden",shadowColor:"#8cbcff",shadowOpacity:.2,shadowRadius:16,elevation:10},
 header:{height:34,flexDirection:"row",alignItems:"center",justifyContent:"space-between"},title:{color:"#f6d995",fontWeight:"900",fontSize:12},caption:{color:"#9db3d1",fontSize:9},
 field:{height:FIELD_H,position:"relative",backgroundColor:"#0e1c30",borderRadius:15,borderWidth:1,borderColor:"#2c4667",overflow:"visible",zIndex:3},
 peg:{position:"absolute",width:12,height:14,borderRadius:8,backgroundColor:"#9fb4ca",borderWidth:1,borderColor:"#f0f7ff",borderBottomWidth:3,borderBottomColor:"#41556f",alignItems:"center",justifyContent:"center",shadowColor:"#d8eaff",shadowOpacity:.65,shadowRadius:5,elevation:5},
 spring:{width:16,height:16,borderRadius:7,backgroundColor:"#bd8137",borderColor:"#ffe0a2",borderBottomColor:"#70451f"},
 pegLight:{width:4,height:4,borderRadius:3,backgroundColor:"#fff"},
 ball:{position:"absolute",top:-9,left:"50%",marginLeft:-11,width:22,height:22,borderRadius:12,backgroundColor:"#ed354e",borderWidth:2,borderColor:"#ffc2c9",shadowColor:"#ff3658",shadowOpacity:1,shadowRadius:12,elevation:16,overflow:"hidden",zIndex:20},
 ballShadow:{position:"absolute",right:0,bottom:0,width:16,height:16,borderRadius:9,backgroundColor:"#8c0c2a"},ballShine:{position:"absolute",left:4,top:3,width:7,height:5,borderRadius:5,backgroundColor:"#fff"},
 cups:{height:61,flexDirection:"row",gap:3,alignItems:"flex-end",paddingTop:5,zIndex:1},
 cup:{flex:1,height:49,borderRadius:6,borderBottomLeftRadius:14,borderBottomRightRadius:14,backgroundColor:"#8098b4",borderWidth:1,borderColor:"#e4f1ff",borderBottomWidth:5,borderBottomColor:"#344b68",alignItems:"center",justifyContent:"center",overflow:"hidden"},
 rim:{position:"absolute",top:0,left:-2,right:-2,height:9,borderRadius:7,backgroundColor:"#eaf5ff",borderWidth:1,borderColor:"#fff"},
 cupText:{color:"#f3f7ff",fontSize:11,fontWeight:"900",marginTop:8},selected:{backgroundColor:"#b18b43",borderColor:"#ffe2a1"},selectedText:{color:"#191b22"},winner:{backgroundColor:"#268f69",borderColor:"#b4ffda",borderBottomColor:"#15573f"},winText:{color:"#fff"},
 footer:{height:18,color:"#a9bfdc",fontSize:9,textAlign:"center",paddingTop:4}
});
