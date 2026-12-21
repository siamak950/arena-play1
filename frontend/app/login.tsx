import { useState } from "react";
import { Link } from "expo-router";
import { Alert, Pressable, Text, TextInput, View } from "react-native";
import { api } from "../src/api";
export default function Login(){const [email,setEmail]=useState("");const [password,setPassword]=useState("");const [busy,setBusy]=useState(false);
 const submit=async()=>{try{setBusy(true);await api("/auth/login",{method:"POST",body:JSON.stringify({email,password})});Alert.alert("ورود","ورود موفق بود. مدیریت امن نشست در مرحله بعد تکمیل می‌شود.");}catch(e){Alert.alert("خطا",e instanceof Error?e.message:"ورود ناموفق");}finally{setBusy(false);}};
 return <View style={{flex:1,backgroundColor:"#121212",justifyContent:"center",padding:24,gap:14}}>
 <Text style={{color:"#e5bd58",fontSize:28,textAlign:"center"}}>ورود به آرنا</Text>
 <TextInput value={email} onChangeText={setEmail} placeholder="ایمیل" placeholderTextColor="#888" autoCapitalize="none" keyboardType="email-address" style={{backgroundColor:"#292929",color:"white",padding:14,borderRadius:10,textAlign:"right"}}/>
 <TextInput value={password} onChangeText={setPassword} placeholder="رمز عبور" placeholderTextColor="#888" secureTextEntry style={{backgroundColor:"#292929",color:"white",padding:14,borderRadius:10,textAlign:"right"}}/>
 <Pressable disabled={busy} onPress={submit} style={{backgroundColor:"#e5bd58",padding:15,borderRadius:10}}><Text style={{textAlign:"center",fontWeight:"bold"}}>{busy?"در حال ورود...":"ورود"}</Text></Pressable>
 <Link href="/menu" style={{color:"#ddd",textAlign:"center"}}>فعلاً ورود مهمان</Link></View>;
}