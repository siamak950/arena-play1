import {useEffect,useState} from "react";
import {ActivityIndicator,ScrollView,View,Text,Pressable} from "react-native";
import {useLocalSearchParams,useRouter} from "expo-router";
import {supabase} from "../src/lib/supabase";
const names:Record<string,string>={cups:"توپ و لیوان",hokm:"حکم",dice:"تاس",backgammon:"تخته‌نرد",ludo:"منچ"};
export default function Coming(){
 const r=useRouter();const params=useLocalSearchParams<{game?:string;title?:string}>();
 const game=String(params.game||"cups");const title=String(params.title||names[game]||"بازی");
 const [description,setDescription]=useState("");const [guideTitle,setGuideTitle]=useState("");const [loading,setLoading]=useState(true);
 useEffect(()=>{let alive=true;void supabase.rpc("game_get_instruction",{p_game_key:game}).then(({data,error})=>{if(!alive)return;if(!error){setDescription(data?.description||"");setGuideTitle(data?.title||"");}}).finally(()=>{if(alive)setLoading(false)});return()=>{alive=false};},[game]);
 return <ScrollView contentContainerStyle={{flexGrow:1,backgroundColor:"#101411",justifyContent:"center",padding:24,gap:16}}>
  <Text style={{color:"#e5bd63",fontSize:27,fontWeight:"900",textAlign:"center"}}>{title}</Text>
  <View style={{backgroundColor:"#1b2920",borderColor:"#8d713c",borderWidth:1,borderRadius:18,padding:18,gap:12}}>
   <Text style={{color:"#f0d48e",fontSize:17,fontWeight:"900",textAlign:"right"}}>{guideTitle||"راهنمای بازی"}</Text>
   {loading?<ActivityIndicator color="#e5bd63"/>:<Text selectable style={{color:"#f2f2ed",fontSize:15,lineHeight:27,textAlign:"right"}}>{description||"هنوز توضیحی برای این بازی ثبت نشده است."}</Text>}
  </View>
  <Text style={{color:"#aaa",fontSize:13,textAlign:"center"}}>این بازی هنوز فعال نشده است.</Text>
  <Pressable onPress={()=>r.replace("/menu")} style={{backgroundColor:"#d6b45e",padding:14,borderRadius:12,alignItems:"center"}}><Text style={{color:"#17150e",fontWeight:"900"}}>بازگشت به منو</Text></Pressable>
 </ScrollView>;
}