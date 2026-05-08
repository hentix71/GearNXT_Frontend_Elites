import { Outlet } from "react-router-dom";

function StaffLayout() {
  return (
    <section className="admin-content">
      <Outlet />
    </section>
  );
}

export default StaffLayout;
