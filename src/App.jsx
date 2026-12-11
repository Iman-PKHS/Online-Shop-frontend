import { useEffect, useRef, useState } from 'react';
import { Routes, Route, Link, NavLink, Navigate, useLocation } from 'react-router-dom';
import { useAuth } from './auth.jsx';
import { useCart } from './cart.jsx';
import Home from './pages/Home.jsx';
import Login from './pages/Login.jsx';
import Register from './pages/Register.jsx';
import ConfirmEmail from './pages/ConfirmEmail.jsx';
import ForgotPassword from './pages/ForgotPassword.jsx';
import ResetPassword from './pages/ResetPassword.jsx';
import Product from './pages/Product.jsx';
import Cart from './pages/Cart.jsx';
import Profile from './pages/Profile.jsx';
import Checkout from './pages/Checkout.jsx';
import Pay from './pages/Pay.jsx';
import Orders from './pages/Orders.jsx';
import OrderDetail from './pages/OrderDetail.jsx';
import Wishlist from './pages/Wishlist.jsx';
import MyReviews from './pages/MyReviews.jsx';
import RequireAuth from './components/RequireAuth.jsx';
import RequireAdmin from './components/RequireAdmin.jsx';
import AdminLayout from './pages/admin/AdminLayout.jsx';
import Dashboard from './pages/admin/Dashboard.jsx';
import AdminItems from './pages/admin/AdminItems.jsx';
import AdminCategories from './pages/admin/AdminCategories.jsx';
import AdminOrders from './pages/admin/AdminOrders.jsx';
import AdminReviews from './pages/admin/AdminReviews.jsx';
import AdminUsers from './pages/admin/AdminUsers.jsx';

const USER_LINKS = [
  { to: '/', label: 'محصولات', end: true },
  { to: '/cart', label: 'سبد خرید' },
  { to: '/orders', label: 'سفارش‌ها' },
  { to: '/wishlist', label: 'علاقه‌مندی‌ها' },
  { to: '/my-reviews', label: 'نظرات من' },
];

// Administrators get the management pages only: no cart, orders, wishlist or "my reviews".
const ADMIN_LINKS = [
  { to: '/', label: 'مشاهده فروشگاه', end: true },
  { to: '/admin', label: 'داشبورد', end: true },
  { to: '/admin/items', label: 'محصولات' },
  { to: '/admin/categories', label: 'دسته‌ها' },
  { to: '/admin/orders', label: 'سفارش‌ها' },
  { to: '/admin/reviews', label: 'نظرات و امتیازها' },
  { to: '/admin/users', label: 'کاربران' },
];

// The user name in the top bar. Clicking it opens a small menu.
function UserMenu() {
  const { user, logout } = useAuth();
  const location = useLocation();
  const [open, setOpen] = useState(false);
  const ref = useRef(null);

  useEffect(() => setOpen(false), [location.pathname]);
  useEffect(() => {
    const onDown = (e) => {
      if (ref.current && !ref.current.contains(e.target)) setOpen(false);
    };
    document.addEventListener('mousedown', onDown);
    return () => document.removeEventListener('mousedown', onDown);
  }, []);

  return (
    <div className="dropdown" ref={ref}>
      <button onClick={() => setOpen(!open)}>{user.username} ▾</button>
      {open && (
        <div className="menu">
          <Link to="/profile">حساب کاربری</Link>
          <button onClick={logout}>خروج</button>
        </div>
      )}
    </div>
  );
}

export default function App() {
  const { user } = useAuth();
  const { count } = useCart();
  const isAdmin = user?.role === 'Admin';
  const links = !user ? [] : isAdmin ? ADMIN_LINKS : USER_LINKS;

  return (
    <>
      <header className="topbar">
        <Link to="/" className="brand">فروشگاه</Link>
        <nav>
          {!user && (
            <>
              <Link to="/login">ورود</Link>
              <Link to="/register">ثبت‌نام</Link>
            </>
          )}
          {user && !isAdmin && (
            <Link to="/cart" className="cartlink" title="سبد خرید">
              🛒
              {count > 0 && <span className="count">{count.toLocaleString('fa-IR')}</span>}
            </Link>
          )}
          {user && <UserMenu />}
        </nav>
      </header>

      <div className="shell">
        {user && (
          <aside className="side">
            {links.map((l) => (
              <NavLink key={l.to} to={l.to} end={l.end} className={({ isActive }) => (isActive ? 'active' : '')}>
                {l.label}
              </NavLink>
            ))}
          </aside>
        )}
        <main className="content">
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/product/:id" element={<Product />} />
            <Route path="/login" element={<Login />} />
            <Route path="/register" element={<Register />} />
            <Route path="/confirm-email" element={<ConfirmEmail />} />
            <Route path="/forgot-password" element={<ForgotPassword />} />
            <Route path="/reset-password" element={<ResetPassword />} />

            <Route path="/profile" element={<RequireAuth><Profile /></RequireAuth>} />
            <Route path="/cart" element={<RequireAuth customerOnly><Cart /></RequireAuth>} />
            <Route path="/checkout" element={<RequireAuth customerOnly><Checkout /></RequireAuth>} />
            <Route path="/pay/:orderId" element={<RequireAuth customerOnly><Pay /></RequireAuth>} />
            <Route path="/orders" element={<RequireAuth customerOnly><Orders /></RequireAuth>} />
            <Route path="/orders/:id" element={<RequireAuth customerOnly><OrderDetail /></RequireAuth>} />
            <Route path="/wishlist" element={<RequireAuth customerOnly><Wishlist /></RequireAuth>} />
            <Route path="/my-reviews" element={<RequireAuth customerOnly><MyReviews /></RequireAuth>} />

            <Route path="/admin" element={<RequireAdmin><AdminLayout /></RequireAdmin>}>
              <Route index element={<Dashboard />} />
              <Route path="items" element={<AdminItems />} />
              <Route path="categories" element={<AdminCategories />} />
              <Route path="orders" element={<AdminOrders />} />
              <Route path="reviews" element={<AdminReviews />} />
              <Route path="users" element={<AdminUsers />} />
            </Route>

            <Route path="*" element={<Navigate to="/" />} />
          </Routes>
        </main>
      </div>
    </>
  );
}
