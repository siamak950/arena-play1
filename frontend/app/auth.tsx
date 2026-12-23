import {useEffect,useState} from "react";
import {Pressable,StyleSheet,Text,TextInput,View,ActivityIndicator,ScrollView,KeyboardAvoidingView,Platform,Animated,Image} from "react-native";
import {useLocalSearchParams,useRouter} from "expo-router";
import {supabase} from "../src/lib/supabase";
declare global { interface Window { Telegram?:{WebApp?:{initData:string;initDataUnsafe?:{user?:{username?:string;first_name?:string}};ready:()=>void;expand:()=>void}} } }
const SUPABASE_URL=process.env.EXPO_PUBLIC_SUPABASE_URL??"https://picnglvztaremrbbcxii.supabase.co";
const SUPABASE_KEY=process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY??process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY??"sb_publishable_xTLgwpJZOryRqmVCSslyvA_Tu2xdNrb";
export default function AuthScreen(){
 const router=useRouter();const params=useLocalSearchParams<{next?:string}>();
 const [mode,setMode]=useState<"register"|"login">(params.next==="admin"?"login":"login");
 const [initData,setInitData]=useState("");const [telegramName,setTelegramName]=useState("");
 const [loginUsername,setLoginUsername]=useState("");const [password,setPassword]=useState("");const [password2,setPassword2]=useState("");
 const [busy,setBusy]=useState(false);const [error,setError]=useState("");const [ready,setReady]=useState(false);const [standalone,setStandalone]=useState(false);const [showPassword,setShowPassword]=useState(false);
 const goToAccount=async(userId?:string)=>{if(params.next==="admin"){router.replace("/admin" as never);return;}const {data:{user}}=await supabase.auth.getUser();const id=userId||user?.id;if(id){const {data:profile}=await supabase.from("game_profiles").select("role,status").eq("id",id).maybeSingle();if(profile?.status==="active"&&(profile.role==="owner"||profile.role==="manager")){router.replace("/admin" as never);return;}}router.replace("/menu" as never);};
 useEffect(()=>{let alive=true;let timer:number|undefined;let timeout:number|undefined;let sessionCheckStarted=false;
 if(Platform.OS!=="web"){setStandalone(true);setReady(true);return()=>{alive=false;};}
 const load=()=>{if(!alive)return false;const web=window.Telegram?.WebApp;try{web?.ready();web?.expand();}catch{}const fragment=window.location.hash.startsWith("#")?window.location.hash.slice(1):window.location.hash;const fragmentData=new URLSearchParams(fragment).get("tgWebAppData")||"";const data=(typeof web?.initData==="string"&&web.initData.length>0)?web.initData:fragmentData;
 if(data){setStandalone(false);setInitData(data);setTelegramName(web?.initDataUnsafe?.user?.first_name||"");setReady(true);setError("");if(!sessionCheckStarted){sessionCheckStarted=true;void(async()=>{const {data:{session}}=await supabase.auth.getSession();if(!alive||!session)return;try{const check=await fetch(SUPABASE_URL.replace(/\/$/,"")+"/functions/v1/telegram-auth",{method:"POST",headers:{"Content-Type":"application/json","apikey":SUPABASE_KEY,"Authorization":"Bearer "+session.access_token},body:JSON.stringify({action:"validate_session",initData:data})});const checked=await check.json();if(!alive)return;if(check.ok&&checked.valid&&checked.profile?.id===session.user.id)void goToAccount(session.user.id);else{await supabase.auth.signOut();if(alive)setError("نشست قبلی معتبر نبود. دوباره وارد شو.");}}catch{if(alive)setError("بررسی نشست انجام نشد. دوباره وارد شو.");await supabase.auth.signOut();}})();}if(timer)window.clearInterval(timer);if(timeout)window.clearTimeout(timeout);return true;}return false;};
 setStandalone(true);setReady(true);if(!load()){const scriptId="telegram-web-app-sdk";if(!document.getElementById(scriptId)){const script=document.createElement("script");script.id=scriptId;script.src="https://telegram.org/js/telegram-web-app.js";script.async=true;document.head.appendChild(script);}timer=window.setInterval(()=>load(),150);timeout=window.setTimeout(()=>{if(alive&&!load()&&timer)window.clearInterval(timer);},10000);}return()=>{alive=false;if(timer)window.clearInterval(timer);if(timeout)window.clearTimeout(timeout);};},[]);
 const submit=async()=>{setError("");if(!initData&&!standalone){setError("اطلاعات ورود آماده نیست.");return;}const username=loginUsername.trim().replace(/^@/,"").toLowerCase();if(standalone&&!/^[a-z][a-z0-9_]{4,31}$/i.test(username)){setError("نام کاربری باید ۵ تا ۳۲ کاراکتر انگلیسی باشد.");return;}if(password.length<8){setError("رمز عبور باید حداقل ۸ کاراکتر باشد.");return;}if(mode==="register"&&password!==password2){setError("رمزهای عبور یکسان نیستند.");return;}setBusy(true);try{const endpoint=standalone?"username-auth":"telegram-auth";const payload=standalone?{action:mode,username,password}:{action:mode,initData,password,loginUsername:username};const response=await fetch(SUPABASE_URL.replace(/\/$/,"")+"/functions/v1/"+endpoint,{method:"POST",headers:{"Content-Type":"application/json","apikey":SUPABASE_KEY},body:JSON.stringify(payload)});const result=await response.json();if(!response.ok)throw new Error(result.error||"ورود انجام نشد.");if(!result.session?.access_token||!result.session?.refresh_token)throw new Error("پاسخ ورود ناقص است.");const {error:sessionError}=await supabase.auth.setSession({access_token:result.session.access_token,refresh_token:result.session.refresh_token});if(sessionError)throw sessionError;if(result.profile?.status==="pending")setError("حساب در انتظار تأیید مدیر است.");void goToAccount(result.user?.id||result.profile?.id);}catch(e:any){const messages:Record<string,string>={account_not_registered:"حسابی با این تلگرام پیدا نشد. ثبت‌نام کن.",telegram_username_required:"برای ثبت‌نام باید نام کاربری تلگرام داشته باشی.",telegram_signature_invalid:"امضای تلگرام تأیید نشد. بازی را از ربات باز کن.",telegram_auth_data_expired:"اطلاعات تلگرام منقضی شده است.",invalid_password:"رمز عبور درست نیست.",invalid_login_identifier:"نام کاربری درست نیست."};setError(messages[e?.message]||e?.message||"خطا در ورود.");}finally{setBusy(false);}};
 const strength=[password.length>=8,/\d/.test(password),/[A-Z]/.test(password),/[^A-Za-z0-9]/.test(password)].filter(Boolean).length;
 useEffect(()=>{if(Platform.OS!=="web")return;const id="arena-achae-auth";if(document.getElementById(id))return;const style=document.createElement("style");style.id=id;style.textContent=`
@import url('https://fonts.googleapis.com/css2?family=Vazirmatn:wght@400;600;700;900&display=swap');
html,body,#root{min-height:100%;background:#10170f!important}
#arena-auth-page{background:linear-gradient(180deg,rgba(13,22,14,.18),rgba(10,16,10,.94)),radial-gradient(ellipse at 50% 12%,#b58a4630,transparent 58%),#121a12!important;border:1px solid #b38a4a;box-shadow:0 20px 70px #000c;font-family:Vazirmatn,Tahoma,sans-serif}
#arena-auth-header{background:linear-gradient(180deg,#263a29,#17251a 78%,#121b14)!important;clip-path:none!important;border-bottom:2px solid #b38a4a;position:relative}
#arena-auth-header:before,#arena-auth-header:after{content:"";position:absolute;left:0;right:0;height:10px;border-top:1px solid #d5b66e;border-bottom:1px solid #8e6a32;opacity:.8}
#arena-auth-header:before{top:8px}#arena-auth-header:after{bottom:8px}
#arena-auth-go{background:linear-gradient(110deg,#8a642c,#e5c477,#a57a38)!important;border:1px solid #f1d89b;color:#172016}
`;document.head.appendChild(style);return()=>style.remove();},[]);
 const cyrusSvgUri="data:image/svg+xml;charset=utf-8,"+encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 420 300"><defs><linearGradient id="g" x2="0" y2="1"><stop stop-color="#f8dfa0"/><stop offset="1" stop-color="#9b7131"/></linearGradient></defs><path d="M24 276V96Q24 28 92 28H328Q396 28 396 96V276" fill="none" stroke="#b88d48" stroke-width="3"/><circle cx="210" cy="105" r="95" fill="#d5aa59" opacity=".1"/><path d="M165 101q-17-24-9-43l14 11 8-24 13 22 17-28 10 28 17-22 8 25 15-10q6 24-12 42z" fill="url(#g)" stroke="#704e25" stroke-width="3"/><path d="M170 94q-12 23-5 50 9 23 37 24 31-4 39-34 5-24-10-42z" fill="#c99560" stroke="#704e25" stroke-width="3"/><path d="M170 111q18 8 34 1m12 0q13 6 22-1M193 132q13 7 26-1" fill="none" stroke="#53351f" stroke-width="4" stroke-linecap="round"/><path d="M174 143q-4 29 14 42l18 9 18-12q17-19 12-43-13 18-31 16-17 1-31-12" fill="#4a2d1d" stroke="#c49a5b" stroke-width="2"/><path d="M169 165q-30 20-40 59l-9 52h166l-13-57q-9-34-40-54l-22 25z" fill="#263e2b" stroke="#b88d48" stroke-width="4"/><path d="M162 176l48 46 48-47m-48 47v53" fill="none" stroke="#d4ae63" stroke-width="4"/><g transform="translate(294 177) rotate(18)"><rect width="38" height="66" rx="8" fill="#b77d42" stroke="#f0d18a" stroke-width="3"/><path d="M5 10h28M5 20h28M5 30h28M5 40h28M5 50h28" stroke="#654326" stroke-width="2"/></g><path d="M79 278h262" stroke="#d7b66b" stroke-width="2"/></svg>`);
 return <KeyboardAvoidingView style={s.screen} behavior={Platform.OS==="ios"?"padding":undefined}>
 <ScrollView contentContainerStyle={s.container} keyboardShouldPersistTaps="handled">
 <View nativeID="arena-auth-page" style={s.card}>
  <View nativeID="arena-auth-header" style={s.hero}>
   <Text style={s.eyebrow}>ARENA PLAY  •  میراث ایران</Text>
   <Image source={{uri:cyrusSvgUri}} resizeMode="contain" style={[s.cyrusArt,{width:"100%",height:190}]}/>
   <Text style={s.heroTitle}>{mode==="register"?"ساخت حساب کاربری":"به میدان خوش آمدی"}</Text>
   <Text style={s.heroSub}>کوروش بزرگ  •  منشور کهن</Text>
  </View>
  <View style={s.body}>
   <View style={s.tabs}>
    <Pressable onPress={()=>{setMode("login");setError("");}} style={[s.tab,mode==="login"&&s.active]}><Text style={[s.tabText,mode==="login"&&s.activeText]}>ورود</Text></Pressable>
    <Pressable onPress={()=>{setMode("register");setError("");setPassword2("");}} style={[s.tab,mode==="register"&&s.active]}><Text style={[s.tabText,mode==="register"&&s.activeText]}>ثبت‌نام</Text></Pressable>
   </View>
   <Text style={s.label}>نام کاربری</Text>
   <TextInput value={loginUsername} onChangeText={setLoginUsername} autoCapitalize="none" placeholder="نام کاربری" placeholderTextColor="#b9ae91" style={s.input} textAlign="left"/>
   <Text style={s.label}>رمز عبور</Text>
   <TextInput value={password} onChangeText={setPassword} secureTextEntry={!showPassword} placeholder="رمز عبور" placeholderTextColor="#b9ae91" style={s.input} textAlign="left"/>
   {mode==="register"&&<><Text style={s.label}>تکرار رمز عبور</Text><TextInput value={password2} onChangeText={setPassword2} secureTextEntry={!showPassword} placeholder="تکرار رمز عبور" placeholderTextColor="#b9ae91" style={s.input} textAlign="left"/><View style={s.meter}><View style={[s.meterFill,{width:(`${strength*25}%` as `${number}%`)}]}/></View></>}
   <Pressable onPress={()=>setShowPassword(!showPassword)} style={s.check}><View style={[s.checkbox,showPassword&&s.checked]}>{showPassword&&<Text style={s.tick}>✓</Text>}</View><Text style={s.checkText}>نمایش رمز</Text></Pressable>
   {!!error&&<Text style={s.error}>{error}</Text>}
   <Pressable nativeID="arena-auth-go" disabled={busy||!ready} onPress={submit} style={[s.go,(busy||!ready)&&s.disabled]}><Text style={s.goText}>{busy?"در حال بررسی...":mode==="register"?"ثبت‌نام":"ورود"}</Text></Pressable>
   {!ready&&<ActivityIndicator color="#d5b66e" style={{marginTop:10}}/>}
   <Text style={s.footer}>{standalone?"ورود نسخه وب با نام کاربری و رمز عبور انجام می‌شود.":telegramName?("سلام "+telegramName+"، خوش آمدی!"):"شناسه تلگرام فقط پس از اعتبارسنجی امضای رسمی پذیرفته می‌شود."}</Text>
   <Text style={s.brand}>☼  اَریا • ARENA PLAY • ایران  ☼</Text>
  </View>
 </View></ScrollView></KeyboardAvoidingView>;
}
const s=StyleSheet.create({
 screen:{flex:1,backgroundColor:"#10170f"},container:{flexGrow:1,minHeight:"100%",justifyContent:"center",alignItems:"center",padding:12,overflow:"hidden"},
 card:{width:"100%",maxWidth:460,backgroundColor:"#17231b",borderRadius:18,overflow:"hidden",elevation:18,shadowColor:"#000",shadowOpacity:.5,shadowRadius:30,shadowOffset:{width:0,height:18},zIndex:1,borderWidth:1,borderColor:"#9a783c"},
 hero:{minHeight:300,alignItems:"center",paddingTop:20,paddingBottom:16,backgroundColor:"#203426",marginBottom:8},
 heroTitle:{fontSize:24,fontWeight:"900",color:"#f4d58c",marginTop:4},eyebrow:{color:"#e1c47e",fontSize:12,fontWeight:"900",letterSpacing:2,marginBottom:2},cyrusArt:{backgroundColor:"transparent"},heroSub:{color:"#e0ca91",fontSize:13,marginTop:4,fontWeight:"700"},
 body:{paddingHorizontal:22,paddingBottom:22},tabs:{flexDirection:"row",padding:4,borderRadius:12,backgroundColor:"#29382a",gap:4,marginBottom:8,borderWidth:1,borderColor:"#7c6336"},
 tab:{flex:1,padding:10,borderRadius:9,alignItems:"center"},active:{backgroundColor:"#d6b45e",elevation:3},tabText:{fontSize:14,fontWeight:"700",color:"#e5d6b1"},activeText:{color:"#172019"},
 label:{fontSize:14,color:"#e5d6b1",marginTop:12,marginBottom:3},input:{width:"100%",paddingVertical:12,paddingHorizontal:12,borderWidth:1.5,borderColor:"#8b7548",borderRadius:10,color:"#fff",fontSize:15,backgroundColor:"#101811"},
 check:{flexDirection:"row",alignItems:"center",gap:8,marginTop:14},checkbox:{width:19,height:19,borderWidth:1.5,borderColor:"#c2a15d",borderRadius:4,alignItems:"center",justifyContent:"center"},checked:{backgroundColor:"#9d783d",borderColor:"#d6b45e"},tick:{color:"#fff",fontWeight:"900"},checkText:{color:"#e1d1a7",fontSize:13},
 meter:{height:8,backgroundColor:"#374437",borderRadius:8,marginTop:8,overflow:"hidden"},meterFill:{height:8,backgroundColor:"#c49a50",borderRadius:8},error:{color:"#ffb2a7",fontSize:12,marginTop:10,textAlign:"center"},
 go:{marginTop:18,padding:14,borderRadius:10,alignItems:"center",backgroundColor:"#b88c42",elevation:5,borderWidth:1,borderColor:"#f1d89b"},goText:{fontSize:16,fontWeight:"900",color:"#171a12"},disabled:{opacity:.5},
 footer:{color:"#c8bea2",fontSize:11,lineHeight:18,textAlign:"center",marginTop:14},brand:{color:"#d4b66f",fontSize:12,fontWeight:"700",textAlign:"center",marginTop:15}
});