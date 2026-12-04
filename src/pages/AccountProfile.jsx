import React from 'react';
import { useApp } from '../context/ScreenContext.jsx';
import HelperAccountProfile from './HelperAccountProfile.jsx';
import OwnerAccountProfile from './OwnerAccountProfile.jsx';
import CompanyAccountProfile from './CompanyAccountProfile.jsx';
import '../styles/account-profile.css';
import './persona-account-profile.css';

export default function AccountProfile() {
  const { workflow } = useApp();
  if (workflow.role === 'helper') return <HelperAccountProfile key={workflow.helper.id} />;
  if (workflow.role === 'company') return <CompanyAccountProfile />;
  return <OwnerAccountProfile />;
}
