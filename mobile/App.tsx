import React, { useState } from "react";
import { Button, SafeAreaView, Text, TextInput } from "react-native";
import * as SecureStore from "expo-secure-store";

const API = process.env.EXPO_PUBLIC_API_URL!;
type Session = { access_token: string; refresh_token: string; expires_at?: number };

async function request(path: string, init: RequestInit = {}, token?: string) {
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    ...(init.headers as Record<string, string> || {}),
  };
  if (token) headers.Authorization = `Bearer ${token}`;
  const r = await fetch(`${API}${path}`, { ...init, headers });
  const body = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(body.detail || "request failed");
  return body;
}

export default function App() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [message, setMessage] = useState("");

  async function login() {
    try {
      const x = await request("/auth/login", {
        method: "POST", body: JSON.stringify({ email, password }),
      });
      const s: Session | null = x.session;
      if (!s) throw new Error("Verify your email before signing in");
      await SecureStore.setItemAsync("session", JSON.stringify(s));
      const me = await request("/me", {}, s.access_token);
      setMessage(`Signed in. Coins: ${me.balance}`);
    } catch (e) { setMessage((e as Error).message); }
  }

  async function signup() {
    try {
      const x = await request("/auth/signup", {
        method: "POST", body: JSON.stringify({ email, password }),
      });
      if (!x.session) setMessage("Check your email, confirm the account, then sign in.");
      else {
        await SecureStore.setItemAsync("session", JSON.stringify(x.session));
        setMessage("Account created");
      }
    } catch (e) { setMessage((e as Error).message); }
  }

  return (
    <SafeAreaView style={{ padding: 24, gap: 12 }}>
      <TextInput autoCapitalize="none" placeholder="Email" value={email}
        onChangeText={setEmail} keyboardType="email-address" />
      <TextInput placeholder="Password" value={password}
        onChangeText={setPassword} secureTextEntry />
      <Button title="Create account" onPress={signup} />
      <Button title="Sign in" onPress={login} />
      <Text>{message}</Text>
    </SafeAreaView>
  );
}
