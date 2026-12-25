import React,{useEffect} from "react";
import {ActivityIndicator,View,Text} from "react-native";
import {useRouter} from "expo-router";

export default function Index(){
 const router=useRouter();
 useEffect(()=>{
  // The public app link must always open the login/register screen.
  router.replace("/auth" as never);
 },[router]);
 return <View style={{flex:1,backgroundColor:"#101811",alignItems:"center",justifyContent:"center",gap:12}}>
  <ActivityIndicator size="large" color="#e5c34d"/>
  <Text style={{color:"#e5c34d"}}>در حال باز کردن صفحه ورود…</Text>
 </View>;
}
