import { Outlet } from 'react-router-dom';

// The admin pages are reached from the side menu, so there is nothing to add around them here.
export default function AdminLayout() {
  return <Outlet />;
}
