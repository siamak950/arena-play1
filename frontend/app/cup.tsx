import { useEffect, useRef, useState } from "react";
import { Animated, Pressable, StyleSheet, Text, View } from "react-native";
import { useRouter } from "expo-router";

const names = ["چپ", "وسط", "راست"];
export default function Cup() {
  const router = useRouter();
  const [phase, setPhase] = useState<"ready"|"shuffle"|"choose"|"result">("ready");
  const [ball, setBall] = useState(0);
  const [choice, setChoice] = useState<number|null>(null);
  const [message, setMessage] = useState("");
  const moves = useRef([new Animated.Value(0),new Animated.Value(0),new Animated.Value(0)]);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  useEffect(() => () => timers.current.forEach(clearTimeout), []);
  const start = () => {
    timers.current.forEach(clearTimeout);
    setChoice(null); setMessage(""); setPhase("shuffle");
    setBall(Math.floor(Math.random()*3));
    const sequence = [0,1,2,1,0,2];
    sequence.forEach((slot,i) => {
      const t = setTimeout(() => {
        const a = moves.current[slot];
        Animated.sequence([
          Animated.timing(a,{toValue:slot===0?24:slot===1?-24:0,duration:170,useNativeDriver:true}),
          Animated.timing(a,{toValue:0,duration:170,useNativeDriver:true})
        ]).start();
      },i*350);
      timers.current.push(t);
    });
    timers.current.push(setTimeout(()=>setPhase("choose"),2500));
  };
  const pick = (n:number) => {
    if (phase!=="choose") return;
    setChoice(n); setPhase("result");
    setMessage(n===ball?"آفرین! توپ را پیدا کردی 🏆":"این بار نه! توپ زیر لیوان دیگری بود.");
  };
  return <View style={s.page}>
    <Pressable onPress={()=>router.back()}><Text style={s.back}>‹ بازگشت</Text></Pressable>
    <Text style={s.brand}>توپ و لیوان</Text>
    <Text style={s.hint}>توپ را دنبال کن، بعد یکی از سه لیوان را انتخاب کن.</Text>
    <View style={s.stage}>
      <Text style={s.ball}>🔴</Text>
      <View style={s.row}>{names.map((name,n)=><Animated.View key={name} style={{transform:[{translateX:moves.current[n]}]}}>
        <Pressable accessibilityRole="button" accessibilityLabel={`انتخاب لیوان ${name}`} disabled={phase!=="choose"} onPress={()=>pick(n)} style={[s.cup,choice===n&&s.selected]}>
          <Text style={s.cupEmoji}>{phase==="result"&&ball===n?"🟥":"🥤"}</Text>
          <Text style={s.cupName}>{name}</Text>
        </Pressable>
      </Animated.View>)}</View>
    </View>
    <Text style={s.status}>{phase==="ready"?"برای شروع آماده‌ای؟":phase==="shuffle"?"چشم از توپ برندار...":phase==="choose"?"حالا لیوان را انتخاب کن!":message}</Text>
    <Pressable style={s.button} onPress={start}><Text style={s.buttonText}>{phase==="result"?"دور بعدی":"شروع بازی"}</Text></Pressable>
    <Text style={s.note}>بازی آزمایشی محلی، بدون شرط‌بندی و سکه واقعی</Text>
  </View>;
}
const s=StyleSheet.create({
 page:{flex:1,backgroundColor:"#101411",padding:22,paddingTop:58,gap:18},
 back:{color:"#e5bd63",fontSize:16},brand:{color:"#e5bd63",fontSize:29,fontWeight:"900",textAlign:"center",marginTop:18},
 hint:{color:"#c8d0c8",textAlign:"center",lineHeight:24},stage:{backgroundColor:"#19241c",borderRadius:22,paddingVertical:30,paddingHorizontal:10,marginTop:20,borderWidth:1,borderColor:"#344b38"},
 ball:{fontSize:27,textAlign:"center",marginBottom:24},row:{flexDirection:"row",justifyContent:"space-around",alignItems:"center"},
 cup:{width:88,minHeight:116,borderRadius:16,backgroundColor:"#26372b",borderWidth:2,borderColor:"#4c674f",alignItems:"center",justifyContent:"center",padding:8},
 selected:{borderColor:"#e5bd63",backgroundColor:"#39442c"},cupEmoji:{fontSize:42},cupName:{color:"#e7e9e1",marginTop:8},
 status:{color:"#f1d58f",fontSize:17,textAlign:"center",minHeight:50,marginTop:12},button:{backgroundColor:"#d4aa52",padding:17,borderRadius:14,marginTop:6},buttonText:{color:"#17150e",fontWeight:"900",textAlign:"center",fontSize:17},note:{color:"#859187",fontSize:11,textAlign:"center",marginTop:8}
});
