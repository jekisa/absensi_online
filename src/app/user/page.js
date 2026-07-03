'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import PageLayout from '@/components/PageLayout';
import AbsenButton from '@/components/AbsenButton';
import { useAutoLogout } from '@/hooks/useAutoLogout';
import { useNotifications } from '@/hooks/useNotifications';
import toast, { Toaster } from 'react-hot-toast';
import { format } from 'date-fns';
import { id } from 'date-fns/locale';
import {
  History, MapPin, Bell, CheckCircle2, CalendarDays,
  LogIn, LogOut, Clock, Timer, X, ArrowUpRight, Sparkles
} from 'lucide-react';
import styles from '@/styles/Marketing.module.css';

export default function UserDashboard() {
  const router = useRouter();
  const [todayAbsensi, setTodayAbsensi] = useState(null);
  const [loading, setLoading] = useState(true);
  const [showNotificationPrompt, setShowNotificationPrompt] = useState(false);
  const [user, setUser] = useState(null);

  useAutoLogout();

  const {
    permission,
    isSupported,
    isLoading: notificationLoading,
    requestPermission,
    subscribe,
    checkSubscription,
  } = useNotifications();

  useEffect(() => {
    const token = localStorage.getItem('token');
    if (!token) { router.push('/login'); return; }
    const storedUser = localStorage.getItem('user');
    if (storedUser) {
      try { setUser(JSON.parse(storedUser)); } catch { /* session guard handles invalid data */ }
    }
    fetchTodayAbsensi();
    checkNotificationStatus();
  // Load the current-day snapshot once when the dashboard opens.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [router]);

  const checkNotificationStatus = async () => {
    if (!isSupported) return;
    const existingSubscription = await checkSubscription();
    if (!existingSubscription && permission === 'default') {
      setTimeout(() => setShowNotificationPrompt(true), 2000);
    }
  };

  const handleEnableNotifications = async () => {
    try {
      const result = await requestPermission();
      if (result === 'granted') {
        await subscribe();
        toast.success('Notifikasi berhasil diaktifkan!');
        setShowNotificationPrompt(false);
      } else if (result === 'denied') {
        toast.error('Izin notifikasi ditolak');
        setShowNotificationPrompt(false);
      }
    } catch (error) {
      toast.error('Gagal mengaktifkan notifikasi');
    }
  };

  const fetchTodayAbsensi = async () => {
    try {
      const token = localStorage.getItem('token');
      const response = await fetch('/api/absensi/today', {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!response.ok) throw new Error('Failed to fetch');
      const data = await response.json();
      setTodayAbsensi(data.absensi);
    } catch (error) {
      console.error('Error fetching today absensi:', error);
    } finally {
      setLoading(false);
    }
  };

  const hasCheckedIn = todayAbsensi?.checkInTime;
  const hasCheckedOut = todayAbsensi?.checkOutTime;
  const hour = new Date().getHours();
  const greeting = hour < 11 ? 'Pagi' : hour < 15 ? 'Siang' : hour < 18 ? 'Sore' : 'Malam';

  return (
    <PageLayout>
      <div className={styles.pageContainer}>
        <Toaster position="top-center" />
        <div className={styles.contentContainer}>

          <div className={styles.header}>
            <div>
              <span className={styles.eyebrow}><Sparkles size={14} /> Dashboard Karyawan</span>
              <h1 className={styles.headerTitle}>Selamat {greeting}, {user?.name?.split(' ')[0] || 'Rekan'}!</h1>
              <p className={styles.headerDate}>Siap mencatat aktivitas hari ini?</p>
            </div>
            <div className={styles.datePill}>
              <CalendarDays size={18} />
              <span>{format(new Date(), 'EEEE, dd MMMM yyyy', { locale: id })}</span>
            </div>
          </div>

          {/* Notification Prompt */}
          {showNotificationPrompt && (
            <div className={styles.notificationPrompt}>
              <div className={styles.notificationHead}>
                <div className={styles.notificationHeading}>
                  <Bell size={17} />
                  <p className={styles.notificationTitle}>Aktifkan Notifikasi</p>
                </div>
                <button
                  onClick={() => {
                    setShowNotificationPrompt(false);
                    localStorage.setItem('notificationPromptDismissed', Date.now().toString());
                  }}
                  className={styles.notificationClose}
                  aria-label="Tutup pemberitahuan"
                >
                  <X size={14} />
                </button>
              </div>
              <p className={styles.notificationText}>
                Dapatkan pengingat check-in & check-out langsung di HP Anda
              </p>
              <div className={styles.notificationButtons}>
                <button onClick={handleEnableNotifications} className={styles.notificationEnableBtn} disabled={notificationLoading}>
                  {notificationLoading ? 'Mengaktifkan...' : 'Aktifkan'}
                </button>
                <button onClick={() => {
                  setShowNotificationPrompt(false);
                  localStorage.setItem('notificationPromptDismissed', Date.now().toString());
                }} className={styles.notificationDismissBtn}>
                  Nanti
                </button>
              </div>
            </div>
          )}

          {/* Main content */}
          {loading ? (
            <div className={styles.loading} />
          ) : (
            <>
              {!hasCheckedIn && (
                <AbsenButton type="checkin" onSuccess={fetchTodayAbsensi} />
              )}

              {hasCheckedIn && !hasCheckedOut && (
                <div className={styles.absensiContainer}>
                  <div className={styles.successAlert}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '4px' }}>
                      <CheckCircle2 size={16} style={{ color: '#10b981', flexShrink: 0 }} />
                      <p className={styles.successText}>Sudah Check-in hari ini</p>
                    </div>
                    <p className={styles.successTime}>
                      <Clock size={12} style={{ display: 'inline', marginRight: '4px', verticalAlign: 'middle' }} />
                      Check-in: {format(new Date(todayAbsensi.checkInTime), 'HH:mm')}
                    </p>
                  </div>
                  <AbsenButton type="checkout" onSuccess={fetchTodayAbsensi} />
                </div>
              )}

              {hasCheckedOut && (
                <div className={styles.completedAlert}>
                  <p className={styles.completedTitle}>Absensi Hari Ini Lengkap</p>
                  <div className={styles.completedInfo}>
                    <p>
                      <LogIn size={12} style={{ display: 'inline', marginRight: '4px', verticalAlign: 'middle' }} />
                      Check-in: {format(new Date(todayAbsensi.checkInTime), 'HH:mm')}
                    </p>
                    <p>
                      <LogOut size={12} style={{ display: 'inline', marginRight: '4px', verticalAlign: 'middle' }} />
                      Check-out: {format(new Date(todayAbsensi.checkOutTime), 'HH:mm')}
                    </p>
                    <p>
                      <Timer size={12} style={{ display: 'inline', marginRight: '4px', verticalAlign: 'middle' }} />
                      Durasi: {Math.floor(todayAbsensi.workDuration / 60)}j {todayAbsensi.workDuration % 60}m
                    </p>
                  </div>
                </div>
              )}
            </>
          )}

          <div className={styles.sectionHeading}>
            <div><span>Akses cepat</span><h2>Aktivitas Anda</h2></div>
          </div>
          <div className={styles.menuGrid}>
            <Link href="/user/history" className={styles.menuCard}>
              <span className={styles.menuIcon}><History size={22} /></span>
              <div><p className={styles.menuTitle}>Riwayat Absensi</p><small>Lihat catatan kehadiran Anda</small></div>
              <ArrowUpRight size={18} className={styles.menuArrow} />
            </Link>
            <Link href="/user/visits" className={styles.menuCard}>
              <span className={`${styles.menuIcon} ${styles.menuIconGreen}`}><MapPin size={22} /></span>
              <div><p className={styles.menuTitle}>Kunjungan</p><small>Catat aktivitas dengan pelanggan</small></div>
              <ArrowUpRight size={18} className={styles.menuArrow} />
            </Link>
          </div>

        </div>
      </div>
    </PageLayout>
  );
}
