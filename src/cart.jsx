import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { api } from './api.js';
import { useAuth } from './auth.jsx';

const CartContext = createContext({ count: 0, refresh: () => {} });
export const useCart = () => useContext(CartContext);

// Keeps the number shown on the cart icon in the top bar.
export function CartProvider({ children }) {
  const { user } = useAuth();
  const location = useLocation();
  const [count, setCount] = useState(0);
  const isCustomer = !!user && user.role !== 'Admin';

  const refresh = useCallback(() => {
    if (!isCustomer) {
      setCount(0);
      return Promise.resolve();
    }
    return api('/api/cart')
      .then((c) => setCount(c?.itemCount ?? 0))
      .catch(() => {});
  }, [isCustomer]);

  // Refresh when the user changes and on every page change.
  useEffect(() => {
    refresh();
  }, [refresh, location.pathname]);

  return <CartContext.Provider value={{ count, refresh }}>{children}</CartContext.Provider>;
}
