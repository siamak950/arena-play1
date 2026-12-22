import React,{useEffect,useRef,useState} from "react";
import {Pressable,StyleSheet,Text,View} from "react-native";

type Point={x:number;y:number};
type Props={cupCount:5|10;targetCup:number|null;roundNo:number;onDone:()=>void;animate?:boolean;selectedCup?:number|null;onSelectCup?:(n:number)=>void;selectable?:boolean};
const W=400,H=600,ROWS=9,BALL_R=7,PEG_R=5,FIELD_H=276,STAGE_H=410;
const COLORS=["#e4572e","#f3a712","#2a9d8f","#8e5bd9","#e0457b"];

function simulate(target:number,count:number):{points:Point[];color:string}|null{
 const pegs:{x:number;y:number}[]=[];
 for(let r=0;r<ROWS;r++){const off=r%2?40:20;for(let px=off;px<W;px+=40)pegs.push({x:px,y:90+r*44});}
 for(let attempt=0;attempt<12000;attempt++){
  let bx=60+Math.random()*280,by=BALL_R,vx=Math.random()-.5,vy=0;
  const points:Point[]=[{x:bx,y:by}];
  for(let t=0;t<260;t++){
   vy+=.06;bx+=vx;by+=vy;
   if(bx<BALL_R){bx=BALL_R;vx*=-.7;}
   if(bx>W-BALL_R){bx=W-BALL_R;vx*=-.7;}
   for(const p of pegs){
    const dx=bx-p.x,dy=by-p.y,d=Math.hypot(dx,dy),m=BALL_R+PEG_R;
    if(d<m&&d>0){
     const nx=dx/d,ny=dy/d,v=vx*nx+vy*ny;
     bx=p.x+nx*m;by=p.y+ny*m;
     if(v<0){vx-=1.55*v*nx;vy-=1.55*v*ny;vx+=(Math.random()-.5)*.6;}
    }
   }
   if(by>500){
    const i=Math.min(count-1,Math.max(0,Math.floor(bx/W*count))),l=i*(W/count)+8+BALL_R,r=(i+1)*(W/count)-8-BALL_R;
    if(bx<l){bx=l;vx=Math.abs(vx)*.5;}
    if(bx>r){bx=r;vx=-Math.abs(vx)*.5;}
   }
   points.push({x:bx,y:by});
   if(by>585){
    const cup=Math.min(count-1,Math.max(0,Math.floor(bx/W*count)));
    if(cup===target)return {points,color:COLORS[Math.random()*COLORS.length|0]};
    break;
   }
  }
 }
 return null;
}

export default function PhysicsDropBoard({cupCount,targetCup,roundNo,onDone,animate=true,selectedCup=null,onSelectCup,selectable=false}:Props){
 const [width,setWidth]=useState(0),[finished,setFinished]=useState(false),[ball,setBall]=useState<Point|null>(null),[ballColor,setBallColor]=useState(COLORS[0]);
 const doneRef=useRef(onDone);doneRef.current=onDone;
 const raf=useRef(0);
 useEffect(()=>{
  if(width<100||targetCup===null||targetCup<0||targetCup>=cupCount)return;
  let cancelled=false;
  cancelAnimationFrame(raf.current);setFinished(false);setBall(null);
  if(!animate){setBall({x:(targetCup+.5)*W/cupCount,y:590});setFinished(true);return;}
  const result=simulate(targetCup,cupCount);
  if(!result){setFinished(true);doneRef.current();return;}
  setBallColor(result.color);
  const sx=width/W,sy=FIELD_H/H;
  const points=result.points;
  let start=0,lastIndex=0;
  const frame=(now:number)=>{
   if(cancelled)return;
   if(!start)start=now;
   const idx=Math.min(points.length-1,Math.floor((now-start)/24));
   if(idx!==lastIndex){lastIndex=idx;setBall({x:points[idx].x*sx,y:points[idx].y*sy});}
   if(idx<points.length-1)raf.current=requestAnimationFrame(frame);
   else{setBall({x:points[points.length-1].x*sx,y:FIELD_H-2});setFinished(true);doneRef.current();}
  };
  setBall({x:points[0].x*sx,y:points[0].y*sy});
  raf.current=requestAnimationFrame(frame);
  return()=>{cancelled=true;cancelAnimationFrame(raf.current);};
 },[width,targetCup,roundNo,animate,cupCount]);
 const pegs=[];
 for(let r=0;r<ROWS;r++){const off=r%2?40:20;for(let px=off;px<W;px+=40)pegs.push({key:r+"-"+px,x:px*width/W,y:(90+r*44)*FIELD_H/H});}
 const cupWidth=width/cupCount;
 return <View style={z.shell} onLayout={e=>setWidth(e.nativeEvent.layout.width)}>
  <View style={z.header}><Text style={z.title}>ARENA • باران توپ</Text><Text style={z.caption}>برخورد تصادفی با میله‌ها</Text></View>
  <View style={z.field}>
   {width>0&&pegs.map(p=><View key={p.key} style={[z.peg,{left:p.x-PEG_R*width/W,top:p.y-PEG_R*FIELD_H/H,width:PEG_R*2*width/W,height:PEG_R*2*FIELD_H/H,borderRadius:PEG_R*width/W}]}/>)}
   {ball&&<View style={[z.ball,{left:ball.x-7*width/W,top:ball.y-7*FIELD_H/H,width:14*width/W,height:14*FIELD_H/H,borderRadius:8*width/W,backgroundColor:ballColor}]}/>}
  </View>
  <View style={z.cups}>{Array.from({length:cupCount},(_,i)=><Pressable key={i} disabled={!selectable} onPress={()=>onSelectCup?.(i)} style={[z.cup,{width:cupWidth-3},selectedCup===i&&z.selected,finished&&targetCup===i&&z.winner]}><Text style={z.cupText}>{i+1}</Text></Pressable>)}</View>
  <Text style={z.footer}>{targetCup===null?"یک لیوان انتخاب کن":finished?"توپ وارد لیوان شد":"توپ در حال برخورد با میله‌هاست"}</Text>
 </View>;
}

const z=StyleSheet.create({
 shell:{width:"100%",height:STAGE_H,backgroundColor:"#eef3fb",borderRadius:18,borderWidth:1,borderColor:"#9aabc5",padding:9,overflow:"hidden"},
 header:{height:30,flexDirection:"row",alignItems:"center",justifyContent:"space-between"},title:{color:"#152238",fontWeight:"900",fontSize:12},caption:{color:"#536782",fontSize:9},
 field:{height:FIELD_H,position:"relative",backgroundColor:"#eef3fb",overflow:"hidden"},
 peg:{position:"absolute",backgroundColor:"#3d4f73",borderWidth:1,borderColor:"#8294b5"},
 ball:{position:"absolute",borderWidth:1,borderColor:"#fff",shadowColor:"#000",shadowOpacity:.25,shadowRadius:3,elevation:4},
 cups:{height:61,flexDirection:"row",justifyContent:"space-between",alignItems:"flex-end",gap:3,paddingTop:5},
 cup:{height:49,borderWidth:2,borderColor:"#2563a8",borderTopWidth:3,borderBottomWidth:5,borderBottomColor:"#174776",backgroundColor:"#d5e5f7",alignItems:"center",justifyContent:"center",borderBottomLeftRadius:10,borderBottomRightRadius:10},
 cupText:{color:"#152238",fontWeight:"900",fontSize:12},selected:{backgroundColor:"#f3d48b",borderColor:"#e4572e"},winner:{backgroundColor:"#76c9a5",borderColor:"#16845d"},footer:{height:18,color:"#536782",fontSize:9,textAlign:"center",paddingTop:4}
});
