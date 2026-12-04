

import {createRoutesFromElements, createBrowserRouter, Route, RouterProvider,
} from "react-router-dom";
import Ragistration from './Pages/Ragistration';
import Registration01 from './Pages/Registration01';
import LogIn from './Pages/LogIn';
import Home from "./Pages/Home";
import firebaseConfig from '../src/firebaseConfig';

const router = createBrowserRouter(
  createRoutesFromElements(
 <>
     <Route path="/"  element={<Ragistration />} > </Route>
    <Route path="/registration01"  element={<Registration01/>} > </Route>
    <Route path="/login"  element={<LogIn/>} > </Route>
    <Route path="/home"  element={<Home/>} > </Route>
 </>
  )
);


const App = () => {
  return (
    <div><RouterProvider router={router} /></div>
  )
}

export default App