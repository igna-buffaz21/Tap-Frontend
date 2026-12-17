import { ClerkProvider } from "@clerk/react";
import { useLayoutEffect } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { Toaster } from "sonner";

import App from "./App";
import { TooltipProvider } from "@/components/ui/tooltip";
import { APP_ROUTES } from "@/config/app.routes";

const clerkPublishableKey = import.meta.env.VITE_CLERK_PUBLISHABLE_KEY;

if (!clerkPublishableKey) {
  throw new Error("Falta VITE_CLERK_PUBLISHABLE_KEY en el .env");
}

export function AppProviders() {
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const isPanel = pathname === APP_ROUTES.panel.root || pathname.startsWith(`${APP_ROUTES.panel.root}/`);

  useLayoutEffect(() => {
    if (!isPanel) return;

    // Theme the document so dialogs and menus rendered in portals inherit it too.
    const root = document.documentElement;
    const wasDark = root.classList.contains("dark");
    root.classList.add("dark");

    return () => {
      root.classList.toggle("dark", wasDark);
    };
  }, [isPanel]);

  return (
    <ClerkProvider
      publishableKey={clerkPublishableKey}
      routerPush={(to) => navigate(to)}
      routerReplace={(to) => navigate(to, { replace: true })}
      signInUrl={APP_ROUTES.auth.login}
      signInForceRedirectUrl={APP_ROUTES.panel.root}
      signUpForceRedirectUrl={APP_ROUTES.panel.root}
      afterSignOutUrl={APP_ROUTES.auth.login}
    >
      <TooltipProvider>
        <App />
        <Toaster theme={isPanel ? "dark" : "light"} richColors position="bottom-right" />
      </TooltipProvider>
    </ClerkProvider>
  );
}

