import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { observer } from 'mobx-react-lite';
import { useEffect } from 'react';
import { authStore, resolveLoginDestination } from '../hooks/useStoreAuth';
import { resetEditor } from '../store/editorSession';
import Landing from './landing';
import LoginOrRegister from './loginOrRegister';

export default observer(function Home() {
  const location = useLocation();
  const token = authStore.token;
  useEffect(() => { resetEditor(); }, [token]);
  if (!token && !['/', '/login_or_register'].includes(location.pathname)) {
    return <Navigate to="/login_or_register" state={{ returnTo: `${location.pathname}${location.search}` }} replace />;
  }
  if (!token) return <>
    <Landing />
    {location.pathname === '/login_or_register' && <LoginOrRegister />}
  </>;
  if (token && ['/', '/login_or_register'].includes(location.pathname)) {
    const returnTo = (location.state as { returnTo?: unknown } | null)?.returnTo;
    const destination = location.pathname === '/login_or_register'
      ? resolveLoginDestination(returnTo)
      : '/questionnaires';
    return <Navigate to={destination} replace />;
  }
  return <Outlet />;
});
