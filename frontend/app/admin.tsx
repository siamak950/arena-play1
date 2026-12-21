import {useEffect,useState} from "react";
import {Pressable,ScrollView,StyleSheet,Text,View} from "react-native";
import {useRouter} from "expo-router";
import {supabase} from "../src/lib/supabase";
export default function AdminScreen(){
 const r=useRouter();
 const [loading,setLoading]=useState(true);
 const [allowed,setAllowed]=useState(false);
 const [role,setRole]=useState("");
 const [name,setName]=useState("");
 const [activeCount,setActiveCount]=useState<number|null>(null);
 const [pendingCount,setPendingCount]=useState<number|null>(null);
 const [error,setError]=useState("");
 useEffect(()=>{
  let alive=true;
  const load=async()=>{
   const {data:{session}}=await supabase.auth.getSession();
   if(!session){if(alive){setLoading(false);r.replace("/auth");}return;}
   const {data:managerAllowed,error:managerError}=await supabase.rpc("game_is_manager");
   if(!alive)return;
   if(managerError||managerAllowed!==true){setError(managerError?.message||"مجوز مدیریت برای این حساب فعال نیست.");setAllowed(false);setLoading(false);return;}
   setAllowed(true);
   const {data}=await supabase.from("game_profiles").select("username,role,status").eq("id",session.user.id).maybeSingle();
   if(data){setRole(data.role||"manager");setName(data.username||"");}
   else{setRole("manager");setName(session.user.email||"حساب مدیر");}
   const [active,pending]=await Promise.all([
    supabase.from("game_profiles").select("id",{count:"exact",head:true}).eq("status","active"),
    supabase.from("game_profiles").select("id",{count:"exact",head:true}).eq("status","pending")
   ]);
   if(alive){setActiveCount(active.count??null);setPendingCount(pending.count??null);setLoading(false);}
  };
  void load();
  return()=>{alive=false;};
 },[r]);
 const back=()=>r.replace("/menu");
 return <ScrollView contentContainerStyle={s.page}>
  <Text style={s.brand}>ARENA PLAY</Text>
  <Text style={s.heading}>پنل مدیریت</Text>
  {loading?<Text style={s.text}>در حال بررسی مجوز مدیریت...</Text>:!allowed?
   <View style={s.card}><Text style={s.denied}>دسترسی مدیریت برای این حساب فعال نیست.</Text>{!!error&&<Text style={s.text}>{error}</Text>}<Pressable style={s.button} onPress={back}><Text style={s.buttonText}>بازگشت به بازی</Text></Pressable></View>:
   <>
    <View style={s.card}>
     <Text style={s.gold}>{role==="owner"?"مدیر اصلی":"مدیر"}</Text>
     <Text style={s.text}>حساب: {name}</Text>
     <Text style={s.text}>وضعیت دسترسی: فعال و تأییدشده</Text>
    </View>
    <View style={s.grid}>
     <View style={s.stat}><Text style={s.number}>{activeCount??"—"}</Text><Text style={s.text}>حساب‌های فعال</Text></View>
     <View style={s.stat}><Text style={s.number}>{pendingCount??"—"}</Text><Text style={s.text}>در انتظار تأیید</Text></View>
    </View>
    <View style={s.card}><Text style={s.gold}>دسترسی امن</Text><Text style={s.text}>نقش مدیریت مستقیماً از جدول game_profiles خوانده می‌شود و هر بار ورود به این صفحه دوباره بررسی می‌شود.</Text></View>
    <Pressable style={s.button} onPress={back}><Text style={s.buttonText}>بازگشت به صفحه بازی</Text></Pressable>
   </>
  }
 </ScrollView>;
}
const s=StyleSheet.create({
 page:{flexGrow:1,backgroundColor:"#101411",padding:22,paddingTop:65,gap:16},
 brand:{color:"#e5bd63",fontSize:27,fontWeight:"900",textAlign:"center"},
 heading:{color:"#fff",fontSize:23,fontWeight:"900",textAlign:"center",marginBottom:8},
 card:{backgroundColor:"#202a22",borderColor:"#3c6049",borderWidth:1,borderRadius:16,padding:20,gap:10},
 gold:{color:"#e5bd63",fontSize:18,fontWeight:"900",textAlign:"center"},
 text:{color:"#d5ded6",fontSize:15,textAlign:"center",lineHeight:24},
 denied:{color:"#ffb2a8",fontWeight:"800",textAlign:"center",fontSize:17},
 grid:{flexDirection:"row",gap:12},
 stat:{flex:1,backgroundColor:"#1b3024",borderRadius:15,padding:18,alignItems:"center",gap:7},
 number:{color:"#e5bd63",fontSize:30,fontWeight:"900"},
 button:{backgroundColor:"#d4aa52",padding:15,borderRadius:12,marginTop:8},
 buttonText:{color:"#17150e",fontWeight:"900",textAlign:"center",fontSize:16}
});
