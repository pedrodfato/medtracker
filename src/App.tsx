import './App.css'
import { PrivateRoute } from './components/PrivateRoute';
import { Dashboard } from './pages/dashboard';
import { Login } from './pages/login';
import { Register } from './pages/register';
import { ForgotPassword } from './pages/forgotPassword';
import { ResetPassword } from './pages/resetPassword';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { OnBoarding } from './pages/onBoarding';
import { MedicationList } from './pages/medicationList';
import { AddMedication } from './pages/addMedications';
import { OpenRoute } from './components/OpenRoute';
import { LogadoLayout } from './layouts/loggedLayout';
import { MedicationDetail } from './pages/medicationDetail';
import { Progress } from './pages/progress';
import { Profile } from './pages/profile';
import { ScrollToTop } from './components/ScrollToTop';
import { AppBackground } from './components/appBackground';



function App() {

  return (

    <BrowserRouter>
      <AppBackground />
      <ScrollToTop />
      <Routes>
        <Route path="/" element={<OpenRoute><OnBoarding /></OpenRoute>} />
        <Route path="/login" element={<OpenRoute><Login /></OpenRoute>} />
        <Route path="/register" element={<OpenRoute><Register /></OpenRoute>} />
        <Route path="/esqueci-senha" element={<OpenRoute><ForgotPassword /></OpenRoute>} />
        {/* No OpenRoute: a reset link must work even if the browser still has a session. */}
        <Route path="/redefinir-senha" element={<ResetPassword />} />
        <Route element={<LogadoLayout />}>
          <Route path="/dashboard" element={<PrivateRoute><Dashboard /></PrivateRoute>} />
          <Route path="/list" element={<PrivateRoute><MedicationList /></PrivateRoute>} />
          <Route path="/medication/:id" element={<PrivateRoute><MedicationDetail /></PrivateRoute>} />
          <Route path="/add" element={<PrivateRoute><AddMedication /></PrivateRoute>} />
          <Route path="/progress" element={<PrivateRoute><Progress /></PrivateRoute>} />
          <Route path="/profile" element={<PrivateRoute><Profile /></PrivateRoute>} />
        </Route>
      </Routes>
    </BrowserRouter>
  )
}

export default App;
