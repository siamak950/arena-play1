import { Link } from "expo-router";
import { Text, View } from "react-native";
export default function ComingSoon(){return <View style={{flex:1,backgroundColor:"#121212",alignItems:"center",justifyContent:"center",gap:20}}><Text style={{color:"#e5bd58",fontSize:24}}>به‌زودی در آرنا</Text><Link href="/menu" style={{color:"white"}}>بازگشت به منو</Link></View>}