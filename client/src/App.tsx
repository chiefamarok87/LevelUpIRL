// Reference: blueprint:javascript_log_in_with_replit
import { Switch, Route } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import Landing from "@/pages/Landing";
import Home from "@/pages/Home";
import PlayerSpace from "@/pages/PlayerSpace";
import SpaceView from "@/pages/SpaceView";
import Social from "@/pages/Social";
import AvatarPage from "@/pages/Avatar";
import Settings from "@/pages/Settings";
import Fitness from "@/pages/Fitness";
import NotFound from "@/pages/not-found";
import { ReducedMotionProvider } from "@/hooks/use-reduced-motion";

function Router() {
  return (
    <Switch>
      <Route path="/"            component={PlayerSpace} />
      <Route path="/space/:userId" component={SpaceView} />
      <Route path="/classic"     component={Home} />
      <Route path="/social"      component={Social} />
      <Route path="/avatar"      component={AvatarPage} />
      <Route path="/fitness"     component={Fitness} />
      <Route path="/settings"    component={Settings} />
      <Route path="/about"       component={Landing} />
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <ReducedMotionProvider>
        <TooltipProvider>
          <Toaster />
          <Router />
        </TooltipProvider>
      </ReducedMotionProvider>
    </QueryClientProvider>
  );
}

export default App;
