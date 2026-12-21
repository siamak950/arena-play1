declare global { interface Window { Telegram?: { WebApp?: { ready: () => void; expand: () => void; initData: string; } } } }
export function initTelegramWebApp() {
  if (typeof window === "undefined") return "";
  const webApp = window.Telegram?.WebApp;
  if (!webApp) return "";
  webApp.ready();
  webApp.expand();
  return webApp.initData || "";
}
