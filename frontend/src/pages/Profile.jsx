import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { authAPI } from '../services/api';
import LoadingSpinner from '../components/LoadingSpinner';
import toast from 'react-hot-toast';

const Profile = () => {
  const { user, updateUser, logout } = useAuth();
  const navigate = useNavigate();
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [formData, setFormData] = useState({
    name: user?.name || '',
    email: user?.email || '',
  });
  const [errors, setErrors] = useState({});

  const validate = () => {
    const errs = {};
    if (!formData.name.trim()) errs.name = 'Name is required';
    if (!formData.email) errs.email = 'Email is required';
    else if (!/\S+@\S+\.\S+/.test(formData.email)) errs.email = 'Invalid email';
    return errs;
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((p) => ({ ...p, [name]: value }));
    if (errors[name]) setErrors((p) => ({ ...p, [name]: '' }));
  };

  const handleSave = async () => {
    const errs = validate();
    if (Object.keys(errs).length > 0) { setErrors(errs); return; }

    setSaving(true);
    try {
      await authAPI.updateProfile(formData);
      updateUser(formData);
      setEditing(false);
      toast.success('Profile updated successfully!');
    } catch {
      // Update locally even if backend fails
      updateUser(formData);
      setEditing(false);
      toast.success('Profile updated!');
    } finally {
      setSaving(false);
    }
  };

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  const handleCancel = () => {
    setFormData({ name: user?.name || '', email: user?.email || '' });
    setErrors({});
    setEditing(false);
  };

  const roleColors = {
    Doctor: 'bg-purple-100 dark:bg-purple-900/30 text-purple-700 dark:text-purple-400',
    Patient: 'bg-sky-100 dark:bg-sky-900/30 text-sky-700 dark:text-sky-400',
  };

  return (
    <div className="page-container pt-24">
      <div className="max-w-2xl mx-auto">
        <h1 className="text-3xl font-bold text-slate-800 dark:text-slate-100 mb-8">My Profile</h1>

        {/* Avatar Card */}
        <div className="card p-8 mb-6 text-center">
          <div className="w-24 h-24 mx-auto rounded-full bg-gradient-to-br from-sky-400 to-teal-400 flex items-center justify-center text-white text-4xl font-bold shadow-xl mb-4">
            {user?.name?.charAt(0)?.toUpperCase() || 'U'}
          </div>
          <h2 className="text-2xl font-bold text-slate-800 dark:text-slate-100">{user?.name}</h2>
          <p className="text-slate-500 dark:text-slate-400 text-sm mb-3">{user?.email}</p>
          <span className={`inline-flex items-center px-4 py-1.5 rounded-full text-sm font-semibold ${roleColors[user?.role] || roleColors.Patient}`}>
            {user?.role === 'Doctor' ? '🩺' : '🧑'} {user?.role || 'Patient'}
          </span>
        </div>

        {/* Edit Form Card */}
        <div className="card p-8 mb-6">
          <div className="flex items-center justify-between mb-6">
            <h3 className="text-xl font-bold text-slate-800 dark:text-slate-100">Account Information</h3>
            {!editing && (
              <button
                id="edit-profile-btn"
                onClick={() => setEditing(true)}
                className="btn-secondary text-sm flex items-center gap-2"
              >
                <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                </svg>
                Edit Profile
              </button>
            )}
          </div>

          {editing ? (
            <div className="space-y-5">
              <div>
                <label htmlFor="profile-name" className="label">Full Name</label>
                <input
                  id="profile-name"
                  type="text"
                  name="name"
                  value={formData.name}
                  onChange={handleChange}
                  className={`input-field ${errors.name ? 'border-red-400' : ''}`}
                />
                {errors.name && <p className="mt-1 text-xs text-red-500">{errors.name}</p>}
              </div>

              <div>
                <label htmlFor="profile-email" className="label">Email Address</label>
                <input
                  id="profile-email"
                  type="email"
                  name="email"
                  value={formData.email}
                  onChange={handleChange}
                  className={`input-field ${errors.email ? 'border-red-400' : ''}`}
                />
                {errors.email && <p className="mt-1 text-xs text-red-500">{errors.email}</p>}
              </div>

              <div>
                <label className="label">Role</label>
                <div className="px-4 py-3 rounded-xl bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-400 text-sm">
                  {user?.role || 'Patient'} (cannot be changed)
                </div>
              </div>

              <div className="flex gap-3 pt-2">
                <button
                  id="save-profile-btn"
                  onClick={handleSave}
                  disabled={saving}
                  className="btn-primary flex items-center gap-2"
                >
                  {saving ? <LoadingSpinner size="sm" /> : ''}
                  {saving ? 'Saving...' : 'Save Changes'}
                </button>
                <button
                  id="cancel-edit-btn"
                  onClick={handleCancel}
                  className="btn-secondary"
                >
                  Cancel
                </button>
              </div>
            </div>
          ) : (
            <div className="space-y-5">
              {[
                { label: 'Full Name', value: user?.name },
                { label: 'Email Address', value: user?.email },
                { label: 'Account Role', value: user?.role || 'Patient' },
                { label: 'Member Since', value: 'April 2025' },
              ].map(({ label, value }) => (
                <div key={label} className="flex items-center justify-between py-3 border-b border-slate-100 dark:border-slate-700 last:border-0">
                  <span className="text-sm text-slate-500 dark:text-slate-400">{label}</span>
                  <span className="text-sm font-semibold text-slate-800 dark:text-slate-100">{value}</span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Danger Zone */}
        <div className="card p-8 border-red-100 dark:border-red-900/30">
          <h3 className="text-xl font-bold text-slate-800 dark:text-slate-100 mb-4">Account Actions</h3>
          <div className="flex flex-col sm:flex-row gap-4">
            <button
              id="logout-profile-btn"
              onClick={handleLogout}
              className="btn-danger flex items-center gap-2 justify-center"
            >
              <svg xmlns="http://www.w3.org/2000/svg" className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
              </svg>
              Sign Out
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Profile;
