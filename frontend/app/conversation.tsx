import {useCallback,useEffect,useRef,useState} from "react";
import {ActivityIndicator,Alert,KeyboardAvoidingView,Platform,Pressable,ScrollView,StatusBar,StyleSheet,Text,TextInput,View} from "react-native";
import {useLocalSearchParams,useRouter} from "expo-router";
import {supabase} from "../src/lib/supabase";
export default function Conversation(){
 const router=useRouter();const params=useLocalSearchParams<{user?:string}>();
 const username=String(params.user||"");
 const [me,setMe]=useState("");const [messages,setMessages]=useState<any[]>([]);
 const [draft,setDraft]=useState("");const [busy,setBusy]=useState(false);const [loading,setLoading]=useState(true);
 const [channelName,setChannelName]=useState("player");const [coinAmount,setCoinAmount]=useState("100"),[coinNote,setCoinNote]=useState(""),[coinBusy,setCoinBusy]=useState(false),[coinStatus,setCoinStatus]=useState("");const scroll=useRef<ScrollView>(null);
 const rpc=async(name:string,args:any={})=>{const {data,error}=await supabase.rpc(name,args);if(error)throw error;return data;};
 const refresh=useCallback(async()=>{
  if(!username)return;
  try{
   const {data:{session}}=await supabase.auth.getSession();
   if(!session){router.replace("/auth" as never);return;}
   const {data:p}=await supabase.from("game_profiles").select("username,role").eq("id",session.user.id).maybeSingle();
   if(p)setMe(p.username||"");
   const players=await rpc("game_private_players");
   const target=Array.isArray(players)?players.find((v:any)=>v.username===username):null;
   const ch=p?.role==="owner"||p?.role==="manager"||target?.role==="owner"||target?.role==="manager"?"admin":"player";
   setChannelName(ch);
   const x=await rpc("game_private_snapshot",{p_other_username:username,p_channel:ch});
   setMessages(x?.messages||[]);
  }catch(e:any){console.warn(e);if(loading)Alert.alert("گفتگو باز نشد",e.message||"دسترسی به گفتگو ممکن نیست");}
  finally{setLoading(false);}
 },[username]);
 useEffect(()=>{void refresh();const t=setInterval(()=>void refresh(),5000);return()=>clearInterval(t);},[refresh]);
 const requestCoins=async()=>{const amount=Number(coinAmount);if(!Number.isSafeInteger(amount)||amount<1||amount>100000){setCoinStatus("تعداد سکه باید بین ۱ تا ۱۰۰٬۰۰۰ باشد.");return;}setCoinBusy(true);setCoinStatus("");try{await rpc("game_submit_manager_coin_request",{p_amount:amount,p_note:coinNote.trim()});setCoinStatus("درخواست برای مدیر ارسال شد و منتظر بررسی است.");setCoinAmount("100");setCoinNote("");}catch(e:any){setCoinStatus(e.message==="pending_request_exists"?"یک درخواست سکه در انتظار بررسی داری.":e.message||"ارسال درخواست ناموفق بود.");}finally{setCoinBusy(false);}};
 const send=async()=>{
  const body=draft.trim();if(!body||busy||!username)return;setBusy(true);
  try{await rpc("game_private_send",{p_to_username:username,p_body:body,p_channel:channelName,p_attachment_url:null,p_attachment_type:null});setDraft("");await refresh();}
  catch(e:any){Alert.alert("ارسال پیام ناموفق بود",e.message||"خطا");}
  finally{setBusy(false);}
 };
 return <KeyboardAvoidingView style={s.root} behavior={Platform.OS==="ios"?"padding":undefined}>
  <StatusBar barStyle="light-content" backgroundColor="#17231b"/>
  <View style={s.header}><Pressable onPress={()=>router.back()} style={s.back}><Text style={s.backTxt}>‹</Text></Pressable><View style={s.avatar}><Text style={s.avatarTxt}>👑</Text></View><View style={s.headText}><Text numberOfLines={1} style={s.title}>ارتباط با @{username}</Text><Text style={s.presence}>پیام خصوصی به مدیر</Text></View></View>
  <View style={s.notice}><Text style={s.noticeText}>🔒 ارتباط خصوصی با مدیریت Arena Play</Text></View>
  <View style={s.coinRequest}><Text style={s.coinTitle}>🪙 درخواست سکه از مدیر</Text><View style={s.coinRow}><TextInput value={coinAmount} onChangeText={setCoinAmount} keyboardType="number-pad" placeholder="تعداد سکه" placeholderTextColor="#8b9aa7" style={s.coinInput}/><Pressable onPress={()=>void requestCoins()} disabled={coinBusy} style={[s.coinButton,coinBusy&&{opacity:.5}]}><Text style={s.coinButtonText}>{coinBusy?"در حال ارسال...":"ارسال درخواست"}</Text></Pressable></View><TextInput value={coinNote} onChangeText={setCoinNote} maxLength={120} placeholder="توضیح برای مدیر (اختیاری)" placeholderTextColor="#8b9aa7" style={s.coinNote}/>{!!coinStatus&&<Text style={s.coinStatus}>{coinStatus}</Text>}</View>
  {loading?<View style={s.loading}><ActivityIndicator color="#66cdaa"/><Text style={s.sub}>در حال دریافت پیام‌ها...</Text></View>:
   <ScrollView ref={scroll} style={s.messages} contentContainerStyle={s.messageContent} onContentSizeChange={()=>scroll.current?.scrollToEnd({animated:true})}>
    {messages.length===0&&<View style={s.empty}><Text style={s.emptyEmoji}>✉️</Text><Text style={s.emptyTitle}>هنوز پیامی ارسال نشده</Text><Text style={s.sub}>پیامت رو برای مدیر بنویس.</Text></View>}
    {messages.map((m,i)=>{const mine=!!(m.mine||m.username===me||m.sender===me);return <View key={String(m.id||i)} style={[s.row,mine?s.rowMine:s.rowOther]}><View style={[s.bubble,mine?s.mine:s.other]}><Text style={s.body}>{m.body||m.message||""}</Text><View style={s.meta}><Text style={s.time}>{m.created_at?new Date(m.created_at).toLocaleTimeString("fa-IR",{hour:"2-digit",minute:"2-digit"}):""}</Text>{mine&&<Text style={[s.ticks,m.read_at?s.ticksRead:null]}>{m.read_at?"✓✓":"✓"}</Text>}</View></View></View>;})}
   </ScrollView>}
  <View style={s.composer}><TextInput value={draft} onChangeText={setDraft} placeholder="پیام به مدیر..." placeholderTextColor="#8b9aa7" multiline maxLength={500} style={s.input}/><Pressable onPress={send} disabled={busy||!draft.trim()} style={[s.send,(busy||!draft.trim())&&s.sendOff]}><Text style={s.sendTxt}>➤</Text></Pressable></View>
 </KeyboardAvoidingView>;
}
const s=StyleSheet.create({
 root:{flex:1,backgroundColor:"#101811"},header:{height:66,backgroundColor:"#17231b",flexDirection:"row",alignItems:"center",paddingHorizontal:9,gap:9,borderBottomWidth:1,borderBottomColor:"#263a29",elevation:3},back:{width:34,height:44,alignItems:"center",justifyContent:"center"},backTxt:{color:"#d5e4ed",fontSize:34,lineHeight:38},avatar:{width:42,height:42,borderRadius:24,backgroundColor:"#527b91",alignItems:"center",justifyContent:"center"},avatarTxt:{color:"#fff",fontWeight:"900",fontSize:17},headText:{flex:1},title:{color:"#f5f7f8",fontSize:16,fontWeight:"800"},presence:{color:"#9eb1bf",fontSize:11,marginTop:3},notice:{alignSelf:"center",backgroundColor:"#203326",paddingHorizontal:13,paddingVertical:7,borderRadius:14,marginTop:9},noticeText:{color:"#c4d2dc",fontSize:10},coinRequest:{margin:10,marginBottom:2,padding:10,borderRadius:12,backgroundColor:"#17231b",borderWidth:1,borderColor:"#315064",gap:7},coinTitle:{color:"#e5c779",fontSize:12,fontWeight:"800",textAlign:"right"},coinRow:{flexDirection:"row",alignItems:"center",gap:7},coinInput:{flex:1,minHeight:38,backgroundColor:"#263a29",borderRadius:9,color:"#fff",paddingHorizontal:10,textAlign:"right"},coinButton:{backgroundColor:"#b88c42",paddingHorizontal:12,paddingVertical:10,borderRadius:9},coinButtonText:{color:"#1a1b12",fontWeight:"900",fontSize:11},coinNote:{minHeight:36,backgroundColor:"#263a29",borderRadius:9,color:"#fff",paddingHorizontal:10,textAlign:"right"},coinStatus:{color:"#a9d8b7",fontSize:10,textAlign:"right"},messages:{flex:1,backgroundColor:"#101811"},messageContent:{paddingHorizontal:10,paddingTop:12,paddingBottom:18,gap:5},row:{width:"100%",flexDirection:"row"},rowMine:{justifyContent:"flex-end"},rowOther:{justifyContent:"flex-start"},bubble:{maxWidth:"86%",minWidth:80,paddingHorizontal:11,paddingTop:8,paddingBottom:6,borderRadius:14,marginVertical:2,elevation:1},mine:{backgroundColor:"#526b3e",borderBottomRightRadius:4,borderWidth:1,borderColor:"#345f7b"},other:{backgroundColor:"#1b2b20",borderBottomLeftRadius:4,borderWidth:1,borderColor:"#273b4b"},body:{color:"#f1f5f7",fontSize:15,lineHeight:22},meta:{flexDirection:"row",justifyContent:"flex-end",alignItems:"center",gap:5,marginTop:3},time:{color:"#a9bac5",fontSize:9},ticks:{color:"#9aabb7",fontSize:10},ticksRead:{color:"#55c9e8"},empty:{alignSelf:"center",alignItems:"center",marginTop:100,backgroundColor:"#1b2b20",padding:22,borderRadius:18},emptyEmoji:{fontSize:30},emptyTitle:{color:"#edf3f6",fontWeight:"800",marginTop:8},loading:{flex:1,alignItems:"center",justifyContent:"center",gap:10},sub:{color:"#9eb1bf",fontSize:12},composer:{minHeight:64,backgroundColor:"#17231b",flexDirection:"row",alignItems:"flex-end",paddingHorizontal:8,paddingVertical:9,gap:7,borderTopWidth:1,borderTopColor:"#263a29"},input:{flex:1,maxHeight:120,minHeight:42,backgroundColor:"#263a29",borderRadius:22,color:"#fff",paddingHorizontal:15,paddingTop:10,paddingBottom:9,fontSize:15,textAlign:"right"},send:{width:43,height:43,borderRadius:23,backgroundColor:"#d6b45e",alignItems:"center",justifyContent:"center"},sendOff:{opacity:.45},sendTxt:{color:"#fff",fontSize:21,fontWeight:"900"}
});