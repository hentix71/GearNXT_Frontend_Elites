import { Outlet } from "react-router-dom";

function CustomerLayout() {
  return (
    <section className="admin-content">
      <Outlet />
    </section>
  );
}

export default CustomerLayout;
