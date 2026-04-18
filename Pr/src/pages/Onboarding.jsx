import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { base44 } from '@/api/base44Client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Card } from '@/components/ui/card';
import { Sparkles, ArrowRight, ArrowLeft, User, Target, Briefcase } from 'lucide-react';
import { cn } from '@/lib/utils';

const steps = [
  { icon: User, label: 'About You' },
  { icon: Target, label: 'Career Goals' },
  { icon: Briefcase, label: 'Preferences' },
];

export default function Onboarding() {
  const navigate = useNavigate();
  const [step, setStep] = useState(0);
  const [loading, setLoading] = useState(false);
  const [form, setForm] = useState({
    full_name: '', email: '', target_role: '', experience_level: 'entry',
    industry: '', location: '', remote_preference: 'any', education: '', bio: '',
    skills: [],
  });
  const [skillInput, setSkillInput] = useState('');

  useEffect(() => {
    (async () => {
      const user = await base44.auth.me();
      setForm(f => ({ ...f, full_name: user.full_name || '', email: user.email || '' }));
    })();
  }, []);

  const update = (key, val) => setForm(f => ({ ...f, [key]: val }));

  const addSkill = () => {
    if (skillInput.trim() && !form.skills.includes(skillInput.trim())) {
      update('skills', [...form.skills, skillInput.trim()]);
      setSkillInput('');
    }
  };

  const removeSkill = (skill) => update('skills', form.skills.filter(s => s !== skill));

  const handleSubmit = async () => {
    setLoading(true);
    await base44.entities.Profile.create({ ...form, onboarding_complete: true });
    setLoading(false);
    navigate('/dashboard');
  };

  return (
    <div className="min-h-screen bg-background flex items-center justify-center p-4">
      <div className="w-full max-w-2xl">
        {/* Logo */}
        <div className="flex items-center gap-2 mb-8 justify-center">
          <div className="w-10 h-10 rounded-xl bg-primary flex items-center justify-center">
            <Sparkles className="w-5 h-5 text-primary-foreground" />
          </div>
          <span className="font-heading font-bold text-2xl">CareerAI</span>
        </div>

        {/* Progress */}
        <div className="flex items-center justify-center gap-2 mb-8">
          {steps.map((s, i) => (
            <React.Fragment key={i}>
              <div className={cn(
                "flex items-center gap-2 px-3 py-1.5 rounded-full text-sm font-medium transition-colors",
                i <= step ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground"
              )}>
                <s.icon className="w-4 h-4" />
                <span className="hidden sm:inline">{s.label}</span>
              </div>
              {i < steps.length - 1 && <div className={cn("w-8 h-0.5", i < step ? "bg-primary" : "bg-muted")} />}
            </React.Fragment>
          ))}
        </div>

        <Card className="p-8">
          {step === 0 && (
            <div className="space-y-6">
              <div>
                <h2 className="font-heading text-2xl font-bold">Tell us about yourself</h2>
                <p className="text-muted-foreground text-sm mt-1">Basic information to personalize your experience.</p>
              </div>
              <div className="grid sm:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Full Name</Label>
                  <Input value={form.full_name} onChange={e => update('full_name', e.target.value)} placeholder="John Doe" />
                </div>
                <div className="space-y-2">
                  <Label>Email</Label>
                  <Input value={form.email} onChange={e => update('email', e.target.value)} placeholder="john@example.com" />
                </div>
              </div>
              <div className="space-y-2">
                <Label>Education</Label>
                <Input value={form.education} onChange={e => update('education', e.target.value)} placeholder="e.g. B.S. in Computer Science" />
              </div>
              <div className="space-y-2">
                <Label>Short Bio</Label>
                <Textarea value={form.bio} onChange={e => update('bio', e.target.value)} placeholder="A few sentences about your professional background..." rows={3} />
              </div>
            </div>
          )}

          {step === 1 && (
            <div className="space-y-6">
              <div>
                <h2 className="font-heading text-2xl font-bold">Your career goals</h2>
                <p className="text-muted-foreground text-sm mt-1">Help us understand where you want to go.</p>
              </div>
              <div className="space-y-2">
                <Label>Target Career Role</Label>
                <Input value={form.target_role} onChange={e => update('target_role', e.target.value)} placeholder="e.g. Senior Data Scientist" />
              </div>
              <div className="space-y-2">
                <Label>Experience Level</Label>
                <Select value={form.experience_level} onValueChange={v => update('experience_level', v)}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="entry">Entry Level</SelectItem>
                    <SelectItem value="junior">Junior (1-2 years)</SelectItem>
                    <SelectItem value="mid">Mid-Level (3-5 years)</SelectItem>
                    <SelectItem value="senior">Senior (5-10 years)</SelectItem>
                    <SelectItem value="lead">Lead (10+ years)</SelectItem>
                    <SelectItem value="executive">Executive</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Industry</Label>
                <Input value={form.industry} onChange={e => update('industry', e.target.value)} placeholder="e.g. Technology, Healthcare, Finance" />
              </div>
              <div className="space-y-2">
                <Label>Key Skills</Label>
                <div className="flex gap-2">
                  <Input value={skillInput} onChange={e => setSkillInput(e.target.value)} onKeyDown={e => e.key === 'Enter' && (e.preventDefault(), addSkill())} placeholder="Type a skill and press Enter" />
                  <Button type="button" variant="outline" onClick={addSkill}>Add</Button>
                </div>
                <div className="flex flex-wrap gap-2 mt-2">
                  {form.skills.map(skill => (
                    <span key={skill} className="px-3 py-1 rounded-full bg-primary/10 text-primary text-sm flex items-center gap-1">
                      {skill}
                      <button onClick={() => removeSkill(skill)} className="ml-1 hover:text-destructive">&times;</button>
                    </span>
                  ))}
                </div>
              </div>
            </div>
          )}

          {step === 2 && (
            <div className="space-y-6">
              <div>
                <h2 className="font-heading text-2xl font-bold">Work preferences</h2>
                <p className="text-muted-foreground text-sm mt-1">Fine-tune your job matching criteria.</p>
              </div>
              <div className="space-y-2">
                <Label>Preferred Location</Label>
                <Input value={form.location} onChange={e => update('location', e.target.value)} placeholder="e.g. San Francisco, New York, London" />
              </div>
              <div className="space-y-2">
                <Label>Remote Preference</Label>
                <Select value={form.remote_preference} onValueChange={v => update('remote_preference', v)}>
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
          )}

          {/* Navigation */}
          <div className="flex justify-between mt-8">
            <Button variant="outline" onClick={() => setStep(s => s - 1)} disabled={step === 0}>
              <ArrowLeft className="w-4 h-4 mr-2" /> Back
            </Button>
            {step < steps.length - 1 ? (
              <Button onClick={() => setStep(s => s + 1)}>
                Next <ArrowRight className="w-4 h-4 ml-2" />
              </Button>
            ) : (
              <Button onClick={handleSubmit} disabled={loading || !form.full_name || !form.email}>
                {loading ? 'Setting up...' : 'Complete Setup'}
                <ArrowRight className="w-4 h-4 ml-2" />
              </Button>
            )}
          </div>
        </Card>
      </div>
    </div>
  );
}