import React,{useState} from "react";
import {ActivityIndicator,KeyboardAvoidingView,Platform,Pressable,ScrollView,StyleSheet,Text,TextInput,View} from "react-native";
import {useRouter} from "expo-router";
import {supabase} from "../src/lib/supabase";

const URL=process.env.EXPO_PUBLIC_SUPABASE_URL??"https://picnglvztaremrbbcxii.supabase.co";
const KEY=process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY??process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY??"sb_publishable_xTLgwpJZOryRqmVCSslyvA_Tu2xdNrb";

export default function AuthScreen(){
 const router=useRouter();
 const [mode,setMode]=useState<"login"|"register">("login");
 const [username,setUsername]=useState("");
 const [password,setPassword]=useState("");
 const [password2,setPassword2]=useState("");
 const [busy,setBusy]=useState(false);
 const [error,setError]=useState("");
 const submit=async()=>{
  setError("");
  const name=username.trim().replace(/^@/,"").toLowerCase();
  if(!/^[a-z][a-z0-9_]{4,31}$/i.test(name)){setError("نام کاربری باید ۵ تا ۳۲ حرف انگلیسی یا عدد باشد.");return;}
  if(password.length<8){setError("رمز عبور باید حداقل ۸ کاراکتر باشد.");return;}
  if(mode==="register"&&password!==password2){setError("تکرار رمز عبور یکسان نیست.");return;}
  setBusy(true);
  try{
   const response=await fetch(URL.replace(/\/$/,"")+"/functions/v1/username-auth",{method:"POST",headers:{"Content-Type":"application/json","apikey":KEY},body:JSON.stringify({action:mode,username:name,password})});
   const result=await response.json();
   if(!response.ok)throw new Error(result.error||"عملیات انجام نشد.");
   if(!result.session?.access_token||!result.session?.refresh_token)throw new Error("پاسخ ورود از سرور ناقص است.");
   const {error:sessionError}=await supabase.auth.setSession({access_token:result.session.access_token,refresh_token:result.session.refresh_token});
   if(sessionError)throw sessionError;
   if(result.profile?.status!=="active"){await supabase.auth.signOut();throw new Error(result.profile?.status==="pending"?"حساب در انتظار تأیید مدیر است.":"این حساب فعال نیست.");}
   router.replace("/");
  }catch(e:any){
   const messages:Record<string,string>={invalid_password:"رمز عبور اشتباه است.",invalid_login_identifier:"نام کاربری اشتباه است.",account_not_found:"حسابی با این نام کاربری پیدا نشد."};
   setError(messages[e?.message]||e?.message||"خطا در ارتباط با سرور.");
  }finally{setBusy(false);}
 };
 return <KeyboardAvoidingView style={s.screen} behavior={Platform.OS==="ios"?"padding":undefined}>
  <ScrollView contentContainerStyle={s.wrap} keyboardShouldPersistTaps="handled">
   <View style={s.brand}><Text style={s.logo}>آرِنا</Text><Text style={s.subtitle}>ورود به حساب کاربری</Text></View>
   <View style={s.card}>
    <Text style={s.title}>{mode==="login"?"ورود به حساب":"ساخت حساب جدید"}</Text>
    <Text style={s.label}>نام کاربری</Text>
    <TextInput value={username} onChangeText={setUsername} autoCapitalize="none" autoCorrect={false} placeholder="نام کاربری انگلیسی" placeholderTextColor="#7e8792" style={s.input}/>
    <Text style={s.label}>رمز عبور</Text>
    <TextInput value={password} onChangeText={setPassword} secureTextEntry placeholder="حداقل ۸ کاراکتر" placeholderTextColor="#7e8792" style={s.input}/>
    {mode==="register"&&<><Text style={s.label}>تکرار رمز عبور</Text><TextInput value={password2} onChangeText={setPassword2} secureTextEntry placeholder="رمز عبور را دوباره وارد کنید" placeholderTextColor="#7e8792" style={s.input}/></>}
    {!!error&&<Text style={s.error}>{error}</Text>}
    <Pressable disabled={busy} onPress={()=>void submit()} style={[s.primary,busy&&s.disabled]}>{busy?<ActivityIndicator color="#101820"/>:<Text style={s.primaryText}>{mode==="login"?"ورود":"ثبت‌نام"}</Text>}</Pressable>
    <Pressable disabled={busy} onPress={()=>{setError("");setMode(mode==="login"?"register":"login");}} style={s.switch}><Text style={s.switchText}>{mode==="login"?"حساب نداری؟ ثبت‌نام کن":"قبلاً حساب ساخته‌ای؟ وارد شو"}</Text></Pressable>
   </View>
   <Text style={s.foot}>نسخه تازه آرنا</Text>
  </ScrollView>
 </KeyboardAvoidingView>;
}
const s=StyleSheet.create({
 screen:{flex:1,backgroundColor:"#101820"},wrap:{flexGrow:1,justifyContent:"center",padding:22,paddingTop:48,paddingBottom:36},
 brand:{alignItems:"center",marginBottom:30},logo:{fontSize:42,fontWeight:"900",color:"#e5c34d"},subtitle:{fontSize:14,color:"#aeb9c4",marginTop:5},
 card:{width:"100%",maxWidth:440,alignSelf:"center",backgroundColor:"#1b2731",borderWidth:1,borderColor:"#354653",borderRadius:22,padding:22},
 title:{fontSize:23,fontWeight:"800",color:"#f5e8c5",textAlign:"center",marginBottom:25},
 label:{fontSize:13,color:"#cbd4dc",textAlign:"right",marginBottom:8,marginTop:13},
 input:{height:50,borderRadius:12,borderWidth:1,borderColor:"#465866",backgroundColor:"#111b23",color:"#fff",paddingHorizontal:14,textAlign:"right",fontSize:15},
 primary:{height:52,alignItems:"center",justifyContent:"center",backgroundColor:"#e5c34d",borderRadius:12,marginTop:24},disabled:{opacity:.65},primaryText:{fontSize:16,fontWeight:"900",color:"#17212a"},
 switch:{alignItems:"center",paddingTop:20},switchText:{color:"#e5c34d",fontSize:14,fontWeight:"700"},
 error:{color:"#ffaaa0",textAlign:"center",marginTop:16,lineHeight:22},foot:{color:"#75828d",textAlign:"center",fontSize:12,marginTop:26}
});
