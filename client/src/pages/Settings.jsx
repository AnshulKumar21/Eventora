import { useState, useEffect, useContext } from 'react';
import { useNavigate } from 'react-router-dom';
import { AuthContext } from '../context/AuthContext';
import { Settings as SettingsIcon, User, Lock, Bell, Moon, LogOut, Camera, Check } from 'lucide-react';

const EVENT_CATEGORIES = [
    "Technology", "Business", "Music", "Art", "Sports", 
    "Education", "Health", "Food", "Travel", "Gaming", 
    "Science", "Community", "Networking", "Workshop", 
    "Hackathon", "Conference", "Meetup", "Webinar", 
    "Dance", "Party"
];
import api from '../utils/axios';
import toast from 'react-hot-toast';
import Button from '../components/ui/Button';
import Input from '../components/ui/Input';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '../components/ui/Card';
import Avatar from '../components/ui/Avatar';
import Spinner from '../components/ui/Spinner';

export default function Settings() {
  const { user, setUser, logout } = useContext(AuthContext);
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [savingProfile, setSavingProfile] = useState(false);
  const [savingPassword, setSavingPassword] = useState(false);

  // Profile / Account State
  const [profileData, setProfileData] = useState({
    name: '',
    bio: '',
    avatar: '',
    avatarPublicId: '',
    interests: [],
  });

  // Password State
  const [passwordData, setPasswordData] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  });

  // Notifications State (Local Storage)
  const [notifications, setNotifications] = useState({
    bookingUpdates: true,
    paymentUpdates: true,
    eventReminders: true,
    hostNotifications: true,
  });

  useEffect(() => {
    fetchProfile();
    // Load local preferences
    const savedPrefs = localStorage.getItem('notificationPrefs');
    if (savedPrefs) {
      setNotifications(JSON.parse(savedPrefs));
    }
  }, []);

  const fetchProfile = async () => {
    try {
      const { data } = await api.get('/profile');
      const profileInfo = data.user || data.profile || {};
      setProfileData({
        name: profileInfo.name || '',
        bio: profileInfo.bio || '',
        avatar: profileInfo.avatar || '',
        avatarPublicId: profileInfo.avatarPublicId || '',
        interests: profileInfo.interests || [],
      });
    } catch (error) {
      if (!user) {
        toast.error('Failed to load profile data');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleProfileChange = (e) => {
    setProfileData({ ...profileData, [e.target.name]: e.target.value });
  };

  const handlePasswordChange = (e) => {
    setPasswordData({ ...passwordData, [e.target.name]: e.target.value });
  };

  const handleNotificationChange = (key) => {
    const updated = { ...notifications, [key]: !notifications[key] };
    setNotifications(updated);
    localStorage.setItem('notificationPrefs', JSON.stringify(updated));
    toast.success('Preferences updated');
  };

  const handleAvatarUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    const formDataUpload = new FormData();
    formDataUpload.append('image', file);
    const toastId = toast.loading('Uploading avatar...');
    try {
      const { data } = await api.post('/upload?folder=users', formDataUpload, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      if (data.success) {
        setProfileData(prev => ({ 
          ...prev, 
          avatar: data.imageUrl,
          avatarPublicId: data.publicId 
        }));
        toast.success('Avatar uploaded successfully!', { id: toastId });
      }
    } catch (error) {
      toast.error('Failed to upload avatar', { id: toastId });
    }
  };

  const saveProfile = async (e) => {
    e.preventDefault();
    setSavingProfile(true);
    try {
      const { data } = await api.put('/profile', profileData);
      const updatedUser = data.user || data.profile || {};
      setUser(prev => ({ ...prev, name: updatedUser.name, avatar: updatedUser.avatar }));
      toast.success('Profile settings updated');
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to update profile');
    } finally {
      setSavingProfile(false);
    }
  };

  const savePassword = async (e) => {
    e.preventDefault();
    if (passwordData.newPassword !== passwordData.confirmPassword) {
      return toast.error('New passwords do not match');
    }
    if (passwordData.newPassword.length < 6) {
      return toast.error('Password must be at least 6 characters');
    }

    setSavingPassword(true);
    try {
      await api.put('/auth/change-password', {
        currentPassword: passwordData.currentPassword,
        newPassword: passwordData.newPassword,
      });
      toast.success('Password changed successfully');
      setPasswordData({ currentPassword: '', newPassword: '', confirmPassword: '' });
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to change password');
    } finally {
      setSavingPassword(false);
    }
  };

  const handleLogout = () => {
    logout();
    toast.success('Logged out successfully');
    navigate('/login');
  };

  if (loading) return <Spinner fullScreen />;

  return (
    <div className="max-w-4xl mx-auto space-y-8 animate-fade-in pb-12">
      
      <div className="mb-8">
        <h1 className="text-3xl font-bold font-outfit text-gray-900 mb-2 flex items-center gap-3">
          <SettingsIcon className="h-8 w-8 text-brand-500" />
          Settings
        </h1>
        <p className="text-gray-500">Manage your account preferences, security, and notifications.</p>
      </div>

      <div className="grid grid-cols-1 gap-8">
        {/* Account & Profile Settings */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <User className="h-5 w-5 text-brand-400" /> Account & Profile
            </CardTitle>
            <CardDescription>Update your personal information and public profile.</CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={saveProfile} className="space-y-6">
              
              <div className="flex flex-col sm:flex-row gap-6 items-center sm:items-start pb-4 border-b border-gray-100">
                <div className="relative group">
                  <Avatar 
                    src={profileData.avatar || user?.avatar} 
                    fallback={profileData.name || user?.name}
                    size="xl"
                    className="w-24 h-24 text-3xl"
                  />
                  <label className="absolute inset-0 flex items-center justify-center bg-black/60 rounded-full cursor-pointer opacity-0 group-hover:opacity-100 transition-opacity">
                    <Camera className="h-6 w-6 text-white" />
                    <input 
                      type="file" 
                      accept="image/*" 
                      className="hidden" 
                      onChange={handleAvatarUpload}
                    />
                  </label>
                </div>
                <div className="text-center sm:text-left space-y-1 pt-2">
                  <p className="font-medium text-gray-900">Profile Picture</p>
                  <p className="text-sm text-gray-500">Click the avatar to upload a new image. Recommended size: 500x500px.</p>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <Input
                  label="Full Name"
                  name="name"
                  value={profileData.name}
                  onChange={handleProfileChange}
                  required
                />
                <Input
                  label="Email Address"
                  value={user?.email || ''}
                  disabled
                  helperText="Email address cannot be changed."
                />
              </div>

              <div className="space-y-1">
                <label className="block text-sm font-medium text-gray-700">Bio</label>
                <textarea
                  name="bio"
                  value={profileData.bio}
                  onChange={handleProfileChange}
                  rows={3}
                  className="w-full px-4 py-2 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-brand-500/20 focus:border-brand-500 transition-all resize-none"
                  placeholder="Tell us a bit about yourself..."
                />
              </div>

              <div className="space-y-3">
                <label className="block text-sm font-medium text-gray-700">My Interests (Event Categories)</label>
                <div className="flex flex-wrap gap-2">
                    {EVENT_CATEGORIES.map(category => (
                        <button
                            key={category}
                            type="button"
                            onClick={() => {
                                setProfileData(prev => ({
                                    ...prev,
                                    interests: prev.interests?.includes(category)
                                        ? prev.interests.filter(i => i !== category)
                                        : [...(prev.interests || []), category]
                                }));
                            }}
                            className={`px-3 py-1.5 rounded-lg border text-sm font-medium transition-all flex items-center gap-1.5 ${
                                profileData.interests?.includes(category) 
                                ? 'bg-brand-50 border-brand-500 text-brand-700' 
                                : 'bg-white border-gray-200 text-gray-600 hover:border-brand-300'
                            }`}
                        >
                            {profileData.interests?.includes(category) && <Check className="w-3.5 h-3.5" />}
                            {category}
                        </button>
                    ))}
                </div>
              </div>

              <div className="flex justify-end pt-4">
                <Button type="submit" disabled={savingProfile} isLoading={savingProfile}>
                  Save Profile
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>

        {/* Security Settings */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Lock className="h-5 w-5 text-brand-400" /> Password & Security
            </CardTitle>
            <CardDescription>Keep your account secure by updating your password regularly.</CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={savePassword} className="space-y-6">
              <div className="space-y-4">
                <Input
                  label="Current Password"
                  type="password"
                  name="currentPassword"
                  value={passwordData.currentPassword}
                  onChange={handlePasswordChange}
                  required
                />
                <Input
                  label="New Password"
                  type="password"
                  name="newPassword"
                  value={passwordData.newPassword}
                  onChange={handlePasswordChange}
                  required
                  helperText="Password must be at least 6 characters long."
                />
                <Input
                  label="Confirm New Password"
                  type="password"
                  name="confirmPassword"
                  value={passwordData.confirmPassword}
                  onChange={handlePasswordChange}
                  required
                />
              </div>
              <div className="flex justify-end">
                <Button type="submit" disabled={savingPassword} isLoading={savingPassword}>
                  Change Password
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>

        {/* Notification Preferences */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Bell className="h-5 w-5 text-brand-400" /> Notification Preferences
            </CardTitle>
            <CardDescription>Choose what updates you want to receive.</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {[
                { key: 'bookingUpdates', label: 'Booking Updates', desc: 'Get notified about your ticket status.' },
                { key: 'paymentUpdates', label: 'Payment Updates', desc: 'Receive receipts and payment confirmations.' },
                { key: 'eventReminders', label: 'Event Reminders', desc: 'Get reminded before your events start.' },
                { key: 'hostNotifications', label: 'Host Notifications', desc: 'Updates about events you are hosting.' },
              ].map((item) => (
                <div key={item.key} className="flex items-center justify-between py-3 border-b border-gray-100 last:border-0">
                  <div>
                    <p className="font-medium text-gray-900">{item.label}</p>
                    <p className="text-sm text-gray-500">{item.desc}</p>
                  </div>
                  <button 
                    onClick={() => handleNotificationChange(item.key)}
                    className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${notifications[item.key] ? 'bg-brand-500' : 'bg-gray-300'}`}
                  >
                    <span className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${notifications[item.key] ? 'translate-x-6' : 'translate-x-1'}`} />
                  </button>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Account Actions */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-red-600">
              <LogOut className="h-5 w-5" /> Account Actions
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-gray-500 mb-4">Logging out will end your current session on this device.</p>
            <Button variant="outline" className="text-red-600 border-red-200 hover:bg-red-50" onClick={handleLogout}>
              Logout
            </Button>
          </CardContent>
        </Card>
      </div>

    </div>
  );
}
