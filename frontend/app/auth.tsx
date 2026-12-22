import {useEffect,useState} from "react";
import {Pressable,StyleSheet,Text,TextInput,View,ActivityIndicator} from "react-native";
import {useLocalSearchParams,useRouter} from "expo-router";
import {supabase} from "../src/lib/supabase";

declare global {
  interface Window {
    Telegram?: {
      WebApp?: {
        initData: string;
        initDataUnsafe?: { user?: { username?: string; first_name?: string } };
        ready: () => void;
        expand: () => void;
      };
    };
  }
}

const SUPABASE_URL = process.env.EXPO_PUBLIC_SUPABASE_URL ?? "https://picnglvztaremrbbcxii.supabase.co";
const SUPABASE_KEY = process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY ?? "sb_publishable_xTLgwpJZOryRqmVCSslyvA_Tu2xdNrb";

export default function AuthScreen(){
 const router=useRouter();
 const params=useLocalSearchParams<{next?:string}>();
 const destination=params.next==="admin"?"/admin":"/menu";
 const [mode,setMode]=useState<"register"|"login">(params.next==="admin"?"login":"register");
 const [initData,setInitData]=useState("");
 const [telegramName,setTelegramName]=useState("");
 const [loginUsername,setLoginUsername]=useState("");
 const [password,setPassword]=useState("");
 const [busy,setBusy]=useState(false);
 const [error,setError]=useState("");
 const [ready,setReady]=useState(false);
 const [standalone,setStandalone]=useState(false);
 const goToAccount=async(userId?:string)=>{
  if(params.next==="admin"){router.replace("/admin" as never);return;}
  const {data:{user}}=await supabase.auth.getUser();
  const id=userId||user?.id;
  if(id){
   const {data:profile}=await supabase.from("game_profiles").select("role,status").eq("id",id).maybeSingle();
   if(profile?.status==="active"&&(profile.role==="owner"||profile.role==="manager")){router.replace("/admin" as never);return;}
  }
  router.replace("/menu" as never);
 };

 useEffect(()=>{
  let alive=true;
  let timer:number|undefined;
  let timeout:number|undefined;
  let sessionCheckStarted=false;
  const load=()=>{
   if(!alive)return false;
   const web=window.Telegram?.WebApp;
   try{web?.ready();web?.expand();}catch{}
   // Telegram sends signed launch data in the URL fragment. Capture it too,
   // so Expo Router or a late SDK load cannot hide the original launch payload.
   const fragment=window.location.hash.startsWith("#")?window.location.hash.slice(1):window.location.hash;
   const fragmentData=new URLSearchParams(fragment).get("tgWebAppData")||"";
   const data=(typeof web?.initData==="string"&&web.initData.length>0)?web.initData:fragmentData;
   if(typeof data==="string"&&data.length>0){
    setStandalone(false);
    setInitData(data);
    setTelegramName(web?.initDataUnsafe?.user?.first_name||"");
    setReady(true);
    setError("");
    if(!sessionCheckStarted){
     sessionCheckStarted=true;
     void (async()=>{
      const {data:{session}}=await supabase.auth.getSession();
      if(!alive||!session)return;
      try{
       const check=await fetch(SUPABASE_URL.replace(/\/$/,"")+"/functions/v1/telegram-auth",{
        method:"POST",
        headers:{"Content-Type":"application/json","apikey":SUPABASE_KEY,"Authorization":"Bearer "+session.access_token},
        body:JSON.stringify({action:"validate_session",initData:data})
       });
       const checked=await check.json();
       if(!alive)return;
       if(check.ok&&checked.valid&&checked.profile?.id===session.user.id){
        void goToAccount(session.user.id);
       }else{
        await supabase.auth.signOut();
        if(alive)setError("نشست قبلی متعلق به حساب تلگرام فعلی نبود و برای جلوگیری از ورود اشتباه بسته شد. حالا با حساب درست وارد شو.");
       }
      }catch{
       if(alive)setError("بررسی نشست قبلی انجام نشد. برای امنیت، دوباره وارد حساب شو.");
       await supabase.auth.signOut();
      }
     })();
    }
    if(timer)window.clearInterval(timer);
    if(timeout)window.clearTimeout(timeout);
    return true;
   }
   return false;
  };
  // Standalone website must never wait for Telegram. Show username/password
  // immediately; if opened inside Telegram, signed initData switches to Telegram auth.
  setStandalone(true);
  setReady(true);
  if(!load()){
   const scriptId="telegram-web-app-sdk";
   if(!document.getElementById(scriptId)){
    const script=document.createElement("script");
    script.id=scriptId;
    script.src="https://telegram.org/js/telegram-web-app.js";
    script.async=true;
    script.onerror=()=>{if(alive)setError("بارگذاری ابزار تلگرام ناموفق بود. ربات را به‌روزرسانی و دوباره باز کن.");};
    document.head.appendChild(script);
   }
   timer=window.setInterval(()=>{load();},150);
   timeout=window.setTimeout(()=>{
    if(alive&&!load()&&timer)window.clearInterval(timer);
   },10000);
  }
  return()=>{alive=false;if(timer)window.clearInterval(timer);if(timeout)window.clearTimeout(timeout);};
 },[router,destination]);

 const submit=async()=>{
  setError("");
  if(!initData&&!standalone){setError("اطلاعات ورود آماده نیست. دوباره تلاش کن.");return;}
  if(standalone&&!/^[a-z][a-z0-9_]{4,31}$/i.test(loginUsername.trim().replace(/^@/,""))){setError("نام کاربری باید ۵ تا ۳۲ کاراکتر انگلیسی باشد.");return;}
  if(password.length<8){setError("رمز عبور باید حداقل ۸ کاراکتر باشد.");return;}
  
  setBusy(true);
  try{
   const endpoint=standalone?"username-auth":"telegram-auth";
   const payload=standalone
    ?{action:mode,username:loginUsername.trim().replace(/^@/,"").toLowerCase(),password}
    :{action:mode,initData,password,loginUsername:loginUsername.trim().toLowerCase()};
   const response=await fetch(SUPABASE_URL.replace(/\/$/,"")+"/functions/v1/"+endpoint,{
    method:"POST",
    headers:{"Content-Type":"application/json","apikey":SUPABASE_KEY},
    body:JSON.stringify(payload)
   });
   const result=await response.json();
   if(!response.ok)throw new Error(result.error||"ورود انجام نشد.");
   if(!result.session?.access_token||!result.session?.refresh_token)throw new Error("پاسخ ورود از سرور ناقص است.");
   const {error:sessionError}=await supabase.auth.setSession({
    access_token:result.session.access_token,
    refresh_token:result.session.refresh_token
   });
   if(sessionError)throw sessionError;
   if(result.profile?.status==="pending"){
    setError("حساب ساخته شد، اما هنوز در انتظار تأیید مدیر است. بعد از تأیید می‌توانی بازی کنی.");
   }
   void goToAccount(result.user?.id);
  }catch(e:any){
   const messages:Record<string,string>={
    account_not_registered:"حسابی با این تلگرام پیدا نشد. گزینه ثبت‌نام را انتخاب کن.",
    telegram_username_required:"برای ساخت حساب، باید در تلگرام یک نام کاربری تنظیم کرده باشی.",
    telegram_signature_invalid:"اعتبار امضای تلگرام تأیید نشد. بازی را دوباره از ربات باز کن.",
    telegram_auth_data_expired:"اطلاعات ورود تلگرام منقضی شده است. بازی را دوباره از ربات باز کن.",
    invalid_password:"رمز عبور درست نیست.",
    invalid_login_identifier:"نام کاربری حساب درست نیست.",
    server_secrets_not_configured:"تنظیمات امن سرور کامل نیست؛ مدیر باید تنظیمات ورود تلگرام را بررسی کند."
   };
   setError(messages[e?.message]||e?.message||"خطا در ورود به حساب.");
  }finally{setBusy(false);}
 };

 return <View style={s.page}>
  <Text style={s.brand}>ARENA PLAY</Text>
  <Text style={s.title}>ورود امن با تلگرام</Text>
  <Text style={s.note}>{standalone?"نسخه وب مستقل • ورود با نام کاربری و رمز عبور":ready?("سلام "+(telegramName||"بازیکن")+"!"):"در حال دریافت اطلاعات تلگرام..."}</Text>
  {!ready&&!error&&<ActivityIndicator color="#e5bd63" />}
  {!ready&&!!error&&<Pressable onPress={()=>window.location.reload()} style={s.retry}><Text style={s.tabText}>تلاش دوباره</Text></Pressable>}
  <View style={s.tabs}>
   <Pressable onPress={()=>{setMode("register");setError("");}} style={[s.tab,mode==="register"&&s.active]}><Text style={s.tabText}>ثبت‌نام</Text></Pressable>
   <Pressable onPress={()=>{setMode("login");setError("");}} style={[s.tab,mode==="login"&&s.active]}><Text style={s.tabText}>ورود</Text></Pressable>
  </View>
  {(mode==="login"||standalone)&&<TextInput value={loginUsername} onChangeText={setLoginUsername} autoCapitalize="none" placeholder={standalone?"نام کاربری":"نام کاربری حساب (اختیاری)"} placeholderTextColor="#849187" style={s.input}/>}
  <TextInput value={password} onChangeText={setPassword} secureTextEntry placeholder="رمز عبور (حداقل ۸ کاراکتر)" placeholderTextColor="#849187" style={s.input}/>
  <Pressable disabled={busy||!ready} onPress={submit} style={[s.button,(busy||!ready)&&s.disabled]}>
   <Text style={s.buttonText}>{busy?"در حال بررسی...":mode==="register"?"ساخت حساب و ورود":"ورود به بازی"}</Text>
  </Pressable>
  {!!error&&<Text style={s.error}>{error}</Text>}
  <Text style={s.footer}>{standalone?"در نسخه وب، ورود با نام کاربری و رمز عبور انجام می‌شود. حساب‌های تلگرامی با همان نام کاربری قابل ورود هستند.":"شناسه تلگرام فقط پس از اعتبارسنجی امضای رسمی تلگرام پذیرفته می‌شود."}</Text>
 </View>;
}
const s=StyleSheet.create({
 page:{flex:1,backgroundColor:"#101411",justifyContent:"center",padding:24,gap:16},
 brand:{color:"#e5bd63",fontSize:30,fontWeight:"900",textAlign:"center"},
 title:{color:"#f5f5f0",fontSize:20,textAlign:"center"},
 note:{color:"#b9c3ba",textAlign:"center"},
 retry:{backgroundColor:"#755a2a",padding:12,borderRadius:12,alignItems:"center"},
 tabs:{flexDirection:"row",gap:10},
 tab:{flex:1,padding:13,borderRadius:12,backgroundColor:"#202a22",alignItems:"center"},
 active:{backgroundColor:"#755a2a"},
 tabText:{color:"#fff",fontWeight:"800"},
 input:{backgroundColor:"#202a22",borderColor:"#3b5140",borderWidth:1,borderRadius:12,padding:15,color:"#fff",textAlign:"left"},
 button:{backgroundColor:"#d4aa52",padding:16,borderRadius:12,marginTop:8},
 disabled:{opacity:.5},
 buttonText:{color:"#17150e",fontWeight:"900",textAlign:"center",fontSize:17},
 error:{color:"#ffb2a8",textAlign:"center",lineHeight:22},
 footer:{color:"#879188",textAlign:"center",fontSize:12,lineHeight:19}
});
