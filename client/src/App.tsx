import { Route, Switch } from "wouter";
import Protected from "./_core/Protected";
import { AppShell } from "./components/AppShell";
import Home from "./pages/Home";
import Login from "./pages/Login";
import Signup from "./pages/Signup";
import SendParcel from "./pages/SendParcel";
import FindTraveller from "./pages/FindTraveller";
import BecomeTraveller from "./pages/BecomeTraveller";
import Deliveries from "./pages/Deliveries";
import ParcelDetail from "./pages/ParcelDetail";
import JourneyDetail from "./pages/JourneyDetail";
import Profile from "./pages/Profile";
import Admin from "./pages/Admin";

// Agent wires business routes here (wouter).
export default function App() {
  return (
    <AppShell>
      <Switch>
        <Route path="/" component={Home} />
        <Route path="/login" component={Login} />
        <Route path="/signup" component={Signup} />

        <Route path="/send">
          <Protected>
            <SendParcel />
          </Protected>
        </Route>
        <Route path="/find">
          <Protected>
            <FindTraveller />
          </Protected>
        </Route>
        <Route path="/traveller">
          <Protected>
            <BecomeTraveller />
          </Protected>
        </Route>
        <Route path="/deliveries">
          <Protected>
            <Deliveries />
          </Protected>
        </Route>
        <Route path="/parcel/:id">
          <Protected>
            <ParcelDetail />
          </Protected>
        </Route>
        <Route path="/journey/:id">
          <Protected>
            <JourneyDetail />
          </Protected>
        </Route>
        <Route path="/profile">
          <Protected>
            <Profile />
          </Protected>
        </Route>
        <Route path="/admin">
          <Protected>
            <Admin />
          </Protected>
        </Route>

        <Route>
          {() => (
            <div className="mx-auto max-w-md px-6 py-24 text-center">
              <p className="font-display text-5xl font-extrabold text-slate-200">404</p>
              <h1 className="mt-3 font-display text-xl font-bold text-[#0a2540]">
                That page does not exist
              </h1>
              <p className="mt-2 text-sm text-slate-500">
                Check the address, or head back to the homepage.
              </p>
              <a
                href="/"
                className="mt-6 inline-flex h-10 items-center rounded-lg bg-[#0a2540] px-5 text-sm font-bold text-white"
              >
                Go home
              </a>
            </div>
          )}
        </Route>
      </Switch>
    </AppShell>
  );
}
