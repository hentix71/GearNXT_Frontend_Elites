import { Navigate, Route, Routes } from "react-router-dom";
import AppShell from "./components/AppShell";
import { useAuth } from "./hooks/useAuth";
import { ProtectedRoute, PublicOnlyRoute } from "./components/ProtectedRoute";
import AdminLayout from "./layouts/AdminLayout";
import AdminDashboard from "./pages/admin/AdminDashboard";
import AdminCustomerHistory from "./pages/admin/CustomerHistory";
import AdminCustomerRegistration from "./pages/admin/CustomerRegistration";
import AdminCustomerReports from "./pages/admin/CustomerReports";

import AdminCustomerDetails from "./pages/admin/AdminCustomerDetails";
import AdminInvoicePreview from "./pages/admin/AdminInvoicePreview";
import FinancialReports from "./pages/admin/FinancialReports";
import LoyaltyReports from "./pages/admin/LoyaltyReports";
import ReviewModeration from "./pages/admin/ReviewModeration";
import PartsManagement from "./pages/admin/PartsManagement";
import PurchaseInvoiceHistory from "./pages/admin/PurchaseInvoiceHistory";
import PurchaseInvoices from "./pages/admin/PurchaseInvoices";
import SalesInvoiceCreation from "./pages/admin/SalesInvoiceCreation";
import StaffManagement from "./pages/admin/StaffManagement";
import UserManagement from "./pages/admin/UserManagement";
import AuditLogsPage from "./pages/admin/AuditLogsPage";
import VendorManagement from "./pages/admin/VendorManagement";
import CreditManagement from "./pages/staff/CreditManagement";
import AppointmentManagement from "./pages/staff/AppointmentManagement";
import AppointmentDetails from "./pages/staff/AppointmentDetails";
import PartRequestsManagement from "./pages/staff/PartRequestsManagement";
import HomePage from "./pages/HomePage";
import LoginPage from "./pages/LoginPage";
import NotificationsPage from "./pages/NotificationsPage";
import ProfilePage from "./pages/ProfilePage";
import RegisterPage from "./pages/RegisterPage";
import StaffLayout from "./layouts/StaffLayout";
import StaffDashboard from "./pages/staff/StaffDashboard";
import StaffCustomerRegistration from "./pages/staff/CustomerRegistration";
import StaffCustomerDetails from "./pages/staff/CustomerDetails";
import StaffSalesInvoice from "./pages/staff/SalesInvoice";
import StaffInvoicePreview from "./pages/staff/InvoicePreview";
import StaffCustomerReports from "./pages/staff/CustomerReports";
import StaffInventoryBrowse from "./pages/staff/InventoryBrowse";
import UnauthorizedPage from "./pages/UnauthorizedPage";
import CustomerLayout from "./layouts/CustomerLayout";
import CustomerDashboard from "./pages/customer/CustomerDashboard";
import Appointments from "./pages/customer/Appointments";
import PartsRequest from "./pages/customer/PartsRequest";
import Reviews from "./pages/customer/Reviews";
import PurchaseHistory from "./pages/customer/PurchaseHistory";
import VehicleProfile from "./pages/customer/VehicleProfile";
import AddVehicle from "./pages/customer/AddVehicle";

function RoleLanding() {
  const { currentUser } = useAuth();
  const roleHome = { staff: "/staff", customer: "/customer" };

  if (!currentUser) return <HomePage />;
  if (currentUser.role === "admin") return <Navigate to="/admin" replace />;

  return <Navigate to={roleHome[currentUser.role] || "/"} replace />;
}

function App() {
  return (
    <AppShell>
      <Routes>
        <Route element={<PublicOnlyRoute />}>
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />
        </Route>

        <Route element={<ProtectedRoute />}>
          <Route path="/" element={<RoleLanding />} />
          <Route path="/notifications" element={<NotificationsPage />} />
          <Route path="/profile" element={<ProfilePage />} />
        </Route>

        <Route path="/unauthorized" element={<UnauthorizedPage />} />

        <Route element={<ProtectedRoute allowedRoles={["admin"]} />}>
          <Route path="/admin" element={<AdminLayout />}>
            <Route index element={<AdminDashboard />} />
            <Route path="reports" element={<FinancialReports />} />
            <Route path="loyalty" element={<LoyaltyReports />} />
            <Route path="reviews" element={<ReviewModeration />} />
            <Route path="staff" element={<StaffManagement />} />
            <Route path="users" element={<UserManagement />} />
            <Route path="audit-logs" element={<AuditLogsPage />} />
            <Route path="credits" element={<CreditManagement />} />
            <Route path="appointments" element={<AppointmentManagement />} />
            <Route path="appointments/:id" element={<AppointmentDetails />} />
            <Route path="part-requests" element={<PartRequestsManagement />} />
            <Route path="vendors" element={<VendorManagement />} />
            <Route path="parts" element={<PartsManagement />} />
            <Route path="invoices" element={<PurchaseInvoices />} />
            <Route
              path="invoices/history"
              element={<PurchaseInvoiceHistory />}
            />
            <Route
              path="customers/register"
              element={<AdminCustomerRegistration />}
            />
            <Route path="customers/sales" element={<SalesInvoiceCreation />} />
            <Route
              path="customers/invoice-preview/:id"
              element={<AdminInvoicePreview />}
            />
            <Route path="customers/history" element={<AdminCustomerHistory />} />
            <Route path="customers/search" element={<Navigate to="/admin/customers/history" replace />} />
            <Route path="customers/:id" element={<AdminCustomerDetails />} />
            <Route path="customers/reports" element={<AdminCustomerReports />} />
          </Route>
        </Route>

        <Route element={<ProtectedRoute allowedRoles={["staff", "admin"]} />}>
          <Route path="/staff" element={<StaffLayout />}>
            <Route index element={<StaffDashboard />} />
            <Route path="register" element={<StaffCustomerRegistration />} />
            <Route path="customer/:id" element={<StaffCustomerDetails />} />
            <Route path="sales-invoice" element={<StaffSalesInvoice />} />
            <Route path="invoice-preview/:id" element={<StaffInvoicePreview />} />
            <Route path="appointments" element={<AppointmentManagement />} />
            <Route path="appointments/:id" element={<AppointmentDetails />} />
            <Route path="part-requests" element={<PartRequestsManagement />} />
            <Route path="credits" element={<CreditManagement />} />
            <Route path="customer-reports" element={<StaffCustomerReports />} />
            <Route path="inventory" element={<StaffInventoryBrowse />} />
          </Route>
        </Route>

        <Route element={<ProtectedRoute allowedRoles={["customer"]} />}>
          <Route path="/customer" element={<CustomerLayout />}>
            <Route index element={<CustomerDashboard />} />
            <Route path="appointments" element={<Appointments />} />
            <Route path="history" element={<PurchaseHistory />} />
            <Route path="parts-request" element={<PartsRequest />} />
            <Route path="reviews" element={<Reviews />} />
            <Route path="profile-vehicles" element={<VehicleProfile />} />
            <Route path="add-vehicle" element={<AddVehicle />} />
            <Route
              path="vehicle-profile"
              element={<Navigate to="profile-vehicles" replace />}
            />
          </Route>
        </Route>

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </AppShell>
  );
}

export default App;
