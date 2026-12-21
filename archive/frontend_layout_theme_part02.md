# Frontend layout and theme snapshot, part 02

## frontend/app/_layout.tsx continuation

```tsx
export default function RootLayout() {
  // One app level ErrorBoundary; a render crash shows a reload screen
  // instead of a blank app. GestureHandlerRootView must wrap the whole tree
  // or any gesture/swipe/drawer screen crashes in Expo Go.
  return (
    <GestureHandlerRootView style={styles.root}>
      <ErrorBoundary>
        <QueryClientProvider client={queryClient}>
          <KeyboardProvider>
            <Stack screenOptions={{ headerShown: false }} />
          </KeyboardProvider>
        </QueryClientProvider>
      </ErrorBoundary>
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
});
```

## frontend/src/theme.ts beginning

Design-token comments specify a light-theme-first token system, with a future dark theme supported by adding a complete dark palette. Components should use `makeStyles` and `useTheme().colors`, not hard-coded color literals or module-level color styles.

Imports and types:
```ts
import { useMemo } from "react";
import { Appearance, StyleSheet, useColorScheme } from "react-native";

export type ColorScheme = "light" | "dark";
```

The `light` palette begins with these tokens:
- surface: #FFFFFF; onSurface: #111827
- surfaceSecondary: #F9FAFB; onSurfaceSecondary: #374151
- surfaceTertiary: #F3F4F6; onSurfaceTertiary: #4B5563
- surfaceInverse: #1F2937; onSurfaceInverse: #FFFFFF
- muted: #6B7280
- brand: #111827; onBrand: #FFFFFF
- brandPrimary: #111827; onBrandPrimary: #FFFFFF

The submitted theme source ends partway through the palette, immediately after
the brandPrimary/onBrandPrimary entries. It is an incomplete excerpt, not a
replacement for the full theme file.

## Asset listing excerpt

`frontend/assets/fonts/SpaceMono-Regular.ttf`
