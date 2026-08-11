'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import PageLayout from '@/components/PageLayout';
import UsersTable from '@/components/UsersTable';
import { useUsers, useDeleteUser, useUpdateUser } from '@/hooks/useUsers';
import { useAutoLogout } from '@/hooks/useAutoLogout';
import toast, { Toaster } from 'react-hot-toast';
import { Eye, EyeOff, KeyRound, Plus, UserCheck, UsersRound, X } from 'lucide-react';
import styles from '@/styles/AdminUsers.module.css';

export default function UsersManagementPage() {
  const router = useRouter();
  const [token, setToken] = useState(null);
  const [showModal, setShowModal] = useState(false);
  const [editingUser, setEditingUser] = useState(null);
  const [passwordUser, setPasswordUser] = useState(null);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    phone: '',
    password: '',
  });
  const [newPassword, setNewPassword] = useState('');

  // Auto logout after 30 minutes
  useAutoLogout();

  // TanStack Query hooks
  const { data: users = [], isLoading, error, refetch } = useUsers(token);
  const deleteUserMutation = useDeleteUser(token);
  const updateUserMutation = useUpdateUser(token);

  useEffect(() => {
    const user = localStorage.getItem('user');
    if (!user) {
      router.push('/login');
      return;
    }

    const userData = JSON.parse(user);
    if (userData.role !== 'ADMIN') {
      router.push('/admin');
      return;
    }

    const storedToken = localStorage.getItem('token');
    setToken(storedToken);
  }, [router]);

  const resetModal = () => {
    setShowModal(false);
    setEditingUser(null);
    setFormData({ name: '', email: '', phone: '', password: '' });
  };

  const resetPasswordModal = () => {
    setPasswordUser(null);
    setNewPassword('');
    setShowNewPassword(false);
  };

  const handleChangePassword = async (e) => {
    e.preventDefault();
    try {
      await updateUserMutation.mutateAsync({
        userId: passwordUser._id,
        updates: { password: newPassword },
      });
      toast.success('Password user berhasil diubah');
      resetPasswordModal();
    } catch (error) {
      toast.error(error.message || 'Gagal mengubah password');
    }
  };

  const handleSaveUser = async (e) => {
    e.preventDefault();

    try {
      if (editingUser) {
        const updates = { ...formData };
        if (!updates.password) delete updates.password;
        await updateUserMutation.mutateAsync({ userId: editingUser._id, updates });
        toast.success('Data user berhasil diperbarui');
        resetModal();
        return;
      }

      const token = localStorage.getItem('token');
      const response = await fetch('/api/admin/users', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(formData),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error);
      }

      toast.success('User berhasil ditambahkan');
      resetModal();
      refetch();
    } catch (error) {
      toast.error(error.message);
    }
  };

  const handleEditUser = (user) => {
    setEditingUser(user);
    setFormData({
      name: user.nama || user.name,
      email: user.email,
      phone: user.phone || '',
      password: '',
    });
    setShowModal(true);
  };

  const handleDeleteUser = async (user) => {
    if (!confirm(`Yakin ingin menghapus user ${user.nama || user.name}?`)) return;

    try {
      await deleteUserMutation.mutateAsync(user._id);
      toast.success('User berhasil dihapus');
    } catch (error) {
      toast.error('Gagal menghapus user');
    }
  };

  return (
    <PageLayout>
      <div className={styles.pageContainer}>
        <Toaster position="top-center" />

        <div className={styles.contentContainer}>
        <div className={styles.headerSection}>
          <div>
            <span className={styles.eyebrow}><UsersRound size={14} /> Manajemen Tim</span>
            <h1 className={styles.headerTitle}>Kelola Karyawan</h1>
            <p className={styles.headerSubtitle}>Tambah, perbarui, dan kelola akses akun karyawan.</p>
          </div>
          <button onClick={() => { setEditingUser(null); setShowModal(true); }} className={styles.addBtn}>
            <Plus size={17} /> Tambah Karyawan
          </button>
        </div>

        <div className={styles.summaryBar}>
          <span className={styles.summaryIcon}><UserCheck size={19} /></span>
          <div><strong>{users.filter((item) => item.isActive).length}</strong><small>Karyawan aktif</small></div>
          <div><strong>{users.length}</strong><small>Total akun</small></div>
        </div>

        {isLoading ? (
          <div className={styles.loading}>Loading...</div>
        ) : error ? (
          <div className={styles.error}>Gagal memuat data user</div>
        ) : users.length === 0 ? (
          <div className={styles.emptyState}>Belum ada user terdaftar</div>
        ) : (
          <UsersTable
            users={users}
            onEdit={handleEditUser}
            onDelete={handleDeleteUser}
            onManagePassword={setPasswordUser}
          />
        )}

        {passwordUser && (
          <div className={styles.modalOverlay}>
            <div className={styles.modal}>
              <div className={styles.modalHeader}>
                <div><span className={styles.eyebrow}><KeyRound size={14} /> Keamanan akun</span><h2 className={styles.modalTitle}>Password User</h2></div>
                <button type="button" className={styles.modalClose} onClick={resetPasswordModal} aria-label="Tutup"><X size={18} /></button>
              </div>
              <p className={styles.passwordNote}>Password lama disimpan secara terenkripsi dan tidak dapat ditampilkan. Status saat ini:</p>
              <div className={styles.passwordStatus}><Eye size={16} /> {passwordUser.passwordConfigured ? 'Password sudah diatur (••••••)' : 'Password belum diatur'}</div>
              <form onSubmit={handleChangePassword}>
                <div className={styles.formGroup}>
                  <label className={styles.label}>Password Baru</label>
                  <div className={styles.passwordField}>
                    <input type={showNewPassword ? 'text' : 'password'} value={newPassword} onChange={(e) => setNewPassword(e.target.value)} className={styles.input} minLength={6} required autoComplete="new-password" />
                    <button type="button" className={styles.passwordToggle} onClick={() => setShowNewPassword((value) => !value)} aria-label={showNewPassword ? 'Sembunyikan password' : 'Tampilkan password'}>{showNewPassword ? <EyeOff size={17} /> : <Eye size={17} />}</button>
                  </div>
                </div>
                <div className={styles.buttonGroup}>
                  <button type="submit" className={styles.submitBtn}>Simpan Password</button>
                  <button type="button" onClick={resetPasswordModal} className={styles.cancelBtn}>Batal</button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>

        {/* Add User Modal */}
        {showModal && (
          <div className={styles.modalOverlay}>
            <div className={styles.modal}>
              <div className={styles.modalHeader}>
                <div><span className={styles.eyebrow}>{editingUser ? 'Perbarui akun' : 'Akun baru'}</span><h2 className={styles.modalTitle}>{editingUser ? 'Edit Karyawan' : 'Tambah Karyawan'}</h2></div>
                <button type="button" className={styles.modalClose} onClick={resetModal} aria-label="Tutup"><X size={18} /></button>
              </div>

              <form onSubmit={handleSaveUser}>
                <div className={styles.formGroup}>
                  <label className={styles.label}>Nama Lengkap</label>
                  <input
                    type="text"
                    value={formData.name}
                    onChange={(e) =>
                      setFormData({ ...formData, name: e.target.value })
                    }
                    className={styles.input}
                    required
                  />
                </div>

                <div className={styles.formGroup}>
                  <label className={styles.label}>Email</label>
                  <input
                    type="email"
                    value={formData.email}
                    onChange={(e) =>
                      setFormData({ ...formData, email: e.target.value })
                    }
                    className={styles.input}
                    required
                  />
                </div>

                <div className={styles.formGroup}>
                  <label className={styles.label}>Nomor HP</label>
                  <input
                    type="tel"
                    value={formData.phone}
                    onChange={(e) =>
                      setFormData({ ...formData, phone: e.target.value })
                    }
                    className={styles.input}
                  />
                </div>

                <div className={styles.formGroup}>
                  <label className={styles.label}>Password {editingUser && <small>(kosongkan jika tidak diubah)</small>}</label>
                  <input
                    type="password"
                    value={formData.password}
                    onChange={(e) =>
                      setFormData({ ...formData, password: e.target.value })
                    }
                    className={styles.input}
                    required={!editingUser}
                    minLength={6}
                  />
                </div>

                <div className={styles.buttonGroup}>
                  <button type="submit" className={styles.submitBtn}>
                    {editingUser ? 'Simpan Perubahan' : 'Tambah Karyawan'}
                  </button>
                  <button
                    type="button"
                    onClick={resetModal}
                    className={styles.cancelBtn}
                  >
                    Batal
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
    </PageLayout>
  );
}
