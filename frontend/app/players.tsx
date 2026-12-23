import {useCallback,useEffect,useState} from "react";
import {ActivityIndicator,Alert,Pressable,ScrollView,StyleSheet,Text,TextInput,View} from "react-native";
import {useRouter} from "expo-router";
import {supabase} from "../src/lib/supabase";
type Player={id:string;username:string;role:string};
export default function Players(){
 const router=useRouter();const [players,setPlayers]=useState<Player[]>([]);const [selected,setSelected]=useState<Player|null>(null);
 const [amount,setAmount]=useState("");const [note,setNote]=useState("");const [busy,setBusy]=useState(false);const [loading,setLoading]=useState(true);const [me,setMe]=useState("");
 const load=useCallback(async()=>{setLoading(true);const {data:{session}}=await supabase.auth.getSession();if(!session){router.replace("/auth" as never);return;}
 setMe(session.user.id);const {data,error}=await supabase.rpc("game_private_players");if(error){Alert.alert("خطا در دریافت پلیرها",error.message);setLoading(false);return;}
 const list=(Array.isArray(data)?data:[]) as Player[];setPlayers(list);setSelected(old=>old?list.find(p=>p.id===old.id)||null:null);setLoading(false);
 },[router]);
 useEffect(()=>{void load();},[load]);
 const send=async()=>{if(!selected){Alert.alert("انتخاب پلیر","اول یک مدیر یا بازیکن را انتخاب کن.");return;}
 const n=Number(amount);if(!Number.isSafeInteger(n)||n<1||n>100000){Alert.alert("مقدار نامعتبر","تعداد سکه باید عدد صحیح بین ۱ تا ۱۰۰٬۰۰۰ باشد.");return;}
 setBusy(true);try{
  if(selected.role==="manager"||selected.role==="owner"){
   const {data,error}=await supabase.rpc("game_submit_manager_gift",{p_manager:selected.id,p_amount:n,p_note:note});if(error)throw error;
   Alert.alert("درخواست هدیه ثبت شد","سکه‌ها از کیف پولت رزرو شدند. بعد از تأیید مدیر به کیف پول او واریز می‌شوند؛ اگر رد شود، سکه‌ها برمی‌گردند. کد: "+String(data).slice(0,8));
  }else{
   const {error}=await supabase.rpc("game_social_gift",{p_to_username:selected.username,p_amount:n});if(error)throw error;
   Alert.alert("هدیه ارسال شد",n.toLocaleString("fa-IR")+" سکه به @"+selected.username+" منتقل شد.");
  }
  setAmount("");setNote("");await load();
 }catch(e:any){const msg=e?.message||"خطای نامشخص";Alert.alert("ارسال هدیه ناموفق بود",msg.includes("insufficient_coins")?"موجودی کیف پولت کافی نیست.":msg.includes("pending_gift_exists")?"یک درخواست هدیه به مدیر هنوز در انتظار بررسی است.":msg);}
 finally{setBusy(false);}
 };
 return <ScrollView contentContainerStyle={s.page}>
  <View style={s.header}><Pressable onPress={()=>router.back()}><Text style={s.back}>‹ بازگشت</Text></Pressable><Text style={s.title}>پلیرها</Text><Pressable onPress={()=>void load()}><Text style={s.back}>↻ تازه‌سازی</Text></Pressable></View>
  <View style={s.intro}><Text style={s.hero}>🎁 هدیه سکه</Text><Text style={s.hint}>یک مدیر یا بازیکن را انتخاب کن و مقدار سکه را مشخص کن.</Text></View>
  <View style={s.card}><Text style={s.section}>انتخاب دریافت‌کننده</Text>{loading?<ActivityIndicator color="#e5bd63"/>:players.length===0?<Text style={s.hint}>فعلاً پلیر فعالی برای نمایش وجود ندارد.</Text>:players.map(p=><Pressable key={p.id} onPress={()=>setSelected(p)} style={[s.person,selected?.id===p.id&&s.personOn]}><View style={{flex:1}}><Text style={s.username}>@{p.username}</Text><Text style={s.role}>{p.role==="owner"?"مدیر اصلی":p.role==="manager"?"مدیر":"بازیکن"}</Text></View><Text style={s.radio}>{selected?.id===p.id?"◉":"○"}</Text></Pressable>)}</View>
  <View style={s.card}><Text style={s.section}>مقدار هدیه</Text><TextInput value={amount} onChangeText={setAmount} keyboardType="number-pad" placeholder="تعداد سکه" placeholderTextColor="#91a49a" style={s.input}/>
   {selected&&(selected.role==="manager"||selected.role==="owner")&&<><TextInput value={note} onChangeText={setNote} maxLength={160} placeholder="پیام همراه هدیه (اختیاری)" placeholderTextColor="#91a49a" style={s.input}/><Text style={s.notice}>هدیه به مدیر پس از تأیید او واریز می‌شود. تا آن زمان سکه‌ها رزرو هستند و در صورت رد، به کیف پولت برمی‌گردند.</Text></>}
   {selected&&selected.role==="player"&&<Text style={s.notice}>هدیه به بازیکن پس از تأیید سرور، مستقیم از کیف پول مشترک تو به کیف پول او منتقل می‌شود.</Text>}
   <Pressable disabled={busy||!selected} onPress={()=>void send()} style={[s.button,(busy||!selected)&&{opacity:.5}]}><Text style={s.buttonText}>{busy?"در حال ثبت...":selected?.role==="manager"||selected?.role==="owner"?"ثبت درخواست هدیه برای تأیید مدیر":"ارسال هدیه سکه"}</Text></Pressable>
  </View>
 </ScrollView>;
}
const s=StyleSheet.create({page:{flexGrow:1,backgroundColor:"#071923",padding:18,paddingTop:52,gap:16},header:{flexDirection:"row",alignItems:"center",justifyContent:"space-between"},back:{color:"#e5bd63",fontSize:15,fontWeight:"800"},title:{color:"#f5f2e8",fontSize:21,fontWeight:"900"},intro:{padding:18,borderRadius:18,backgroundColor:"#17424a",borderWidth:1,borderColor:"#b18b43",gap:7},hero:{color:"#f2d58f",fontSize:21,fontWeight:"900",textAlign:"center"},hint:{color:"#b9c7bc",fontSize:12,textAlign:"center",lineHeight:22},card:{backgroundColor:"#102b36",borderRadius:18,borderWidth:1,borderColor:"#405d55",padding:16,gap:12},section:{color:"#f2d58f",fontSize:16,fontWeight:"900",textAlign:"right"},person:{padding:13,borderRadius:12,backgroundColor:"#ffffff0c",borderWidth:1,borderColor:"#405d55",flexDirection:"row",alignItems:"center"},personOn:{borderColor:"#e5bd63",backgroundColor:"#b18b4325"},username:{color:"#f5f2e8",fontSize:15,fontWeight:"800",textAlign:"right"},role:{color:"#aabbb0",fontSize:11,textAlign:"right",marginTop:4},radio:{color:"#e5bd63",fontSize:22},input:{backgroundColor:"#071923",borderWidth:1,borderColor:"#8c713d",borderRadius:12,padding:13,color:"#fff",textAlign:"right"},notice:{color:"#d5c18d",fontSize:12,lineHeight:22,textAlign:"right"},button:{backgroundColor:"#1b745c",padding:15,borderRadius:13,borderWidth:1,borderColor:"#d0a653"},buttonText:{color:"#fff1c8",fontSize:15,fontWeight:"900",textAlign:"center"}});
