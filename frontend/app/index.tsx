import React,{useEffect,useState} from "react";
import {ActivityIndicator,ImageBackground,Modal,Pressable,ScrollView,StyleSheet,Text,View} from "react-native";
import {useRouter} from "expo-router";
import {supabase} from "../src/lib/supabase";

type Profile={username?:string|null;display_name?:string|null;coins?:number|null;role?:string|null;status?:string|null};
const games=[
 {id:"archer",title:"کماندار آنلاین",subtitle:"رقابت تیراندازی زنده",image:"https://images.unsplash.com/photo-1511512578047-dfb367046420?w=1200&q=85",live:true,icon:"🏹"},
 {id:"cups",title:"توپ و لیوان",subtitle:"بازی تمرکز و شانس",image:"https://images.unsplash.com/photo-1518544806352-4c0f5f8f6f7a?w=1200&q=85",live:false,icon:"🟡"},
 {id:"hokm",title:"حکم",subtitle:"بازی ورق چهار نفره",image:"https://images.unsplash.com/photo-1606503153255-59d8b8b6f4f2?w=1200&q=85",live:false,icon:"🂡"},
 {id:"mines",title:"مین‌یاب",subtitle:"بازی هیجان و دقت",image:"https://images.unsplash.com/photo-1518709268805-4e9042af9f23?w=1200&q=85",live:false,icon:"💣"}
];
const menu=[{label:"صفحه اصلی",icon:"⌂",route:"/"},{label:"کیف پول سکه",icon:"◈",route:"/buy-coins"},{label:"حساب من",icon:"◉",route:"/profile"},{label:"پلیرها و هدیه سکه",icon:"♧",route:"/players"},{label:"پشتیبانی",icon:"✉",route:"/support"}];

export default function Index(){
 const router=useRouter();const [profile,setProfile]=useState<Profile|null>(null);const [loading,setLoading]=useState(true);const [drawer,setDrawer]=useState(false);
 useEffect(()=>{let alive=true;const load=async()=>{const {data:{session}}=await supabase.auth.getSession();if(!session){if(alive)router.replace("/auth" as never);return;}const {data}=await supabase.from("game_profiles").select("username,display_name,coins,role,status").eq("id",session.user.id).maybeSingle();if(!alive)return;if(!data||data.status!=="active"){router.replace("/auth" as never);return;}setProfile(data as Profile);setLoading(false);};void load();const {data:{subscription}}=supabase.auth.onAuthStateChange(()=>{void load()});return()=>{alive=false;subscription.unsubscribe();};},[]);
 const go=(route:string)=>{setDrawer(false);if(route==="/")return;router.push(route as never);};
 if(loading)return <View style={s.loading}><ActivityIndicator size="large" color="#e2bd59"/><Text style={s.muted}>در حال آماده‌سازی میدان بازی…</Text></View>;
 return <View style={s.page}>
  <ScrollView contentContainerStyle={s.content} showsVerticalScrollIndicator={false}>
   <View style={s.top}>
    <Pressable onPress={()=>setDrawer(true)} style={s.menuBtn}><Text style={s.menuIcon}>☰</Text></Pressable>
    <View style={s.brand}><Text style={s.brandTitle}>ARENA PLAY</Text><Text style={s.welcome}>خوش آمدی، {profile?.display_name||profile?.username||"بازیکن"}</Text></View>
    <View style={s.online}><View style={s.dot}/><Text style={s.onlineText}>آنلاین</Text></View>
   </View>
   <View style={s.wallet}>
    <View><Text style={s.walletLabel}>کیف پول مشترک Arena Play</Text><Text style={s.walletAmount}>{Number(profile?.coins||0).toLocaleString("fa-IR")} <Text style={s.coin}>◉</Text></Text><Text style={s.walletHint}>موجودی یکپارچه در تمام بازی‌ها</Text></View>
    <Pressable onPress={()=>router.push("/buy-coins" as never)} style={s.walletAction}><Text style={s.walletActionText}>＋</Text><Text style={s.walletActionLabel}>افزایش سکه</Text></Pressable>
   </View>
   <View style={s.sectionHead}><View><Text style={s.sectionTitle}>بازی‌ها</Text><Text style={s.sectionSub}>یک بازی انتخاب کن و وارد رقابت شو</Text></View><Text style={s.count}>{games.length.toLocaleString("fa-IR")} بازی</Text></View>
   {games.map(g=><Pressable key={g.id} onPress={()=>g.live?router.push("/archer" as never):router.push("/coming" as never)} style={s.gameCard}>
    <ImageBackground source={{uri:g.image}} resizeMode="cover" style={s.gameImage} imageStyle={s.gameImageStyle}>
     <View style={s.imageShade}/><View style={s.gameTop}><View style={[s.badge,!g.live&&s.badgeSoon]}><Text style={s.badgeText}>{g.live?"●  آنلاین":"به‌زودی"}</Text></View><Text style={s.gameIcon}>{g.icon}</Text></View>
     <View style={s.gameInfo}><Text style={s.gameTitle}>{g.title}</Text><Text style={s.gameSubtitle}>{g.subtitle}</Text></View>
     <View style={s.enter}><Text style={s.enterText}>{g.live?"ورود به بازی  ←":"به‌زودی"}</Text></View>
    </ImageBackground>
   </Pressable>)}
   <View style={s.footer}><Text style={s.footerText}>ARENA PLAY  •  میدان رقابت دوستانه</Text></View>
  </ScrollView>
  <Modal visible={drawer} transparent animationType="fade" onRequestClose={()=>setDrawer(false)}>
   <View style={s.modalRoot}><Pressable style={s.shade} onPress={()=>setDrawer(false)}/><View style={s.drawer}>
    <View style={s.drawerHead}><Text style={s.drawerBrand}>ARENA PLAY</Text><Text style={s.drawerUser}>@{profile?.username||"player"}</Text><Pressable onPress={()=>setDrawer(false)} style={s.close}><Text style={s.closeText}>×</Text></Pressable></View>
    <Text style={s.menuCaption}>منوی اصلی</Text>
    {menu.map(item=><Pressable key={item.route} onPress={()=>go(item.route)} style={s.menuItem}><Text style={s.menuItemIcon}>{item.icon}</Text><Text style={s.menuItemText}>{item.label}</Text><Text style={s.chevron}>‹</Text></Pressable>)}
    {(profile?.role==="owner"||profile?.role==="manager")&&<Pressable onPress={()=>go("/admin")} style={s.menuItem}><Text style={s.menuItemIcon}>⚙</Text><Text style={s.menuItemText}>مرکز مدیریت</Text><Text style={s.chevron}>‹</Text></Pressable>}
    <View style={s.drawerDivider}/><Text style={s.menuCaption}>بازی‌ها</Text>
    {games.map(g=><Pressable key={g.id} onPress={()=>{setDrawer(false);router.push((g.live?"/archer":"/coming") as never)}} style={s.menuItem}><Text style={s.menuItemIcon}>{g.icon}</Text><Text style={s.menuItemText}>{g.title}</Text><Text style={s.chevron}>‹</Text></Pressable>)}
    <Pressable onPress={async()=>{setDrawer(false);await supabase.auth.signOut();router.replace("/auth" as never);}} style={s.logout}><Text style={s.logoutText}>خروج از حساب</Text></Pressable>
   </View></View>
  </Modal>
 </View>;
}
const s=StyleSheet.create({
 page:{flex:1,backgroundColor:"#101011"},content:{padding:18,paddingTop:22,paddingBottom:34},loading:{flex:1,backgroundColor:"#101011",alignItems:"center",justifyContent:"center",gap:14},muted:{color:"#aaa"},
 top:{flexDirection:"row",alignItems:"center",gap:12,marginBottom:22},menuBtn:{width:48,height:48,borderRadius:15,backgroundColor:"#252323",borderWidth:1,borderColor:"#4c4327",alignItems:"center",justifyContent:"center"},menuIcon:{fontSize:25,color:"#e5c34d"},brand:{flex:1},brandTitle:{fontSize:24,fontWeight:"900",color:"#e5c34d",letterSpacing:1},welcome:{color:"#a9a9a9",fontSize:12,marginTop:3},online:{flexDirection:"row",alignItems:"center",gap:6,backgroundColor:"#29251a",borderRadius:20,paddingHorizontal:12,paddingVertical:8},dot:{width:8,height:8,borderRadius:5,backgroundColor:"#27c58a"},onlineText:{color:"#f0d56c",fontWeight:"800",fontSize:11},
 wallet:{flexDirection:"row",alignItems:"center",justifyContent:"space-between",padding:17,borderRadius:20,borderWidth:1,borderColor:"#79652d",backgroundColor:"#242219",marginBottom:25},walletLabel:{fontSize:12,color:"#c8b87b"},walletAmount:{fontSize:27,fontWeight:"900",color:"#f2d15d",marginTop:5},coin:{fontSize:20,color:"#e5bd4a"},walletHint:{fontSize:10,color:"#92908a",marginTop:3},walletAction:{backgroundColor:"#d9b746",borderRadius:14,paddingHorizontal:14,paddingVertical:10,alignItems:"center"},walletActionText:{fontSize:20,color:"#17140b",fontWeight:"900"},walletActionLabel:{fontSize:10,color:"#17140b",fontWeight:"900"},
 sectionHead:{flexDirection:"row",justifyContent:"space-between",alignItems:"center",marginBottom:13},sectionTitle:{fontSize:22,fontWeight:"900",color:"#fff"},sectionSub:{fontSize:11,color:"#888",marginTop:4},count:{fontSize:11,color:"#d9bb57",backgroundColor:"#29251a",paddingHorizontal:10,paddingVertical:6,borderRadius:20},
 gameCard:{height:205,borderRadius:22,overflow:"hidden",marginBottom:15,borderWidth:1,borderColor:"#4a4127",backgroundColor:"#222"},gameImage:{flex:1,justifyContent:"space-between",padding:15},gameImageStyle:{borderRadius:21},imageShade:{...StyleSheet.absoluteFillObject,backgroundColor:"rgba(0,0,0,.46)"},gameTop:{flexDirection:"row",justifyContent:"space-between",alignItems:"center"},badge:{backgroundColor:"#e2c34e",borderRadius:18,paddingHorizontal:11,paddingVertical:6},badgeSoon:{backgroundColor:"#444"},badgeText:{fontSize:10,fontWeight:"900",color:"#17140b"},gameIcon:{fontSize:28,color:"#f3d45c"},gameInfo:{alignItems:"flex-end"},gameTitle:{fontSize:27,fontWeight:"900",color:"#fff",textShadowColor:"#000",textShadowRadius:8},gameSubtitle:{fontSize:12,color:"#f0eee7",marginTop:4,textShadowColor:"#000",textShadowRadius:8},enter:{alignSelf:"flex-start",backgroundColor:"#171717bb",borderRadius:12,paddingHorizontal:12,paddingVertical:7,borderWidth:1,borderColor:"#d0b14d"},enterText:{fontSize:11,color:"#f2d15d",fontWeight:"900"},
 footer:{alignItems:"center",paddingVertical:20,borderTopWidth:1,borderTopColor:"#393326",marginTop:6},footerText:{fontSize:10,color:"#756c50",letterSpacing:1},
 modalRoot:{flex:1,flexDirection:"row"},shade:{...StyleSheet.absoluteFillObject,backgroundColor:"#000a"},drawer:{width:"82%",maxWidth:350,backgroundColor:"#171717",paddingTop:42,paddingHorizontal:17,paddingBottom:24,borderRightWidth:1,borderColor:"#7a642a"},drawerHead:{paddingBottom:20,borderBottomWidth:1,borderColor:"#383226",marginBottom:15},drawerBrand:{fontSize:22,fontWeight:"900",color:"#e5c34d"},drawerUser:{fontSize:12,color:"#999",marginTop:5},close:{position:"absolute",right:0,top:0,width:32,height:32,alignItems:"center",justifyContent:"center"},closeText:{fontSize:28,color:"#e4c34d"},menuCaption:{fontSize:11,color:"#8e8156",marginVertical:8,textAlign:"right"},menuItem:{minHeight:49,flexDirection:"row",alignItems:"center",paddingHorizontal:10,borderRadius:12,backgroundColor:"#222",marginBottom:7,borderWidth:1,borderColor:"#34312a"},menuItemIcon:{width:36,fontSize:19,color:"#e2c34d",textAlign:"center"},menuItemText:{flex:1,color:"#eee",fontSize:13,fontWeight:"700",textAlign:"right"},chevron:{fontSize:24,color:"#9e8841"},drawerDivider:{height:1,backgroundColor:"#403824",marginVertical:12},logout:{marginTop:"auto",padding:14,backgroundColor:"#3a2020",borderRadius:12,alignItems:"center"},logoutText:{color:"#ffb2a7",fontWeight:"800"}
});