import { Routes, Route, Navigate } from 'react-router-dom';
import LandingHome from '../pages/landing/Home';
import About from '../pages/landing/About';
import Help from '../pages/landing/Help';
import Consultation from '../pages/landing/Consultation';
import Health from '../pages/landing/Health';
import Medicine from '../pages/landing/Medicine';
import Login from '../pages/login/login';
import Register from '../pages/login/Register';
import RegisterStaff from '../pages/login/RegisterStaff';
import PatientHome from '../pages/patient/Home';
import ConsultationList from '../pages/patient/ConsultationList';
import ConsultationNew from '../pages/patient/ConsultationNew';
import PatientConsultationRoom from '../pages/patient/ConsultationRoom';
import PatientHealth from '../pages/patient/Health';
import PatientMedicine from '../pages/patient/PatientMedicine';
import PatientSettings from '../pages/patient/PatientSettings';
import PatientPrescriptions from '../pages/patient/PatientPrescriptions';
import PatientPrescriptionDetail from '../pages/patient/prescription/PrescriptionDetail';
import NotificationList from '../pages/NotificationList';
import DoctorDashboard from '../pages/doctor/Dashboard';
import DoctorHealth from '../pages/doctor/DoctorHealth';
import DoctorMedicine from '../pages/doctor/DoctorMedicine';
import ConsultationQueue from '../pages/doctor/ConsultationQueue';
import DoctorConsultationRoom from '../pages/doctor/ConsultationRoom';
import DoctorPatients from '../pages/doctor/Patients';
import DoctorPrescriptions from '../pages/doctor/Prescriptions';
import DoctorSettings from '../pages/doctor/DoctorSettings';
import UserManagement from '../pages/admin/UserManagement';
import DoctorAudit from '../pages/admin/DoctorAudit';
import AdminAudit from '../pages/admin/AdminAudit';
import OrderManagement from '../pages/admin/OrderManagement';
import Statistics from '../pages/admin/Statistics';
import AdminHealth from '../pages/admin/AdminHealth';
import AdminMedicine from '../pages/admin/AdminMedicine';
import AdminSettings from '../pages/admin/AdminSettings';
import MainLayout from '../layouts/MainLayout';
import AdminLayout from '../layouts/AdminLayout';

export function AppRoutes() {
  return (
    <Routes>
      {/* 无需登录的落地页 */}
      <Route path="/" element={<LandingHome />} />
      <Route path="/about" element={<About />} />
      <Route path="/help" element={<Help />} />
      <Route path="/consultation" element={<Consultation />} />
      <Route path="/health" element={<Health />} />
      <Route path="/medicine" element={<Medicine />} />
      {/* 登录与注册 */}
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />
      <Route path="/register-staff" element={<RegisterStaff />} />

      {/* 患者端（嵌套路由） */}
      <Route path="/patient" element={<MainLayout role="patient" />}>
        <Route index element={<Navigate to="home" replace />} />
        <Route path="home" element={<PatientHome />} />
        <Route path="consultation" element={<ConsultationList />} />
        <Route path="consultation/new" element={<ConsultationNew />} />
        <Route path="consultation/:orderId" element={<PatientConsultationRoom />} />
        <Route path="health" element={<PatientHealth />} />
        <Route path="medicine" element={<PatientMedicine />} />
        <Route path="prescriptions" element={<PatientPrescriptions />} />
        <Route path="prescriptions/:id" element={<PatientPrescriptionDetail />} />
        <Route path="settings" element={<PatientSettings />} />
        <Route path="notifications" element={<NotificationList />} />
        <Route path="*" element={<Navigate to="home" replace />} />
      </Route>

      {/* 医生端（嵌套路由） */}
      <Route path="/doctor" element={<MainLayout role="doctor" />}>
        <Route index element={<Navigate to="dashboard" replace />} />
        <Route path="dashboard" element={<DoctorDashboard />} />
        <Route path="consultation" element={<ConsultationQueue />} />
        <Route path="consultation/:orderId" element={<DoctorConsultationRoom />} />
        <Route path="patients" element={<DoctorPatients />} />
        <Route path="prescriptions" element={<DoctorPrescriptions />} />
        <Route path="health" element={<DoctorHealth />} />
        <Route path="medicine" element={<DoctorMedicine />} />
        <Route path="settings" element={<DoctorSettings />} />
        <Route path="notifications" element={<NotificationList />} />
        <Route path="*" element={<Navigate to="dashboard" replace />} />
      </Route>

      {/* 管理员端（AdminLayout + 嵌套路由） */}
      <Route path="/admin" element={<AdminLayout />}>
        <Route index element={<Navigate to="users" replace />} />
        <Route path="users" element={<UserManagement />} />
        <Route path="doctors" element={<DoctorAudit />} />
        <Route path="admin-audit" element={<AdminAudit />} />
        <Route path="orders" element={<OrderManagement />} />
        <Route path="statistics" element={<Statistics />} />
        <Route path="health" element={<AdminHealth />} />
        <Route path="medicine" element={<AdminMedicine />} />
        <Route path="settings" element={<AdminSettings />} />
        <Route path="notifications" element={<NotificationList />} />
        <Route path="*" element={<Navigate to="users" replace />} />
      </Route>

      {/* 未匹配路径跳转到首页 */}
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
