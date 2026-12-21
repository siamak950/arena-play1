import {useRef,useState} from "react";
import {Animated,Pressable,StyleSheet,Text,View} from "react-native";
import {useRouter} from "expo-router";
const labels=["چپ","وسط","راست"];
const X=[-105,0,105];
const swaps:[[number,number],[number,number],[number,number],[number,number],[number,number]]=[[0,1],[1,2],[0,2],[0,1],[1,2]];
export default function Cup(){
 const router=useRouter();const [phase,setPhase]=useState<"ready"|"shuffle"|"choose"|"result">("ready");
 const [ballCup,setBallCup]=useState(0);const [message,setMessage]=useState("");const [chosen,setChosen]=useState<number|null>(null);
 const order=useRef([0,1,2]);const offsets=useRef([new Animated.Value(0),new Animated.Value(0),new Animated.Value(0)]);
 const run=async()=>{setChosen(null);setMessage("");order.current=[0,1,2];offsets.current.forEach(v=>v.setValue(0));setBallCup(Math.floor(Math.random()*3));setPhase("shuffle");
  for(const [a,b] of swaps){const left=order.current[a],right=order.current[b];await new Promise<void>(resolve=>Animated.parallel([
   Animated.timing(offsets.current[left],{toValue:X[b]-X[left],duration:420,useNativeDriver:true}),
   Animated.timing(offsets.current[right],{toValue:X[a]-X[right],duration:420,useNativeDriver:true})
  ]).start(()=>resolve()));order.current[a]=right;order.current[b]=left;await new Promise(resolve=>setTimeout(resolve,130));}
  setPhase("choose");
 };
 const pick=(id:number)=>{if(phase!=="choose")return;setChosen(id);setPhase("result");setMessage(id===ballCup?"آفرین! توپ را پیدا کردی 🏆":"این بار نه! توپ زیر لیوان دیگری بود.");};
 return <View style={s.page}><Pressable onPress={()=>router.back()}><Text style={s.back}>‹ بازگشت</Text></Pressable>
 <Text style={s.brand}>توپ و لیوان</Text><Text style={s.hint}>توپ را دنبال کن، بعد همان لیوان را انتخاب کن.</Text>
 <View style={s.stage}><Text style={s.ball}>{phase==="ready"?"🔴":phase==="shuffle"?"👀":" "}</Text>
 <View style={s.row}>{labels.map((label,id)=><Animated.View key={id} style={{transform:[{translateX:offsets.current[id]}]}}>
 <Pressable disabled={phase!=="choose"} onPress={()=>pick(id)} style={[s.cup,chosen===id&&s.selected]}>
 <Text style={s.cupEmoji}>{phase==="result"&&ballCup===id?"🔴":"🥤"}</Text><Text style={s.cupName}>{label}</Text></Pressable></Animated.View>)}</View></View>
 <Text style={s.status}>{phase==="ready"?"برای شروع آماده‌ای؟":phase==="shuffle"?"لیوان‌ها واقعاً جابه‌جا می‌شوند، توپ را دنبال کن...":phase==="choose"?"حالا لیوان را انتخاب کن!":message}</Text>
 <Pressable style={s.button} onPress={()=>void run()}><Text style={s.buttonText}>{phase==="result"?"دور بعدی":"شروع بازی"}</Text></Pressable>
 <Text style={s.note}>بازی آزمایشی محلی، بدون شرط‌بندی و سکه واقعی</Text></View>;
}
const s=StyleSheet.create({page:{flex:1,backgroundColor:"#101411",padding:22,paddingTop:58,gap:18},back:{color:"#e5bd63",fontSize:16},brand:{color:"#e5bd63",fontSize:29,fontWeight:"900",textAlign:"center",marginTop:18},hint:{color:"#c8d0c8",textAlign:"center",lineHeight:24},stage:{backgroundColor:"#19241c",borderRadius:22,paddingVertical:30,paddingHorizontal:10,marginTop:20,borderWidth:1,borderColor:"#344b38",overflow:"hidden"},ball:{fontSize:27,textAlign:"center",marginBottom:24,height:32},row:{flexDirection:"row",justifyContent:"space-around",alignItems:"center"},cup:{width:82,minHeight:116,borderRadius:16,backgroundColor:"#26372b",borderWidth:2,borderColor:"#4c674f",alignItems:"center",justifyContent:"center",padding:8},selected:{borderColor:"#e5bd63",backgroundColor:"#39442c"},cupEmoji:{fontSize:42},cupName:{color:"#e7e9e1",marginTop:8},status:{color:"#f1d58f",fontSize:17,textAlign:"center",minHeight:50,marginTop:12},button:{backgroundColor:"#d4aa52",padding:17,borderRadius:14,marginTop:6},buttonText:{color:"#17150e",fontWeight:"900",textAlign:"center",fontSize:17},note:{color:"#859187",fontSize:11,textAlign:"center",marginTop:8}});
