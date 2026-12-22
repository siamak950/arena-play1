import {useRef,useState} from "react";
import {Alert,Animated,Easing,Pressable,StyleSheet,Text,View} from "react-native";
import {useRouter} from "expo-router";

export default function Cup(){
 const router=useRouter();
 const [chosen,setChosen]=useState<number|null>(null);
 const [target,setTarget]=useState<number|null>(null);
 const [phase,setPhase]=useState<"ready"|"dropping"|"result">("ready");
 const [message,setMessage]=useState("اول یکی از سه لیوان را انتخاب کن.");
 const pos=useRef(new Animated.ValueXY({x:0,y:-14})).current;
 const run=async()=>{
  if(chosen===null){Alert.alert("انتخاب لیوان","اول لیوان شانسی خودت را انتخاب کن.");return;}
  const result=Math.floor(Math.random()*3);setTarget(result);setPhase("dropping");setMessage("توپ از بالای صفحه وارد مسیر شده...");
  pos.setValue({x:0,y:-14});
  const wait=(a:Animated.CompositeAnimation)=>new Promise<void>(resolve=>a.start(()=>resolve()));
  const finalX=(result-1)*88;
  for(let row=0;row<7;row++){
   const p=(row+1)/7;const drift=Math.sin((row+1)*1.6)*23*(1-p);
   const x=finalX*p+drift;const y=20+(row+1)*34;
   await wait(Animated.parallel([
    Animated.timing(pos.x,{toValue:x,duration:260,easing:Easing.out(Easing.cubic),useNativeDriver:false}),
    Animated.timing(pos.y,{toValue:y,duration:260,easing:Easing.inOut(Easing.quad),useNativeDriver:false})
   ]));
   if([1,3,5].includes(row))await wait(Animated.sequence([
    Animated.timing(pos.y,{toValue:y+8,duration:90,useNativeDriver:false}),
    Animated.spring(pos.y,{toValue:y,speed:20,bounciness:14,useNativeDriver:false})
   ]));
  }
  await wait(Animated.spring(pos,{toValue:{x:finalX,y:254},speed:14,bounciness:8,useNativeDriver:false}));
  setPhase("result");setMessage(result===chosen?"توپ داخل لیوان انتخابی تو افتاد! برنده شدی 🏆":"توپ به لیوان دیگری افتاد. یک دور دیگر امتحان کن.");
 };
 return <View style={s.page}>
  <Pressable onPress={()=>router.back()}><Text style={s.back}>‹ بازگشت</Text></Pressable>
  <Text style={s.brand}>توپ و لیوان سه‌بعدی</Text>
  <Text style={s.hint}>لیوانت را انتخاب کن و سقوط توپ را از میان میله‌های فلزی و فنری تماشا کن.</Text>
  <View style={s.stage}>
   <View style={s.topline}><Text style={s.stageTitle}>ARENA DROP</Text><Text style={s.stageTag}>3D • SPRING BOARD</Text></View>
   <View style={s.board}>
    {Array.from({length:7},(_,row)=><View key={row} style={s.pegRow}>
     {Array.from({length:row%2?5:6},(_,col)=>{
      const spring=(row*2+col)%4===0;
      return <View key={col} style={[s.peg,spring?s.springPeg:s.metalPeg]}>{spring?<View style={s.coil}><View style={s.coilBand}/><View style={s.coilBand}/><View style={s.coilBand}/></View>:<><View style={s.pegCore}/><View style={s.pegShine}/></>}</View>;
     })}
    </View>)}
    <Animated.View style={[s.ball,{transform:[{translateX:pos.x},{translateY:pos.y}]}]}><Text style={s.football}>⚽</Text></Animated.View>
   </View>
   <View style={s.cups}>{[0,1,2].map(i=><Pressable key={i} disabled={phase==="dropping"} onPress={()=>{setChosen(i);setPhase("ready");setTarget(null);setMessage("لیوان انتخاب شد. آماده سقوط توپ هستی؟");pos.setValue({x:0,y:-14});}} style={[s.cup,chosen===i&&s.chosen,target===i&&phase==="result"&&s.winner]}><View style={s.rim}/><Text style={s.cupEmoji}>{target===i&&phase==="result"?"🔴":"🥤"}</Text><Text style={s.cupLabel}>لیوان {i+1}</Text></Pressable>)}</View>
   <View style={s.legend}><Text style={s.metalLegend}>● میله فلزی</Text><Text style={s.springLegend}>◉ ضربه‌گیر فنری</Text></View>
  </View>
  <Text style={s.status}>{message}</Text>
  <Pressable disabled={phase==="dropping"} onPress={()=>void run()} style={[s.button,phase==="dropping"&&s.disabled]}><Text style={s.buttonText}>{phase==="dropping"?"توپ در حال سقوط...":phase==="result"?"دور بعدی":"شروع سقوط توپ"}</Text></Pressable>
  <Text style={s.note}>حالت تمرینی محلی، بدون شرط و سکه واقعی. شرط‌بندی سکه‌ای در اتاق آنلاین انجام می‌شود.</Text>
 </View>;
}
const s=StyleSheet.create({
 page:{flex:1,backgroundColor:"#080e1b",padding:18,paddingTop:52,gap:14},
 back:{color:"#f3cf7a",fontSize:15},brand:{color:"#f3cf7a",fontSize:26,fontWeight:"900",textAlign:"center",marginTop:8},
 hint:{color:"#b8c6dc",textAlign:"center",lineHeight:23,fontSize:13},
 stage:{backgroundColor:"#101a2b",borderRadius:22,borderWidth:1,borderColor:"#536b91",padding:12,overflow:"hidden",shadowColor:"#8fb7ec",shadowOpacity:.22,shadowRadius:14,elevation:9},
 topline:{flexDirection:"row",justifyContent:"space-between",alignItems:"center"},stageTitle:{color:"#f5d894",fontWeight:"900",fontSize:14},stageTag:{color:"#83b7e9",fontSize:10},
 board:{height:260,marginTop:8,justifyContent:"space-evenly",paddingHorizontal:10,transform:[{perspective:850},{rotateX:"3deg"}]},
 pegRow:{height:22,flexDirection:"row",justifyContent:"space-around",alignItems:"center"},
 peg:{width:14,height:19,borderRadius:7,alignItems:"center",justifyContent:"center",shadowColor:"#d8e9ff",shadowOpacity:.65,shadowRadius:5,elevation:8,overflow:"hidden"},
 metalPeg:{backgroundColor:"#718ba6",borderWidth:1,borderColor:"#e5f2ff",borderBottomWidth:3,borderBottomColor:"#35485d"},
 springPeg:{width:17,height:20,borderRadius:6,backgroundColor:"#a66b2b",borderWidth:1,borderColor:"#ffe0a0",borderBottomWidth:3,borderBottomColor:"#70451f"},
 pegCore:{width:5,height:5,borderRadius:4,backgroundColor:"#f8fbff",borderWidth:1,borderColor:"#8ca7c4"},
 pegShine:{position:"absolute",left:2,top:2,width:2,height:13,borderRadius:2,backgroundColor:"#eff8ff",opacity:.8},
 coil:{height:14,width:11,justifyContent:"space-around",alignItems:"center"},
 coilBand:{height:3,width:11,borderRadius:4,backgroundColor:"#fff0bd",borderWidth:1,borderColor:"#8b5929",transform:[{rotate:"-12deg"}]},
 ball:{position:"absolute",top:-4,left:"50%",marginLeft:-16,width:32,height:32,alignItems:"center",justifyContent:"center",shadowColor:"#fff",shadowOpacity:.85,shadowRadius:10,elevation:15},
 football:{fontSize:29,textShadowColor:"#000",textShadowRadius:5},
 cups:{flexDirection:"row",justifyContent:"space-around",gap:8,marginTop:4},
 cup:{flex:1,minHeight:98,backgroundColor:"#233a57",borderWidth:2,borderColor:"#6683a8",borderBottomWidth:6,borderBottomColor:"#101b2c",borderTopLeftRadius:14,borderTopRightRadius:14,alignItems:"center",justifyContent:"center",padding:8,shadowColor:"#000",shadowOpacity:.35,shadowRadius:6,elevation:6},
 rim:{position:"absolute",top:-3,left:-2,right:-2,height:9,borderRadius:7,backgroundColor:"#9cb9db",borderWidth:1,borderColor:"#e1edff"},
 chosen:{borderColor:"#f5cf7a",backgroundColor:"#39445c"},
 winner:{borderColor:"#ffe0a0",backgroundColor:"#9b6b25"},
 cupEmoji:{fontSize:30},cupLabel:{color:"#e5efff",fontSize:11,fontWeight:"800",marginTop:4},
 legend:{flexDirection:"row",justifyContent:"center",gap:18,marginTop:12},
 metalLegend:{color:"#a8bbd5",fontSize:10},springLegend:{color:"#f2c56e",fontSize:10},
 status:{color:"#f1d58f",fontSize:16,textAlign:"center",minHeight:48,marginTop:2},
 button:{backgroundColor:"#d4aa52",padding:16,borderRadius:14,marginTop:4},buttonText:{color:"#17150e",fontWeight:"900",textAlign:"center",fontSize:16},
 disabled:{opacity:.55},note:{color:"#78879e",fontSize:10,textAlign:"center",marginTop:4,lineHeight:17}
});