import {useEffect,useState,useRef} from "react";
import {ScrollView,Text,View,Pressable,StyleSheet,Alert,Animated,Platform} from "react-native";
import {useRouter} from "expo-router";
import {supabase} from "../src/lib/supabase";
const gameGroups: {id:string;icon:string;title:string;items:[string,string,string][]}[]=[];
export default function Menu(){
 const r=useRouter();
 const drift=useRef(new Animated.Value(0)).current;
 useEffect(()=>{const loop=Animated.loop(Animated.sequence([Animated.timing(drift,{toValue:1,duration:5200,useNativeDriver:true}),Animated.timing(drift,{toValue:0,duration:5200,useNativeDriver:true})]));loop.start();return()=>loop.stop();},[drift]);
 useEffect(()=>{if(Platform.OS!=="web")return;const id="arena-menu-motion";if(document.getElementById(id))return;const st=document.createElement("style");st.id=id;st.textContent="@import url(https://fonts.googleapis.com/css2?family=Vazirmatn:wght@400;600;700;900&display=swap);#arena-menu-page{font-family:Vazirmatn,Tahoma,sans-serif;background:radial-gradient(ellipse at 18% 12%,#247b6855,transparent 48%),radial-gradient(ellipse at 78% 28%,#267f9a44,transparent 48%),linear-gradient(180deg,#071321,#102b36 58%,#071923)}#arena-menu-top{background:linear-gradient(110deg,#102b36dd,#174b50ee,#10202bee);border-bottom:1px solid #5ecdb0}#arena-menu-wallet{background:linear-gradient(145deg,#ffffff24,#ffffff09);backdrop-filter:blur(12px);border:1px solid #ffffff38;box-shadow:0 12px 35px #0008}#arena-menu-card{box-shadow:0 8px 24px #0007;border-color:#ffffff38;background:linear-gradient(135deg,#ffffff20,#ffffff08)}@keyframes arenaMenuFlow{to{background-position:-300% 0}}@media(prefers-reduced-motion:reduce){#arena-menu-top,#arena-menu-wallet{animation:none!important}}";document.head.appendChild(st);return()=>st.remove();},[]);
 const [email,setEmail]=useState("");const [username,setUsername]=useState("");const [coins,setCoins]=useState<number|null>(null);
 const [role,setRole]=useState("");const [isManager,setIsManager]=useState(false);const [profileError,setProfileError]=useState("");
 const [status,setStatus]=useState("");const [loading,setLoading]=useState(true);const [drawer,setDrawer]=useState(false);const [expandedGroup,setExpandedGroup]=useState("archer");
 useEffect(()=>{let alive=true;let walletChannel:any;const load=async()=>{const {data:{session}}=await supabase.auth.getSession();if(!alive)return;setEmail(session?.user.email??"");
  if(session){const [pr,mr]=await Promise.all([supabase.from("game_profiles").select("username,coins,role,status").eq("id",session.user.id).maybeSingle(),supabase.rpc("game_is_manager")]);
   if(alive){const d=pr.data;if(pr.error){setProfileError(pr.error.message);setUsername("");setCoins(null);}else if(d){setProfileError("");setUsername(d.username??"");setCoins(d.coins??0);setRole(d.role??"player");setStatus(d.status??"");}setIsManager(mr.data===true);}
  }else{setUsername("");setCoins(null);setRole("");setStatus("");setIsManager(false);setProfileError("");}if(alive)setLoading(false);};
  void load();const {data:{subscription}}=supabase.auth.onAuthStateChange(()=>{void load();});
  void supabase.auth.getSession().then(({data:{session}})=>{if(!alive||!session)return;walletChannel=supabase.channel("menu-wallet-"+session.user.id).on("postgres_changes",{event:"UPDATE",schema:"public",table:"game_profiles",filter:"id=eq."+session.user.id},()=>{void load();}).subscribe();});
  const poll=setInterval(()=>{void load();},15000);
  return()=>{alive=false;subscription.unsubscribe();clearInterval(poll);if(walletChannel)void supabase.removeChannel(walletChannel);};
 },[]);
 const logout=async()=>{const {error}=await supabase.auth.signOut();if(error)Alert.alert("خطا",error.message);else{setEmail("");setUsername("");setCoins(null);setRole("");setStatus("");setDrawer(false);}};
 const isAdmin=isManager||role==="owner"||(role==="manager"&&(!status||status==="active"));
 const roleLabel=role==="owner"?"مدیر اصلی":role==="manager"?"مدیر":"بازیکن";
 const item=(icon:string,label:string,path:string)=> <Pressable key={label} style={s.drawerItem} onPress={()=>{setDrawer(false);r.push(path as never);}}><Text style={s.drawerIcon}>{icon}</Text><Text style={s.drawerLabel}>{label}</Text></Pressable>;
 return <View nativeID="arena-menu-page" style={s.page}>
  <Animated.View pointerEvents="none" style={[s.orbA,{opacity:.28,transform:[{translateX:drift.interpolate({inputRange:[0,1],outputRange:[0,28]})},{translateY:drift.interpolate({inputRange:[0,1],outputRange:[0,-38]})},{scale:drift.interpolate({inputRange:[0,1],outputRange:[1,1.18]})}]}]}/>
  <Animated.View pointerEvents="none" style={[s.orbB,{opacity:.24,transform:[{translateX:drift.interpolate({inputRange:[0,1],outputRange:[0,-30]})},{translateY:drift.interpolate({inputRange:[0,1],outputRange:[0,32]})},{scale:drift.interpolate({inputRange:[0,1],outputRange:[1.12,1]})}]}]}/>
  <View nativeID="arena-menu-top" style={s.top}><Pressable onPress={()=>setDrawer(true)} style={s.hamb}><Text style={s.hambText}>☰</Text></Pressable><View style={{flex:1}}><View style={s.sunSeal}><Text style={s.sunSealText}>☼</Text></View><View style={{flex:1}}><Text style={s.brand}>ARENA PLAY</Text><Text style={s.sub}>میدان ایرانی رقابت‌های آنلاین</Text></View></View><Text style={s.topCoin}>✦ {coins??"—"}</Text></View>
  <ScrollView contentContainerStyle={s.content}>
   <View style={s.heroBanner}><View style={s.heroSeal}><Text style={s.heroSealText}>☼</Text></View><View style={{flex:1}}><Text style={s.heroTitle}>میدان آریایی</Text><Text style={s.heroCaption}>شکوه، دلاوری و رقابت جوانمردانه</Text></View><Text style={s.heroStar}>✦</Text></View>
   <View nativeID="arena-menu-wallet" style={s.wallet}>{loading?<Text style={s.gold}>در حال بررسی حساب...</Text>:email?<><Text style={s.gold}>@{username||"نام کاربری تنظیم نشده"}</Text><Text style={s.gold}>نقش حساب: {roleLabel}</Text><Text style={s.gold}>موجودی: {coins??0} سکه</Text></>:<Text style={s.gold}>برای استفاده از امکانات وارد حساب شو</Text>}</View>
   {!email&&!loading&&<Pressable style={s.auth} onPress={()=>r.push("/auth")}><Text style={s.authText}>ورود / ثبت‌نام</Text></Pressable>}
   {email&&<Pressable style={s.buyCoins} onPress={()=>r.push("/buy-coins" as never)}><Text style={s.buyCoinsText}>🪙 خرید سکه از مدیر</Text><Text style={s.buyCoinsHint}>مشاهده قیمت، پرداخت و ارسال رسید</Text></Pressable>}
   {!!profileError&&<Text style={s.gold}>خطا در خواندن پروفایل: {profileError}</Text>}
   {isAdmin&&<Pressable style={s.admin} onPress={()=>r.push("/admin" as never)}><Text style={s.adminText}>🛡️ پنل مدیریت</Text></Pressable>}
   <View style={s.sectionHead}><Text style={s.sectionMark}>☼</Text><Text style={s.section}>میدان اصلی رقابت</Text><View style={s.sectionLine}/></View>
   {gameGroups.map(group=><View key={group.id} style={s.gameGroup}>
    <Pressable style={[s.groupButton,expandedGroup===group.id&&s.groupButtonOn]} onPress={()=>setExpandedGroup(expandedGroup===group.id?"":group.id)}>
     <Text style={s.groupIcon}>{group.icon}</Text><Text style={[s.groupTitle,expandedGroup===group.id&&s.groupTitleOn]}>{group.title}</Text><Text style={s.chevron}>{expandedGroup===group.id?"⌄":"‹"}</Text>
    </Pressable>
    {expandedGroup===group.id&&<View style={s.groupItems}>{group.items.map(([icon,title,path])=><Pressable key={title} nativeID="arena-menu-card" style={s.card} onPress={()=>r.push(path as never)}><Text style={s.icon}>{icon}</Text><Text style={s.title}>{title}</Text><Text style={s.gold}>‹</Text></Pressable>)}</View>}
   </View>)}
   <Pressable style={s.card} onPress={()=>r.push("/archer" as never)}><Text style={s.icon}>🏹</Text><View style={{flex:1}}><Text style={s.title}>کمان‌دار آنلاین</Text><Text style={s.cardHint}>رقابت زنده • تماشای رایگان • جایزه صندوق</Text></View><Text style={s.gold}>تماشای زنده و بازی</Text></Pressable>
   {email&&<Pressable style={s.managerContact} onPress={()=>r.push("/support" as never)}><Text style={s.managerContactText}>☼ ارتباط مستقیم با مدیر</Text></Pressable>}
  </ScrollView>
  {drawer&&<View style={s.overlay}><Pressable style={s.scrim} onPress={()=>setDrawer(false)}/><View style={s.drawer}>
   <View style={s.drawerHead}><View style={s.avatar}><Text style={s.avatarText}>{username?username.slice(0,1).toUpperCase():"A"}</Text></View><Text style={s.drawerName}>{username?"@"+username:"حساب کاربری"}</Text><Text style={s.drawerEmail}>{email||"برای ورود ضربه بزن"}</Text></View>
   <ScrollView contentContainerStyle={{paddingVertical:8}}>
    {email&&item("👤","پروفایل","/profile")}
    {email&&item("👥","پلیرها و هدیه سکه","/players")}
    {email&&item("🪙","خرید سکه از مدیر","/buy-coins")}
    {item("⚙️","تنظیمات","/coming")}
    {item("🎮","بازی‌ها","/menu")}
    {email&&item("☼","ارتباط با مدیر","/support")}
    {isAdmin&&item("🛡️","پنل مدیریت","/admin")}
    <View style={s.separator}/>
    {email?<Pressable style={s.drawerItem} onPress={logout}><Text style={s.drawerIcon}>↪</Text><Text style={[s.drawerLabel,{color:"#ff9d91"}]}>خروج از حساب</Text></Pressable>:item("🔐","ورود / ثبت‌نام","/auth")}
   </ScrollView>
   <Text style={s.drawerFooter}>ARENA PLAY</Text>
  </View></View>}
 </View>;
}
const s=StyleSheet.create({
 page:{flex:1,backgroundColor:"#071923",overflow:"hidden"},orbA:{position:"absolute",width:220,height:220,top:100,right:-90,borderRadius:120,backgroundColor:"#b18b43",zIndex:0},orbB:{position:"absolute",width:260,height:260,bottom:40,left:-120,borderRadius:150,backgroundColor:"#426b4a",zIndex:0},top:{paddingTop:56,paddingHorizontal:18,paddingBottom:16,flexDirection:"row",alignItems:"center",gap:12,borderBottomWidth:1,borderBottomColor:"#80683b",backgroundColor:"#102b36"},
 sunSeal:{width:42,height:42,borderRadius:21,borderWidth:1,borderColor:"#d0a653",backgroundColor:"#17424a",alignItems:"center",justifyContent:"center"},sunSealText:{fontSize:29,color:"#f0d18a",lineHeight:34},
 hamb:{width:42,height:42,borderRadius:12,backgroundColor:"#202a22",alignItems:"center",justifyContent:"center"},hambText:{color:"#f2d58f",fontSize:24},
 brand:{color:"#f1d48c",fontSize:22,fontWeight:"900"},sub:{color:"#b9c3ba",fontSize:12},topCoin:{color:"#e5bd63",fontWeight:"800"},
 content:{padding:20,paddingBottom:40,gap:14,zIndex:1},heroBanner:{minHeight:82,padding:14,borderRadius:18,flexDirection:"row",alignItems:"center",gap:13,backgroundColor:"#ffffff18",borderWidth:1,borderColor:"#5ecdb0",shadowColor:"#000",shadowOpacity:.28,shadowRadius:12,shadowOffset:{width:0,height:5},elevation:5},heroSeal:{width:52,height:52,borderRadius:26,borderWidth:1.5,borderColor:"#d3ad60",backgroundColor:"#314532",alignItems:"center",justifyContent:"center"},heroSealText:{fontSize:35,color:"#f3d48b",lineHeight:42},heroTitle:{color:"#f3d48b",fontSize:17,fontWeight:"900",textAlign:"right"},heroCaption:{color:"#b9c5b8",fontSize:11,marginTop:4,textAlign:"right"},heroStar:{color:"#d5ad5b",fontSize:22},wallet:{backgroundColor:"#ffffff18",padding:18,borderRadius:16,gap:8,borderWidth:1,borderColor:"#5ecdb0"},gold:{color:"#e5bd63",textAlign:"center"},
 auth:{padding:14,borderRadius:12,borderWidth:1,borderColor:"#d4aa52",backgroundColor:"#17424a"},authText:{color:"#f2d58f",textAlign:"center",fontWeight:"900",fontSize:15},
 admin:{padding:16,borderRadius:13,backgroundColor:"#176653",borderWidth:1,borderColor:"#b18b43"},adminText:{color:"#f7e4b1",textAlign:"center",fontWeight:"900",fontSize:17},
 managerContact:{padding:15,borderRadius:14,backgroundColor:"#17424a",borderWidth:1,borderColor:"#a17d3d"},managerContactText:{color:"#f5d894",textAlign:"center",fontWeight:"900",fontSize:15},
 buyCoins:{padding:16,borderRadius:14,backgroundColor:"#17424a",borderWidth:1,borderColor:"#c09a4c",gap:5},buyCoinsText:{color:"#f4d58c",fontSize:16,fontWeight:"900",textAlign:"center"},buyCoinsHint:{color:"#b8c7b9",fontSize:11,textAlign:"center"},
 sectionHead:{flexDirection:"row",alignItems:"center",gap:9,marginTop:8},sectionMark:{color:"#d5ad5b",fontSize:20},sectionLine:{height:1,backgroundColor:"#80683b",flex:1,opacity:.65},section:{color:"#e5d3a6",fontSize:14,fontWeight:"900",textAlign:"right"},cardHint:{color:"#aebbad",fontSize:11,marginTop:5,textAlign:"right"},gameGroup:{backgroundColor:"#102631",borderRadius:16,borderWidth:1,borderColor:"#315b60",overflow:"hidden"},groupButton:{minHeight:62,flexDirection:"row",alignItems:"center",paddingHorizontal:16,gap:12},groupButtonOn:{backgroundColor:"#17424a"},groupIcon:{fontSize:22,width:30,textAlign:"center"},groupTitle:{color:"#e5eee4",fontSize:16,fontWeight:"800",flex:1,textAlign:"right"},groupTitleOn:{color:"#f2d58f"},chevron:{color:"#e5bd63",fontSize:25,paddingHorizontal:6},groupItems:{paddingHorizontal:10,paddingBottom:10,gap:8,borderTopWidth:1,borderTopColor:"#344538"},card:{backgroundColor:"#ffffff17",borderWidth:1,borderColor:"#5ecdb0",padding:20,borderRadius:16,flexDirection:"row",alignItems:"center",gap:14},
 icon:{fontSize:25},title:{color:"#f5e9c9",fontSize:18,fontWeight:"700",flex:1},
 overlay:{...StyleSheet.absoluteFillObject,flexDirection:"row",zIndex:20},scrim:{...StyleSheet.absoluteFillObject,backgroundColor:"rgba(0,0,0,0.62)"},
 drawer:{width:"82%",maxWidth:340,height:"100%",backgroundColor:"#102631",paddingTop:52,borderTopRightRadius:20,borderBottomRightRadius:20,borderRightWidth:1,borderColor:"#40513f"},
 drawerHead:{padding:20,paddingBottom:22,backgroundColor:"#17424a",borderBottomWidth:1,borderBottomColor:"#40513f"},avatar:{width:58,height:58,borderRadius:29,backgroundColor:"#247b68",alignItems:"center",justifyContent:"center",marginBottom:12},avatarText:{color:"#172019",fontSize:25,fontWeight:"900"},
 drawerName:{color:"#f4d38b",fontSize:17,fontWeight:"900",textAlign:"left"},drawerEmail:{color:"#aab8ac",fontSize:12,marginTop:5,textAlign:"left"},
 drawerItem:{minHeight:54,flexDirection:"row",alignItems:"center",paddingHorizontal:22,gap:18},drawerIcon:{fontSize:21,width:28,textAlign:"center"},drawerLabel:{color:"#eef2e9",fontSize:15,fontWeight:"700",textAlign:"left"},
 separator:{height:1,backgroundColor:"#344438",marginHorizontal:18,marginVertical:8},drawerFooter:{color:"#748477",fontSize:10,textAlign:"center",padding:16}
});