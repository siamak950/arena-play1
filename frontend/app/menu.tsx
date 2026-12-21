import {useEffect,useState} from "react";
import {ScrollView,Text,View,Pressable,StyleSheet,Alert} from "react-native";
import {useRouter} from "expo-router";
import {supabase} from "../src/lib/supabase";
const games=[[ "🎯","توپ و لیوان","/cup"],["🌐","اتاق آنلاین توپ و لیوان","/online-cup"],["🂡","بازی حکم","/hokm"],["🎲","تخته نرد","/coming"],["🟡","منچ","/coming"]] as const;
export default function Menu(){
 const r=useRouter();
 const [email,setEmail]=useState("");
 const [username,setUsername]=useState("");
 const [coins,setCoins]=useState<number|null>(null);
 const [role,setRole]=useState("");
 const [isManager,setIsManager]=useState(false);
 const [profileError,setProfileError]=useState("");
 const [status,setStatus]=useState("");
 const [loading,setLoading]=useState(true);
 useEffect(()=>{
  let alive=true;
  const load=async()=>{
   const {data:{session}}=await supabase.auth.getSession();
   if(!alive)return;
   setEmail(session?.user.email??"");
   if(session){
    const [profileResult,managerResult]=await Promise.all([
     supabase.from("game_profiles").select("username,coins,role,status").eq("id",session.user.id).maybeSingle(),
     supabase.rpc("game_is_manager")
    ]);
    if(alive){
     const data=profileResult.data;
     if(profileResult.error){setProfileError(profileResult.error.message);setUsername(session.user.email??"");setCoins(null);}
     else if(data){setProfileError("");setUsername(data.username??"");setCoins(data.coins??0);setRole(data.role??"player");setStatus(data.status??"");}
     setIsManager(managerResult.data===true);
    }
   }else{setUsername("");setCoins(null);setRole("");setStatus("");setIsManager(false);setProfileError("");}
   if(alive)setLoading(false);
  };
  void load();
  const {data:{subscription}}=supabase.auth.onAuthStateChange(()=>{void load();});
  return()=>{alive=false;subscription.unsubscribe();};
 },[]);
 const logout=async()=>{
  const {error}=await supabase.auth.signOut();
  if(error)Alert.alert("خطا",error.message);
  else{setEmail("");setUsername("");setCoins(null);setRole("");setStatus("");}
 };
 const isAdmin=isManager||((role==="owner"||role==="manager")&&status==="active");
 const roleLabel=role==="owner"?"مدیر اصلی":role==="manager"?"مدیر":"بازیکن";
 return <ScrollView contentContainerStyle={s.page}>
  <Text style={s.brand}>ARENA PLAY</Text><Text style={s.sub}>میدان بازی، رقابت و سرگرمی</Text>
  <View style={s.wallet}>
   {loading?<Text style={s.gold}>در حال بررسی حساب...</Text>:email?<>
    <Text style={s.gold}>{username||email}</Text>
    <Text style={s.gold}>نقش حساب: {roleLabel}</Text>
    <Text style={s.gold}>موجودی: {coins??"در انتظار ساخت پروفایل"} سکه</Text>
    <Pressable onPress={logout}><Text style={s.logout}>خروج از حساب</Text></Pressable>
   </>:<Text style={s.gold}>برای مشاهده موجودی وارد حساب شو</Text>}
  </View>
  {!email&&!loading&&<Pressable style={s.auth} onPress={()=>r.push("/auth")}><Text style={s.authText}>ورود / ثبت‌نام</Text></Pressable>}
  {!!profileError&&!isManager&&<Text style={s.gold}>خطا در خواندن نقش حساب: {profileError}</Text>}
  {isAdmin&&<Pressable style={s.admin} onPress={()=>r.push("/admin" as never)}><Text style={s.adminText}>🛡️ پنل مدیریت</Text></Pressable>}
  {email&&<Pressable style={s.social} onPress={()=>r.push("/social" as never)}><Text style={s.socialText}>✦  میدان اجتماعی | چت، دوستان و گروه‌ها</Text></Pressable>}
  {games.map(([i,t,p])=><Pressable key={t} style={s.card} onPress={()=>r.push(p as never)}><Text style={s.icon}>{i}</Text><Text style={s.title}>{t}</Text><Text style={s.gold}>‹</Text></Pressable>)}
 </ScrollView>;
}
const s=StyleSheet.create({
 page:{flexGrow:1,padding:22,paddingTop:65,backgroundColor:"#101411",gap:14},
 brand:{color:"#e5bd63",fontSize:28,fontWeight:"900",textAlign:"center"},
 sub:{color:"#b9c3ba",textAlign:"center",marginBottom:18},
 wallet:{backgroundColor:"#202a22",padding:18,borderRadius:14,gap:8},
 gold:{color:"#e5bd63",textAlign:"center"},
 auth:{padding:12,borderRadius:12,borderWidth:1,borderColor:"#d4aa52"},
 authText:{color:"#f2d58f",textAlign:"center",fontWeight:"800"},
 admin:{padding:16,borderRadius:13,backgroundColor:"#245b91",borderWidth:1,borderColor:"#6aa9df"},
 adminText:{color:"#fff",textAlign:"center",fontWeight:"900",fontSize:17},
 social:{padding:17,borderRadius:16,backgroundColor:"#263654",borderWidth:1,borderColor:"#9b7c48",shadowColor:"#d2a65c",shadowOpacity:0.22,shadowRadius:12,elevation:5},
 socialText:{color:"#f5d894",textAlign:"center",fontWeight:"900",fontSize:16},
 logout:{color:"#ffad9e",textAlign:"center",padding:5},
 card:{backgroundColor:"#1b241e",borderWidth:1,borderColor:"#344538",padding:20,borderRadius:16,flexDirection:"row",alignItems:"center",gap:14},
 icon:{fontSize:25},title:{color:"#f5f5f0",fontSize:18,fontWeight:"700",flex:1}
});
