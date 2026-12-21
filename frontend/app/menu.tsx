import { Link } from "expo-router";
import { ScrollView, StyleSheet, Text, View } from "react-native";
const games = [
  { title: "توپ و لیوان", route: "/cup", subtitle: "تکی و اتاق چندنفره" },
  { title: "بازی حکم", route: "/hokm", subtitle: "چهارنفره با ربات" },
  { title: "تخته نرد", route: "/coming-soon", subtitle: "به‌زودی" },
  { title: "منچ", route: "/coming-soon", subtitle: "به‌زودی" }
] as const;
export default function Menu() {
  return <ScrollView contentContainerStyle={s.page}>
    <Text style={s.brand}>ARENA PLAY</Text><Text style={s.caption}>میدان بازی تو</Text>
    <View style={s.balance}><Text style={s.small}>نسخه بازسازی و آزمایشی</Text><Text style={s.coins}>ARENA 🪙</Text></View>
    {games.map(g => <Link key={g.title} href={g.route as any} style={s.card}>
      <Text style={s.title}>{g.title}</Text><Text style={s.sub}>{g.subtitle}</Text>
    </Link>)}
    <Link href="/login" style={s.footer}>ورود به حساب</Link>\n    <Link href="/profile" style={s.footer}>پروفایل و تنظیمات</Link>
  </ScrollView>;
}
const s = StyleSheet.create({
 page:{flexGrow:1,backgroundColor:"#121212",padding:22,paddingTop:55,alignItems:"stretch",gap:14},
 brand:{color:"#e5bd58",fontSize:30,fontWeight:"900",textAlign:"center"},
 caption:{color:"#aaa",textAlign:"center",marginBottom:15},
 balance:{backgroundColor:"#202820",borderColor:"#b58b32",borderWidth:1,borderRadius:16,padding:18,alignItems:"center"},
 small:{color:"#aaa"},coins:{color:"#e5bd58",fontSize:25,fontWeight:"bold"},
 card:{backgroundColor:"#222",borderRadius:14,padding:18,borderWidth:1,borderColor:"#383838"},
 title:{color:"#fff",fontSize:20,fontWeight:"bold",textAlign:"right"},
 sub:{color:"#aaa",textAlign:"right",marginTop:5},footer:{color:"#e5bd58",textAlign:"center",padding:15}
});