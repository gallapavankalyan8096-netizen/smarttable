import { Toaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import NotFound from "@/pages/NotFound";
import { Route, Switch } from "wouter";
import ErrorBoundary from "./components/ErrorBoundary";
import { ThemeProvider } from "./contexts/ThemeContext";
import Home from "./pages/Home";
import FacultyManagement from "./pages/FacultyManagement";
import BatchManagement from "./pages/BatchManagement";
import RoomManagement from "./pages/RoomManagement";
import Settings from "./pages/Settings";
import TimetableGenerator from "./pages/TimetableGenerator";
import Dashboard from "./pages/Dashboard";
import Analytics from "./pages/Analytics";
import Reports from "./pages/Reports";
import Search from "./pages/Search";
import About from "./pages/About";

function Router() {
  return (
    <Switch>
      <Route path={"/"} component={Home} />
      <Route path="/faculty" component={FacultyManagement} />
      <Route path="/batches" component={BatchManagement} />
      <Route path="/rooms" component={RoomManagement} />
      <Route path="/settings" component={Settings} />
      <Route path="/generator" component={TimetableGenerator} />
      <Route path="/dashboard" component={Dashboard} />
      <Route path="/analytics" component={Analytics} />
      <Route path="/reports" component={Reports} />
      <Route path="/search" component={Search} />
      <Route path="/about" component={About} />
      <Route path={"/404"} component={NotFound} />
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <ErrorBoundary>
      <ThemeProvider defaultTheme="dark">
        <TooltipProvider>
          <Toaster
            position="top-right"
            toastOptions={{
              style: {
                background: 'oklch(0.22 0.02 265)',
                color: 'oklch(0.93 0.01 265)',
                border: '1px solid oklch(0.3 0.02 265)',
              },
            }}
          />
          <Router />
        </TooltipProvider>
      </ThemeProvider>
    </ErrorBoundary>
  );
}

export default App;
