import { useEffect, useState } from 'react';
import { useRouter } from 'next/router';
import { Space_Grotesk, Inter } from 'next/font/google';
import { supabase } from '../lib/supabaseClient';
import '../styles/globals.css';

const spaceGrotesk = Space_Grotesk({ subsets: ['latin'], weight: ['500', '600', '700'], variable: '--font-heading' });
const inter = Inter({ subsets: ['latin'], weight: ['400', '500', '600', '700'], variable: '--font-body' });

export default function App({ Component, pageProps }) {
  const router = useRouter();
  const [checked, setChecked] = useState(false);

  useEffect(() => {
    let active = true;

    supabase.auth.getSession().then(({ data }) => {
      if (!active) return;
      if (!data.session && router.pathname !== '/login') {
        router.replace('/login');
      } else {
        setChecked(true);
      }
    });

    const { data: sub } = supabase.auth.onAuthStateChange((_event, session) => {
      if (!session && router.pathname !== '/login') {
        router.replace('/login');
      }
    });

    return () => { active = false; sub.subscription.unsubscribe(); };
  }, [router.pathname]);

  if (!checked && router.pathname !== '/login') {
    return <div className={`${spaceGrotesk.variable} ${inter.variable}`} style={{ minHeight: '100vh' }} />;
  }

  return (
    <div className={`${spaceGrotesk.variable} ${inter.variable}`}>
      <Component {...pageProps} />
    </div>
  );
}
