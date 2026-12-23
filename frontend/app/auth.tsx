import {useEffect,useState} from "react";
import {Pressable,StyleSheet,Text,TextInput,View,ActivityIndicator,ScrollView,KeyboardAvoidingView,Platform,Animated,Image} from "react-native";
import {useLocalSearchParams,useRouter} from "expo-router";
import {supabase} from "../src/lib/supabase";
declare global { interface Window { Telegram?:{WebApp?:{initData:string;initDataUnsafe?:{user?:{username?:string;first_name?:string}};ready:()=>void;expand:()=>void}} } }
const auroraSvg='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 900 1500" preserveAspectRatio="xMidYMid slice"><defs><linearGradient id="sky" x2="0" y2="1"><stop stop-color="#06111f"/><stop offset=".55" stop-color="#123044"/><stop offset="1" stop-color="#07151e"/></linearGradient><linearGradient id="aur" x2="0" y2="1"><stop stop-color="#62ffd0" stop-opacity="0"/><stop offset=".45" stop-color="#39e6b2" stop-opacity=".65"/><stop offset="1" stop-color="#36a9c5" stop-opacity="0"/></linearGradient><linearGradient id="snow" x2="0" y2="1"><stop stop-color="#31566a"/><stop offset="1" stop-color="#0b202b"/></linearGradient></defs><rect width="900" height="1500" fill="url(#sky)"/><circle cx="710" cy="210" r="48" fill="#eaf7ed" opacity=".9"/><circle cx="690" cy="190" r="48" fill="#102536"/><path d="M-80 420 Q130 90 340 350 T760 260 T1030 320 L1030 610 L-80 610Z" fill="url(#aur)" opacity=".8"/><path d="M-60 510 Q160 180 360 440 T760 340 T980 420" fill="none" stroke="#8affd5" stroke-width="42" opacity=".12"/><path d="M0 780 L170 520 310 740 470 470 680 760 810 540 900 700 900 1500 0 1500Z" fill="#18384a"/><path d="M0 900 L150 650 280 840 470 590 660 900 810 670 900 810 900 1500 0 1500Z" fill="url(#snow)"/><g fill="#071b25"><path d="M0 1100l70-210 70 210h-42l70 190H-25l70-190zM120 1150l75-250 75 250h-45l75 200H90l75-200zM650 1110l80-260 80 260h-48l75 210H620l75-210zM770 1160l70-230 70 230h-42l65 190H740l65-190z"/></g><g fill="#d9f8f2" opacity=".8">'+Array.from({length:70},(_,i)=>'<circle cx="'+((i*137)%900)+'" cy="'+((i*211)%760)+'" r="'+(i%3+1)+'"/>').join('')+'</g></svg>';
const auroraBg='data:image/svg+xml;utf8,'+encodeURIComponent(auroraSvg);
const SUPABASE_URL=process.env.EXPO_PUBLIC_SUPABASE_URL??"https://picnglvztaremrbbcxii.supabase.co";
const SUPABASE_KEY=process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY??process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY??"sb_publishable_xTLgwpJZOryRqmVCSslyvA_Tu2xdNrb";
export default function AuthScreen(){
 const router=useRouter();const params=useLocalSearchParams<{next?:string}>();
 const [mode,setMode]=useState<"register"|"login">(params.next==="admin"?"login":"login");
 const [initData,setInitData]=useState("");const [telegramName,setTelegramName]=useState("");
 const [loginUsername,setLoginUsername]=useState("");const [password,setPassword]=useState("");const [password2,setPassword2]=useState("");
 const [busy,setBusy]=useState(false);const [error,setError]=useState("");const [ready,setReady]=useState(false);const [standalone,setStandalone]=useState(false);const [showPassword,setShowPassword]=useState(false);
 const goToAccount=async(userId?:string)=>{if(params.next==="admin"){router.replace("/admin" as never);return;}const {data:{user}}=await supabase.auth.getUser();const id=userId||user?.id;if(id){const {data:profile}=await supabase.from("game_profiles").select("role,status").eq("id",id).maybeSingle();if(profile?.status==="active"&&(profile.role==="owner"||profile.role==="manager")){router.replace("/admin" as never);return;}}router.replace("/archer" as never);};
 useEffect(()=>{let alive=true;let timer:number|undefined;let timeout:number|undefined;let sessionCheckStarted=false;
 if(Platform.OS!=="web"){setStandalone(true);setReady(true);return()=>{alive=false;};}
 const load=()=>{if(!alive)return false;const web=window.Telegram?.WebApp;try{web?.ready();web?.expand();}catch{}const fragment=window.location.hash.startsWith("#")?window.location.hash.slice(1):window.location.hash;const fragmentData=new URLSearchParams(fragment).get("tgWebAppData")||"";const data=(typeof web?.initData==="string"&&web.initData.length>0)?web.initData:fragmentData;
 if(data){setStandalone(false);setInitData(data);setTelegramName(web?.initDataUnsafe?.user?.first_name||"");setReady(true);setError("");if(!sessionCheckStarted){sessionCheckStarted=true;void(async()=>{const {data:{session}}=await supabase.auth.getSession();if(!alive||!session)return;try{const check=await fetch(SUPABASE_URL.replace(/\/$/,"")+"/functions/v1/telegram-auth",{method:"POST",headers:{"Content-Type":"application/json","apikey":SUPABASE_KEY,"Authorization":"Bearer "+session.access_token},body:JSON.stringify({action:"validate_session",initData:data})});const checked=await check.json();if(!alive)return;if(check.ok&&checked.valid&&checked.profile?.id===session.user.id)void goToAccount(session.user.id);else{await supabase.auth.signOut();if(alive)setError("نشست قبلی معتبر نبود. دوباره وارد شو.");}}catch{if(alive)setError("بررسی نشست انجام نشد. دوباره وارد شو.");await supabase.auth.signOut();}})();}if(timer)window.clearInterval(timer);if(timeout)window.clearTimeout(timeout);return true;}return false;};
 setStandalone(true);setReady(true);if(!load()){const scriptId="telegram-web-app-sdk";if(!document.getElementById(scriptId)){const script=document.createElement("script");script.id=scriptId;script.src="https://telegram.org/js/telegram-web-app.js";script.async=true;document.head.appendChild(script);}timer=window.setInterval(()=>load(),150);timeout=window.setTimeout(()=>{if(alive&&!load()&&timer)window.clearInterval(timer);},10000);}return()=>{alive=false;if(timer)window.clearInterval(timer);if(timeout)window.clearTimeout(timeout);};},[]);
 const submit=async()=>{setError("");if(!initData&&!standalone){setError("اطلاعات ورود آماده نیست.");return;}const username=loginUsername.trim().replace(/^@/,"").toLowerCase();if(standalone&&!/^[a-z][a-z0-9_]{4,31}$/i.test(username)){setError("نام کاربری باید ۵ تا ۳۲ کاراکتر انگلیسی باشد.");return;}if(password.length<8){setError("رمز عبور باید حداقل ۸ کاراکتر باشد.");return;}if(mode==="register"&&password!==password2){setError("رمزهای عبور یکسان نیستند.");return;}setBusy(true);try{const endpoint=standalone?"username-auth":"telegram-auth";const payload=standalone?{action:mode,username,password}:{action:mode,initData,password,loginUsername:username};const response=await fetch(SUPABASE_URL.replace(/\/$/,"")+"/functions/v1/"+endpoint,{method:"POST",headers:{"Content-Type":"application/json","apikey":SUPABASE_KEY},body:JSON.stringify(payload)});const result=await response.json();if(!response.ok)throw new Error(result.error||"ورود انجام نشد.");if(!result.session?.access_token||!result.session?.refresh_token)throw new Error("پاسخ ورود ناقص است.");const {error:sessionError}=await supabase.auth.setSession({access_token:result.session.access_token,refresh_token:result.session.refresh_token});if(sessionError)throw sessionError;if(result.profile?.status==="pending")setError("حساب در انتظار تأیید مدیر است.");void goToAccount(result.user?.id||result.profile?.id);}catch(e:any){const messages:Record<string,string>={account_not_registered:"حسابی با این تلگرام پیدا نشد. ثبت‌نام کن.",telegram_username_required:"برای ثبت‌نام باید نام کاربری تلگرام داشته باشی.",telegram_signature_invalid:"امضای تلگرام تأیید نشد. بازی را از ربات باز کن.",telegram_auth_data_expired:"اطلاعات تلگرام منقضی شده است.",invalid_password:"رمز عبور درست نیست.",invalid_login_identifier:"نام کاربری درست نیست."};setError(messages[e?.message]||e?.message||"خطا در ورود.");}finally{setBusy(false);}};
 const strength=[password.length>=8,/\d/.test(password),/[A-Z]/.test(password),/[^A-Za-z0-9]/.test(password)].filter(Boolean).length;

 const [targetPulse]=useState(new Animated.Value(0));
 useEffect(()=>{const animation=Animated.loop(Animated.sequence([Animated.timing(targetPulse,{toValue:1,duration:450,useNativeDriver:true}),Animated.timing(targetPulse,{toValue:0,duration:450,useNativeDriver:true})]));animation.start();return()=>animation.stop();},[]);
 useEffect(()=>{if(Platform.OS!=="web")return;const id="aurora-login-style";if(document.getElementById(id))return;const style=document.createElement("style");style.id=id;style.textContent=`
@import url('https://fonts.googleapis.com/css2?family=Vazirmatn:wght@300;500;800&display=swap');
html,body,#root{background:#10202b!important;font-family:Vazirmatn,Tahoma,sans-serif}
#aurora-login-card{background:linear-gradient(160deg,rgba(255,255,255,.14),rgba(255,255,255,.035));backdrop-filter:blur(12px);border:1px solid #ffffff38;box-shadow:0 24px 60px #0009,inset 0 1px #ffffff40}
#aurora-login-title{text-shadow:0 0 24px #5ff0b8;letter-spacing:.35em}
#aurora-login-input{background:#ffffff1f;border:1px solid #ffffff26;color:white}
#aurora-login-input:focus{background:#ffffff33;box-shadow:0 0 18px #5ff0b866}
#aurora-login-button{background:#fff;color:#173039;box-shadow:0 6px 24px #7ff0c055}
`;document.head.appendChild(style);return()=>style.remove();},[]);

 return <KeyboardAvoidingView style={s.screen} behavior={Platform.OS==="ios"?"padding":undefined}>
 <View pointerEvents="none" style={s.sky}><Image source={{uri:auroraBg}} resizeMode="cover" style={StyleSheet.absoluteFill}/><View style={s.snowLayer}>{Array.from({length:28},(_,i)=><View key={i} style={[s.snowDot,{left:(i*37)%100+"%",top:(i*61)%100+"%",opacity:.25+(i%5)*.12}]}/>)}</View></View>
 <ScrollView contentContainerStyle={s.container} keyboardShouldPersistTaps="handled">
 <View nativeID="aurora-login-card" style={s.card}>
  <View style={s.targetArea}>
   <Animated.View style={[s.target,{transform:[{scale:targetPulse.interpolate({inputRange:[0,1],outputRange:[1,1.035]})}]}]}>
    {["#f5f5f5","#111","#1e6bff","#e8242f","#ffd23f"].map((color,i)=><View key={i} style={[s.ring,{backgroundColor:color, width:`${100-i*19}%`,height:`${100-i*19}%`}]}/>)}
    <View style={s.targetArrow}><Text style={s.arrowText}>➤</Text></View>
   </Animated.View>
  </View>
  <Text nativeID="aurora-login-title" style={s.title}>AURORA</Text>
  <View style={s.body}>
   <View style={s.avatar}><Text style={s.avatarIcon}>♙</Text></View>
   <Text style={s.welcome}>{mode==="register"?"ساخت حساب تازه":"خوش برگشتی"}</Text>
   {mode==="register"&&<TextInput value={loginUsername} onChangeText={setLoginUsername} autoCapitalize="none" placeholder="نام کاربری" placeholderTextColor="#cfe0dc" style={s.input} textAlign="right"/>}
   {mode==="login"&&<TextInput value={loginUsername} onChangeText={setLoginUsername} autoCapitalize="none" placeholder="نام کاربری" placeholderTextColor="#cfe0dc" style={s.input} textAlign="right"/>}
   <TextInput value={password} onChangeText={setPassword} secureTextEntry={!showPassword} placeholder="رمز عبور" placeholderTextColor="#cfe0dc" style={s.input} textAlign="left"/>
   {mode==="register"&&<TextInput value={password2} onChangeText={setPassword2} secureTextEntry={!showPassword} placeholder="تکرار رمز عبور" placeholderTextColor="#cfe0dc" style={s.input} textAlign="left"/>}
   <Pressable onPress={()=>setShowPassword(!showPassword)} style={s.check}><View style={[s.checkbox,showPassword&&s.checked]}>{showPassword&&<Text style={s.tick}>✓</Text>}</View><Text style={s.checkText}>نمایش رمز</Text></Pressable>
   {!!error&&<Text style={s.error}>{error}</Text>}
   <Pressable nativeID="aurora-login-button" disabled={busy||!ready} onPress={submit} style={[s.go,(busy||!ready)&&s.disabled]}><Text style={s.goText}>{busy?"در حال بررسی...":mode==="register"?"ثبت‌نام":"ورود"}</Text></Pressable>
   {!ready&&<ActivityIndicator color="#7ff0c0" style={{marginTop:10}}/>}
   <Pressable onPress={()=>{setMode(mode==="login"?"register":"login");setError("");setPassword2("");}}><Text style={s.switch}>{mode==="login"?"حساب نداری؟ ثبت‌نام کن":"حساب داری؟ وارد شو"}</Text></Pressable>
   <Text style={s.footer}>{standalone?"ورود با نام کاربری و رمز عبور انجام می‌شود.":telegramName?("سلام "+telegramName+"، خوش آمدی!"):"ورود تلگرام پس از اعتبارسنجی امن انجام می‌شود."}</Text>
  </View>
 </View></ScrollView></KeyboardAvoidingView>;
}

const s=StyleSheet.create({
 screen:{flex:1,backgroundColor:"#10202b"},sky:{...StyleSheet.absoluteFillObject,backgroundColor:"#071321",overflow:"hidden"},snowLayer:{...StyleSheet.absoluteFillObject},snowDot:{position:"absolute",width:3,height:3,borderRadius:4,backgroundColor:"#e9fff9"},
 auroraOne:{position:"absolute",top:"8%",left:"-20%",width:"140%",height:260,backgroundColor:"#247b68",opacity:.34,borderRadius:180,transform:[{rotate:"-12deg"}]},
 auroraTwo:{position:"absolute",top:"22%",left:"-10%",width:"125%",height:190,backgroundColor:"#267f9a",opacity:.25,borderRadius:180,transform:[{rotate:"9deg"}]},
 moon:{position:"absolute",top:55,right:35,width:38,height:38,borderRadius:22,backgroundColor:"#eaf5f5",opacity:.9},
 farForest:{position:"absolute",bottom:40,left:0,right:0,height:150,flexDirection:"row",alignItems:"flex-end",justifyContent:"space-around"},
 nearForest:{position:"absolute",bottom:0,left:0,right:0,height:150,flexDirection:"row",alignItems:"flex-end",justifyContent:"space-around"},
 tree:{width:0,height:100,borderLeftWidth:18,borderRightWidth:18,borderBottomWidth:0,borderLeftColor:"transparent",borderRightColor:"transparent",borderTopWidth:0,borderTopColor:"transparent",borderBottomColor:"#183340",backgroundColor:"#183340",transform:[{scaleX:1.5}],opacity:.9},
 darkTree:{backgroundColor:"#0c202a",borderBottomColor:"#0c202a",opacity:1},
 container:{flexGrow:1,minHeight:"100%",justifyContent:"center",alignItems:"center",padding:18,paddingTop:30,paddingBottom:30},
 card:{width:"100%",maxWidth:360,borderRadius:20,overflow:"hidden",padding:20,zIndex:1},
 targetArea:{height:110,alignItems:"center",justifyContent:"center",marginBottom:8},
 target:{width:86,height:86,borderRadius:50,alignItems:"center",justifyContent:"center",overflow:"visible"},
 ring:{position:"absolute",borderRadius:100,alignItems:"center",justifyContent:"center"},
 targetArrow:{position:"absolute",top:14,left:42,transform:[{rotate:"-35deg"}]},arrowText:{color:"#e8242f",fontSize:35,textShadowColor:"#fff",textShadowRadius:5},
 title:{fontSize:27,fontWeight:"900",color:"#eefaf6",textAlign:"center",marginBottom:22,letterSpacing:5},
 body:{gap:12},avatar:{width:72,height:72,borderRadius:40,borderWidth:4,borderColor:"#ffffff40",backgroundColor:"#0005",alignSelf:"center",alignItems:"center",justifyContent:"center",marginBottom:2},
 avatarIcon:{fontSize:45,color:"#fff"},welcome:{fontSize:16,fontWeight:"700",color:"#eefaf6",textAlign:"center",marginBottom:4},
 input:{width:"100%",paddingVertical:12,paddingHorizontal:18,borderWidth:1,borderColor:"#ffffff26",borderRadius:30,color:"#fff",fontSize:14,backgroundColor:"#ffffff1f"},
 check:{flexDirection:"row",alignItems:"center",gap:8,marginTop:2},checkbox:{width:18,height:18,borderWidth:1.5,borderColor:"#7ff0c0",borderRadius:5,alignItems:"center",justifyContent:"center"},checked:{backgroundColor:"#247b68"},tick:{color:"#fff",fontWeight:"900"},checkText:{color:"#cfe0dc",fontSize:12},
 go:{marginTop:3,padding:12,borderRadius:30,alignItems:"center",backgroundColor:"#fff"},goText:{fontSize:15,fontWeight:"900",color:"#173039"},disabled:{opacity:.5},
 switch:{color:"#eefaf6",fontSize:13,textAlign:"center",textDecorationLine:"underline",marginTop:3},footer:{color:"#b9d3cc",fontSize:11,lineHeight:18,textAlign:"center",marginTop:2},error:{color:"#ffc1b8",fontSize:12,textAlign:"center"},
});
