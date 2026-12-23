import {useEffect,useState} from "react";
import {Pressable,StyleSheet,Text,TextInput,View,ActivityIndicator,ScrollView,KeyboardAvoidingView,Platform,Animated} from "react-native";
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
 const load=()=>{if(!alive)return false;const web=window.Telegram?.WebApp;try{web?.ready();web?.expand();}catch{}const fragment=window.location.hash.startsWith("#")?window.location.hash.slice(1):window.location.hash;const fragmentData=new URLSearchParams(fragment).get("tgWebAppData")||"";const data=(typeof web?.initData==="string"&&web.initData.length>0)?web.initData:fragmentData;
 if(data){setStandalone(false);setInitData(data);setTelegramName(web?.initDataUnsafe?.user?.first_name||"");setReady(true);setError("");if(!sessionCheckStarted){sessionCheckStarted=true;void(async()=>{const {data:{session}}=await supabase.auth.getSession();if(!alive||!session)return;try{const check=await fetch(SUPABASE_URL.replace(/\/$/,"")+"/functions/v1/telegram-auth",{method:"POST",headers:{"Content-Type":"application/json","apikey":SUPABASE_KEY,"Authorization":"Bearer "+session.access_token},body:JSON.stringify({action:"validate_session",initData:data})});const checked=await check.json();if(!alive)return;if(check.ok&&checked.valid&&checked.profile?.id===session.user.id)void goToAccount(session.user.id);else{await supabase.auth.signOut();if(alive)setError("نشست قبلی معتبر نبود. دوباره وارد شو.");}}catch{if(alive)setError("بررسی نشست انجام نشد. دوباره وارد شو.");await supabase.auth.signOut();}})();}if(timer)window.clearInterval(timer);if(timeout)window.clearTimeout(timeout);return true;}return false;};
 setStandalone(true);setReady(true);if(!load()){const scriptId="telegram-web-app-sdk";if(!document.getElementById(scriptId)){const script=document.createElement("script");script.id=scriptId;script.src="https://telegram.org/js/telegram-web-app.js";script.async=true;document.head.appendChild(script);}timer=window.setInterval(()=>load(),150);timeout=window.setTimeout(()=>{if(alive&&!load()&&timer)window.clearInterval(timer);},10000);}return()=>{alive=false;if(timer)window.clearInterval(timer);if(timeout)window.clearTimeout(timeout);};},[]);
 const submit=async()=>{setError("");if(!initData&&!standalone){setError("اطلاعات ورود آماده نیست.");return;}const username=loginUsername.trim().replace(/^@/,"").toLowerCase();if(standalone&&!/^[a-z][a-z0-9_]{4,31}$/i.test(username)){setError("نام کاربری باید ۵ تا ۳۲ کاراکتر انگلیسی باشد.");return;}if(password.length<8){setError("رمز عبور باید حداقل ۸ کاراکتر باشد.");return;}if(mode==="register"&&password!==password2){setError("رمزهای عبور یکسان نیستند.");return;}setBusy(true);try{const endpoint=standalone?"username-auth":"telegram-auth";const payload=standalone?{action:mode,username,password}:{action:mode,initData,password,loginUsername:username};const response=await fetch(SUPABASE_URL.replace(/\/$/,"")+"/functions/v1/"+endpoint,{method:"POST",headers:{"Content-Type":"application/json","apikey":SUPABASE_KEY},body:JSON.stringify(payload)});const result=await response.json();if(!response.ok)throw new Error(result.error||"ورود انجام نشد.");if(!result.session?.access_token||!result.session?.refresh_token)throw new Error("پاسخ ورود ناقص است.");const {error:sessionError}=await supabase.auth.setSession({access_token:result.session.access_token,refresh_token:result.session.refresh_token});if(sessionError)throw sessionError;if(result.profile?.status==="pending")setError("حساب در انتظار تأیید مدیر است.");void goToAccount(result.user?.id||result.profile?.id);}catch(e:any){const messages:Record<string,string>={account_not_registered:"حسابی با این تلگرام پیدا نشد. ثبت‌نام کن.",telegram_username_required:"برای ثبت‌نام باید نام کاربری تلگرام داشته باشی.",telegram_signature_invalid:"امضای تلگرام تأیید نشد. بازی را از ربات باز کن.",telegram_auth_data_expired:"اطلاعات تلگرام منقضی شده است.",invalid_password:"رمز عبور درست نیست.",invalid_login_identifier:"نام کاربری درست نیست."};setError(messages[e?.message]||e?.message||"خطا در ورود.");}finally{setBusy(false);}};
 const strength=[password.length>=8,/\d/.test(password),/[A-Z]/.test(password),/[^A-Za-z0-9]/.test(password)].filter(Boolean).length;
 useEffect(()=>{if(Platform.OS!=="web")return;const id="arena-auth-exact-style";if(document.getElementById(id))return;const style=document.createElement("style");style.id=id;style.textContent=`
@import url('https://fonts.googleapis.com/css2?family=Vazirmatn:wght@400;700;900&display=swap');
#arena-auth-page{background:radial-gradient(circle at 15% 10%,#7c4dff55,transparent 45%),radial-gradient(circle at 90% 90%,#00bfa555,transparent 45%),#f2f4fa;font-family:Vazirmatn,Tahoma,sans-serif}
#arena-auth-header{background:linear-gradient(120deg,#ff3d7f,#ff9100,#7c4dff,#00bcd4,#ff3d7f);background-size:300% 100%;animation:arenaFlow 8s linear infinite;clip-path:ellipse(120% 100% at 50% 0)}
#arena-auth-lock{animation:arenaBob 1.6s ease-in-out infinite alternate}
#arena-auth-go{background:linear-gradient(90deg,#ff3d7f,#7c4dff,#2979ff,#ff3d7f);background-size:300% 100%;animation:arenaFlow 5s linear infinite}
#arena-auth-orb-a,#arena-auth-orb-b{position:absolute;z-index:0;border-radius:50%;pointer-events:none}
#arena-auth-orb-a{background:linear-gradient(135deg,#ff6f91,#ff9671);animation:arenaFloat 9s ease-in-out infinite alternate}
#arena-auth-orb-b{background:linear-gradient(135deg,#00c9a7,#4d8dff);animation:arenaFloat 9s ease-in-out -4s infinite alternate}
@keyframes arenaFlow{to{background-position:-300% 0}}
@keyframes arenaBob{to{transform:translateY(-8px) rotate(6deg)}}
@keyframes arenaFloat{to{transform:translate(30px,-50px) scale(1.15)}}
@media(prefers-reduced-motion:reduce){#arena-auth-header,#arena-auth-lock,#arena-auth-go,#arena-auth-orb-a,#arena-auth-orb-b{animation:none!important}}
#arena-auth-page{background:radial-gradient(circle at 50% 0%,#b58a3a22,transparent 48%),#111a15!important;border:1px solid #81662f;box-shadow:0 20px 60px #0009}
#arena-auth-header{background:linear-gradient(145deg,#17271d,#304a32,#8c6b31)!important;clip-path:none!important;border-bottom:1px solid #b58a3a}
#arena-auth-go{background:linear-gradient(110deg,#8a672d,#d7b35c,#8a672d)!important;color:#151a12}
#arena-auth-orb-a,#arena-auth-orb-b{opacity:.2}

`;document.head.appendChild(style);return()=>{style.remove();};},[]);
 const party=()=>{if(Platform.OS!=="web"||window.matchMedia("(prefers-reduced-motion:reduce)").matches)return;for(let i=0;i<60;i++){const d=document.createElement("i");d.style.cssText="position:fixed;z-index:9999;left:50%;top:60%;width:10px;height:10px;border-radius:3px;pointer-events:none;background:hsl("+i*47+",90%,60%)";document.body.append(d);d.animate([{transform:"none"},{transform:"translate("+(Math.random()-.5)*360+"px,"+(Math.random()-.7)*500+"px) rotate(540deg)",opacity:0}],{duration:1400,easing:"cubic-bezier(.2,.8,.4,1)"}).onfinish=()=>d.remove();}};
 return <KeyboardAvoidingView style={s.screen} behavior={Platform.OS==="ios"?"padding":undefined}>
 <ScrollView contentContainerStyle={s.container} keyboardShouldPersistTaps="handled">
 <View nativeID="arena-auth-orb-a" style={s.orbA}/><View nativeID="arena-auth-orb-b" style={s.orbB}/>
 <View nativeID="arena-auth-page" style={s.card}>
  <View nativeID="arena-auth-header" style={s.hero}>
   <View nativeID="arena-auth-lock" style={s.archerEmblem}><Text style={s.archerIcon}>🏹</Text></View>
   <Text style={s.heroTitle}>{mode==="register"?"ساخت حساب":"خوش آمدی"}</Text>
  </View>
  <View style={s.body}>
   <View style={s.tabs}>
    <Pressable onPress={()=>{setMode("login");setError("");}} style={[s.tab,mode==="login"&&s.active]}><Text style={[s.tabText,mode==="login"&&s.activeText]}>ورود</Text></Pressable>
    <Pressable onPress={()=>{setMode("register");setError("");setPassword2("");setError("");}} style={[s.tab,mode==="register"&&s.active]}><Text style={[s.tabText,mode==="register"&&s.activeText]}>ثبت‌نام</Text></Pressable>
   </View>
   <Text style={s.label}>نام کاربری</Text>
   <TextInput value={loginUsername} onChangeText={setLoginUsername} autoCapitalize="none" placeholder="نام کاربری" placeholderTextColor="#929bb1" style={s.input} textAlign="left"/>
   <Text style={s.label}>رمز عبور</Text>
   <TextInput value={password} onChangeText={setPassword} secureTextEntry={!showPassword} placeholder="رمز عبور" placeholderTextColor="#929bb1" style={s.input} textAlign="left"/>
   {mode==="register"&&<><Text style={s.label}>تکرار رمز عبور</Text><TextInput value={password2} onChangeText={setPassword2} secureTextEntry={!showPassword} placeholder="تکرار رمز عبور" placeholderTextColor="#929bb1" style={s.input} textAlign="left"/><View style={s.meter}><View style={[s.meterFill,{width:(`${strength*25}%` as `${number}%`)}]}/></View></>}
   <Pressable onPress={()=>setShowPassword(!showPassword)} style={s.check}><View style={[s.checkbox,showPassword&&s.checked]}>{showPassword&&<Text style={s.tick}>✓</Text>}</View><Text style={s.checkText}>نمایش رمز</Text></Pressable>
   {!!error&&<Text style={s.error}>{error}</Text>}
   <Pressable nativeID="arena-auth-go" disabled={busy||!ready} onPress={submit} style={[s.go,(busy||!ready)&&s.disabled]}><Text style={s.goText}>{busy?"در حال بررسی...":mode==="register"?"ثبت‌نام":"ورود"}</Text></Pressable>
   {!ready&&<ActivityIndicator color="#6b7ce0" style={{marginTop:10}}/>}
   <Text style={s.footer}>{standalone?"ورود نسخه وب با نام کاربری و رمز عبور انجام می‌شود.":telegramName?("سلام "+telegramName+"، خوش آمدی!"):"شناسه تلگرام فقط پس از اعتبارسنجی امضای رسمی پذیرفته می‌شود."}</Text>
  </View>
 </View></ScrollView></KeyboardAvoidingView>;
}
const s=StyleSheet.create({
 screen:{flex:1,backgroundColor:"#101811"},container:{flexGrow:1,minHeight:"100%",justifyContent:"center",alignItems:"center",padding:18,overflow:"hidden"},
 orbA:{position:"absolute",width:160,height:160,top:"6%",right:-40,borderRadius:100},orbB:{position:"absolute",width:200,height:200,bottom:"4%",left:-60,borderRadius:120},
 card:{width:"90%",maxWidth:390,backgroundColor:"#17231b",borderRadius:24,overflow:"hidden",elevation:18,shadowColor:"#000",shadowOpacity:.45,shadowRadius:30,shadowOffset:{width:0,height:18},zIndex:1,borderWidth:1,borderColor:"#80652f"},
 hero:{height:190,alignItems:"center",paddingTop:30,backgroundColor:"#243b29",marginBottom:8},
 lock:{width:64,height:64,borderRadius:20,backgroundColor:"#ffffff26",alignItems:"center",justifyContent:"center",marginBottom:8},
 shackle:{position:"absolute",top:13,width:25,height:24,borderWidth:3,borderColor:"#fff",borderBottomWidth:0,borderTopLeftRadius:14,borderTopRightRadius:14},
 lockBody:{position:"absolute",top:31,width:34,height:28,borderRadius:7,backgroundColor:"transparent",borderWidth:3,borderColor:"#fff",alignItems:"center",justifyContent:"center"},
 keyhole:{width:5,height:9,borderRadius:4,backgroundColor:"#fff"},
 heroTitle:{fontSize:24,fontWeight:"900",color:"#f4d58c",marginTop:4},archerEmblem:{width:72,height:72,borderRadius:22,backgroundColor:"#ffffff18",borderWidth:1,borderColor:"#c6a45a",alignItems:"center",justifyContent:"center",marginBottom:8},archerIcon:{fontSize:42},
 body:{paddingHorizontal:24,paddingBottom:24},tabs:{flexDirection:"row",padding:4,borderRadius:16,backgroundColor:"#7c83b02b",gap:4,marginBottom:8},
 tab:{flex:1,padding:10,borderRadius:12,alignItems:"center"},active:{backgroundColor:"#d6b45e",elevation:3,shadowColor:"#000",shadowOpacity:.12,shadowRadius:8},tabText:{fontSize:14,fontWeight:"700",color:"#17203a"},activeText:{color:"#3949ab"},
 label:{fontSize:14,color:"#e5d6b1",marginTop:12,marginBottom:3},input:{width:"100%",paddingVertical:12,paddingHorizontal:12,borderWidth:1.5,borderColor:"#53694f",borderRadius:12,color:"#fff",fontSize:15,backgroundColor:"#101811"},
 check:{flexDirection:"row",alignItems:"center",gap:8,marginTop:14},checkbox:{width:19,height:19,borderWidth:1.5,borderColor:"#7884a8",borderRadius:5,alignItems:"center",justifyContent:"center"},checked:{backgroundColor:"#3949ab",borderColor:"#3949ab"},tick:{color:"#fff",fontWeight:"900"},checkText:{color:"#3949ab",fontSize:13},
 meter:{height:10,backgroundColor:"#e1e5f1",borderRadius:8,marginTop:8,overflow:"hidden"},meterFill:{height:10,backgroundColor:"#00a88f",borderRadius:8},error:{color:"#c62828",fontSize:12,marginTop:10,textAlign:"center"},
 go:{marginTop:18,padding:14,borderRadius:14,alignItems:"center",backgroundColor:"#b88c42",elevation:5},goText:{fontSize:16,fontWeight:"900",color:"#171a12"},disabled:{opacity:.5},
 footer:{color:"#aab9ad",fontSize:11,lineHeight:18,textAlign:"center",marginTop:14}
});