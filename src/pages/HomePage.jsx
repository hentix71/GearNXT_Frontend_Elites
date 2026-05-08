import { Link } from "react-router-dom";
import { useAuth } from "../hooks/useAuth";

const roleCards = [
  {
    title: "Admin Workspace",
    description:
      "Financial reports, staff management, inventory control, vendor operations, and stock purchase flow.",
    to: "/admin",
    role: "admin",
  },
  {
    title: "Staff Workspace",
    description:
      "Customer onboarding, part sales, invoice issuance, and daily service intelligence for follow-up.",
    to: "/staff",
    role: "staff",
  },
  {
    title: "Customer Workspace",
    description:
      "Self-registration, appointment booking, profile control, request tracking, and purchase history.",
    to: "/customer",
    role: "customer",
  },
];

function HomePage() {
  const { currentUser } = useAuth();
  const visibleCards = roleCards.filter(
    (card) => card.role === currentUser.role,
  );

  return (
    <>
      <section className="hero-panel surface-card">
        <p className="eyebrow-text">Frontend Foundation</p>
        <h1>Minimal interface for the full GearNXT flow.</h1>
        <p className="hero-copy">
          This starter is built to cover all coursework roles while keeping the
          UI polished, clean, and scalable for later API integration.
        </p>
      </section>

      <section className="grid-three">
        {visibleCards.map((card) => (
          <article key={card.title} className="surface-card role-card">
            <h2>{card.title}</h2>
            <p className="muted-text">{card.description}</p>
            <Link to={card.to} className="button-link">
              Open
            </Link>
          </article>
        ))}
      </section>
    </>
  );
}

export default HomePage;
