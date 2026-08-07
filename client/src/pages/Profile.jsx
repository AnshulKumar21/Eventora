import { useState, useEffect, useContext } from 'react';
import { AuthContext } from '../context/AuthContext';
import { Camera, Mail, User as UserIcon, Link as LinkIcon, Save, Edit3, X } from 'lucide-react';
import api from '../utils/axios';
import toast from 'react-hot-toast';
import Button from '../components/ui/Button';
import Input from '../components/ui/Input';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/Card';
import Avatar from '../components/ui/Avatar';
import Spinner from '../components/ui/Spinner';

export default function Profile() {
  const { user, setUser } = useContext(AuthContext);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [profileData, setProfileData] = useState({
    name: '',
    bio: '',
    avatar: '',
    avatarPublicId: '',
    socialLinks: { twitter: '', github: '', linkedin: '' }
  });

  useEffect(() => {
    fetchProfile();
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
        socialLinks: profileInfo.socialLinks || { twitter: '', github: '', linkedin: '' }
      });
    } catch (error) {
      // Don't show toast if user context is already present
      if (!user) {
        toast.error('Failed to load profile data');
      }
    } finally {
      setLoading(false);
    }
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

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const { data } = await api.put('/profile', profileData);
      const updatedUser = data.user || data.profile || {};
      setUser(prev => ({ ...prev, name: updatedUser.name, avatar: updatedUser.avatar }));
      toast.success('Profile updated successfully');
      setIsEditing(false);
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to update profile');
    } finally {
      setSaving(false);
    }
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    if (name.startsWith('social_')) {
      const network = name.split('_')[1];
      setProfileData(prev => ({
        ...prev,
        socialLinks: { ...prev.socialLinks, [network]: value }
      }));
    } else {
      setProfileData(prev => ({ ...prev, [name]: value }));
    }
  };

  if (loading) return <Spinner fullScreen />;

  return (
    <div className="max-w-4xl mx-auto space-y-8 animate-fade-in pb-12">
      
      {/* Header Profile Card */}
      <Card className="relative overflow-hidden border-gray-200 bg-gradient-to-br from-white to-gray-50">
        <div className="h-32 bg-brand-500/10 border-b border-brand-500/20" />
        <CardContent className="px-8 pb-8 pt-0 flex flex-col sm:flex-row items-center sm:items-end gap-6 -mt-12">
          <div className="relative group">
            <Avatar 
              src={profileData.avatar || user?.avatar} 
              fallback={profileData.name || user?.name}
              size="xl"
              className="ring-8 ring-white w-32 h-32 text-4xl"
            />
            {isEditing && (
              <label className="absolute inset-0 flex items-center justify-center bg-black/60 rounded-full cursor-pointer opacity-0 group-hover:opacity-100 transition-opacity">
                <Camera className="h-8 w-8 text-white" />
                <input 
                  type="file" 
                  accept="image/*" 
                  className="hidden" 
                  onChange={handleAvatarUpload}
                />
              </label>
            )}
          </div>
          <div className="flex-grow text-center sm:text-left">
            <h1 className="text-3xl font-bold font-outfit text-gray-900 mb-1">
              {profileData.name || user?.name}
            </h1>
            <p className="text-gray-500 flex items-center justify-center sm:justify-start gap-2">
              <Mail className="h-4 w-4" /> {user?.email}
            </p>
          </div>
          <div className="flex-shrink-0">
            {isEditing ? (
              <Button variant="outline" onClick={() => {setIsEditing(false); fetchProfile();}} leftIcon={<X className="h-4 w-4" />}>
                Cancel
              </Button>
            ) : (
              <Button onClick={() => setIsEditing(true)} leftIcon={<Edit3 className="h-4 w-4" />}>
                Edit Profile
              </Button>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Edit Form / Details */}
      <Card>
        <CardHeader className="border-b border-gray-200 bg-gray-50">
          <CardTitle className="flex items-center gap-2 text-lg">
            <UserIcon className="h-5 w-5 text-brand-400" /> Personal Information
          </CardTitle>
        </CardHeader>
        <CardContent className="p-8">
          <form onSubmit={handleSave} className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <Input
                label="Full Name"
                name="name"
                value={profileData.name}
                onChange={handleChange}
                disabled={!isEditing}
                leftIcon={<UserIcon className="h-4 w-4" />}
                required
              />
              <div className="space-y-1.5">
                <label className="text-sm font-medium text-gray-700">Avatar Image</label>
                <div className="relative">
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleAvatarUpload}
                    disabled={!isEditing}
                    className="flex h-12 w-full rounded-lg border border-gray-200 bg-white px-4 py-2.5 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-brand-500/50 file:mr-4 file:py-1 file:px-3 file:rounded-full file:border-0 file:text-xs file:font-semibold file:bg-brand-50 file:text-brand-600 hover:file:bg-brand-100 transition-all cursor-pointer disabled:opacity-50"
                  />
                </div>
              </div>
            </div>
            
            <div className="space-y-1.5">
              <label className="text-sm font-medium text-gray-700">Bio</label>
              <textarea
                name="bio"
                value={profileData.bio}
                onChange={handleChange}
                disabled={!isEditing}
                placeholder="Tell us about yourself..."
                className="flex min-h-[120px] w-full rounded-lg border border-gray-200 bg-white px-4 py-3 text-sm text-gray-900 placeholder:text-gray-500 focus:outline-none focus:ring-2 focus:ring-brand-500/50 disabled:opacity-50 resize-y"
              />
            </div>

            <div className="pt-6 border-t border-gray-200">
              <h3 className="text-sm font-semibold text-gray-700 uppercase tracking-wider mb-4 flex items-center gap-2">
                <LinkIcon className="h-4 w-4" /> Social Links
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <Input
                  label="Twitter"
                  name="social_twitter"
                  value={profileData.socialLinks?.twitter || ''}
                  onChange={handleChange}
                  disabled={!isEditing}
                  placeholder="https://twitter.com/..."
                />
                <Input
                  label="LinkedIn"
                  name="social_linkedin"
                  value={profileData.socialLinks?.linkedin || ''}
                  onChange={handleChange}
                  disabled={!isEditing}
                  placeholder="https://linkedin.com/in/..."
                />
                <Input
                  label="GitHub"
                  name="social_github"
                  value={profileData.socialLinks?.github || ''}
                  onChange={handleChange}
                  disabled={!isEditing}
                  placeholder="https://github.com/..."
                />
              </div>
            </div>

            {isEditing && (
              <div className="flex justify-end pt-4">
                <Button type="submit" isLoading={saving} leftIcon={<Save className="h-4 w-4" />} size="lg">
                  Save Changes
                </Button>
              </div>
            )}
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
