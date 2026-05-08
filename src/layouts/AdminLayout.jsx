import { Outlet } from "react-router-dom";

function AdminLayout() {
  return (
    <section className="admin-content">
      <Outlet />
    </section>
  );
}

export default AdminLayout;
