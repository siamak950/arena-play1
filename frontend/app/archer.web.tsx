import React from "react";
import {Pressable,Text,View,StyleSheet} from "react-native";
import {useRouter} from "expo-router";

const GAME_PATH="/arena-play1/kamandar.html";

export default function ArcherWeb(){
 const router=useRouter();
 return <View style={s.page}>
  <View style={s.header}>
   <Pressable onPress={()=>router.back()} style={s.back}><Text style={s.backText}>‹ بازگشت</Text></Pressable>
   <Text style={s.seal}>☼</Text><Text style={s.title}>کمان‌دار آنلاین</Text>
  </View>
  {React.createElement("iframe" as any,{title:"کمان‌دار آنلاین",src:GAME_PATH,allow:"fullscreen; autoplay",style:{width:"100%",height:"100%",border:0,flex:1,backgroundColor:"#10201c"}})}
 </View>;
}
const s=StyleSheet.create({
 page:{flex:1,backgroundColor:"#101811"},
 header:{height:54,backgroundColor:"#1b2b20",borderBottomWidth:1,borderBottomColor:"#a17d3d",flexDirection:"row",alignItems:"center",paddingHorizontal:12,gap:12},
 back:{paddingHorizontal:10,paddingVertical:6,backgroundColor:"#293b2c",borderWidth:1,borderColor:"#9c7a3d",borderRadius:8},
 backText:{color:"#f2d58f",fontWeight:"800"},
 title:{color:"#f2d58f",fontWeight:"900",fontSize:15,flex:1},seal:{color:"#d9b45f",fontSize:22,fontWeight:"900"}
});
