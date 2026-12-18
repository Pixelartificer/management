import  { useState, useEffect } from "react";
import { NavLink, Outlet, useNavigate } from "react-router-dom";
import {
  MdDashboard,
  MdOutlineLogout,
  MdOutlineKeyboardArrowLeft,
  MdOutlineKeyboardArrowRight,
} from "react-icons/md";
import { FaFolderOpen, FaUser, FaUsers, FaUserPlus } from "react-icons/fa";
import { TbLetterM } from "react-icons/tb";
import { useSelector, useDispatch } from "react-redux";
import { activeuser } from "../slices/activeuserSlice.js";
import { auth } from "../firebaseConfig";
import { onAuthStateChanged, signOut } from "firebase/auth";

const RoorLayout = () => {
  
  // Track whether the sidebar is collapsed to icons only
  const [isCollapsed, setIsCollapsed] = useState(false);

  const [isAuthChecked, setIsAuthChecked] = useState(false);

  const dispatch = useDispatch();
  const navigate = useNavigate();

  // Read logged-in user state from Redux store
  const data = useSelector((state) => state.activeuserinfo.value);
  console.log(data);

  // Redirect unauthenticated users to the login page
useEffect(() => {
  const unsubscribe = onAuthStateChanged(auth, (user) => {
    if (user) {
      dispatch(activeuser(user));
    } else {
      dispatch(activeuser(null));
      navigate("/login");
    }

    setIsAuthChecked(true);
  });
  

  return () => unsubscribe();
}, [dispatch, navigate]);


  // Navigation menu configuration
  const menuItems = [
    { to: "/dashboard", label: "Dashboard", icon: <MdDashboard size={20} /> },
    { to: "/my-project", label: "My Project", icon: <FaFolderOpen size={18} /> },
    { to: "/profile", label: "Profile", icon: <FaUser size={18} /> },
    { to: "/team-member", label: "Team Member", icon: <FaUsers size={19} /> },
    { to: "/team-request", label: "Team Request", icon: <FaUserPlus size={19} /> },
  ];

  // Clear active user and redirect to login
 const handleLogout = async () => {
  await signOut(auth);
  dispatch(activeuser(null));
  navigate("/login");
};

if (!isAuthChecked) {
  return <h2>Checking Authentication...</h2>;
}

  return (
    <div style={{ display: "flex", minHeight: "100vh", backgroundColor: "#f8fafc" }}>
      {/* Left collapsible sidebar */}
      <aside
        style={{
          width: isCollapsed ? "72px" : "240px",
          minWidth: isCollapsed ? "72px" : "240px",
          backgroundColor: "#ffffff",
          borderRight: "1px solid #e2e8f0",
          padding: "16px 12px",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          transition: "width 0.25s ease, min-width 0.25s ease",
        }}
      >
        {/* Top section: collapse toggle, brand logo, and navigation links */}
        <div>
          {/* Sidebar collapse/expand button */}
          <div
            style={{
              display: "flex",
              justifyContent: isCollapsed ? "center" : "flex-end",
              marginBottom: "12px",
            }}
          >
            <button
              type="button"
              onClick={() => setIsCollapsed((prev) => !prev)}
              title={isCollapsed ? "Expand" : "Collapse"}
              style={{
                width: "32px",
                height: "32px",
                borderRadius: "50%",
                border: "1px solid #cbd5e1",
                backgroundColor: "#f1f5f9",
                color: "#334155",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                cursor: "pointer",
              }}
            >
              {isCollapsed ? (
                <MdOutlineKeyboardArrowRight size={20} />
              ) : (
                <MdOutlineKeyboardArrowLeft size={20} />
              )}
            </button>
          </div>

          {/* Brand logo ("M" icon + Management title) */}
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: isCollapsed ? "center" : "flex-start",
              gap: "8px",
              padding: "4px 8px",
              marginBottom: "28px",
            }}
          >
            <TbLetterM size={30} color="#16a34a" style={{ flexShrink: 0 }} />
            {!isCollapsed && (
              <h2 style={{ margin: 0, fontSize: "18px", fontWeight: 700, color: "#0f172a" }}>
                Management
              </h2>
            )}
          </div>

          {/* Navigation menu items with light green active state */}
          <ul
            style={{
              listStyle: "none",
              padding: 0,
              margin: 0,
              display: "flex",
              flexDirection: "column",
              gap: "6px",
            }}
          >
            {menuItems.map((item) => (
              <li key={item.to}>
                <NavLink
                  to={item.to}
                  title={item.label}
                  style={({ isActive }) => ({
                    display: "flex",
                    alignItems: "center",
                    justifyContent: isCollapsed ? "center" : "flex-start",
                    gap: "12px",
                    padding: "10px 12px",
                    borderRadius: "8px",
                    textDecoration: "none",
                    fontWeight: isActive ? 600 : 500,
                    color: isActive ? "#15803d" : "#334155",
                    backgroundColor: isActive ? "#dcfce7" : "transparent",
                  })}
                >
                  <span style={{ display: "flex", flexShrink: 0 }}>{item.icon}</span>
                  {!isCollapsed && <span>{item.label}</span>}
                </NavLink>
              </li>
            ))}
          </ul>
        </div>

        {/* Bottom section: user avatar, name, and logout action */}
        <div
          style={{
            borderTop: "1px solid #e2e8f0",
            paddingTop: "14px",
            display: "flex",
            flexDirection: "column",
            gap: "10px",
          }}
        >
          {/* User profile preview */}
          {/* <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: isCollapsed ? "center" : "flex-start",
              gap: "10px",
              padding: "0 6px",
            }}
          >
            <img
              src="https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=100&auto=format&fit=crop&q=60"
              alt="Lawrence"
              style={{
                width: "36px",
                height: "36px",
                borderRadius: "50%",
                objectFit: "cover",
                flexShrink: 0,
              }}
            />
            {!isCollapsed && (
              <h1 style={{ margin: 0, fontSize: "15px", fontWeight: 600, color: "#0f172a" }}>
                Lawrence
              </h1>
            )}
          </div> */}

          <div
  style={{
    display: "flex",
    alignItems: "center",
    justifyContent: isCollapsed ? "center" : "flex-start",
    gap: "10px",
    padding: "0 6px",
  }}
>
<img
  src={auth.currentUser?.photoURL || "/default.jpg"}
  alt={auth.currentUser?.displayName || "User"}
  style={{
    width: "36px",
    height: "36px",
    borderRadius: "50%",
    objectFit: "cover",
    flexShrink: 0,
  }}
/>

  {!isCollapsed && (
    <div>
      <h1
        style={{
          margin: 0,
          fontSize: "15px",
          fontWeight: 600,
          color: "#0f172a",
        }}
      >
        {auth.currentUser?.displayName || "User"}
      </h1>

      <p
        style={{
          margin: 0,
          fontSize: "10px",
          color: "#64748b",
        }}
      >
        {auth.currentUser?.email || "No email"}
      </p>
    </div>
  )}
</div>

          

          {/* Logout button */}
          <button
            type="button"
            onClick={handleLogout}
            title="Logout"
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: isCollapsed ? "center" : "flex-start",
              gap: "10px",
              padding: "10px 12px",
              borderRadius: "8px",
              border: "none",
              backgroundColor: "transparent",
              color: "#dc2626",
              fontWeight: 500,
              cursor: "pointer",
            }}
          >
            <MdOutlineLogout size={20} style={{ flexShrink: 0 }} />
            {!isCollapsed && <span>Logout</span>}
          </button>
        </div>
      </aside>

      {/* Main content area */}
      <main style={{ flex: 1, padding: "24px", overflowX: "auto" }}>
        <Outlet />
      </main>
    </div>
  );
};

export default RoorLayout;