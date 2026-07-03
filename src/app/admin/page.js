'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import PageLayout from '@/components/PageLayout';
import { useAutoLogout } from '@/hooks/useAutoLogout';
import { format } from 'date-fns';
import { id } from 'date-fns/locale';
import toast, { Toaster } from 'react-hot-toast';
import {
  CalendarCheck,
  CalendarDays,
  ChevronRight,
  Clock3,
  Download,
  Filter,
  LogOut,
  MapPin,
  UserCheck,
  UserRoundX,
  UsersRound,
} from 'lucide-react';
import styles from '@/styles/Admin.module.css';

const sparklinePaths = [
  'M2 26 C12 26 12 18 22 18 S32 7 42 12 S52 29 62 16 S72 7 82 21 S92 25 102 11 S112 23 122 15',
  'M2 24 C12 16 18 26 28 20 S42 6 52 15 S62 30 72 16 S82 7 92 22 S102 10 122 16',
  'M2 20 C12 28 22 8 32 18 S42 28 52 17 S62 13 72 24 S82 7 92 15 S102 24 122 16',
  'M2 18 C12 28 22 20 32 12 S42 25 52 18 S62 9 72 18 S82 23 92 15 S102 9 122 17',
];

function Sparkline({ tone = 'purple', index = 0 }) {
  return (
    <svg className={`${styles.sparkline} ${styles[`sparkline${tone}`]}`} viewBox="0 0 124 34" aria-hidden="true">
      <path d={sparklinePaths[index % sparklinePaths.length]} />
    </svg>
  );
}

function initials(name = 'U') {
  return name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0])
    .join('')
    .toUpperCase();
}

function getAbsensiStatus(absensi) {
  if (!absensi.checkInTime) return { label: 'Belum Check-in', className: 'badgeRed' };
  if (!absensi.checkOutTime) return { label: 'Working', className: 'badgeGreen' };
  return { label: 'Check-out', className: 'badgePurple' };
}

export default function AdminDashboard() {
  const router = useRouter();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [user, setUser] = useState(null);

  useAutoLogout();

  useEffect(() => {
    const storedUser = localStorage.getItem('user');
    if (!storedUser) {
      router.push('/login');
      return;
    }

    let userData;
    try {
      userData = JSON.parse(storedUser);
    } catch {
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      router.push('/login');
      return;
    }

    if (userData.role !== 'ADMIN') {
      router.push('/user');
      return;
    }

    setUser(userData);
    const fetchDashboard = async () => {
      try {
        const token = localStorage.getItem('token');
        const response = await fetch('/api/admin/dashboard', {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });

        if (!response.ok) throw new Error('Failed to fetch');

        const result = await response.json();
        setData(result);
      } catch (error) {
        toast.error('Gagal memuat data');
        console.error('Error:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchDashboard();
  }, [router]);

  const todayAbsensi = data?.todayAbsensi || [];
  const stats = data?.stats || {};
  const total = stats.totalUsers ?? stats.totalMarketing ?? 0;
  const checkedIn = stats.checkedIn ?? 0;
  const checkedOut = stats.checkedOut ?? 0;
  const notCheckedIn = stats.notCheckedIn ?? Math.max(total - checkedIn, 0);
  const working = Math.max(checkedIn - checkedOut, 0);
  const lateCount = todayAbsensi.filter((item) => {
    if (!item.checkInTime) return false;
    return new Date(item.checkInTime).getHours() >= 9;
  }).length;
  const attendanceRate = total ? Math.round((checkedIn / total) * 100) : 0;
  const onTimeCount = Math.max(checkedIn - lateCount, 0);
  const onTimePercent = total ? Math.round((onTimeCount / total) * 100) : 0;
  const checkedInPercent = total ? Math.round((checkedIn / total) * 100) : 0;
  const checkInTimes = todayAbsensi
    .filter((item) => item.checkInTime)
    .map((item) => new Date(item.checkInTime).getTime());
  const averageCheckInTime = checkInTimes.length
    ? format(new Date(checkInTimes.reduce((sum, time) => sum + time, 0) / checkInTimes.length), 'HH:mm')
    : null;

  const visibleAbsensi = todayAbsensi.slice(0, 5);
  const displayName = user?.name?.split(' ')[0] || 'Admin';
  const now = new Date();
  const greeting = now.getHours() < 11 ? 'Pagi' : now.getHours() < 15 ? 'Siang' : now.getHours() < 18 ? 'Sore' : 'Malam';
  const monthName = format(now, 'MMMM yyyy', { locale: id });
  const currentDate = now.getDate();
  const firstDayOffset = (new Date(now.getFullYear(), now.getMonth(), 1).getDay() + 6) % 7;
  const daysInMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate();
  const calendarDays = [
    ...Array.from({ length: firstDayOffset }, () => null),
    ...Array.from({ length: daysInMonth }, (_, index) => index + 1),
  ];

  const summaryCards = [
    { label: 'Sudah Check In', value: checkedIn, note: `${attendanceRate}% hadir hari ini`, icon: UserCheck, tone: 'green' },
    { label: 'Sedang Bekerja', value: working, note: `${working} masih aktif`, icon: UsersRound, tone: 'purple' },
    { label: 'Belum Check In', value: notCheckedIn, note: `${notCheckedIn} belum hadir`, icon: Clock3, tone: 'orange' },
    { label: 'Terlambat', value: lateCount, note: `${lateCount} terlambat`, icon: UserRoundX, tone: 'red' },
  ];

  const metricCards = [
    { label: 'Total Karyawan', value: total, note: 'Akun aktif', icon: UsersRound, tone: 'purple' },
    { label: 'Check-in Hari Ini', value: checkedIn, note: `${attendanceRate}% tingkat kehadiran`, icon: CalendarCheck, tone: 'green' },
    { label: 'Check-out Hari Ini', value: checkedOut, note: `${working} masih bekerja`, icon: LogOut, tone: 'violet' },
    { label: 'Belum Check-in', value: notCheckedIn, note: `${lateCount} terlambat`, icon: UserRoundX, tone: 'red' },
  ];

  const exportToday = async () => {
    const toastId = toast.loading('Menyiapkan laporan hari ini...');

    try {
      const token = localStorage.getItem('token');
      const date = format(new Date(), 'yyyy-MM-dd');
      const params = new URLSearchParams({ startDate: date, endDate: date });
      const response = await fetch(`/api/admin/reports/export?${params}`, {
        headers: { Authorization: `Bearer ${token}` },
      });

      if (!response.ok) {
        const result = await response.json().catch(() => ({}));
        throw new Error(result.error || 'Gagal membuat laporan');
      }

      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      const disposition = response.headers.get('content-disposition') || '';
      const responseFilename = disposition.match(/filename="?([^";]+)"?/i)?.[1];
      link.href = url;
      link.download = responseFilename || `Laporan_Kehadiran_${date}.xlsx`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
      toast.success('Laporan berhasil diekspor', { id: toastId });
    } catch (error) {
      toast.error(error.message || 'Gagal mengekspor laporan', { id: toastId });
    }
  };

  if (loading) {
    return (
      <PageLayout>
        <div className={styles.pageContainer}>
          <div className={styles.loading}>Memuat dashboard...</div>
        </div>
      </PageLayout>
    );
  }

  return (
    <PageLayout>
      <div className={styles.pageContainer}>
        <Toaster position="top-center" />

        <div className={styles.contentContainer}>
          <section className={styles.hero}>
            <div>
              <h1 className={styles.heroTitle}>Selamat {greeting}, {displayName}</h1>
              <p className={styles.heroSubtitle}>Semoga harimu menyenangkan dan tetap produktif.</p>
            </div>
          </section>

          <div className={styles.summaryGrid}>
            {summaryCards.map((card, index) => {
              const Icon = card.icon;
              return (
                <article key={card.label} className={styles.summaryCard}>
                  <div className={styles.summaryTop}>
                    <span className={`${styles.summaryIcon} ${styles[card.tone]}`}>
                      <Icon size={19} />
                    </span>
                    <div>
                      <span className={styles.summaryLabel}>{card.label}</span>
                      <strong>{card.value}</strong>
                    </div>
                  </div>
                  <div className={styles.summaryBottom}>
                    <span className={card.tone === 'red' || card.tone === 'orange' ? styles.trendDown : styles.trendUp}>
                      {card.note}
                    </span>
                    <Sparkline tone={card.tone === 'green' ? 'green' : card.tone === 'red' ? 'red' : 'purple'} index={index} />
                  </div>
                </article>
              );
            })}
          </div>

          <div className={styles.metricGrid}>
            {metricCards.map((card) => {
              const Icon = card.icon;
              return (
                <article key={card.label} className={styles.metricCard}>
                  <div className={styles.metricTop}>
                    <span>{card.label}</span>
                    <span className={`${styles.metricIcon} ${styles[card.tone]}`}>
                      <Icon size={22} />
                    </span>
                  </div>
                  <strong>{card.value}</strong>
                  <span className={card.tone === 'red' ? styles.trendDown : styles.trendUp}>{card.note}</span>
                  <Icon className={styles.metricWatermark} aria-hidden="true" />
                </article>
              );
            })}
          </div>

          <div className={styles.dashboardGrid}>
            <section className={`${styles.panel} ${styles.progressPanel}`}>
              <div className={styles.panelHeader}>
                <h2>Attendance Progress Hari Ini</h2>
                <button className={styles.compactSelect}>Hari Ini</button>
              </div>
              <div className={styles.progressContent}>
                <div className={styles.progressRing} style={{ '--progress': `${attendanceRate}%` }}>
                  <span>{attendanceRate}%</span>
                </div>
                <div className={styles.progressInfo}>
                  <strong>{checkedIn} dari {Math.max(total, checkedIn)} orang</strong>
                  <div className={styles.progressBar}>
                    <span style={{ width: `${attendanceRate}%` }} />
                  </div>
                  <div className={styles.progressStats}>
                    <span><b>{checkedIn}</b> Hadir</span>
                    <span><b>{lateCount}</b> Terlambat</span>
                    <span><b>{notCheckedIn}</b> Tidak Hadir</span>
                    <span><b>{Math.max(total - checkedIn - notCheckedIn, 0)}</b> Cuti/Izin</span>
                  </div>
                </div>
              </div>
            </section>

            <section className={`${styles.panel} ${styles.statusPanel}`}>
              <div className={styles.panelHeader}>
                <h2>Status Kehadiran</h2>
              </div>
              <div className={styles.statusContent}>
                <div
                  className={styles.donut}
                  style={{ '--on-time': `${onTimePercent}%`, '--checked-in': `${checkedInPercent}%` }}
                />
                <div className={styles.legend}>
                  <span><i className={styles.dotGreen} />Tepat waktu <b>{onTimeCount}</b></span>
                  <span><i className={styles.dotOrange} />Terlambat <b>{lateCount}</b></span>
                  <span><i className={styles.dotRed} />Belum hadir <b>{notCheckedIn}</b></span>
                </div>
              </div>
              <div className={styles.panelFooter}>Total Karyawan <b>{total}</b></div>
            </section>

            <section className={`${styles.panel} ${styles.activityPanel}`}>
              <div className={styles.panelHeader}>
                <h2>Aktivitas Terbaru</h2>
                <button onClick={() => router.push('/admin/reports')}>Lihat semua</button>
              </div>
              <div className={styles.activityList}>
                {visibleAbsensi.length === 0 ? (
                  <p className={styles.emptyState}>Belum ada aktivitas hari ini</p>
                ) : visibleAbsensi.map((absensi, index) => {
                  const name = absensi.userId?.name || 'Karyawan';
                  const time = absensi.checkOutTime || absensi.checkInTime;
                  const status = getAbsensiStatus(absensi);
                  return (
                    <div className={styles.activityItem} key={absensi._id || index}>
                      <span className={`${styles.timelineDot} ${styles[status.className]}`} />
                      <span className={styles.activityAvatar}>{initials(name)}</span>
                      <div>
                        <strong>{name}</strong>
                        <span>{status.label}</span>
                        <small><MapPin size={11} /> {absensi.checkInAddress || 'Lokasi belum tersedia'}</small>
                      </div>
                      <time>{time ? format(new Date(time), 'HH:mm') : '-'}</time>
                    </div>
                  );
                })}
              </div>
            </section>

            <section className={`${styles.panel} ${styles.mapPanel}`}>
              <div className={styles.panelHeader}>
                <h2>Lokasi Karyawan Hari Ini</h2>
                <span className={styles.compactSelect}>Semua Lokasi</span>
              </div>
              <div className={styles.mapCanvas}>
                {visibleAbsensi.slice(0, 5).map((absensi, index) => (
                  <span
                    key={absensi._id || index}
                    className={styles.mapPin}
                    style={{ left: `${18 + index * 16}%`, top: `${30 + (index % 3) * 18}%` }}
                  >
                    {initials(absensi.userId?.name || 'U').slice(0, 1)}
                  </span>
                ))}
                <div className={styles.mapCard}>
                  <strong>{visibleAbsensi[0]?.userId?.name || 'Belum ada data'}</strong>
                  <span>{visibleAbsensi[0]?.checkInTime ? format(new Date(visibleAbsensi[0].checkInTime), 'HH:mm') : '-'}</span>
                  <small>{visibleAbsensi[0]?.checkInAddress || 'Lokasi belum tersedia'}</small>
                </div>
              </div>
            </section>

            <section className={`${styles.panel} ${styles.insightPanel}`}>
              <div className={styles.panelHeader}>
                <h2>Insight Hari Ini</h2>
              </div>
              <div className={styles.insightList}>
                {[
                  `${lateCount} karyawan terlambat datang hari ini`,
                  `${notCheckedIn} karyawan belum melakukan check-in`,
                  `Tingkat kehadiran hari ini ${attendanceRate}%`,
                  averageCheckInTime ? `Rata-rata waktu check-in ${averageCheckInTime}` : 'Belum ada check-in tercatat',
                ].map((text) => (
                  <div key={text} className={styles.insightItem}>
                    <span>{text}</span>
                    <ChevronRight size={16} />
                  </div>
                ))}
              </div>
            </section>

            <section className={`${styles.panel} ${styles.calendarPanel}`}>
              <div className={styles.panelHeader}>
                <h2>Kalender</h2>
              </div>
              <div className={styles.calendarTitle}>
                <strong>{monthName}</strong>
                <div>
                  <ChevronRight size={17} className={styles.chevronLeft} />
                  <ChevronRight size={17} />
                </div>
              </div>
              <div className={styles.calendarGrid}>
                {['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab', 'Min'].map((day) => <span key={day}>{day}</span>)}
                {calendarDays.map((day, index) => (
                  <b key={`${day || 'empty'}-${index}`} className={day === currentDate ? styles.today : ''}>{day || ''}</b>
                ))}
              </div>
            </section>
          </div>

          <section className={styles.tableContainer}>
            <div className={styles.tableToolbar}>
              <h2>Absensi Hari Ini</h2>
              <div>
                <button onClick={() => router.push('/admin/reports')}><Filter size={15} />Filter</button>
                <button onClick={exportToday}><Download size={15} />Export</button>
              </div>
            </div>

            {todayAbsensi.length === 0 ? (
              <p className={styles.emptyState}>Belum ada yang absen hari ini</p>
            ) : (
              <div className={styles.tableWrapper}>
                <table className={styles.table}>
                  <thead>
                    <tr>
                      <th>Nama</th>
                      <th>Jabatan</th>
                      <th>Lokasi</th>
                      <th>Check-in</th>
                      <th>Check-out</th>
                      <th>Durasi</th>
                      <th>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {todayAbsensi.map((absensi) => {
                      const status = getAbsensiStatus(absensi);
                      return (
                        <tr key={absensi._id}>
                          <td className={styles.nameCell}>
                            <span>{initials(absensi.userId?.name || 'N/A').slice(0, 1)}</span>
                            {absensi.userId?.name || 'N/A'}
                          </td>
                          <td>{absensi.userId?.role === 'ADMIN' ? 'Admin' : 'Karyawan'}</td>
                          <td className={styles.addressCell}>{absensi.checkInAddress || '-'}</td>
                          <td>{absensi.checkInTime ? format(new Date(absensi.checkInTime), 'HH:mm') : '-'}</td>
                          <td>{absensi.checkOutTime ? format(new Date(absensi.checkOutTime), 'HH:mm') : '-'}</td>
                          <td>
                            {absensi.workDuration
                              ? `${Math.floor(absensi.workDuration / 60)} Jam ${absensi.workDuration % 60} Menit`
                              : '-'}
                          </td>
                          <td>
                            <span className={`${styles.statusBadge} ${styles[status.className]}`}>
                              {status.label}
                            </span>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </section>

          <footer className={styles.footer}>© 2026 DEA Trans Solusindo. All rights reserved.</footer>
        </div>
      </div>
    </PageLayout>
  );
}
