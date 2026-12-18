// import {
//   createRoutesFromElements,
//   createBrowserRouter,
//   Route,
//   RouterProvider,
// } from "react-router-dom";
// import Registration from "./Pages/Registration";

// import LogIn from "./Pages/LogIn";
// import Dashboard from "./Pages/Dashboard";
// import MyProject from "./Pages/MyProject";
// import Profile from "./Pages/Profile";
// import TeamMember from "./Pages/TeamMember";
// import TeamRequest from "./Pages/TeamRequest";
// import RoorLayout from "./components/RoorLayout";
// import Error from "./Pages/Error";
// import firebaseConfig from "../src/firebaseConfig";

// const router = createBrowserRouter(
//   createRoutesFromElements(
//     <>
//       <Route path="/registration" element={<Registration />}> </Route>
//       <Route path="/login" element={<LogIn />}></Route>
//       <Route path="/*" element={<Error />}></Route>

//       <Route path="/" element={<RoorLayout />}>
//         <Route path="/dashboard" element={<Dashboard />}></Route>
//         <Route path="/my-project" element={<MyProject />}></Route>
//         <Route path="/profile" element={<Profile />}></Route>
//         <Route path="/team-member" element={<TeamMember />}></Route>
//         <Route path="/team-request" element={<TeamRequest />}></Route>
//       </Route>
//     </>,
//   ),
// );

// const App = () => {
//   return (
//     <div>
//       <RouterProvider router={router} />
//     </div>
//   );
// };

// export default App;

import {
  createRoutesFromElements,
  createBrowserRouter,
  Route,
  RouterProvider,
 
} from "react-router-dom";

import firebaseConfig from "../src/firebaseConfig";

import Registration from "./Pages/Registration";
import LogIn from "./Pages/LogIn";
import Dashboard from "./Pages/Dashboard";
import MyProject from "./Pages/MyProject";
import Profile from "./Pages/Profile";
import TeamMember from "./Pages/TeamMember";
import TeamRequest from "./Pages/TeamRequest";
import RoorLayout from "./components/RoorLayout";
import Error from "./Pages/Error";

const router = createBrowserRouter(
  createRoutesFromElements(
    <>
      {/* Default Route */}
      <Route path="/" element={<LogIn />} />

      {/* Authentication Routes */}
      <Route path="/registration" element={<Registration />} />
      <Route path="/login" element={<LogIn />} />

      {/* Dashboard Layout */}
      <Route path="/" element={<RoorLayout />}>
        <Route path="dashboard" element={<Dashboard />} />
        <Route path="my-project" element={<MyProject />} />
        <Route path="profile" element={<Profile />} />
        <Route path="team-member" element={<TeamMember />} />
        <Route path="team-request" element={<TeamRequest />} />
      </Route>

      {/* Error Route */}
      <Route path="*" element={<Error />} />
    </>
  )
);

const App = () => {
  return <RouterProvider router={router} />;
};

export default App;
