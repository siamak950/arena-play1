import {useCallback,useEffect,useRef,useState} from "react";
import {ActivityIndicator,Image,KeyboardAvoidingView,Linking,Platform,Pressable,ScrollView,StatusBar,StyleSheet,Text,TextInput,View,Alert} from "react-native";
import * as ImagePicker from "expo-image-picker";
import * as DocumentPicker from "expo-document-picker";
import {useLocalSearchParams,useRouter} from "expo-router";
import {supabase} from "../src/lib/supabase";

export default function Conversation(){
 const router=useRouter();
 const params=useLocalSearchParams<{kind?:string;user?:string;groupId?:string;title?:string}>();
 const kind=params.kind==="group"?"group":"private";
 const username=String(params.user||"");
 const groupId=String(params.groupId||"");
 const title=String(params.title|| (username?"@"+username:"گفتگو"));
 const [me,setMe]=useState("");const [messages,setMessages]=useState<any[]>([]);
 const [draft,setDraft]=useState("");const [busy,setBusy]=useState(false);const [uploading,setUploading]=useState(false);const [loading,setLoading]=useState(true);
 const [peer,setPeer]=useState<any>(null);const [channelName,setChannelName]=useState("player");const scroll=useRef<ScrollView>(null);
 const rpc=async(name:string,args:any={})=>{const {data,error}=await supabase.rpc(name,args);if(error)throw error;return data;};
 const withSignedAttachments=async(rows:any[])=>Promise.all(rows.map(async m=>{if(!m.attachment_url)return m;const {data,error}=await supabase.storage.from("arena-chat-media").createSignedUrl(m.attachment_url,3600);return {...m,attachment_url:error?null:data?.signedUrl||null};}));
 const refresh=useCallback(async()=>{
  if(kind==="private"&&!username)return;
  if(kind==="group"&&!groupId)return;
  try{
   if(kind==="private"){
    const {data:{session}}=await supabase.auth.getSession();
    if(session){const {data:p}=await supabase.from("game_profiles").select("username,role").eq("id",session.user.id).maybeSingle();if(p){setMe(p.username||"");setPeer({role:p.role});}const players=await rpc("game_private_players");const target=Array.isArray(players)?players.find((v:any)=>v.username===username):null;const ch=p?.role==="owner"||target?.role==="owner"?"admin":"player";setChannelName(ch);const x=await rpc("game_private_snapshot",{p_other_username:username,p_channel:ch});setMessages(await withSignedAttachments(x?.messages||[]));return;}
    const x=await rpc("game_private_snapshot",{p_other_username:username,p_channel:channelName,p_attachment_url:null,p_attachment_type:null});
    setMessages(await withSignedAttachments(x?.messages||[]));
   }else{
    const x=await rpc("game_social_group_snapshot",{p_group:groupId});
    setMessages(await withSignedAttachments(x?.messages||[]));
   }
  }catch(e:any){console.warn(e);if(loading)Alert.alert("گفتگو باز نشد",e.message||"دسترسی به گفتگو ممکن نیست");}
  finally{setLoading(false);}
 },[kind,username,groupId,channelName]);
 useEffect(()=>{void refresh();const t=setInterval(()=>void refresh(),2500);return()=>clearInterval(t);},[refresh]);
 const send=async()=>{
  const body=draft.trim();if(!body||busy)return;setBusy(true);
  try{
   if(kind==="private")await rpc("game_private_send",{p_to_username:username,p_body:body,p_channel:channelName,p_attachment_url:null,p_attachment_type:null});
   else await rpc("game_social_group_send",{p_group:groupId,p_body:body,p_attachment_url:null,p_attachment_type:null});
   setDraft("");await refresh();
  }catch(e:any){Alert.alert("ارسال پیام ناموفق بود",e.message||"خطا");}
  finally{setBusy(false);}
 };
 const uploadAttachment=async(uri:string,name:string,mime:string,type:"image"|"file")=>{
  setUploading(true);try{const {data:{session}}=await supabase.auth.getSession();if(!session)throw new Error("ابتدا وارد حساب شو");
   const bytes=await fetch(uri).then(r=>r.arrayBuffer());if(bytes.byteLength>12*1024*1024)throw new Error("حداکثر حجم فایل ۱۲ مگابایت است");
   const ext=(name.split(".").pop()|| (type==="image"?"jpg":"bin")).replace(/[^a-zA-Z0-9]/g,"").slice(0,8)||"bin";
   const path=session.user.id+"/"+Date.now()+"."+ext;const {data:uploaded,error}=await supabase.storage.from("arena-chat-media").upload(path,bytes,{contentType:mime||"application/octet-stream",upsert:false});if(error)throw error;
   if(kind==="private")await rpc("game_private_send",{p_to_username:username,p_body:type==="image"?"تصویر":"فایل: "+name,p_channel:channelName,p_attachment_url:uploaded.path,p_attachment_type:type});
   else await rpc("game_social_group_send",{p_group:groupId,p_body:type==="image"?"تصویر":"فایل: "+name,p_attachment_url:uploaded.path,p_attachment_type:type});
   await refresh();
  }catch(e:any){Alert.alert("ارسال فایل ناموفق بود",e.message||"خطا");}finally{setUploading(false);}};
 const chooseImage=async()=>{const perm=await ImagePicker.requestMediaLibraryPermissionsAsync();if(!perm.granted){Alert.alert("دسترسی لازم است","برای انتخاب عکس، اجازه گالری را فعال کن.");return;}const r=await ImagePicker.launchImageLibraryAsync({mediaTypes:ImagePicker.MediaTypeOptions.Images,quality:0.82});if(!r.canceled&&r.assets[0])await uploadAttachment(r.assets[0].uri,"image.jpg",r.assets[0].mimeType||"image/jpeg","image");};
 const chooseFile=async()=>{const r=await DocumentPicker.getDocumentAsync({type:["application/pdf","text/plain"],copyToCacheDirectory:true});if(!r.canceled&&r.assets[0])await uploadAttachment(r.assets[0].uri,r.assets[0].name,r.assets[0].mimeType||"application/octet-stream","file");};
 const openAttach=()=>Alert.alert("ارسال پیوست","نوع پیوست را انتخاب کن.",[{text:"عکس از گالری",onPress:()=>void chooseImage()},{text:"فایل PDF یا متنی",onPress:()=>void chooseFile()},{text:"انصراف",style:"cancel"}]);
 const fmt=(v:any)=>{if(!v)return "";const d=new Date(v);return Number.isNaN(d.getTime())?"":d.toLocaleTimeString("fa-IR",{hour:"2-digit",minute:"2-digit"});};
 return <KeyboardAvoidingView style={s.root} behavior={Platform.OS==="ios"?"padding":undefined}>
  <StatusBar barStyle="light-content" backgroundColor="#17212b"/>
  <View style={s.header}>
   <Pressable onPress={()=>router.back()} style={s.back}><Text style={s.backTxt}>‹</Text></Pressable>
   <View style={s.avatar}><Text style={s.avatarTxt}>{kind==="group"?"👥":title.replace("@","").slice(0,1).toUpperCase()}</Text></View>
   <View style={s.headText}><Text numberOfLines={1} style={s.title}>{title}</Text><Text style={s.presence}>{kind==="group"?"گروه · گفتگوی گروهی":"گفتگوی خصوصی"}</Text></View>
   <Pressable style={s.headAction} onPress={()=>Alert.alert("تماس صوتی","قابلیت تماس هنوز به سرور و زیرساخت تماس متصل نشده است.")}><Text style={s.actionTxt}>☎</Text></Pressable><Pressable style={s.headAction} onPress={()=>Alert.alert("گزینه‌های گفتگو",kind==="group"?"اطلاعات گروه و اعضا":"اطلاعات مخاطب")}><Text style={s.actionTxt}>⋮</Text></Pressable>
  </View>
  <View style={s.notice}><Text style={s.noticeText}>🔒 گفتگو با اتصال امن حساب Arena</Text></View>
  {loading?<View style={s.loading}><ActivityIndicator color="#66cdaa"/><Text style={s.sub}>در حال دریافت پیام‌ها...</Text></View>:
   <ScrollView ref={scroll} style={s.messages} contentContainerStyle={s.messageContent} onContentSizeChange={()=>scroll.current?.scrollToEnd({animated:true})}>
    <View style={s.day}><Text style={s.dayText}>امروز</Text></View>
    {messages.length===0&&<View style={s.empty}><Text style={s.emptyEmoji}>✉️</Text><Text style={s.emptyTitle}>هنوز گفتگویی شروع نشده</Text><Text style={s.sub}>اولین پیام رو بفرست.</Text></View>}
    {messages.map((m,i)=>{
     const mine=!!(m.mine||m.username===me||m.sender===me);
     return <View key={String(m.id||i)} style={[s.row,mine?s.rowMine:s.rowOther]}>
      <View style={[s.bubble,mine?s.mine:s.other]}>
       {!mine&&kind==="group"&&<Text style={s.sender}>{m.username||m.sender||"عضو گروه"}</Text>}
       <Text style={s.body}>{m.body||m.message||""}</Text>
       <View style={s.meta}><Text style={s.time}>{fmt(m.created_at||m.sent_at)}</Text>{mine&&<Text style={[s.ticks,m.read_at?s.ticksRead:null]}>{m.read_at?"✓✓":"✓"}</Text>}</View>
      </View>
     </View>;
    })}
   </ScrollView>}
  <View style={s.composer}>
   <Pressable style={s.attach} onPress={openAttach} disabled={uploading}><Text style={s.attachTxt}>{uploading?"…":"📎"}</Text></Pressable>
   <TextInput value={draft} onChangeText={setDraft} placeholder="پیام..." placeholderTextColor="#8b9aa7" multiline maxLength={500} editable={!uploading} style={s.input} onSubmitEditing={send}/>
   <Pressable onPress={draft.trim()?send:()=>Alert.alert("پیام صوتی","برای ضبط و ارسال ویس باید قابلیت ضبط صدا به برنامه اضافه شود.")} disabled={busy} style={[s.send,busy&&s.sendOff]}><Text style={s.sendTxt}>{draft.trim()?"➤":"🎙"}</Text></Pressable>
  </View>
 </KeyboardAvoidingView>;
}
const s=StyleSheet.create({
 root:{flex:1,backgroundColor:"#0e1821"},
 header:{height:66,backgroundColor:"#17212b",flexDirection:"row",alignItems:"center",paddingHorizontal:9,gap:9,borderBottomWidth:1,borderBottomColor:"#263746",elevation:3},
 back:{width:34,height:44,alignItems:"center",justifyContent:"center"},backTxt:{color:"#d5e4ed",fontSize:34,lineHeight:38},
 avatar:{width:42,height:42,borderRadius:24,backgroundColor:"#527b91",alignItems:"center",justifyContent:"center"},avatarTxt:{color:"#fff",fontWeight:"900",fontSize:17},
 headText:{flex:1},title:{color:"#f5f7f8",fontSize:16,fontWeight:"800"},presence:{color:"#9eb1bf",fontSize:11,marginTop:3},
 headAction:{width:34,alignItems:"center"},actionTxt:{color:"#d5e4ed",fontSize:25},
 notice:{alignSelf:"center",backgroundColor:"#253746",paddingHorizontal:13,paddingVertical:7,borderRadius:14,marginTop:9},noticeText:{color:"#c4d2dc",fontSize:10},
 messages:{flex:1,backgroundColor:"#0e1821"},messageContent:{paddingHorizontal:10,paddingTop:12,paddingBottom:18,gap:5},
 day:{alignSelf:"center",backgroundColor:"#263746",paddingHorizontal:12,paddingVertical:5,borderRadius:12,marginBottom:8},dayText:{color:"#d2dde4",fontSize:10},
 row:{width:"100%",flexDirection:"row"},rowMine:{justifyContent:"flex-end"},rowOther:{justifyContent:"flex-start"},
 bubble:{maxWidth:"86%",minWidth:80,paddingHorizontal:11,paddingTop:8,paddingBottom:6,borderRadius:14,marginVertical:2,elevation:1},
 mine:{backgroundColor:"#2b5270",borderBottomRightRadius:4,borderWidth:1,borderColor:"#345f7b"},other:{backgroundColor:"#1d2c38",borderBottomLeftRadius:4,borderWidth:1,borderColor:"#273b4b"},
 sender:{color:"#79c9ba",fontSize:11,fontWeight:"900",marginBottom:4},body:{color:"#f1f5f7",fontSize:15,lineHeight:22},
 meta:{flexDirection:"row",justifyContent:"flex-end",alignItems:"center",gap:5,marginTop:3},time:{color:"#a9bac5",fontSize:9},ticks:{color:"#9aabb7",fontSize:10},ticksRead:{color:"#55c9e8"},
 empty:{alignSelf:"center",alignItems:"center",marginTop:100,backgroundColor:"#1b2b37",padding:22,borderRadius:18},emptyEmoji:{fontSize:30},emptyTitle:{color:"#edf3f6",fontWeight:"800",marginTop:8},
 loading:{flex:1,alignItems:"center",justifyContent:"center",gap:10},sub:{color:"#9eb1bf",fontSize:12},
 composer:{minHeight:64,backgroundColor:"#17212b",flexDirection:"row",alignItems:"flex-end",paddingHorizontal:8,paddingVertical:9,gap:7,borderTopWidth:1,borderTopColor:"#263746"},
 attach:{width:38,height:42,alignItems:"center",justifyContent:"center"},attachTxt:{color:"#b9c9d3",fontSize:28},attachmentImage:{width:220,height:180,borderRadius:10,marginBottom:6},fileLink:{color:"#83cfff",fontSize:14,paddingVertical:8},
 input:{flex:1,maxHeight:120,minHeight:42,backgroundColor:"#263746",borderRadius:22,color:"#fff",paddingHorizontal:15,paddingTop:10,paddingBottom:9,fontSize:15,textAlign:"right"},
 send:{width:43,height:43,borderRadius:23,backgroundColor:"#4fae9b",alignItems:"center",justifyContent:"center"},sendOff:{opacity:.45},sendTxt:{color:"#fff",fontSize:21,fontWeight:"900"}
});
