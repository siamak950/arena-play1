import {useState} from "react";
import {Alert,Pressable,StyleSheet,Text,TextInput,View} from "react-native";
import {useRouter} from "expo-router";
import {supabase,supabaseConfigured} from "../src/lib/supabase";
export default function AuthScreen(){
 const router=useRouter();const [mode,setMode]=useState<"login"|"signup">("login");
 const [email,setEmail]=useState("");const [password,setPassword]=useState("");const [username,setUsername]=useState("");const [busy,setBusy]=useState(false);
 const submit=async()=>{
  if(!supabaseConfigured){Alert.alert("تنظیمات ناقص","آدرس و کلید عمومی Supabase در تنظیمات برنامه قرار نگرفته‌اند.");return;}
  if(!email.trim()||password.length<6){Alert.alert("اطلاعات ناقص","ایمیل و رمز حداقل ۶ کاراکتری وارد کن.");return;}
  if(mode==="signup"&&!/^[a-z0-9_]{5,32}$/.test(username.trim().toLowerCase())){Alert.alert("نام کاربری نامعتبر","نام کاربری انگلیسی، ۵ تا ۳۲ حرف و فقط شامل حروف کوچک، عدد و _ باشد.");return;}
  setBusy(true);
  try{
   const result=mode==="login"?await supabase.auth.signInWithPassword({email:email.trim(),password}):await supabase.auth.signUp({email:email.trim(),password,options:{data:{username:username.trim().toLowerCase()}}});
   if(result.error)throw result.error;
   if(result.data.session)router.replace("/menu");else Alert.alert("ثبت‌نام انجام شد","اگر تأیید ایمیل فعال باشد، لینک تأیید را باز کن و بعد وارد شو.");
  }catch(e:any){Alert.alert("خطا",e?.message||"عملیات انجام نشد.");}finally{setBusy(false);}
 };
 return <View style={s.page}><Text style={s.brand}>ARENA PLAY</Text><Text style={s.title}>{mode==="login"?"ورود به حساب":"ساخت حساب جدید"}</Text>
 {mode==="signup"&&<TextInput value={username} onChangeText={setUsername} autoCapitalize="none" placeholder="نام کاربری انگلیسی" placeholderTextColor="#849187" style={s.input}/>}
 <TextInput value={email} onChangeText={setEmail} autoCapitalize="none" keyboardType="email-address" placeholder="ایمیل" placeholderTextColor="#849187" style={s.input}/>
 <TextInput value={password} onChangeText={setPassword} secureTextEntry placeholder="رمز عبور" placeholderTextColor="#849187" style={s.input}/>
 <Pressable disabled={busy} onPress={submit} style={s.button}><Text style={s.buttonText}>{busy?"لطفاً صبر کن...":mode==="login"?"ورود":"ثبت‌نام"}</Text></Pressable>
 <Pressable onPress={()=>setMode(mode==="login"?"signup":"login")}><Text style={s.link}>{mode==="login"?"حساب نداری؟ ثبت‌نام کن":"قبلاً حساب ساختی؟ وارد شو"}</Text></Pressable></View>;
}
const s=StyleSheet.create({page:{flex:1,backgroundColor:"#101411",justifyContent:"center",padding:24,gap:16},brand:{color:"#e5bd63",fontSize:30,fontWeight:"900",textAlign:"center"},title:{color:"#f5f5f0",fontSize:20,textAlign:"center",marginBottom:12},input:{backgroundColor:"#202a22",borderColor:"#3b5140",borderWidth:1,borderRadius:12,padding:15,color:"#fff",textAlign:"left"},button:{backgroundColor:"#d4aa52",padding:16,borderRadius:12,marginTop:8},buttonText:{color:"#17150e",fontWeight:"900",textAlign:"center",fontSize:17},link:{color:"#e5bd63",textAlign:"center",padding:12}});
