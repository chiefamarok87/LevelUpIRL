// Reference: blueprint:javascript_log_in_with_replit
import { Switch, Route } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import Landing from "@/pages/Landing";
import Home from "@/pages/Home";
import Social from "@/pages/Social";
import AvatarPage from "@/pages/Avatar";
import NotFound from "@/pages/not-found";

function Router() {
  return (
    <Switch>
      <Route path="/"       component={Home} />
      <Route path="/social" component={Social} />
      <Route path="/avatar" component={AvatarPage} />
      <Route path="/about"  component={Landing} />
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <Toaster />
        <Router />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
