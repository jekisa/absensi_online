'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Image from 'next/image';
import styles from '@/styles/Home.module.css';

export default function Home() {
  const router = useRouter();

  useEffect(() => {
    const token = localStorage.getItem('token');
    const user = localStorage.getItem('user');

    if (token && user) {
      let userData;
      try {
        userData = JSON.parse(user);
      } catch {
        localStorage.removeItem('token');
        localStorage.removeItem('user');
        router.push('/login');
        return;
      }
      if (userData.role === 'ADMIN') {
        router.push('/admin');
      } else {
        router.push('/user');
      }
    } else {
      router.push('/login');
    }
  }, [router]);

  return (
    <div className={styles.splash}>
      <div className={styles.splashCard}>
        <Image src="/Images/logo_dea2.png" alt="DEA Trans Solusindo" width={142} height={46} priority />
        <span className={styles.loader} />
        <p>Menyiapkan ruang kerja Anda...</p>
      </div>
    </div>
  );
}
