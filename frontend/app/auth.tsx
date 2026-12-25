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
   if(!response.ok)throw new Error(result.error||"ورود انجام نشد.");
   if(!result.session?.access_token||!result.session?.refresh_token)throw new Error("پاسخ ورود سرور ناقص است.");
   const {error:sessionError}=await supabase.auth.setSession({access_token:result.session.access_token,refresh_token:result.session.refresh_token});
   if(sessionError)throw sessionError;
   if(result.profile?.status!=="active"){await supabase.auth.signOut();throw new Error(result.profile?.status==="pending"?"حساب در انتظار تأیید مدیر است.":"حساب کاربری فعال نیست.");}
   router.replace("/hokm" as never);
  }catch(e:any){
   const map:Record<string,string>={invalid_password:"رمز عبور اشتباه است.",invalid_login_identifier:"نام کاربری اشتباه است.",account_not_found:"حسابی با این نام کاربری پیدا نشد."};
   setError(map[e?.message]||e?.message||"خطای نامشخص در ورود.");
  }finally{setBusy(false);}
 };
 return <KeyboardAvoidingView style={s.page} behavior={Platform.OS==="ios"?"padding":undefined}>
  <View style={s.card}>
   <Text style={s.crown}>♛</Text><Text style={s.title}>حکم پادشاهی</Text><Text style={s.subtitle}>ورود به میدان بازی آنلاین</Text>
   <TextInput value={username} onChangeText={setUsername} placeholder="نام کاربری" placeholderTextColor="#a9b5aa" autoCapitalize="none" textAlign="right" style={s.input}/>
   <TextInput value={password} onChangeText={setPassword} placeholder="رمز عبور" placeholderTextColor="#a9b5aa" secureTextEntry textAlign="right" style={s.input} onSubmitEditing={submit}/>
   {mode==="register"&&<TextInput value={repeat} onChangeText={setRepeat} placeholder="تکرار رمز عبور" placeholderTextColor="#a9b5aa" secureTextEntry textAlign="right" style={s.input}/>}
   {!!error&&<Text style={s.error}>{error}</Text>}
   <Pressable disabled={busy} onPress={submit} style={[s.button,busy&&{opacity:.6}]}>{busy?<ActivityIndicator color="#172019"/>:<Text style={s.buttonText}>{mode==="login"?"ورود به بازی":"ساخت حساب"}</Text>}</Pressable>
   <Pressable onPress={()=>{setMode(mode==="login"?"register":"login");setError("");}}><Text style={s.switch}>{mode==="login"?"حساب نداری؟ ثبت‌نام":"قبلاً حساب ساخته‌ای؟ ورود"}</Text></Pressable>
  </View>
 </KeyboardAvoidingView>;
}
const s=StyleSheet.create({page:{flex:1,backgroundColor:"#101811",alignItems:"center",justifyContent:"center",padding:22},card:{width:"100%",maxWidth:440,backgroundColor:"#1b2b24",borderWidth:1,borderColor:"#9a7840",borderRadius:24,padding:26,gap:15},crown:{fontSize:52,color:"#e5c34d",textAlign:"center"},title:{fontSize:30,fontWeight:"900",color:"#f2d58f",textAlign:"center"},subtitle:{fontSize:14,color:"#c4cbbd",textAlign:"center",marginBottom:8},input:{height:54,borderWidth:1,borderColor:"#65765e",borderRadius:12,paddingHorizontal:15,color:"#fff",backgroundColor:"#101b16",fontSize:16},button:{height:54,borderRadius:12,backgroundColor:"#e5c34d",alignItems:"center",justifyContent:"center",marginTop:4},buttonText:{color:"#172019",fontSize:17,fontWeight:"900"},switch:{color:"#f2d58f",textAlign:"center",padding:8},error:{color:"#ffb2a7",textAlign:"center",lineHeight:22}});
