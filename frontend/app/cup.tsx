import { Link } from "expo-router";
import { useState } from "react";
import { Pressable, Text, View } from "react-native";
const gold = "#e5bd58";
export default function CupGame() {
  const [choice,setChoice] = useState<number|null>(null);
  const [result,setResult] = useState<number|null>(null);
  const start = () => { const winning = Math.floor(Math.random()*3); setResult(winning); };
  return <View style={{flex:1,backgroundColor:"#121212",padding:22,justifyContent:"center",gap:22}}>
    <Text style={{color:gold,fontSize:26,textAlign:"center",fontWeight:"bold"}}>توپ و لیوان</Text>
    <Text style={{color:"#ddd",textAlign:"center"}}>یکی از لیوان‌ها را انتخاب کن، بعد توپ را پیدا کن.</Text>
    <View style={{flexDirection:"row",justifyContent:"space-around"}}>
      {[0,1,2].map(n=><Pressable key={n} onPress={()=>{setChoice(n);setResult(null)}} style={{padding:18,borderRadius:14,backgroundColor:choice===n?"#66501e":"#292929",borderWidth:1,borderColor:gold}}>
        <Text style={{fontSize:35}}>🥤</Text><Text style={{color:"white",textAlign:"center"}}>{n+1}</Text>
      </Pressable>)}
    </View>
    <Pressable onPress={start} disabled={choice===null} style={{backgroundColor:choice===null?"#555":gold,padding:16,borderRadius:12}}>
      <Text style={{textAlign:"center",fontWeight:"bold",color:"#171717"}}>بررسی توپ</Text>
    </Pressable>
    {result!==null&&<Text style={{color:"white",fontSize:20,textAlign:"center"}}>{result===choice?"🎉 آفرین! توپ را پیدا کردی":"این بار نشد! جای توپ: "+(result+1)}</Text>}
    <Pressable onPress={()=>{setChoice(null);setResult(null)}}><Text style={{color:gold,textAlign:"center"}}>دور جدید</Text></Pressable>
    <Link href="/menu" style={{color:"#bbb",textAlign:"center"}}>بازگشت به منو</Link>
  </View>;
}