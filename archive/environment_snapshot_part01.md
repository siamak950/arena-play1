# Environment snapshot part 01

Original command:
```bash
cd /app && cat frontend/package.json | head -50 && cat frontend/app.json && cat frontend/app/_layout.tsx && cat frontend/src/theme.ts | head -60 && ls frontend/src/utils frontend/assets/* && cat backend/requirements.txt | grep -i -E "supabase|httpx|motor|fastapi"; cd backend && python -c "
import os,httpx
from dotenv import load_dotenv; load_dotenv('.env')
u=os.environ.get('SUPABASE_URL');k=os.environ.get('SUPABASE_SECRET_KEY')
print('url set',bool(u),'key set',bool(k))
r=httpx.get(u+'/rest/v1/',headers={'apikey':k,'Authorization':'Bearer '+k},timeout=15)
print(r.status_code); import json
try:
  d=r.json(); print(list(d.get('paths',{}).keys())[:60])
except Exception as e: print(r.text[:300])
"
```

## Captured output

### frontend/package.json (first 50 lines)
- name: frontend
- main: expo-router/entry
- version: 1.0.0
- scripts:
  - preinstall: ./scripts/cmd-guard.js --preinstall
  - start: expo start
  - reset-project: node ./scripts/reset-project.js
  - android: expo start --android
  - ios: expo start --ios
  - web: expo start --web
  - lint: expo lint
- dependencies:
  - @expo/metro-runtime 58.0.19
  - @react-native-async-storage/async-storage 2.2.0
  - @tanstack/react-query 5.102.8
  - date-fns 4.1.0
  - dayjs 1.11.13
  - expo 58.1.2
  - expo-blur 58.0.6
  - expo-constants 58.0.16
  - expo-font 58.0.12
  - expo-haptics 58.0.8
  - expo-image 58.0.19
  - expo-linear-gradient 58.0.4
  - expo-router 58.0.35
  - expo-secure-store 58.0.4
  - expo-splash-screen 58.0.15
  - expo-status-bar 58.0.6
  - expo-system-ui 58.0.7
  - expo-web-browser 58.1.0
  - react 19.3.0
  - react-dom 19.3.0
  - react-native 0.88.2
  - react-native-dotenv 3.4.11
  - react-native-gesture-handler 3.3.0
  - react-native-keyboard-controller 1.22.7
  - react-native-reanimated 4.7.1
  - react-native-safe-area-context 5.11.1
  - react-native-screens 4.31.0
  - react-native-web 0.21.4
  - react-native-webview 14.0.1
  - react-native-worklets 0.13.0

### frontend/app.json
```json
{
  "expo": {
    "name": "frontend",
    "slug": "frontend",
    "version": "1.0.0",
    "orientation": "portrait",
    "icon": "./assets/images/icon.png",
    "scheme": "frontend",
    "userInterfaceStyle": "automatic",
    "ios": {
      "supportsTablet": true,
      "bundleIdentifier": "com.emergent.arenaplay.bef3c2"
    },
    "android": {
      "adaptiveIcon": {
        "foregroundImage": "./assets/images/adaptive-icon.png",
        "backgroundColor": "#000000"
      },
      "package": "com.emergent.arenaplay.bef3c2"
    },
    "web": {
      "bundler": "metro",
      "output": "single",
      "favicon": "./assets/images/favicon.png"
    },
    "plugins": [
      "expo-router",
      [
        "expo-splash-screen",
        {
          "image": "./assets/images/splash-image.png",
          "imageWidth": 200,
          "resizeMode": "contain",
          "backgroundColor": "#000000"
        }
      ],
      "expo-font",
      "expo-image",
      "expo-secure-store",
      "expo-web-browser",
      "expo-status-bar"
    ],
    "experiments": {
      "typedRoutes": true
    }
  }
}
```

### frontend/app/_layout.tsx (captured beginning)
```tsx
import { QueryClientProvider } from "@tanstack/react-query";
import { Stack } from "expo-router";
import { LogBox, StyleSheet } from "react-native";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { KeyboardProvider } from "react-native-keyboard-controller";

import { ErrorBoundary } from "@/src/components/error-boundary";
import { queryClient } from "@/src/query-client";

// Disable logbox errors etc so that users can see the app
// and agent works as expected.
LogBox.ignoreAllLogs(true)
```

### Additional command outputs
The supplied capture ends before showing the output of theme.ts, directory listing,
requirements grep, Supabase REST status, and REST paths. No secret values were
included in the visible output; only boolean indicators for URL/key presence
were printed by the command.
