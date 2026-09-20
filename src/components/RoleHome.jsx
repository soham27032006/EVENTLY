import Landing from '../pages/Landing'

// The home/house nav button always opens the Landing page for every role.
// Organisers reach their dashboard via the "My Events" nav item (/org/events).
export default function RoleHome() {
  return <Landing />
}
