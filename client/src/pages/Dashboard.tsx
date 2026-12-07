import { Redirect } from "wouter";

/** The scaffold's placeholder dashboard — GO PARCEL uses /deliveries instead. */
export default function Dashboard() {
  return <Redirect to="/deliveries" />;
}
