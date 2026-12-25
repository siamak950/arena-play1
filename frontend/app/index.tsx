import React,{useEffect,useState} from "react";
import {ActivityIndicator,Modal,Pressable,StyleSheet,Text,View} from "react-native";
import {useRouter} from "expo-router";
import {supabase} from "../src/lib/supabase";

type Profile={username?:string|null;display_name?:string|null;coins?:number|null;role?:string|null;status?:string|null};
const links=[
 {label:"حساب من",icon:"👤",route:"/profile"},
 {label:"کیف پول سکه",icon:"▣",route:"/buy-coins"},
 {label:"پلیرها",icon:"♧",route:"/players"},
 {label:"پشتیبانی",icon:"✉",route:"/support"}
];

export default function Index(){
 const router=useRouter();
 const [profile,setProfile]=useState<Profile|null>(null);
 const [loading,setLoading]=useState(true);
 const [drawer,setDrawer]=useState(false);
 useEffect(()=>{
  let alive=true;
  const load=async()=>{
   const {data:{session}}=await supabase.auth.getSession();
   if(!session){if(alive)router.replace("/auth" as never);return;}
   const {data}=await supabase.from("game_profiles").select("username,display_name,coins,role,status").eq("id",session.user.id).maybeSingle();
   if(!alive)return;
   if(!data||data.status!=="active"){router.replace("/auth" as never);return;}
   setProfile(data as Profile);setLoading(false);
  };
  void load();
  const {data:{subscription}}=supabase.auth.onAuthStateChange(()=>{void load();});
  return()=>{alive=false;subscription.unsubscribe();};
 },[]);
 const go=(route:string)=>{setDrawer(false);router.push(route as never);};
 if(loading)return <View style={s.loading}><ActivityIndicator size="large" color="#e5c34d"/><Text style={s.loadingText}>در حال آماده‌سازی حساب…</Text></View>;
 return <View style={s.page}>
  <View style={s.header}>
   <Pressable onPress={()=>setDrawer(true)} style={s.menuButton}><Text style={s.menuText}>☰</Text></Pressable>
   <View style={s.headerSpacer}/>
   <View style={s.brandBox}><Text style={s.brand}>ARENA PLAY</Text><Text style={s.welcome}>خوش آمدی، {profile?.display_name||profile?.username||"بازیکن"}</Text></View>
   <View style={s.walletPill}><Text style={s.walletCoin}>◆</Text><Text style={s.walletSmall}>{Number(profile?.coins||0).toLocaleString("fa-IR")}</Text></View>
  </View>
  <View style={s.empty}>
   <Pressable onPress={()=>router.push("/hokm" as never)} style={s.gameCard}>
    <Text style={s.gameIcon}>🂡</Text>
    <View style={s.gameInfo}>
     <Text style={s.gameTitle}>حکم آنلاین</Text>
     <Text style={s.gameSubtitle}>بازی چهار نفره با کیف پول مرکزی Arena Play</Text>
    </View>
    <Text style={s.gameArrow}>‹</Text>
   </Pressable>
  </View>
  <Modal visible={drawer} transparent animationType="fade" onRequestClose={()=>setDrawer(false)}>
   <View style={s.modalRoot}>
    <Pressable style={s.shade} onPress={()=>setDrawer(false)}/>
    <View style={s.drawer}>
     <View style={s.drawerHeader}>
      <Text style={s.drawerBrand}>ARENA PLAY</Text>
      <Text style={s.drawerWelcome}>{profile?.display_name||profile?.username||"بازیکن"}</Text>
      <Pressable style={s.close} onPress={()=>setDrawer(false)}><Text style={s.closeText}>×</Text></Pressable>
     </View>
     <Text style={s.drawerCaption}>بخش‌های حساب</Text>
     {links.map(item=><Pressable key={item.route} style={s.drawerItem} onPress={()=>go(item.route)}><Text style={s.drawerIcon}>{item.icon}</Text><Text style={s.drawerLabel}>{item.label}</Text><Text style={s.arrow}>‹</Text></Pressable>)}
     {(profile?.role==="owner"||profile?.role==="manager")&&<Pressable style={s.drawerItem} onPress={()=>go("/admin")}><Text style={s.drawerIcon}>⚙</Text><Text style={s.drawerLabel}>مرکز مدیریت</Text><Text style={s.arrow}>‹</Text></Pressable>}
     <View style={s.divider}/>
     <Pressable style={s.logout} onPress={async()=>{setDrawer(false);await supabase.auth.signOut();router.replace("/auth" as never);}}><Text style={s.logoutText}>خروج از حساب</Text></Pressable>
    </View>
   </View>
  </Modal>
 </View>;
}
const s=StyleSheet.create({
 page:{flex:1,backgroundColor:"#101011"},
 loading:{flex:1,backgroundColor:"#101011",alignItems:"center",justifyContent:"center",gap:12},
 loadingText:{color:"#aaa",fontSize:13},
 header:{height:88,flexDirection:"row",alignItems:"center",paddingHorizontal:18,borderBottomWidth:1,borderBottomColor:"#302b20"},
 menuButton:{width:42,height:42,borderRadius:12,backgroundColor:"#242424",borderWidth:1,borderColor:"#414141",alignItems:"center",justifyContent:"center"},
 menuText:{fontSize:22,color:"#e5c34d"},
 headerSpacer:{flex:1},
 brandBox:{alignItems:"flex-end",marginRight:14},
 brand:{fontSize:23,fontWeight:"900",color:"#e5c34d",letterSpacing:.5},
 welcome:{fontSize:12,color:"#999",marginTop:4},
 walletPill:{height:42,minWidth:78,borderRadius:24,backgroundColor:"#302817",flexDirection:"row",alignItems:"center",justifyContent:"center",gap:7,paddingHorizontal:12},
 walletCoin:{fontSize:19,color:"#e5c34d",fontWeight:"900"},
 walletSmall:{fontSize:12,color:"#e5c34d",fontWeight:"800"},
 empty:{flex:1,justifyContent:"center",paddingHorizontal:18},
 gameCard:{minHeight:112,borderRadius:20,backgroundColor:"#1d261f",borderWidth:1,borderColor:"#9b7c3e",flexDirection:"row",alignItems:"center",padding:18,gap:14},
 gameIcon:{fontSize:42,color:"#e5c34d"},
 gameInfo:{flex:1,alignItems:"flex-end"},
 gameTitle:{fontSize:20,fontWeight:"900",color:"#f2d58f"},
 gameSubtitle:{fontSize:11,color:"#b9b1a0",marginTop:6,textAlign:"right"},
 gameArrow:{fontSize:32,color:"#d7b75d"},
 modalRoot:{flex:1,flexDirection:"row"},
 shade:{...StyleSheet.absoluteFillObject,backgroundColor:"#000b"},
 drawer:{width:"82%",maxWidth:350,backgroundColor:"#171717",paddingTop:48,paddingHorizontal:18,paddingBottom:25,borderRightWidth:1,borderColor:"#8a7130"},
 drawerHeader:{paddingBottom:22,borderBottomWidth:1,borderColor:"#393326",marginBottom:14},
 drawerBrand:{fontSize:24,fontWeight:"900",color:"#e5c34d"},
 drawerWelcome:{fontSize:12,color:"#aaa",marginTop:6},
 close:{position:"absolute",right:0,top:0,width:35,height:35,alignItems:"center",justifyContent:"center"},
 closeText:{fontSize:29,color:"#e5c34d"},
 drawerCaption:{fontSize:11,color:"#a28c4c",textAlign:"right",marginVertical:10},
 drawerItem:{height:52,borderRadius:13,backgroundColor:"#242424",borderWidth:1,borderColor:"#343434",flexDirection:"row",alignItems:"center",paddingHorizontal:12,marginBottom:9},
 drawerIcon:{width:38,fontSize:19,textAlign:"center",color:"#e5c34d"},
 drawerLabel:{flex:1,textAlign:"right",fontSize:14,fontWeight:"800",color:"#eee"},
 arrow:{fontSize:24,color:"#a58b43",marginLeft:6},
 divider:{height:1,backgroundColor:"#393326",marginVertical:16},
 logout:{padding:15,borderRadius:13,backgroundColor:"#3a2020",alignItems:"center"},
 logoutText:{color:"#ffb2a7",fontWeight:"800"}
});
