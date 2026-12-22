import {useEffect,useState} from "react";
import {ScrollView,Text,View,Pressable,StyleSheet,Alert,Linking} from "react-native";
import {useRouter} from "expo-router";
import {supabase} from "../src/lib/supabase";
const gameGroups=[{id:"chance",icon:"🎯",title:"بازی‌های شانسی",items:[[ "🎯","توپ و لیوان","/cup"],["🔴","باران توپ","/baran-top"]]},{id:"online",icon:"🌐",title:"بازی‌های آنلاین و رقابتی",items:[["🌐","اتاق آنلاین توپ و لیوان","/online-cup"],["🂡","بازی حکم","/hokm"],["🎲","تخته نرد","/coming"],["🟡","منچ","/coming"]]}] as const;
export default function Menu(){
 const r=useRouter();
 const [email,setEmail]=useState("");const [username,setUsername]=useState("");const [coins,setCoins]=useState<number|null>(null);
 const [role,setRole]=useState("");const [isManager,setIsManager]=useState(false);const [profileError,setProfileError]=useState("");
 const [status,setStatus]=useState("");const [loading,setLoading]=useState(true);const [drawer,setDrawer]=useState(false);const [expandedGroup,setExpandedGroup]=useState("chance");
 useEffect(()=>{let alive=true;const load=async()=>{const {data:{session}}=await supabase.auth.getSession();if(!alive)return;setEmail(session?.user.email??"");
  if(session){const [pr,mr]=await Promise.all([supabase.from("game_profiles").select("username,coins,role,status").eq("id",session.user.id).maybeSingle(),supabase.rpc("game_is_manager")]);
   if(alive){const d=pr.data;if(pr.error){setProfileError(pr.error.message);setUsername("");setCoins(null);}else if(d){setProfileError("");setUsername(d.username??"");setCoins(d.coins??0);setRole(d.role??"player");setStatus(d.status??"");}setIsManager(mr.data===true);}
  }else{setUsername("");setCoins(null);setRole("");setStatus("");setIsManager(false);setProfileError("");}if(alive)setLoading(false);};
  void load();const {data:{subscription}}=supabase.auth.onAuthStateChange(()=>{void load();});return()=>{alive=false;subscription.unsubscribe();};
 },[]);
 const logout=async()=>{const {error}=await supabase.auth.signOut();if(error)Alert.alert("خطا",error.message);else{setEmail("");setUsername("");setCoins(null);setRole("");setStatus("");setDrawer(false);}};
 const isAdmin=isManager||role==="owner"||(role==="manager"&&(!status||status==="active"));
 const roleLabel=role==="owner"?"مدیر اصلی":role==="manager"?"مدیر":"بازیکن";
 const item=(icon:string,label:string,path:string)=> <Pressable key={label} style={s.drawerItem} onPress={()=>{setDrawer(false);r.push(path as never);}}><Text style={s.drawerIcon}>{icon}</Text><Text style={s.drawerLabel}>{label}</Text></Pressable>;
 return <View style={s.page}>
  <View style={s.top}><Pressable onPress={()=>setDrawer(true)} style={s.hamb}><Text style={s.hambText}>☰</Text></Pressable><View style={{flex:1}}><Text style={s.brand}>ARENA PLAY</Text><Text style={s.sub}>میدان بازی، رقابت و سرگرمی</Text></View><Text style={s.topCoin}>✦ {coins??"—"}</Text></View>
  <ScrollView contentContainerStyle={s.content}>
   <View style={s.wallet}>{loading?<Text style={s.gold}>در حال بررسی حساب...</Text>:email?<><Text style={s.gold}>@{username||"نام کاربری تنظیم نشده"}</Text><Text style={s.gold}>نقش حساب: {roleLabel}</Text><Text style={s.gold}>موجودی: {coins??0} سکه</Text></>:<Text style={s.gold}>برای استفاده از امکانات وارد حساب شو</Text>}</View>
   {!email&&!loading&&<Pressable style={s.auth} onPress={()=>r.push("/auth")}><Text style={s.authText}>ورود / ثبت‌نام</Text></Pressable>}
   {!!profileError&&<Text style={s.gold}>خطا در خواندن پروفایل: {profileError}</Text>}
   {isAdmin&&<Pressable style={s.admin} onPress={()=>r.push("/admin" as never)}><Text style={s.adminText}>🛡️ پنل مدیریت</Text></Pressable>}
   <Text style={s.section}>بازی‌های Arena</Text>
   {gameGroups.map(group=><View key={group.id} style={s.gameGroup}>
    <Pressable style={[s.groupButton,expandedGroup===group.id&&s.groupButtonOn]} onPress={()=>setExpandedGroup(expandedGroup===group.id?"":group.id)}>
     <Text style={s.groupIcon}>{group.icon}</Text><Text style={[s.groupTitle,expandedGroup===group.id&&s.groupTitleOn]}>{group.title}</Text><Text style={s.chevron}>{expandedGroup===group.id?"⌄":"‹"}</Text>
    </Pressable>
    {expandedGroup===group.id&&<View style={s.groupItems}>{group.items.map(([icon,title,path])=><Pressable key={title} style={s.card} onPress={()=>title==="باران توپ"?void Linking.openURL("https://siamak950.github.io/arena-play1/baran-top.html"):r.push(path as never)}><Text style={s.icon}>{icon}</Text><Text style={s.title}>{title}</Text><Text style={s.gold}>‹</Text></Pressable>)}</View>}
   </View>)}
   {email&&<Pressable style={s.social} onPress={()=>r.push("/social" as never)}><Text style={s.socialText}>✦ میدان اجتماعی و گفتگو</Text></Pressable>}
   {email&&<><Pressable style={s.support} onPress={()=>r.push("/support" as never)}><Text style={s.supportText}>🎧 ارتباط با پشتیبانی</Text></Pressable><Pressable style={s.managerContact} onPress={()=>r.push("/support" as never)}><Text style={s.managerContactText}>👑 ارتباط مستقیم با مدیر</Text></Pressable></>}
  </ScrollView>
  {drawer&&<View style={s.overlay}><Pressable style={s.scrim} onPress={()=>setDrawer(false)}/><View style={s.drawer}>
   <View style={s.drawerHead}><View style={s.avatar}><Text style={s.avatarText}>{username?username.slice(0,1).toUpperCase():"A"}</Text></View><Text style={s.drawerName}>{username?"@"+username:"حساب کاربری"}</Text><Text style={s.drawerEmail}>{email||"برای ورود ضربه بزن"}</Text></View>
   <ScrollView contentContainerStyle={{paddingVertical:8}}>
    {email&&item("👤","پروفایل","/profile")}
    {item("⚙️","تنظیمات","/coming")}
    {item("🎮","بازی‌ها","/menu")}
    {email&&item("💬","چت و میدان اجتماعی","/social")}
    {email&&item("🎧","ارتباط با پشتیبانی","/support")}
    {email&&item("👑","ارتباط با مدیر","/support")}
    {isAdmin&&item("🛡️","پنل مدیریت","/admin")}
    <View style={s.separator}/>
    {email?<Pressable style={s.drawerItem} onPress={logout}><Text style={s.drawerIcon}>↪</Text><Text style={[s.drawerLabel,{color:"#ff9d91"}]}>خروج از حساب</Text></Pressable>:item("🔐","ورود / ثبت‌نام","/auth")}
   </ScrollView>
   <Text style={s.drawerFooter}>ARENA PLAY  •  نسخه اجتماعی</Text>
  </View></View>}
 </View>;
}
const s=StyleSheet.create({
 page:{flex:1,backgroundColor:"#101411"},top:{paddingTop:56,paddingHorizontal:18,paddingBottom:16,flexDirection:"row",alignItems:"center",gap:12,borderBottomWidth:1,borderBottomColor:"#28352b"},
 hamb:{width:42,height:42,borderRadius:12,backgroundColor:"#202a22",alignItems:"center",justifyContent:"center"},hambText:{color:"#f2d58f",fontSize:24},
 brand:{color:"#e5bd63",fontSize:22,fontWeight:"900"},sub:{color:"#b9c3ba",fontSize:12},topCoin:{color:"#e5bd63",fontWeight:"800"},
 content:{padding:20,paddingBottom:40,gap:14},wallet:{backgroundColor:"#202a22",padding:18,borderRadius:14,gap:8},gold:{color:"#e5bd63",textAlign:"center"},
 auth:{padding:12,borderRadius:12,borderWidth:1,borderColor:"#d4aa52"},authText:{color:"#f2d58f",textAlign:"center",fontWeight:"800"},
 admin:{padding:16,borderRadius:13,backgroundColor:"#245b91"},adminText:{color:"#fff",textAlign:"center",fontWeight:"900",fontSize:17},
 social:{padding:17,borderRadius:16,backgroundColor:"#263654",borderWidth:1,borderColor:"#9b7c48"},socialText:{color:"#f5d894",textAlign:"center",fontWeight:"900",fontSize:16},
 support:{padding:15,borderRadius:14,backgroundColor:"#203d39",borderWidth:1,borderColor:"#4c8b7b"},supportText:{color:"#c7f5e8",textAlign:"center",fontWeight:"900",fontSize:15},
 managerContact:{padding:15,borderRadius:14,backgroundColor:"#3a3020",borderWidth:1,borderColor:"#a17d3d"},managerContactText:{color:"#f5d894",textAlign:"center",fontWeight:"900",fontSize:15},
 section:{color:"#aab6ab",fontSize:14,fontWeight:"800",marginTop:8,textAlign:"right"},gameGroup:{backgroundColor:"#172019",borderRadius:16,borderWidth:1,borderColor:"#344538",overflow:"hidden"},groupButton:{minHeight:62,flexDirection:"row",alignItems:"center",paddingHorizontal:16,gap:12},groupButtonOn:{backgroundColor:"#26372a"},groupIcon:{fontSize:22,width:30,textAlign:"center"},groupTitle:{color:"#e5eee4",fontSize:16,fontWeight:"800",flex:1,textAlign:"right"},groupTitleOn:{color:"#f2d58f"},chevron:{color:"#e5bd63",fontSize:25,paddingHorizontal:6},groupItems:{paddingHorizontal:10,paddingBottom:10,gap:8,borderTopWidth:1,borderTopColor:"#344538"},card:{backgroundColor:"#1b241e",borderWidth:1,borderColor:"#344538",padding:20,borderRadius:16,flexDirection:"row",alignItems:"center",gap:14},
 icon:{fontSize:25},title:{color:"#f5f5f0",fontSize:18,fontWeight:"700",flex:1},
 overlay:{...StyleSheet.absoluteFillObject,flexDirection:"row",zIndex:20},scrim:{...StyleSheet.absoluteFillObject,backgroundColor:"rgba(0,0,0,0.62)"},
 drawer:{width:"82%",maxWidth:340,height:"100%",backgroundColor:"#172019",paddingTop:52,borderTopRightRadius:20,borderBottomRightRadius:20,borderRightWidth:1,borderColor:"#40513f"},
 drawerHead:{padding:20,paddingBottom:22,backgroundColor:"#243329",borderBottomWidth:1,borderBottomColor:"#40513f"},avatar:{width:58,height:58,borderRadius:29,backgroundColor:"#b88c42",alignItems:"center",justifyContent:"center",marginBottom:12},avatarText:{color:"#172019",fontSize:25,fontWeight:"900"},
 drawerName:{color:"#f4d38b",fontSize:17,fontWeight:"900",textAlign:"left"},drawerEmail:{color:"#aab8ac",fontSize:12,marginTop:5,textAlign:"left"},
 drawerItem:{minHeight:54,flexDirection:"row",alignItems:"center",paddingHorizontal:22,gap:18},drawerIcon:{fontSize:21,width:28,textAlign:"center"},drawerLabel:{color:"#eef2e9",fontSize:15,fontWeight:"700",textAlign:"left"},
 separator:{height:1,backgroundColor:"#344438",marginHorizontal:18,marginVertical:8},drawerFooter:{color:"#748477",fontSize:10,textAlign:"center",padding:16}
});