import React,{useEffect,useState} from "react";
import {ActivityIndicator,ImageBackground,Modal,Pressable,ScrollView,StyleSheet,Text,View} from "react-native";
import {useRouter} from "expo-router";
import {supabase} from "../src/lib/supabase";

type Profile={username?:string|null;display_name?:string|null;coins?:number|null;role?:string|null;status?:string|null};
const games=[
 {id:"solo-archery",title:"کماندار سه‌بعدی",subtitle:"تمرین تک‌نفره • ۱۰ تیر در هر راند",image:"https://images.unsplash.com/photo-1511512578047-dfb367046420?w=1200&q=90",live:true,icon:"🏹"},
 {id:"archer",title:"تیروکمان",subtitle:"بازی آنلاین تیراندازی",image:"https://images.unsplash.com/photo-1511512578047-dfb367046420?w=1200&q=90",live:true,icon:"🏹"},
 {id:"classic-archery",title:"کمانداران دوئل",subtitle:"رقابت آنلاین تیراندازی یک‌به‌یک",image:"https://images.unsplash.com/photo-1511512578047-dfb367046420?w=1200&q=90",live:true,icon:"🎯"},
 {id:"cups",title:"توپ و لیوان",subtitle:"حدس بزن توپ زیر کدام لیوان است",image:"https://images.unsplash.com/photo-1622543925917-763c34d1a86e?w=1200&q=90",live:false,icon:"🎯"},
 {id:"hokm",title:"حکم",subtitle:"بازی ورق چهار نفره",image:"https://images.unsplash.com/photo-1606167668584-78701c57f13d?w=1200&q=90",live:false,icon:"🂡"}
];
const upcoming=[{id:"dice",title:"تاس",icon:"🎲"},{id:"backgammon",title:"تخته‌نرد",icon:"⚄"},{id:"ludo",title:"منچ",icon:"▦"}];
const links=[
 {label:"حساب من",icon:"👤",route:"/profile"},
 {label:"کیف پول سکه",icon:"▣",route:"/buy-coins"},
 {label:"پلیرها",icon:"♧",route:"/players"},
 {label:"پشتیبانی",icon:"✉",route:"/support"}
];

export default function Index(){
 const router=useRouter();const [profile,setProfile]=useState<Profile|null>(null);const [loading,setLoading]=useState(true);const [drawer,setDrawer]=useState(false);
 useEffect(()=>{let alive=true;const load=async()=>{const {data:{session}}=await supabase.auth.getSession();if(!session){if(alive)router.replace("/auth" as never);return;}const {data}=await supabase.from("game_profiles").select("username,display_name,coins,role,status").eq("id",session.user.id).maybeSingle();if(!alive)return;if(!data||data.status!=="active"){router.replace("/auth" as never);return;}setProfile(data as Profile);setLoading(false);};void load();const {data:{subscription}}=supabase.auth.onAuthStateChange(()=>{void load()});return()=>{alive=false;subscription.unsubscribe();};},[]);
 const go=(route:string)=>{setDrawer(false);router.push(route as never);};
 if(loading)return <View style={s.loading}><ActivityIndicator size="large" color="#e5c34d"/><Text style={s.loadingText}>در حال آماده‌سازی Arena Play…</Text></View>;
 return <View style={s.page}>
  <ScrollView contentContainerStyle={s.content} showsVerticalScrollIndicator={false}>
   <View style={s.header}>
    <Pressable onPress={()=>setDrawer(true)} style={s.walletPill}><Text style={s.walletCoin}>₿</Text><Text style={s.walletSmall}>{Number(profile?.coins||0).toLocaleString("fa-IR")}</Text></Pressable>
    <View style={s.statusDot}/>
    <View style={s.headerSpacer}/>
    <View style={s.brandBox}><Text style={s.brand}>ARENA PLAY</Text><Text style={s.welcome}>خوش آمدی، {profile?.display_name||profile?.username||"بازیکن"}</Text></View>
   </View>
   {games.map(g=><Pressable key={g.id} onPress={()=>router.push((g.id==="solo-archery"?"/solo-archery":g.id==="archer"?"/archer":g.id==="classic-archery"?"/classic-archery":{pathname:"/coming",params:{game:g.id,title:g.title}}) as never)} style={s.heroCard}>
    <ImageBackground source={{uri:g.image}} resizeMode="cover" style={s.heroImage} imageStyle={s.heroImageStyle}>
     <View style={s.heroShade}/>
     <View style={s.heroTop}><View style={[s.liveBadge,!g.live&&{backgroundColor:"#555"}]}><Text style={s.liveText}>{g.live?"آنلاین ⚡":"به‌زودی"}</Text></View></View>
     <View style={s.heroBottom}><Text style={s.heroTitle}>{g.title}</Text><Text style={s.heroSubtitle}>{g.subtitle}</Text></View>
    </ImageBackground>
   </Pressable>)}
   <View style={s.upcomingRow}>{upcoming.map(item=><Pressable key={item.id} onPress={()=>router.push(({pathname:"/coming",params:{game:item.id,title:item.title}}) as never)} style={s.upcomingCard}><Text style={s.upcomingIcon}>{item.icon}</Text><Text style={s.upcomingTitle}>{item.title}</Text><Text style={s.upcomingSoon}>به‌زودی</Text></Pressable>)}</View>
   <View style={s.actions}>
    <Pressable style={s.actionButton} onPress={()=>go("/profile")}><Text style={s.actionText}>حساب من</Text><Text style={s.actionIcon}>👤</Text></Pressable>
    <Pressable style={s.actionButton} onPress={()=>go("/buy-coins")}><Text style={s.actionText}>کیف سکه</Text><Text style={s.actionIcon}>▣</Text></Pressable>
   </View>
  </ScrollView>
  <Modal visible={drawer} transparent animationType="fade" onRequestClose={()=>setDrawer(false)}>
   <View style={s.modalRoot}><Pressable style={s.shade} onPress={()=>setDrawer(false)}/><View style={s.drawer}>
    <View style={s.drawerHeader}><Text style={s.drawerBrand}>ARENA PLAY</Text><Text style={s.drawerWelcome}>خوش آمدی، {profile?.display_name||profile?.username||"بازیکن"}</Text><Pressable style={s.close} onPress={()=>setDrawer(false)}><Text style={s.closeText}>×</Text></Pressable></View>
    <Text style={s.drawerCaption}>بخش‌های حساب</Text>
    {links.map(item=><Pressable key={item.route} style={s.drawerItem} onPress={()=>go(item.route)}><Text style={s.drawerIcon}>{item.icon}</Text><Text style={s.drawerLabel}>{item.label}</Text><Text style={s.arrow}>‹</Text></Pressable>)}
    {(profile?.role==="owner"||profile?.role==="manager")&&<Pressable style={s.drawerItem} onPress={()=>go("/admin")}><Text style={s.drawerIcon}>⚙</Text><Text style={s.drawerLabel}>مرکز مدیریت</Text><Text style={s.arrow}>‹</Text></Pressable>}
    <Pressable style={s.drawerItem} onPress={()=>{setDrawer(false);router.push("/solo-archery" as never);}}><Text style={s.drawerIcon}>🎯</Text><Text style={s.drawerLabel}>کماندار سه‌بعدی</Text><Text style={s.arrow}>‹</Text></Pressable>
    <Pressable style={s.drawerItem} onPress={()=>{setDrawer(false);router.push("/archer" as never);}}><Text style={s.drawerIcon}>🏹</Text><Text style={s.drawerLabel}>کماندار آنلاین</Text><Text style={s.arrow}>‹</Text></Pressable>
    <Pressable style={s.drawerItem} onPress={()=>{setDrawer(false);router.push("/classic-archery" as never);}}><Text style={s.drawerIcon}>🎯</Text><Text style={s.drawerLabel}>کمانداران دوئل</Text><Text style={s.arrow}>‹</Text></Pressable>
    <View style={s.divider}/>
    <Pressable style={s.logout} onPress={async()=>{setDrawer(false);await supabase.auth.signOut();router.replace("/auth" as never);}}><Text style={s.logoutText}>خروج از حساب</Text></Pressable>
   </View></View>
  </Modal>
 </View>;
}
const s=StyleSheet.create({
 page:{flex:1,backgroundColor:"#101011"},content:{paddingHorizontal:18,paddingTop:24,paddingBottom:28},loading:{flex:1,backgroundColor:"#101011",alignItems:"center",justifyContent:"center",gap:12},loadingText:{color:"#aaa",fontSize:13},
 header:{height:88,flexDirection:"row",alignItems:"center",marginBottom:20},walletPill:{height:48,minWidth:82,borderRadius:26,backgroundColor:"#302817",flexDirection:"row",alignItems:"center",justifyContent:"center",gap:8,paddingHorizontal:13},walletCoin:{fontSize:24,color:"#e5c34d",fontWeight:"900"},walletSmall:{fontSize:12,color:"#e5c34d",fontWeight:"800"},statusDot:{width:10,height:10,borderRadius:8,backgroundColor:"#159a70",marginLeft:12},headerSpacer:{flex:1},brandBox:{alignItems:"flex-end"},brand:{fontSize:25,fontWeight:"900",color:"#e5c34d",letterSpacing:.5},welcome:{fontSize:13,color:"#999",marginTop:5},
 heroCard:{height:300,borderRadius:25,overflow:"hidden",marginBottom:18,borderWidth:1,borderColor:"#39352a",backgroundColor:"#171717"},heroImage:{flex:1,justifyContent:"space-between",padding:15},heroImageStyle:{borderRadius:24},heroShade:{...StyleSheet.absoluteFillObject,backgroundColor:"rgba(0,0,0,.37)"},heroTop:{flexDirection:"row",justifyContent:"flex-end"},liveBadge:{backgroundColor:"#e4c54b",borderRadius:18,paddingHorizontal:13,paddingVertical:7},liveText:{fontSize:11,color:"#17140a",fontWeight:"900"},heroBottom:{alignItems:"flex-end",paddingBottom:5},heroTitle:{fontSize:34,fontWeight:"900",color:"#fff",textShadowColor:"#000",textShadowRadius:10},heroSubtitle:{fontSize:15,color:"#eee",marginTop:5,textShadowColor:"#000",textShadowRadius:8},
 upcomingRow:{flexDirection:"row",gap:10,marginTop:2,marginBottom:20},upcomingCard:{flex:1,minHeight:132,borderRadius:19,backgroundColor:"#202020",borderWidth:1,borderColor:"#303030",alignItems:"center",justifyContent:"center",paddingVertical:12},upcomingIcon:{fontSize:29,color:"#777",opacity:.75,marginBottom:7},upcomingTitle:{fontSize:14,color:"#929292",fontWeight:"800"},upcomingSoon:{fontSize:11,color:"#656565",marginTop:9},
 actions:{flexDirection:"row",gap:12,marginBottom:8},actionButton:{flex:1,minHeight:78,borderRadius:19,borderWidth:1,borderColor:"#414141",backgroundColor:"#1b1b1b",flexDirection:"row",alignItems:"center",justifyContent:"center",gap:10},actionText:{fontSize:16,fontWeight:"900",color:"#f3f1ec"},actionIcon:{fontSize:22,color:"#e3c44c"},
 modalRoot:{flex:1,flexDirection:"row"},shade:{...StyleSheet.absoluteFillObject,backgroundColor:"#000b"},drawer:{width:"82%",maxWidth:350,backgroundColor:"#171717",paddingTop:48,paddingHorizontal:18,paddingBottom:25,borderRightWidth:1,borderColor:"#8a7130"},drawerHeader:{paddingBottom:22,borderBottomWidth:1,borderColor:"#393326",marginBottom:14},drawerBrand:{fontSize:24,fontWeight:"900",color:"#e5c34d"},drawerWelcome:{fontSize:12,color:"#aaa",marginTop:6},close:{position:"absolute",right:0,top:0,width:35,height:35,alignItems:"center",justifyContent:"center"},closeText:{fontSize:29,color:"#e5c34d"},drawerCaption:{fontSize:11,color:"#a28c4c",textAlign:"right",marginVertical:10},drawerItem:{height:52,borderRadius:13,backgroundColor:"#242424",borderWidth:1,borderColor:"#343434",flexDirection:"row",alignItems:"center",paddingHorizontal:12,marginBottom:9},drawerIcon:{width:38,fontSize:19,textAlign:"center",color:"#e5c34d"},drawerLabel:{flex:1,textAlign:"right",fontSize:14,fontWeight:"800",color:"#eee"},arrow:{fontSize:24,color:"#a58b43",marginLeft:6},divider:{height:1,backgroundColor:"#393326",marginVertical:16},logout:{padding:15,borderRadius:13,backgroundColor:"#3a2020",alignItems:"center"},logoutText:{color:"#ffb2a7",fontWeight:"800"}
});