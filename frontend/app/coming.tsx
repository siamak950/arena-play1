import { View, Text, Pressable } from "react-native";
import { useRouter } from "expo-router";
export default function Coming() { const r=useRouter(); return <View style={{flex:1,backgroundColor:"#101411",justifyContent:"center",alignItems:"center",padding:25}}><Text style={{color:"#e5bd63",fontSize:24}}>به‌زودی</Text><Text style={{color:"white",margin:20}}>این بازی هنوز فعال نشده است.</Text><Pressable onPress={()=>r.replace("/menu")}><Text style={{color:"#e5bd63"}}>بازگشت به منو</Text></Pressable></View>; }
