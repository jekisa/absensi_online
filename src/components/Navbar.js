'use client';

import { useEffect, useState } from 'react';
import { Bell, Menu, Sun } from 'lucide-react';
import styles from '@/styles/Navbar.module.css';
import Image from 'next/image';

export default function Navbar({ onMenuToggle }) {
  const [user, setUser] = useState(null);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const userData = localStorage.getItem('user');
    if (userData) setUser(JSON.parse(userData));

    const handleScroll = () => setScrolled(window.scrollY > 10);
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  return (
    <nav className={`${styles.navbar} ${scrolled ? styles.navbarScrolled : ''}`}>
      <div className={styles.content}>
        <button className={styles.menuBtn} onClick={onMenuToggle} aria-label="Toggle menu">
          <Menu size={22} strokeWidth={2} />
        </button>

        <div className={styles.logoWrapper}>
          <Image src="/Images/logo_dea2.png" alt="Logo" width={110} height={36} priority className={styles.logo} />
        </div>

        <div className={styles.rightSection}>
          {user && (
            <>
              <button className={styles.iconBtn} type="button" aria-label="Notifikasi">
                <Bell size={18} strokeWidth={2} />
                <span className={styles.notificationDot}>4</span>
              </button>
              <button className={styles.iconBtn} type="button" aria-label="Tampilan">
                <Sun size={18} strokeWidth={2} />
              </button>
              <div className={styles.userPill}>
                <div className={styles.avatarSmall}>
                  {user.name?.charAt(0).toUpperCase()}
                </div>
                <div className={styles.userMeta}>
                  <span className={styles.userName}>{user.name}</span>
                  <span className={styles.userRole}>{user.role}</span>
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </nav>
  );
}
