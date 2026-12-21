import { Link } from "expo-router";
import { Text, View } from "react-native";
export default function Profile(){return <View style={{flex:1,backgroundColor:"#121212",justifyContent:"center",padding:24,gap:18}}>
  <Text style={{color:"#e5bd58",fontSize:26,textAlign:"center"}}>حساب کاربری</Text>
  <Text style={{color:"#ddd",textAlign:"center"}}>ورود و پروفایل به سرویس احراز هویت Supabase متصل خواهد شد.</Text>
  <Link href="/menu" style={{color:"#e5bd58",textAlign:"center"}}>بازگشت</Link>
</View>}