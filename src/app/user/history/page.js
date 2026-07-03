'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import PageLayout from '@/components/PageLayout';
import { format } from 'date-fns';
import { id } from 'date-fns/locale';
import toast, { Toaster } from 'react-hot-toast';
import { CalendarDays, CheckCircle2, Clock3, FileText, History, MapPin } from 'lucide-react';
import styles from '@/styles/History.module.css';

export default function HistoryPage() {
  const router = useRouter();
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const token = localStorage.getItem('token');
    if (!token) {
      router.push('/login');
      return;
    }
    fetchHistory();
  // Fetch once after the session guard passes.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [router]);

  const fetchHistory = async () => {
    try {
      const token = localStorage.getItem('token');
      const response = await fetch('/api/absensi/history', {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      if (!response.ok) {
        throw new Error('Failed to fetch');
      }

      const data = await response.json();
      setHistory(data.absensi);
    } catch (error) {
      toast.error('Gagal memuat riwayat');
      console.error('Error:', error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <PageLayout>
      <div className={styles.pageContainer}>
        <Toaster position="top-center" />
        <div className={styles.contentContainer}>
        <div className={styles.header}>
          <div className={styles.headerIcon}><History size={22} /></div>
          <div>
            <h1 className={styles.headerTitle}>Riwayat Absensi</h1>
            <p className={styles.headerSubtitle}>Ringkasan kehadiran 30 hari terakhir</p>
          </div>
          <div className={styles.recordCount}><strong>{history.length}</strong><span>Catatan</span></div>
        </div>

        {loading ? (
          <div className={styles.loading}>Memuat riwayat...</div>
        ) : history.length === 0 ? (
          <div className={styles.emptyState}>
            <p>Belum ada riwayat absensi</p>
          </div>
        ) : (
          <div className={styles.historyList}>
            {history.map((absensi) => (
              <div key={absensi._id} className={styles.historyCard}>
                <div className={styles.cardHeader}>
                  <div>
                    <p className={styles.cardDate}><CalendarDays size={15} />
                      {format(new Date(absensi.tanggal), 'EEEE, dd MMMM yyyy', {
                        locale: id,
                      })}
                    </p>
                    <p className={styles.cardStatus}>Status kehadiran: {absensi.status}</p>
                  </div>
                  {absensi.checkOutTime && (
                    <span className={styles.completeBadge}><CheckCircle2 size={13} /> Lengkap</span>
                  )}
                </div>

                <div className={styles.cardGrid}>
                  <div>
                    <p className={styles.cardLabel}><Clock3 size={13} /> Check-in</p>
                    <p className={styles.cardValue}>
                      {absensi.checkInTime
                        ? format(new Date(absensi.checkInTime), 'HH:mm')
                        : '-'}
                    </p>
                    {absensi.checkInAddress && (
                      <p className={styles.cardAddress}><MapPin size={12} /> {absensi.checkInAddress}</p>
                    )}
                  </div>
                  <div>
                    <p className={styles.cardLabel}><Clock3 size={13} /> Check-out</p>
                    <p className={styles.cardValue}>
                      {absensi.checkOutTime
                        ? format(new Date(absensi.checkOutTime), 'HH:mm')
                        : '-'}
                    </p>
                    {absensi.workDuration && (
                      <p className={styles.cardDuration}>
                        Durasi: {Math.floor(absensi.workDuration / 60)}j{' '}
                        {absensi.workDuration % 60}m
                      </p>
                    )}
                  </div>
                </div>

                {absensi.dailyReport && (
                  <div className={styles.reportSection}>
                    <p className={styles.reportLabel}><FileText size={13} /> Laporan Harian</p>
                    <p className={styles.reportText}>{absensi.dailyReport}</p>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
        </div>
      </div>
    </PageLayout>
  );
}
