import React, { useState, useEffect } from 'react';
import { base44 } from '@/api/base44Client';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import PageHeader from '@/components/shared/PageHeader';
import LoadingSpinner from '@/components/shared/LoadingSpinner';
import { Save, User, Target, MapPin, Loader2, Trash2 } from 'lucide-react';
import { useToast } from '@/components/ui/use-toast';

const EMPTY_PROFILE_FORM = {
  full_name: '',
  email: '',
  education: '',
  bio: '',
  target_role: '',
  experience_level: 'entry',
  industry: '',
  skills: [],
  location: '',
  remote_preference: 'any',
};

export default function Settings() {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const [saving, setSaving] = useState(false);
  const [resetting, setResetting] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);
  const [skillInput, setSkillInput] = useState('');
  const [form, setForm] = useState(null);

  const { data: profiles, isLoading } = useQuery({
    queryKey: ['profiles'],
    queryFn: () => base44.entities.Profile.list(),
    initialData: [],
  });

  const profile = profiles[0];

  useEffect(() => {
    if (profile) setForm({ ...profile });
  }, [profile?.id]);

  const update = (key, val) => setForm(f => ({ ...f, [key]: val }));

  const addSkill = () => {
    if (skillInput.trim() && !form.skills?.includes(skillInput.trim())) {
      update('skills', [...(form.skills || []), skillInput.trim()]);
      setSkillInput('');
    }
  };

  const removeSkill = (skill) => update('skills', form.skills.filter(s => s !== skill));

  const saveProfile = async () => {
    setSaving(true);
    if (profile) {
      await base44.entities.Profile.update(profile.id, form);
    } else {
      await base44.entities.Profile.create(form);
    }
    queryClient.invalidateQueries({ queryKey: ['profiles'] });
    setSaving(false);
    toast({ title: 'Profile saved', description: 'Your profile has been updated successfully.' });
  };

  const resetAllData = () => {
    if (!confirmReset) {
      setConfirmReset(true);
      setTimeout(() => setConfirmReset(false), 4000);
      return;
    }
    setResetting(true);

    const keysToRemove = ['resume', 'careerAnalysis', 'jobMatches', 'courses', 'roadmaps', 'atsAnalysis', 'profile'];
    keysToRemove.forEach(key => localStorage.removeItem(key));

    setForm({ ...EMPTY_PROFILE_FORM });
    setSkillInput('');

    queryClient.setQueryData(['profiles'], []);
    queryClient.setQueryData(['resumes'], []);
    queryClient.setQueryData(['analyses'], []);
    queryClient.setQueryData(['roadmaps'], []);
    queryClient.setQueryData(['courses'], []);
    queryClient.setQueryData(['ats-analyses'], []);

    setResetting(false);
    setConfirmReset(false);
    alert('All data has been reset.');
  };

  if (isLoading || !form) return <LoadingSpinner />;

  return (
    <div>
      <PageHeader title="Settings" description="Manage your profile and preferences." />

      <div className="max-w-2xl space-y-6">
        {/* Personal Info */}
        <Card className="p-6">
          <div className="flex items-center gap-2 mb-6">
            <User className="w-5 h-5 text-primary" />
            <h3 className="font-heading font-semibold text-lg">Personal Information</h3>
          </div>
          <div className="space-y-4">
            <div className="grid sm:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Full Name</Label>
                <Input value={form.full_name || ''} onChange={e => update('full_name', e.target.value)} />
              </div>
              <div className="space-y-2">
                <Label>Email</Label>
                <Input value={form.email || ''} onChange={e => update('email', e.target.value)} />
              </div>
            </div>
            <div className="space-y-2">
              <Label>Education</Label>
              <Input value={form.education || ''} onChange={e => update('education', e.target.value)} placeholder="e.g. B.S. in Computer Science" />
            </div>
            <div className="space-y-2">
              <Label>Bio</Label>
              <Textarea value={form.bio || ''} onChange={e => update('bio', e.target.value)} rows={3} placeholder="Short professional bio..." />
            </div>
          </div>
        </Card>

        {/* Career Goals */}
        <Card className="p-6">
          <div className="flex items-center gap-2 mb-6">
            <Target className="w-5 h-5 text-accent" />
            <h3 className="font-heading font-semibold text-lg">Career Goals</h3>
          </div>
          <div className="space-y-4">
            <div className="space-y-2">
              <Label>Target Role</Label>
              <Input value={form.target_role || ''} onChange={e => update('target_role', e.target.value)} placeholder="e.g. Senior Data Scientist" />
            </div>
            <div className="grid sm:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Experience Level</Label>
                <Select value={form.experience_level || 'entry'} onValueChange={v => update('experience_level', v)}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="entry">Entry Level</SelectItem>
                    <SelectItem value="junior">Junior (1-2 yrs)</SelectItem>
                    <SelectItem value="mid">Mid-Level (3-5 yrs)</SelectItem>
                    <SelectItem value="senior">Senior (5-10 yrs)</SelectItem>
                    <SelectItem value="lead">Lead (10+ yrs)</SelectItem>
                    <SelectItem value="executive">Executive</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Industry</Label>
                <Input value={form.industry || ''} onChange={e => update('industry', e.target.value)} placeholder="e.g. Technology" />
              </div>
            </div>
            <div className="space-y-2">
              <Label>Skills</Label>
              <div className="flex gap-2">
                <Input value={skillInput} onChange={e => setSkillInput(e.target.value)} onKeyDown={e => e.key === 'Enter' && (e.preventDefault(), addSkill())} placeholder="Add a skill..." />
                <Button type="button" variant="outline" onClick={addSkill}>Add</Button>
              </div>
              <div className="flex flex-wrap gap-2 mt-2">
                {form.skills?.map(skill => (
                  <span key={skill} className="px-3 py-1 rounded-full bg-primary/10 text-primary text-sm flex items-center gap-1">
                    {skill}
                    <button onClick={() => removeSkill(skill)} className="ml-1 hover:text-destructive">&times;</button>
                  </span>
                ))}
              </div>
            </div>
          </div>
        </Card>

        {/* Preferences */}
        <Card className="p-6">
          <div className="flex items-center gap-2 mb-6">
            <MapPin className="w-5 h-5 text-orange-500" />
            <h3 className="font-heading font-semibold text-lg">Work Preferences</h3>
          </div>
          <div className="grid sm:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>Preferred Location</Label>
              <Input value={form.location || ''} onChange={e => update('location', e.target.value)} placeholder="e.g. San Francisco" />
            </div>
            <div className="space-y-2">
              <Label>Remote Preference</Label>
              <Select value={form.remote_preference || 'any'} onValueChange={v => update('remote_preference', v)}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="remote">Remote Only</SelectItem>
                  <SelectItem value="hybrid">Hybrid</SelectItem>
                  <SelectItem value="onsite">On-site</SelectItem>
                  <SelectItem value="any">No Preference</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        </Card>

        <div className="flex flex-col sm:flex-row gap-3">
          <Button onClick={saveProfile} disabled={saving} size="lg" className="w-full sm:w-auto">
            {saving ? <><Loader2 className="w-4 h-4 mr-2 animate-spin" />Saving...</> : <><Save className="w-4 h-4 mr-2" />Save Changes</>}
          </Button>

          <Button
            onClick={resetAllData}
            disabled={resetting}
            size="lg"
            variant={confirmReset ? 'destructive' : 'outline'}
            className="w-full sm:w-auto"
          >
            {resetting
              ? <><Loader2 className="w-4 h-4 mr-2 animate-spin" />Resetting...</>
              : confirmReset
                ? <><Trash2 className="w-4 h-4 mr-2" />Confirm Reset? (click again)</>
                : <><Trash2 className="w-4 h-4 mr-2" />Reset All Data</>
            }
          </Button>
        </div>
      </div>
    </div>
  );
}