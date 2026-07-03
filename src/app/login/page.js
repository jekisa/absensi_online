'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import toast, { Toaster } from 'react-hot-toast';
import { setLoginTime } from '@/hooks/useAutoLogout';
import { Eye, EyeOff, LockKeyhole, Mail } from 'lucide-react';
import styles from '@/styles/Login.module.css';
import Image from 'next/image';

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  useEffect(() => {
    const token = localStorage.getItem('token');
    const user = localStorage.getItem('user');

    if (token && user) {
      const userData = JSON.parse(user);
      router.replace(userData.role === 'ADMIN' ? '/admin' : '/user');
    }
  }, [router]);

  const handleLogin = async (e) => {
    e.preventDefault();
    setLoading(true);

    try {
      const response = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error);
      }

      localStorage.setItem('token', data.token);
      localStorage.setItem('user', JSON.stringify(data.user));
      setLoginTime();

      toast.success('Login berhasil!');
      setTimeout(() => {
        router.replace(data.user.role === 'ADMIN' ? '/admin' : '/user');
      }, 500);
    } catch (error) {
      toast.error(error.message || 'Login gagal');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className={styles.container}>
      <Toaster position="top-center" />

      <div className={styles.shell}>
        <section className={styles.brandPanel}>
          <Image src="/Images/logo_dea2.png" alt="DEA Trans Solusindo" width={155} height={52} priority className={styles.brandLogo} />
          <div className={styles.brandCopy}>
            <h1>Attendance Command Center</h1>
            <p>Pantau kehadiran, lokasi, dan produktivitas tim dalam satu dashboard yang rapi.</p>
          </div>
          <div className={styles.previewCard}>
            <span>Total Karyawan</span>
            <strong>38</strong>
            <i />
          </div>
        </section>

        <section className={styles.card}>
          <div className={styles.mobileLogo}>
            <Image src="/Images/logo_dea2.png" alt="DEA Trans Solusindo" width={138} height={46} priority />
          </div>

          <div className={styles.titleBlock}>
            <h2>Login</h2>
            <p>Masuk untuk melanjutkan absensi hari ini.</p>
          </div>

          <form onSubmit={handleLogin} className={styles.form}>
            <div className={styles.formGroup}>
              <label className={styles.label}>Email</label>
              <div className={styles.inputWrapper}>
                <Mail size={18} />
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className={styles.input}
                  placeholder="Email atau username"
                  required
                  autoComplete="email"
                />
              </div>
            </div>

            <div className={styles.formGroup}>
              <label className={styles.label}>Password</label>
              <div className={styles.inputWrapper}>
                <LockKeyhole size={18} />
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className={styles.input}
                  placeholder="Password"
                  required
                  autoComplete="current-password"
                />
                <button
                  type="button"
                  className={styles.passwordToggle}
                  onClick={() => setShowPassword((value) => !value)}
                  aria-label={showPassword ? 'Sembunyikan password' : 'Tampilkan password'}
                >
                  {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
            </div>

            <button type="submit" disabled={loading} className={styles.submitBtn}>
              {loading ? <span className={styles.spinner} /> : 'Login'}
            </button>
          </form>

          <p className={styles.footerText}>
            Belum punya akun? <a href="/register" className={styles.link}>Daftar di sini</a>
          </p>
        </section>
      </div>
    </div>
  );
}
