import React,{useEffect,useRef,useState} from "react";
import {Platform,Pressable,StyleSheet,Text,View} from "react-native";
import {useRouter} from "expo-router";
import {WebView} from "react-native-webview";
import {supabase} from "../src/lib/supabase";
const GAME_URL="https://siamak950.github.io/arena-play1/cannon.html";
const BrowserFrame:any="iframe";
const BRIDGE=`
(function(){
 if(window.__cannonBridgeStarted)return;window.__cannonBridgeStarted=true;
 const say=m=>{const e=document.getElementById("tip");if(e)e.textContent=m;};
 const button=document.getElementById("go"),canvas=document.getElementById("c");
 if(button)button.disabled=true;if(canvas)canvas.style.pointerEvents="none";
 const keyBlock=e=>{if(!window.__cannonWalletReady){e.stopImmediatePropagation();e.preventDefault();}};
 window.addEventListener("keydown",keyBlock,true);
 const load=()=>new Promise((resolve,reject)=>{
  if(window.supabase?.createClient)return resolve();
  const s=document.createElement("script");s.src="https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2";
  s.onload=resolve;s.onerror=()=>reject(Error("supabase_sdk_load_failed"));document.head.appendChild(s);
 });
 load().then(async()=>{
  const sb=window.supabase.createClient("https://picnglvztaremrbbcxii.supabase.co","sb_publishable_xTLgwpJZOryRqmVCSslyvA_Tu2xdNrb");
  const {data:{session}}=await sb.auth.getSession();
  if(!session){say("برای اتصال کیف پول، ابتدا وارد حساب Arena Play شو.");const b=document.getElementById("go");if(b)b.disabled=true;return;}
  const {data:profile,error}=await sb.from("game_profiles").select("coins,status").eq("id",session.user.id).single();
  if(error||!profile||profile.status!=="active"){say("دریافت کیف پول ناموفق بود؛ دوباره وارد حساب شو.");return;}
  window.__cannonBalance=Number(profile.coins||0);
  window.__cannonWalletReady=true;if(button)button.disabled=false;if(canvas)canvas.style.pointerEvents="auto";
  window.removeEventListener("keydown",keyBlock,true);
  eval("wallet=window.__cannonBalance");
  let observed=window.__cannonBalance,pending=0,busy=false;
  const originalReset=reset;
  reset=function(){originalReset();eval("wallet=window.__cannonBalance");};
  async function flush(){
   if(busy||!pending)return;busy=true;const amount=pending;pending=0;
   const {data,error}=await sb.rpc("game_cannon_adjust",{p_delta:amount});
   if(error){pending+=amount;say("خطا در همگام‌سازی کیف پول؛ اتصال را بررسی کن.");}
   else{window.__cannonBalance=Number(data.balance)+pending;}
   busy=false;
  }
  setInterval(()=>{
   try{const current=Number(eval("wallet"));const delta=current-observed;
    if(delta){observed=current;window.__cannonBalance+=delta;pending+=delta;}
    flush();
   }catch(e){}
  },180);
  say("کیف پول متصل شد: "+window.__cannonBalance.toLocaleString("fa-IR")+" سکه");
 }).catch(()=>say("اتصال به سرویس کیف پول برقرار نشد."));
})();true;
`;
export default function CannonGame(){
 const router=useRouter();const frame=useRef<any>(null);
 const [sessionScript,setSessionScript]=useState<string|undefined>();
 useEffect(()=>{if(Platform.OS==="web")return;let live=true;(async()=>{
  const {data}=await supabase.auth.getSession();if(!live)return;
  const safe=JSON.stringify(JSON.stringify(data.session));
  setSessionScript("try{localStorage.setItem('sb-picnglvztaremrbbcxii-auth-token',"+safe+");}catch(e){} true;");
 })();return()=>{live=false;};},[]);
 const onFrameLoad=()=>{try{frame.current?.contentWindow?.eval(BRIDGE);}catch(e){}};
 return <View style={s.page}>
  <View style={s.header}><Pressable onPress={()=>router.back()} style={s.back}><Text style={s.backText}>‹ بازگشت</Text></Pressable><Text style={s.title}>شوت توپخانه‌ای</Text><View style={s.spacer}/></View>
  {Platform.OS==="web"
   ? <BrowserFrame ref={frame} title="شوت توپخانه‌ای" src={GAME_URL} onLoad={onFrameLoad} style={s.frame}/>
   : <WebView source={{uri:GAME_URL}} style={s.frame} javaScriptEnabled domStorageEnabled originWhitelist={["https://*"]} setSupportMultipleWindows={false} injectedJavaScriptBeforeContentLoaded={sessionScript} injectedJavaScript={BRIDGE} key={sessionScript?"authenticated":"waiting"}/>
  }
 </View>;
}
const s=StyleSheet.create({page:{flex:1,backgroundColor:"#8fd3ff"},header:{height:52,backgroundColor:"#152b35",flexDirection:"row",alignItems:"center",paddingHorizontal:12,gap:12},back:{paddingVertical:8,paddingHorizontal:12,backgroundColor:"#2f6874",borderRadius:9},backText:{color:"#fff",fontWeight:"700"},title:{color:"#f2b32c",fontSize:16,fontWeight:"900"},spacer:{flex:1},frame:{flex:1,width:"100%",borderWidth:0,backgroundColor:"#8fd3ff"}});
