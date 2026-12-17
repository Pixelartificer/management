import {
  createRoutesFromElements,
  createBrowserRouter,
  Route,
  RouterProvider,
} from "react-router-dom";
import Registration from "./Pages/Registration";

import LogIn from "./Pages/LogIn";
import Dashboard from "./Pages/Dashboard";
import MyProject from "./Pages/MyProject";
import Profile from "./Pages/Profile";
import TeamMember from "./Pages/TeamMember";
import TeamRequest from "./Pages/TeamRequest";
import RoorLayout from "./components/RoorLayout";
import firebaseConfig from "../src/firebaseConfig";

const router = createBrowserRouter(
  createRoutesFromElements(
    <>
      <Route path="/registration" element={<Registration />}> </Route>

      <Route path="/login" element={<LogIn />}></Route>

      <Route path="/" element={<RoorLayout />}>
        <Route path="/dashboard" element={<Dashboard />}></Route>
        <Route path="/my-project" element={<MyProject />}></Route>
        <Route path="/profile" element={<Profile />}></Route>
        <Route path="/team-member" element={<TeamMember />}></Route>
        <Route path="/team-request" element={<TeamRequest />}></Route>
      </Route>
    </>,
  ),
);

const App = () => {
  return (
    <div>
      <RouterProvider router={router} />
    </div>
  );
};

export default App;
