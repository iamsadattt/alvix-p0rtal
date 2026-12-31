import React from 'react';
import { Redirect } from 'expo-router';
import { LoadingView } from '../components/ui';
import { useAuth } from '../context/AuthContext';

export default function Index() {
  const { ready, user } = useAuth();
  if (!ready) return <LoadingView label="Restoring session…" />;
  if (!user) return <Redirect href="/login" />;
  if (user.role === 'APPLICANT') return <Redirect href="/(applicant)" />;
  return <Redirect href="/(staff)" />;
}
