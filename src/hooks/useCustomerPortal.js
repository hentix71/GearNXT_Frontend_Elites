import { useCallback, useEffect, useState } from "react";
import { useAuth } from "./useAuth";

export function useCustomerPortal() {
  const { currentUser } = useAuth();
  const customerId = currentUser?.customerId;
  const [ready, setReady] = useState(Boolean(customerId));
  const [error, setError] = useState("");

  useEffect(() => {
    if (!currentUser) {
      setReady(false);
      setError("");
      return;
    }

    if (currentUser.role !== "customer") {
      setReady(true);
      setError("");
      return;
    }

    if (!customerId) {
      setReady(false);
      setError("Customer profile is not linked to this account.");
      return;
    }

    setReady(true);
    setError("");
  }, [currentUser, customerId]);

  const reload = useCallback(() => {
    if (!customerId) {
      setError("Customer profile is not linked to this account.");
      setReady(false);
      return;
    }
    setReady(true);
    setError("");
  }, [customerId]);

  return { customerId, ready, error, reload };
}
