import { useCallback, useEffect, useState } from 'react';
import { Loader2 } from 'lucide-react';
import App from './App';
import { CustomerAuthPage } from './components/CustomerAuthPage';
import { DEFAULT_SITE_CONFIG } from './data/abayData';
import {
  CustomerProfile,
  FROZEN_MESSAGE,
  fetchCustomerProfile,
  isCustomerSession,
  logoutCustomer,
  subscribeOwnProfile,
} from './lib/customerAuth';
import { supabase } from './lib/supabase';

const CHAT_PROFILE_KEY = 'abay_chat_profile_v1';

/** Shows the login / register page until a customer account is signed in. */
export default function CustomerGate() {
  const [checking, setChecking] = useState(true);
  const [customer, setCustomer] = useState<CustomerProfile | null>(null);
  const [notice, setNotice] = useState('');

  const accept = useCallback((profile: CustomerProfile) => {
    try {
      // Pre-fill the live chat with the account's name and phone.
      localStorage.setItem(
        CHAT_PROFILE_KEY,
        JSON.stringify({ name: profile.fullName, phone: profile.phone })
      );
    } catch {
      // ignore storage errors
    }
    setNotice('');
    setCustomer(profile);
    window.scrollTo({ top: 0 });
  }, []);

  useEffect(() => {
    let active = true;
    supabase.auth.getSession().then(async ({ data }) => {
      const session = data.session;
      const profile =
        session && isCustomerSession(session) ? await fetchCustomerProfile(session.user.id) : null;
      if (!active) return;
      if (profile?.isFrozen) {
        await logoutCustomer();
        setNotice(FROZEN_MESSAGE);
      } else if (profile) accept(profile);
      setChecking(false);
    });
    const { data: sub } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === 'SIGNED_OUT' || (session && !isCustomerSession(session))) setCustomer(null);
    });
    return () => {
      active = false;
      sub.subscription.unsubscribe();
    };
  }, [accept]);

  // Kick the customer out as soon as an admin freezes the account; pick up admin edits.
  const userId = customer?.userId;
  useEffect(() => {
    if (!userId) return;
    return subscribeOwnProfile(userId, (p) => {
      if (p.isFrozen) {
        void logoutCustomer();
        setCustomer(null);
        setNotice(FROZEN_MESSAGE + (p.frozenReason ? ` Lý do: ${p.frozenReason}` : ''));
      } else {
        setCustomer(p);
      }
    });
  }, [userId]);

  const handleLogout = useCallback(async () => {
    await logoutCustomer();
    setCustomer(null);
  }, []);

  if (checking) {
    return (
      <div className="min-h-screen grid place-items-center bg-[#efefef] text-[#0c4da2]">
        <Loader2 className="w-8 h-8 animate-spin" />
      </div>
    );
  }

  if (!customer) {
    return <CustomerAuthPage hotline={DEFAULT_SITE_CONFIG.hotline} notice={notice} onAuthenticated={accept} />;
  }

  return <App customer={customer} onLogout={handleLogout} onCustomerUpdated={setCustomer} />;
}
