import {useCallback,useEffect,useMemo,useState} from "react";
import {Alert,Pressable,RefreshControl,ScrollView,StyleSheet,Text,TextInput,View} from "react-native";
import {useRouter} from "expo-router";
import {supabase} from "../src/lib/supabase";
type Profile={id:string;username:string|null;role:string|null;status:string|null;coins:number|null};
type Tab="overview"|"users"|"economy"|"games"|"chat";
const tabs:{id:Tab;label:string;icon:string}[]=[
 {id:"overview",label:"نمای کلی",icon:"▦"},{id:"users",label:"کاربران",icon:"♙"},
 {id:"economy",label:"صندوق سکه",icon:"✦"},{id:"games",label:"بازی‌ها",icon:"🎮"},{id:"chat",label:"چت",icon:"▤"}
];
export default function AdminScreen(){
 const r=useRouter();const [loading,setLoading]=useState(true);const [refreshing,setRefreshing]=useState(false);
 const [allowed,setAllowed]=useState(false);const [error,setError]=useState("");const [tab,setTab]=useState<Tab>("overview");
 const [profiles,setProfiles]=useState<Profile[]>([]);const [query,setQuery]=useState("");const [selected,setSelected]=useState<Profile|null>(null);
 const [editName,setEditName]=useState("");const [editRole,setEditRole]=useState("player");const [editStatus,setEditStatus]=useState("active");
 const [bankRows,setBankRows]=useState<any[]>([]);const [ledger,setLedger]=useState<any[]>([]);
 const [roomCount,setRoomCount]=useState<number|null>(null);const [groupCount,setGroupCount]=useState<number|null>(null);
 const [saving,setSaving]=useState(false);const [stats,setStats]=useState({active:0,pending:0,total:0,coins:0});
 const load=useCallback(async()=>{
  setError("");
  const {data:{session}}=await supabase.auth.getSession();
  if(!session){r.replace("/auth");return;}
  const {data:manager,error:managerError}=await supabase.rpc("game_is_manager");
  if(managerError||manager!==true){setAllowed(false);setError(managerError?.message||"این حساب مجوز مدیریت ندارد.");return;}
  setAllowed(true);
  const [pr,br,lr,rr,gr]=await Promise.all([
   supabase.from("game_profiles").select("id,username,role,status,coins").order("username").limit(250),
   supabase.from("game_piggybanks").select("*"),
   supabase.from("game_coin_ledger").select("id,user_id,delta,reason,created_at").order("created_at",{ascending:false}).limit(30),
   supabase.from("game_rooms").select("id",{count:"exact",head:true}),
   supabase.from("game_groups").select("id",{count:"exact",head:true})
  ]);
  if(pr.error)setError("بارگذاری کاربران: "+pr.error.message);
  const rows=(pr.data||[]) as Profile[];setProfiles(rows);
  setStats({total:rows.length,active:rows.filter(x=>x.status==="active").length,pending:rows.filter(x=>x.status==="pending").length,coins:rows.reduce((n,x)=>n+Number(x.coins||0),0)});
  if(!br.error)setBankRows(br.data||[]);
  if(!lr.error)setLedger(lr.data||[]);
  setRoomCount(rr.error?null:rr.count??0);setGroupCount(gr.error?null:gr.count??0);
 },[r]);
 useEffect(()=>{let alive=true;void load().finally(()=>{if(alive)setLoading(false)});return()=>{alive=false}},[load]);
 const refresh=async()=>{setRefreshing(true);await load();setRefreshing(false)};
 const filtered=useMemo(()=>profiles.filter(p=>(p.username||"").toLowerCase().includes(query.trim().toLowerCase())),[profiles,query]);
 const choose=(p:Profile)=>{setSelected(p);setEditName(p.username||"");setEditRole(p.role||"player");setEditStatus(p.status||"active")};
 const saveUser=async()=>{
  if(!selected)return;
  const clean=editName.trim().toLowerCase();
  if(clean.length<3||clean.length>24||!/^[a-z0-9_]+$/.test(clean)){Alert.alert("نام کاربری نامعتبر","۳ تا ۲۴ حرف انگلیسی، عدد یا زیرخط وارد کن.");return;}
  setSaving(true);
  const {error:e}=await supabase.from("game_profiles").update({username:clean,role:editRole,status:editStatus}).eq("id",selected.id);
  setSaving(false);
  if(e){Alert.alert("ذخیره انجام نشد",e.message);return;}
  Alert.alert("ذخیره شد","اطلاعات کاربر به‌روزرسانی شد.");setSelected(null);await load();
 };
 const changeStatus=async(p:Profile,status:string)=>{
  Alert.alert("تغییر وضعیت کاربر",status==="active"?"این حساب فعال شود؟":"این حساب غیرفعال شود؟",[
   {text:"انصراف",style:"cancel"},{text:"تأیید",onPress:async()=>{const {error:e}=await supabase.from("game_profiles").update({status}).eq("id",p.id);if(e)Alert.alert("خطا",e.message);else await load();}}
  ]);
 };
 const back=()=>r.replace("/menu");
 if(loading)return <View style={s.center}><Text style={s.gold}>در حال بررسی دسترسی مدیریت…</Text></View>;
 if(!allowed)return <View style={s.center}><Text style={s.title}>دسترسی مدیریت</Text><Text style={s.muted}>{error||"دسترسی مجاز نیست."}</Text><Btn label="بازگشت" onPress={back}/></View>;
 return <View style={s.page}>
  <View style={s.header}><Pressable onPress={back}><Text style={s.back}>‹ بازگشت</Text></Pressable><View style={{flex:1}}><Text style={s.brand}>ARENA PLAY</Text><Text style={s.heading}>مرکز مدیریت</Text></View><Text style={s.shield}>🛡️</Text></View>
  <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={s.tabs}>{tabs.map(t=><Pressable key={t.id} onPress={()=>{setTab(t.id);setSelected(null)}} style={[s.tab,tab===t.id&&s.tabOn]}><Text style={[s.tabText,tab===t.id&&s.tabTextOn]}>{t.icon}  {t.label}</Text></Pressable>)}</ScrollView>
  <ScrollView style={{flex:1}} contentContainerStyle={s.body} refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} tintColor="#e5bd63"/>}>
   {!!error&&<Text style={s.error}>{error}</Text>}
   {tab==="overview"&&<><Text style={s.section}>وضعیت کلی سامانه</Text><View style={s.grid}>
    <Stat label="کل کاربران" value={stats.total}/><Stat label="کاربران فعال" value={stats.active}/><Stat label="در انتظار" value={stats.pending}/><Stat label="اتاق‌های بازی" value={roomCount??"—"}/><Stat label="گروه‌های اجتماعی" value={groupCount??"—"}/><Stat label="مجموع سکه کاربران" value={stats.coins.toLocaleString("en-US")}/>
   </View><Panel title="دسترسی‌های مدیریت"><Text style={s.muted}>مجوز این صفحه در هر بار ورود از تابع امن game_is_manager بررسی می‌شود. تغییرات حساس فقط از مسیر مجاز پایگاه داده انجام می‌شوند.</Text></Panel><Panel title="میانبرها"><Btn label="مدیریت کاربران" onPress={()=>setTab("users")}/><Btn label="صندوق و گردش سکه" onPress={()=>setTab("economy")}/><Btn label="وضعیت بازی‌ها" onPress={()=>setTab("games")}/><Btn label="مدیریت چت" onPress={()=>setTab("chat")}/></Panel></>}
   {tab==="users"&&<><Text style={s.section}>مدیریت حساب بازیکنان</Text><TextInput value={query} onChangeText={setQuery} placeholder="جستجو با نام کاربری…" placeholderTextColor="#839187" style={s.input}/>{selected?<Panel title="ویرایش حساب"><Text style={s.muted}>شناسه: {selected.id}</Text><Text style={s.label}>نام کاربری مشترک در کل برنامه</Text><TextInput value={editName} onChangeText={setEditName} autoCapitalize="none" style={s.input}/><Text style={s.label}>نقش</Text><View style={s.row}>{["player","manager","owner"].map(v=><Choice key={v} label={v==="player"?"بازیکن":v==="manager"?"مدیر":"مدیر اصلی"} active={editRole===v} onPress={()=>setEditRole(v)}/>)}</View><Text style={s.label}>وضعیت حساب</Text><View style={s.row}>{["active","pending","suspended"].map(v=><Choice key={v} label={v==="active"?"فعال":v==="pending"?"در انتظار":"تعلیق"} active={editStatus===v} onPress={()=>setEditStatus(v)}/>)}</View><Btn label={saving?"در حال ذخیره…":"ذخیره تغییرات"} onPress={saveUser} disabled={saving}/><Btn label="انصراف" secondary onPress={()=>setSelected(null)}/></Panel>:null}
   {filtered.map(p=><View key={p.id} style={s.user}><View style={{flex:1}}><Text style={s.userName}>@{p.username||"بدون نام"}</Text><Text style={s.muted}>{p.role||"player"} • {p.status||"نامشخص"} • {Number(p.coins||0).toLocaleString("en-US")} سکه</Text></View><Pressable style={s.smallBtn} onPress={()=>choose(p)}><Text style={s.smallText}>ویرایش</Text></Pressable><Pressable style={[s.smallBtn,p.status==="active"?s.danger:s.good]} onPress={()=>changeStatus(p,p.status==="active"?"suspended":"active")}><Text style={s.smallText}>{p.status==="active"?"تعلیق":"فعال‌سازی"}</Text></Pressable></View>)}
   <Text style={s.muted}>حداکثر ۲۵۰ حساب در این فهرست بارگذاری می‌شود.</Text></>}
   {tab==="economy"&&<><Text style={s.section}>صندوق و گردش سکه</Text><View style={s.grid}><Stat label="مجموع موجودی کاربران" value={stats.coins.toLocaleString("en-US")}/><Stat label="صندوق‌های سامانه" value={bankRows.length}/></View>{bankRows.map((b,i)=><Panel key={String(b.id||b.bank_type||i)} title={"صندوق "+String(b.bank_type||i+1)}><Text style={s.number}>{Number(b.balance||0).toLocaleString("en-US")} سکه</Text></Panel>)}<Panel title="آخرین تراکنش‌ها">{ledger.length?ledger.map((x,i)=><View key={String(x.id||i)} style={s.ledger}><Text style={s.muted}>{String(x.reason||"تراکنش")} • {String(x.user_id||"").slice(0,8)}</Text><Text style={[s.delta,{color:Number(x.delta)>=0?"#81d6a0":"#ff9b91"}]}>{Number(x.delta)>0?"+":""}{Number(x.delta||0).toLocaleString("en-US")}</Text></View>):<Text style={s.muted}>تراکنشی برای نمایش پیدا نشد یا دسترسی خواندن وجود ندارد.</Text>}</Panel><Panel title="حفاظت از موجودی"><Text style={s.muted}>موجودی سکه مستقیماً از جدول کاربران خوانده می‌شود. برای جلوگیری از دستکاری بدون ثبت سند مالی، تغییر موجودی از این صفحه انجام نمی‌شود؛ ابزار شارژ/کسر باید از تابع مدیریتی امن و ثبت‌شده در دفترکل استفاده کند.</Text></Panel></>}
   {tab==="games"&&<><Text style={s.section}>وضعیت بازی‌ها</Text><Panel title="فهرست بازی‌های برنامه"><Text style={s.muted}>🎯 توپ و لیوان{"\n"}🌐 اتاق آنلاین توپ و لیوان{"\n"}🂡 بازی حکم{"\n"}🎲 تخته‌نرد{"\n"}🟡 منچ</Text></Panel><Panel title="اتاق‌های فعال"><Text style={s.number}>{roomCount??"—"}</Text><Text style={s.muted}>تعداد رکوردهای اتاق بازی قابل مشاهده برای حساب مدیریت.</Text></Panel><Panel title="کنترل بازی"><Text style={s.muted}>نمایش وضعیت فعال است. توقف سراسری، تغییر ضریب و تنظیم شرط هنوز به تنظیمات مدیریتی امن در سرور نیاز دارد و از این نسخه به‌صورت نمایشی یا غیرواقعی فعال نشده است.</Text></Panel></>}
   {tab==="chat"&&<><Text style={s.section}>مدیریت چت و اجتماع</Text><View style={s.grid}><Stat label="گروه‌های اجتماعی" value={groupCount??"—"}/><Stat label="کاربران ثبت‌شده" value={stats.total}/></View><Panel title="کنترل‌های اجتماعی"><Text style={s.muted}>اطلاعات گروه‌ها و تعداد کاربران نمایش داده می‌شود. حذف پیام، بستن گروه، محدودسازی ارسال، مدیریت کانال‌ها و تنظیمات عمومی چت باید با مجوزهای اختصاصی سمت سرور انجام شود؛ تا قبل از ایجاد آن‌ها این عملیات در رابط کاربری قابل اجرا نیستند.</Text></Panel></>}
  </ScrollView>
 </View>;
}
function Btn({label,onPress,secondary,disabled}:{label:string;onPress:()=>void;secondary?:boolean;disabled?:boolean}){return <Pressable disabled={disabled} onPress={onPress} style={[s.button,secondary&&s.buttonAlt,disabled&&{opacity:.5}]}><Text style={[s.buttonText,secondary&&{color:"#e5bd63"}]}>{label}</Text></Pressable>}
function Panel({title,children}:{title:string;children:any}){return <View style={s.panel}><Text style={s.panelTitle}>{title}</Text>{children}</View>}
function Stat({label,value}:{label:string;value:string|number}){return <View style={s.stat}><Text style={s.number}>{value}</Text><Text style={s.muted}>{label}</Text></View>}
function Choice({label,active,onPress}:{label:string;active:boolean;onPress:()=>void}){return <Pressable onPress={onPress} style={[s.choice,active&&s.choiceOn]}><Text style={s.choiceText}>{label}</Text></Pressable>}
const s=StyleSheet.create({
 page:{flex:1,backgroundColor:"#101411"},center:{flex:1,backgroundColor:"#101411",alignItems:"center",justifyContent:"center",padding:24,gap:16},
 header:{paddingTop:52,paddingHorizontal:18,paddingBottom:14,flexDirection:"row",alignItems:"center",gap:12,borderBottomWidth:1,borderColor:"#2b392e"},back:{color:"#e5bd63",fontSize:14},brand:{color:"#e5bd63",fontSize:12,fontWeight:"900",textAlign:"right"},heading:{color:"#fff",fontSize:22,fontWeight:"900",textAlign:"right"},shield:{fontSize:28},
 tabs:{paddingHorizontal:12,paddingVertical:12,gap:8},tab:{paddingHorizontal:15,paddingVertical:11,borderRadius:12,backgroundColor:"#1b241e",borderWidth:1,borderColor:"#344538"},tabOn:{backgroundColor:"#314b37",borderColor:"#d0a64f"},tabText:{color:"#b9c5ba",fontWeight:"700"},tabTextOn:{color:"#f4d38b"},
 body:{padding:16,paddingBottom:50,gap:14},section:{color:"#f2d58f",fontSize:18,fontWeight:"900",textAlign:"right"},grid:{flexDirection:"row",flexWrap:"wrap",gap:10},stat:{width:"48%",flexGrow:1,backgroundColor:"#1c2a20",borderRadius:14,padding:15,alignItems:"center",gap:7,borderWidth:1,borderColor:"#344c39"},number:{color:"#e5bd63",fontSize:22,fontWeight:"900",textAlign:"center"},muted:{color:"#b4c0b5",fontSize:13,lineHeight:22,textAlign:"right"},panel:{backgroundColor:"#1b241e",borderWidth:1,borderColor:"#344538",borderRadius:15,padding:16,gap:12},panelTitle:{color:"#f0d28d",fontSize:16,fontWeight:"900",textAlign:"right"},input:{backgroundColor:"#111a14",borderWidth:1,borderColor:"#405343",borderRadius:11,padding:13,color:"#fff",textAlign:"right"},label:{color:"#d5dfd5",textAlign:"right",fontWeight:"700"},row:{flexDirection:"row",flexWrap:"wrap",gap:7},choice:{padding:10,borderRadius:9,backgroundColor:"#27332a",borderWidth:1,borderColor:"#3c4d3e"},choiceOn:{borderColor:"#e5bd63",backgroundColor:"#3b452d"},choiceText:{color:"#f4e8c9",fontSize:12},button:{backgroundColor:"#cda34e",padding:14,borderRadius:11,alignItems:"center"},buttonAlt:{backgroundColor:"#263329",borderWidth:1,borderColor:"#a17d3d"},buttonText:{color:"#17150e",fontWeight:"900"},user:{flexDirection:"row",alignItems:"center",gap:7,backgroundColor:"#1b241e",padding:12,borderRadius:12,borderWidth:1,borderColor:"#344538"},userName:{color:"#f5d894",fontSize:15,fontWeight:"900",textAlign:"right"},smallBtn:{paddingVertical:9,paddingHorizontal:10,borderRadius:9,backgroundColor:"#344a38"},smallText:{color:"#fff",fontSize:11,fontWeight:"800"},danger:{backgroundColor:"#633a36"},good:{backgroundColor:"#28583d"},ledger:{flexDirection:"row",justifyContent:"space-between",alignItems:"center",paddingVertical:8,borderBottomWidth:1,borderBottomColor:"#2b392e"},delta:{fontWeight:"900",fontSize:15},error:{color:"#ffaaa0",textAlign:"center",padding:10}
});
