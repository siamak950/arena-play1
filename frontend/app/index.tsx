import React,{useState} from "react";
import {ActivityIndicator,KeyboardAvoidingView,Platform,Pressable,StyleSheet,Text,TextInput,View} from "react-native";
import {useRouter} from "expo-router";
import {supabase} from "../src/lib/supabase";
const URL="https://picnglvztaremrbbcxii.supabase.co";
const KEY="sb_publishable_xTLgwpJZOryRqmVCSslyvA_Tu2xdNrb";
export default function AuthScreen(){
 const router=useRouter();
 const [mode,setMode]=useState<"login"|"register">("login");
 const [username,setUsername]=useState("");
 const [password,setPassword]=useState("");
 const [repeat,setRepeat]=useState("");
 const [busy,setBusy]=useState(false);
 const [error,setError]=useState("");
 const submit=async()=>{
  setError("");
  const name=username.trim().replace(/^@/,"").toLowerCase();
  if(!/^[a-z][a-z0-9_]{4,31}$/.test(name)){setError("نام کاربری باید ۵ تا ۳۲ حرف انگلیسی باشد.");return;}
  if(password.length<8){setError("رمز عبور باید حداقل ۸ کاراکتر باشد.");return;}
  if(mode==="register"&&password!==repeat){setError("تکرار رمز عبور یکسان نیست.");return;}
  setBusy(true);
  try{
   const response=await fetch(URL+"/functions/v1/username-auth",{method:"POST",headers:{"Content-Type":"application/json","apikey":KEY},body:JSON.stringify({action:mode,username:name,password})});
   const result=await response.json();
   if(!response.ok)throw new Error(result.error||"عملیات انجام نشد.");
   if(!result.session?.access_token||!result.session?.refresh_token)throw new Error("پاسخ ورود سرور ناقص است.");
   const {error:sessionError}=await supabase.auth.setSession({access_token:result.session.access_token,refresh_token:result.session.refresh_token});
   if(sessionError)throw sessionError;
   if(result.profile?.status!=="active"){await supabase.auth.signOut();throw new Error(result.profile?.status==="pending"?"حساب در انتظار تأیید مدیر است.":"حساب کاربری فعال نیست.");}
   setError("ورود موفق بود.");
  }catch(e:any){
   const map:Record<string,string>={invalid_password:"رمز عبور اشتباه است.",invalid_login_identifier:"نام کاربری اشتباه است.",account_not_found:"حسابی با این نام کاربری پیدا نشد."};
   setError(map[e?.message]||e?.message||"خطای نامشخص.");
  }finally{setBusy(false);}
 };
 return <KeyboardAvoidingView style={s.page} behavior={Platform.OS==="ios"?"padding":undefined}>
  <View style={s.card}>
   <Text style={s.title}>حکم پادشاهی</Text>
   <TextInput value={username} onChangeText={setUsername} placeholder="نام کاربری" placeholderTextColor="#8c9690" autoCapitalize="none" textAlign="right" style={s.input}/>
   <TextInput value={password} onChangeText={setPassword} placeholder="رمز عبور" placeholderTextColor="#8c9690" secureTextEntry textAlign="right" style={s.input}/>
   {mode==="register"&&<TextInput value={repeat} onChangeText={setRepeat} placeholder="تکرار رمز عبور" placeholderTextColor="#8c9690" secureTextEntry textAlign="right" style={s.input}/>}
   {!!error&&<Text style={s.message}>{error}</Text>}
   <Pressable disabled={busy} onPress={submit} style={s.button}>{busy?<ActivityIndicator color="#111"/>:<Text style={s.buttonText}>{mode==="login"?"ورود":"ثبت‌نام"}</Text>}</Pressable>
   <Pressable onPress={()=>{setMode(mode==="login"?"register":"login");setError("");}}><Text style={s.switch}>{mode==="login"?"ایجاد حساب کاربری":"بازگشت به ورود"}</Text></Pressable>
  </View>
 </KeyboardAvoidingView>;
}
const s=StyleSheet.create({page:{flex:1,backgroundColor:"#101411",alignItems:"center",justifyContent:"center",padding:22},card:{width:"100%",maxWidth:420,padding:22,gap:14},title:{fontSize:25,fontWeight:"700",color:"#e5c34d",textAlign:"center",marginBottom:12},input:{height:52,borderWidth:1,borderColor:"#536057",borderRadius:8,paddingHorizontal:14,color:"#fff",backgroundColor:"#1b211d",fontSize:16},button:{height:52,borderRadius:8,backgroundColor:"#e5c34d",alignItems:"center",justifyContent:"center"},buttonText:{color:"#111",fontSize:16,fontWeight:"700"},switch:{color:"#ddd",textAlign:"center",padding:10},message:{color:"#f2d58f",textAlign:"center"}});
