import { createHashRouter, Navigate } from 'react-router-dom';
import Home from '../pages';
import Editor from '../pages/editor';
import Preview from '../pages/editor/preview';
import Release from '../pages/release';
import StatisticsHome from '../pages/statisticsHome';
import Questionnaires from '../pages/questionnaires';
import Profile from '../pages/profile';

export const router = createHashRouter([{ path: '/', element: <Home />, children: [
  { index: true, element: <Navigate to="/questionnaires" replace /> },
  { path: 'login_or_register', element: null },
  { path: 'questionnaires', element: <Questionnaires /> },
  { path: 'profile', element: <Profile /> },
  { path: 'editor/:id', element: <Editor /> },
  { path: 'preview/:id', element: <Preview /> },
  { path: 'release/:id', element: <Release /> },
  { path: 'statistics/:id', element: <StatisticsHome /> },
  { path: '*', element: <Navigate to="/questionnaires" replace /> },
] }]);
