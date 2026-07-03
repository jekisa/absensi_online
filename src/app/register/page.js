'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import toast, { Toaster } from 'react-hot-toast';
import { Eye, EyeOff, LockKeyhole, Mail, Phone, UserRound } from 'lucide-react';
import styles from '@/styles/Login.module.css';
import Image from 'next/image';

export default function RegisterPage() {
  const router = useRouter();
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    phone: '',
    password: '',
    confirmPassword: '',
  });
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleRegister = async (e) => {
    e.preventDefault();

    if (formData.password !== formData.confirmPassword) {
      toast.error('Password tidak cocok');
      return;
    }

    if (formData.password.length < 6) {
      toast.error('Password minimal 6 karakter');
      return;
    }

    setLoading(true);

    try {
      const response = await fetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: formData.name,
          email: formData.email,
          phone: formData.phone,
          password: formData.password,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error);
      }

      toast.success('Registrasi berhasil! Silakan login.');
      setTimeout(() => router.push('/login'), 1200);
    } catch (error) {
      toast.error(error.message || 'Registrasi gagal');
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
            <h1>Mulai Kelola Kehadiran</h1>
            <p>Buat akun baru untuk masuk ke sistem absensi DEA Trans Solusindo.</p>
          </div>
          <div className={styles.previewCard}>
            <span>Check-in Hari Ini</span>
            <strong>15</strong>
            <i />
          </div>
        </section>

        <section className={styles.card}>
          <div className={styles.mobileLogo}>
            <Image src="/Images/logo_dea2.png" alt="DEA Trans Solusindo" width={138} height={46} priority />
          </div>

          <div className={styles.titleBlock}>
            <h2>Register</h2>
            <p>Lengkapi data untuk membuat akun baru.</p>
          </div>

          <form onSubmit={handleRegister} className={styles.form}>
            <div className={styles.formGroup}>
              <label className={styles.label}>Nama Lengkap</label>
              <div className={styles.inputWrapper}>
                <UserRound size={18} />
                <input type="text" name="name" value={formData.name} onChange={handleChange} className={styles.input} placeholder="Nama lengkap Anda" required />
              </div>
            </div>

            <div className={styles.formGroup}>
              <label className={styles.label}>Email</label>
              <div className={styles.inputWrapper}>
                <Mail size={18} />
                <input type="email" name="email" value={formData.email} onChange={handleChange} className={styles.input} placeholder="nama@example.com" required />
              </div>
            </div>

            <div className={styles.formGroup}>
              <label className={styles.label}>Nomor HP</label>
              <div className={styles.inputWrapper}>
                <Phone size={18} />
                <input type="tel" name="phone" value={formData.phone} onChange={handleChange} className={styles.input} placeholder="08123456789" />
              </div>
            </div>

            <div className={styles.formGroup}>
              <label className={styles.label}>Password</label>
              <div className={styles.inputWrapper}>
                <LockKeyhole size={18} />
                <input type={showPassword ? 'text' : 'password'} name="password" value={formData.password} onChange={handleChange} className={styles.input} placeholder="Minimal 6 karakter" required minLength={6} />
                <button type="button" className={styles.passwordToggle} onClick={() => setShowPassword((value) => !value)} aria-label={showPassword ? 'Sembunyikan password' : 'Tampilkan password'}>
                  {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
            </div>

            <div className={styles.formGroup}>
              <label className={styles.label}>Konfirmasi Password</label>
              <div className={styles.inputWrapper}>
                <LockKeyhole size={18} />
                <input type={showPassword ? 'text' : 'password'} name="confirmPassword" value={formData.confirmPassword} onChange={handleChange} className={styles.input} placeholder="Ketik ulang password" required />
              </div>
            </div>

            <button type="submit" disabled={loading} className={styles.submitBtn}>
              {loading ? <span className={styles.spinner} /> : 'Daftar'}
            </button>
          </form>

          <p className={styles.footerText}>
            Sudah punya akun? <a href="/login" className={styles.link}>Login di sini</a>
          </p>
        </section>
      </div>
    </div>
  );
}
