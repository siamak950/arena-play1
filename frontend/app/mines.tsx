import React from "react";
import {Platform,Pressable,StyleSheet,Text,View} from "react-native";
import {useRouter} from "expo-router";
import {WebView} from "react-native-webview";
import {supabase} from "../src/lib/supabase";
const GAME_URL="https://siamak950.github.io/arena-play1/mines.html";
const BrowserFrame:any="iframe";
export default function MinesGame(){
 const router=useRouter();const [sessionScript,setSessionScript]=React.useState<string|undefined>();
 React.useEffect(()=>{if(Platform.OS==="web")return;let live=true;(async()=>{const {data}=await supabase.auth.getSession();if(!live)return;const safe=JSON.stringify(JSON.stringify(data.session));setSessionScript("try{localStorage.setItem('sb-picnglvztaremrbbcxii-auth-token',"+safe+");}catch(e){} true;");})();return()=>{live=false;};},[]);
 return <View style={s.page}>
  <View style={s.header}>
   <Pressable onPress={()=>router.back()} style={s.back}><Text style={s.backText}>‹ بازگشت</Text></Pressable>
   <Text style={s.title}>مین‌یاب سکه‌ای</Text><View style={s.spacer}/>
  </View>
  {Platform.OS==="web"
   ? <BrowserFrame title="مین‌یاب سکه‌ای" src={GAME_URL} style={s.frame}/>
   : <WebView source={{uri:GAME_URL}} style={s.frame} javaScriptEnabled domStorageEnabled originWhitelist={["https://*"]} allowsInlineMediaPlayback mediaPlaybackRequiresUserAction={false} setSupportMultipleWindows={false} injectedJavaScriptBeforeContentLoaded={sessionScript} key={sessionScript?"authenticated":"waiting"}/>
  }
 </View>;
}
const s=StyleSheet.create({page:{flex:1,backgroundColor:"#dfe7ea"},header:{height:52,backgroundColor:"#152b35",flexDirection:"row",alignItems:"center",paddingHorizontal:12,gap:12},back:{paddingVertical:8,paddingHorizontal:12,backgroundColor:"#2f6874",borderRadius:9},backText:{color:"#fff",fontWeight:"700"},title:{color:"#f2b32c",fontSize:16,fontWeight:"900"},spacer:{flex:1},frame:{flex:1,width:"100%",borderWidth:0,backgroundColor:"#dfe7ea"}});
