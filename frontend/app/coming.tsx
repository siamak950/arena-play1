import {useEffect,useState} from "react";
import {ActivityIndicator,ScrollView,View,Text,Pressable} from "react-native";
import {useLocalSearchParams,useRouter} from "expo-router";
import {supabase} from "../src/lib/supabase";
const names:Record<string,string>={cups:"توپ و لیوان",hokm:"حکم",dice:"تاس",backgammon:"تخته‌نرد",ludo:"منچ"};
export default function Coming(){
 const r=useRouter();const params=useLocalSearchParams<{game?:string;title?:string}>();
 const game=String(params.game||"cups");const title=String(params.title||names[game]||"بازی");
 const [description,setDescription]=useState("");const [guideTitle,setGuideTitle]=useState("");const [agreementTitle,setAgreementTitle]=useState("");const [agreementText,setAgreementText]=useState("");const [accepted,setAccepted]=useState(false);const [checked,setChecked]=useState(false);const [loading,setLoading]=useState(true);const [saving,setSaving]=useState(false);const [error,setError]=useState("");
 useEffect(()=>{let alive=true;void (async()=>{try{const {data,error}=await supabase.rpc("game_get_instruction",{p_game_key:game});if(!alive)return;if(error){setError(error.message);return;}setDescription(data?.description||"");setGuideTitle(data?.title||"");setAgreementTitle(data?.agreement_title||"");setAgreementText(data?.agreement_text||"");setAccepted(!!data?.agreement_accepted);}catch(e:any){if(alive)setError(e?.message||"دریافت اطلاعات ناموفق بود.");}finally{if(alive)setLoading(false)}})();return()=>{alive=false};},[game]);
 const accept=async()=>{if(!checked||saving)return;setSaving(true);setError("");try{const {data,error}=await supabase.rpc("game_accept_instruction_agreement",{p_game_key:game});if(error||data!==true)throw error||new Error("تأییدیه ثبت نشد.");setAccepted(true);}catch(e:any){setError(e?.message||"ثبت تأییدیه ناموفق بود.");}finally{setSaving(false)}};
 return <ScrollView contentContainerStyle={{flexGrow:1,backgroundColor:"#101411",justifyContent:"center",padding:24,gap:16}}>
  <Text style={{color:"#e5bd63",fontSize:27,fontWeight:"900",textAlign:"center"}}>{title}</Text>
  <View style={{backgroundColor:"#1b2920",borderColor:"#8d713c",borderWidth:1,borderRadius:18,padding:18,gap:12}}>
   <Text style={{color:"#f0d48e",fontSize:17,fontWeight:"900",textAlign:"right"}}>{guideTitle||"راهنمای بازی"}</Text>
   {loading?<ActivityIndicator color="#e5bd63"/>:<Text selectable style={{color:"#f2f2ed",fontSize:15,lineHeight:27,textAlign:"right"}}>{description||"هنوز توضیحی برای این بازی ثبت نشده است."}</Text>}
  </View>
  {!!agreementText.trim()&&<View style={{backgroundColor:"#1b2920",borderColor:"#c99c52",borderWidth:1,borderRadius:18,padding:18,gap:12}}>
   <Text style={{color:"#f0d48e",fontSize:17,fontWeight:"900",textAlign:"right"}}>{agreementTitle||"قوانین و توافق‌نامه شرکت در بازی"}</Text>
   <Text selectable style={{color:"#f2f2ed",fontSize:14,lineHeight:27,textAlign:"right"}}>{agreementText}</Text>
   {accepted?<Text style={{color:"#80e0a4",fontWeight:"900",textAlign:"right"}}>✓ این توافق‌نامه را قبلاً با همین حساب تأیید کرده‌ای.</Text>:<><Pressable onPress={()=>setChecked(v=>!v)} style={{padding:12,borderRadius:12,backgroundColor:"#263c30",flexDirection:"row-reverse",alignItems:"center",gap:10}}><Text style={{color:"#f4d78e",fontSize:22}}>{checked?"☑":"☐"}</Text><Text style={{color:"#fff",flex:1,textAlign:"right",lineHeight:24}}>قوانین و توافق‌نامه را خواندم و می‌پذیرم.</Text></Pressable><Pressable disabled={!checked||saving||loading} onPress={()=>void accept()} style={{backgroundColor:checked?"#d6b45e":"#555",padding:14,borderRadius:12,alignItems:"center"}}><Text style={{color:"#17150e",fontWeight:"900"}}>{saving?"در حال ثبت...":"تأیید و ثبت برای این حساب"}</Text></Pressable></>}
  </View>}
  {!!error&&<Text style={{color:"#ff9b91",textAlign:"center"}}>{error}</Text>}
  <Text style={{color:"#aaa",fontSize:13,textAlign:"center"}}>این بازی هنوز فعال نشده است.</Text>
  <Pressable onPress={()=>r.replace("/menu")} style={{backgroundColor:"#d6b45e",padding:14,borderRadius:12,alignItems:"center"}}><Text style={{color:"#17150e",fontWeight:"900"}}>بازگشت به منو</Text></Pressable>
 </ScrollView>;
}