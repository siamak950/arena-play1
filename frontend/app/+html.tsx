import { ScrollViewStyleReset } from "expo-router/html";
import type { PropsWithChildren } from "react";

export default function Root({ children }: PropsWithChildren) {
  return (
    <html lang="fa" dir="rtl">
      <head>
        <meta charSet="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover" />
        <meta name="theme-color" content="#101411" />
        <title>حکم پادشاهی</title>
        <ScrollViewStyleReset />
        <script src="https://telegram.org/js/telegram-web-app.js?65"></script>
      </head>
      <body>{children}</body>
    </html>
  );
}
