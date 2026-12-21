import { useEffect, useReducer } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { useRouter } from "expo-router";

type Suit="♠"|"♥"|"♦"|"♣";
type Card={suit:Suit;rank:number};
type Played={seat:number;card:Card};
type State={hands:Card[][];trick:Played[];turn:number;trump:Suit|null;scores:[number,number];status:"pick"|"playing"|"trickDone"|"finished";message:string};
const suits:Suit[]=["♠","♥","♦","♣"];
const labels=["۲","۳","۴","۵","۶","۷","۸","۹","۱۰","سرباز","بی‌بی","شاه","آس"];
const makeDeck=():Card[]=>suits.flatMap(s=>Array.from({length:13},(_,i)=>({suit:s,rank:i+2})));
const shuffle=<T,>(a:T[]):T[]=>{const x=[...a];for(let i=x.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[x[i],x[j]]=[x[j],x[i]];}return x;};
const team=(seat:number)=>seat%2===0?0:1;
const rank=(c:Card)=>c.rank;
function chooseBot(hand:Card[],trick:Played[],trump:Suit):Card{
 const lead=trick[0]?.card.suit;
 const legal=lead&&hand.some(c=>c.suit===lead)?hand.filter(c=>c.suit===lead):hand;
 return [...legal].sort((a,b)=>rank(a)-rank(b))[0];
}
function winner(trick:Played[],trump:Suit):number{
 const lead=trick[0].card.suit;
 const best=[...trick].sort((a,b)=>{
  const av=a.card.suit===trump?2:a.card.suit===lead?1:0;
  const bv=b.card.suit===trump?2:b.card.suit===lead?1:0;
  return bv-av||rank(b.card)-rank(a.card);
 })[0];
 return best.seat;
}
function reducer(st:State,action:{type:string;seat?:number;card?:Card;trump?:Suit}):State{
 if(action.type==="TRUMP"&&action.trump)return {...st,trump:action.trump,status:"playing",turn:0,message:"خال حکم انتخاب شد. کارتت را بازی کن."};
 if(action.type==="PLAY"&&action.seat===st.turn&&action.card&&st.status==="playing"&&st.trump){
  const hand=st.hands[action.seat];const lead=st.trick[0]?.card.suit;
  if(lead&&hand.some(c=>c.suit===lead)&&action.card.suit!==lead)return {...st,message:"باید از خال شروع‌شده بازی کنی."};
  const hands=st.hands.map((h,i)=>i===action.seat?h.filter(c=>!(c.suit===action.card!.suit&&c.rank===action.card!.rank)):h);
  const trick=[...st.trick,{seat:action.seat,card:action.card}];
  if(trick.length===4)return {...st,hands,trick,status:"trickDone",message:`دست کامل شد. برنده: ${["شما","حریف راست","یار شما","حریف چپ"][winner(trick,st.trump)]}`};
  return {...st,hands,trick,turn:(action.seat+1)%4,message:action.seat===0?"کارت شما ثبت شد.":""};
 }
 if(action.type==="NEXT"&&st.status==="trickDone"&&st.trump){
  const w=winner(st.trick,st.trump);const scores:[number,number]=[...st.scores];scores[team(w)]++;
  if(scores[0]+scores[1]===13)return {...st,scores,status:"finished",message:scores[0]>scores[1]?"تیم شما این دور را برد!":"این دور را حریف برد."};
  return {...st,scores,trick:[],turn:w,status:"playing",message:`امتیاز دست: شما ${scores[0]} - حریف ${scores[1]}`};
 }
 if(action.type==="RESET")return initial();
 return st;
}
function initial():State{return {hands:[[],[],[],[]],trick:[],turn:0,trump:null,scores:[0,0],status:"pick",message:"خال حکم را انتخاب کن."};}
function deal():State{const deck=shuffle(makeDeck());return {...initial(),hands:[0,1,2,3].map(i=>deck.slice(i*13,(i+1)*13))};}
const cardName=(c:Card)=>labels[c.rank-2]+c.suit;
const red=(s:Suit)=>s==="♥"||s==="♦";
export default function Hokm(){
 const router=useRouter();const [state,dispatch]=useReducer(reducer,undefined,deal);
 useEffect(()=>{if(state.status==="playing"&&state.turn!==0&&state.trump){const t=setTimeout(()=>{const c=chooseBot(state.hands[state.turn],state.trick,state.trump!);dispatch({type:"PLAY",seat:state.turn,card:c});},650);return()=>clearTimeout(t);}},[state]);
 useEffect(()=>{if(state.status==="trickDone"){const t=setTimeout(()=>dispatch({type:"NEXT"}),1250);return()=>clearTimeout(t);}},[state.status,state.trick]);
 const names=["شما","حریف راست","یار شما","حریف چپ"];
 return <ScrollView contentContainerStyle={s.page}>
  <Pressable onPress={()=>router.back()}><Text style={s.back}>‹ بازگشت</Text></Pressable>
  <Text style={s.title}>حکم چهار نفره</Text>
  <View style={s.score}><Text style={s.scoreText}>تیم شما {state.scores[0]}  :  {state.scores[1]} حریف</Text></View>
  {state.status==="pick"&&<View style={s.panel}><Text style={s.info}>خال حکم را انتخاب کن</Text><View style={s.suits}>{suits.map(suit=><Pressable key={suit} onPress={()=>dispatch({type:"TRUMP",trump:suit})} style={s.suitButton}><Text style={[s.suitText,red(suit)&&s.red]}>{suit}</Text></Pressable>)}</View></View>}
  {state.status!=="pick"&&<View style={s.table}>
   <Text style={s.player}>{names[2]} • {state.hands[2].length} کارت</Text>
   <View style={s.middle}><Text style={s.playerSide}>{names[3]} • {state.hands[3].length}</Text><View style={s.trick}>
    {state.trick.map(p=><View key={p.seat} style={s.played}><Text style={[s.playedCard,red(p.card.suit)&&s.red]}>{cardName(p.card)}</Text><Text style={s.playedBy}>{names[p.seat]}</Text></View>)}
    {state.trick.length===0&&<Text style={s.empty}>کارت‌ها اینجا بازی می‌شوند</Text>}
   </View><Text style={s.playerSide}>{names[1]} </Text></View>
   <Text style={s.player}>{names[2]} • {state.hands[2].length} کارت</Text>
  </View>}
  <Text style={s.info}>{state.message}</Text>
  {state.status!=="pick"&&<><Text style={s.handTitle}>دست شما • حکم {state.trump}</Text><View style={s.hand}>{state.hands[0].slice().sort((a,b)=>suits.indexOf(a.suit)-suits.indexOf(b.suit)||a.rank-b.rank).map(c=><Pressable key={c.suit+c.rank} disabled={state.turn!==0||state.status!=="playing"} onPress={()=>dispatch({type:"PLAY",seat:0,card:c})} style={[s.card,state.turn!==0&&s.disabled]}><Text style={[s.cardText,red(c.suit)&&s.red]}>{cardName(c)}</Text></Pressable>)}</View></>}
  {state.status==="finished"&&<Pressable style={s.restart} onPress={()=>dispatch({type:"RESET"})}><Text style={s.restartText}>دور جدید</Text></Pressable>}
  <Text style={s.note}>حکم آزمایشی در برابر سه ربات • بازی محلی</Text>
 </ScrollView>;
}
const s=StyleSheet.create({
 page:{flexGrow:1,backgroundColor:"#101411",padding:18,paddingTop:54,gap:15},back:{color:"#e5bd63",fontSize:16},title:{color:"#e5bd63",fontSize:28,fontWeight:"900",textAlign:"center"},score:{backgroundColor:"#202a22",padding:13,borderRadius:13},scoreText:{color:"#f2d48a",textAlign:"center",fontWeight:"800",fontSize:17},panel:{backgroundColor:"#1b281f",padding:20,borderRadius:18,marginTop:25},info:{color:"#e6d39e",textAlign:"center",fontSize:16,lineHeight:25},suits:{flexDirection:"row",justifyContent:"space-around",marginTop:18},suitButton:{width:55,height:55,borderRadius:14,backgroundColor:"#e9e7dc",alignItems:"center",justifyContent:"center"},suitText:{fontSize:32,color:"#151515"},red:{color:"#c52f37"},table:{backgroundColor:"#183523",borderRadius:24,borderWidth:5,borderColor:"#526c43",padding:15,minHeight:300,justifyContent:"space-between"},player:{color:"#d5e0d1",textAlign:"center",fontWeight:"700"},middle:{flexDirection:"row",alignItems:"center",justifyContent:"space-between",minHeight:150},playerSide:{color:"#d5e0d1",fontSize:11,width:45,textAlign:"center"},trick:{flex:1,minHeight:135,flexDirection:"row",flexWrap:"wrap",alignItems:"center",justifyContent:"center",gap:8},played:{backgroundColor:"#f2f0e7",borderRadius:8,padding:9,minWidth:48,alignItems:"center"},playedCard:{fontSize:17,color:"#111",fontWeight:"800"},playedBy:{fontSize:9,color:"#333"},empty:{color:"#9cb29c",fontSize:12},handTitle:{color:"#e5bd63",fontSize:16,textAlign:"center",fontWeight:"700"},hand:{flexDirection:"row",flexWrap:"wrap",justifyContent:"center",gap:7},card:{backgroundColor:"#f4f1e8",borderRadius:8,width:54,height:72,alignItems:"center",justifyContent:"center",borderWidth:1,borderColor:"#b7b3a5"},disabled:{opacity:.65},cardText:{color:"#171717",fontWeight:"900",fontSize:15},restart:{backgroundColor:"#d4aa52",padding:16,borderRadius:12},restartText:{color:"#17150e",fontWeight:"900",textAlign:"center"},note:{color:"#849186",textAlign:"center",fontSize:11,marginVertical:8}
});
