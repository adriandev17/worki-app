// Import necessary components and functions from react-router-dom.

import {
    createBrowserRouter,
    createRoutesFromElements,
    Route,
} from "react-router-dom";
import { Layout } from "./pages/Layout";
import { Home } from "./pages/Home";
import { Single } from "./pages/Single";
import { Demo } from "./pages/Demo";
import { Login } from "./pages/Login.jsx";
import { Signup } from "./pages/Signup.jsx";
import { CreateJob } from "./pages/CreateJob.jsx";
import { CompanyDashboard } from "./pages/CompanyDashboard.jsx";
import { StudentDashboard } from "./pages/StudentDashboard.jsx";
import { Profile } from "./pages/Profile.jsx";
import { JobDetail } from "./pages/JobDetail.jsx";
import { CompanyProfile } from "./pages/CompanyProfile.jsx";


export const router = createBrowserRouter(
    createRoutesFromElements(
    // CreateRoutesFromElements function allows you to build route elements declaratively.
    // Create your routes here, if you want to keep the Navbar and Footer in all views, add your new routes inside the containing Route.
    // Root, on the contrary, create a sister Route, if you have doubts, try it!
    // Note: keep in mind that errorElement will be the default page when you don't get a route, customize that page to make your project more attractive.
    // Note: The child paths of the Layout element replace the Outlet component with the elements contained in the "element" attribute of these child paths.

      // Root Route: All navigation will start from here.
      <Route path="/" element={<Layout />} errorElement={<h1>Not found!</h1>} >

        {/* Nested Routes: Defines sub-routes within the BaseHome component. */}
        <Route path= "/" element={<Home />} />
        <Route path="/single/:theId" element={ <Single />} />  {/* Dynamic route for single items */}
        <Route path="/demo" element={<Demo />} />
        <Route element={<Login/>} path="/login" />
        <Route element={<Signup/>} path="/signup" />
        <Route element={<CreateJob/>} path="/create-job" />
        <Route element={<CompanyDashboard />} path="/company-dashboard" />
        <Route path="/student-dashboard" element={<StudentDashboard />} />
        <Route path="/profile" element={<Profile />} />
        <Route path="/jobs/:id" element={<JobDetail />} />
        <Route path="/company/:id" element={<CompanyProfile />} />

      </Route>
    )
);