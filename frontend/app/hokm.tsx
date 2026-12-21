import { Link } from "expo-router";
import { Text, View } from "react-native";
export default function HokmLobby(){return <View style={{flex:1,backgroundColor:"#121212",justifyContent:"center",padding:24,gap:18}}>
  <Text style={{color:"#e5bd58",fontSize:28,textAlign:"center",fontWeight:"bold"}}>بازی حکم</Text>
  <Text style={{color:"#ddd",textAlign:"center",lineHeight:28}}>میز حکم چهار نفره در حال آماده‌سازی است. اتصال اتاق و نوبت‌بندی باید پس از تکمیل RPCهای دیتابیس فعال شود.</Text>
  <Link href="/menu" style={{color:"#e5bd58",textAlign:"center"}}>بازگشت به منو</Link>
</View>}