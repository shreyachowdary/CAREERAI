import React from 'react';
import { useNavigate } from 'react-router-dom';
import { base44 } from '@/api/base44Client';
import { useQuery } from '@tanstack/react-query';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import PageHeader from '@/components/shared/PageHeader';
import StatCard from '@/components/shared/StatCard';
import EmptyState from '@/components/shared/EmptyState';
import LoadingSpinner from '@/components/shared/LoadingSpinner';
import ScoreRing from '@/components/shared/ScoreRing';
import {
  Upload, Search, Briefcase, FileCheck, BookOpen, Map,
  ArrowRight, CheckCircle, AlertCircle, Clock
} from 'lucide-react';
import { Link } from 'react-router-dom';

export default function Dashboard() {
  const navigate = useNavigate();

  const { data: profiles, isLoading: loadingProfile } = useQuery({
    queryKey: ['profiles'],
    queryFn: () => base44.entities.Profile.list(),
    initialData: [],
  });

  const { data: resumes, isLoading: loadingResume } = useQuery({
    queryKey: ['resumes'],
    queryFn: () => base44.entities.Resume.list('-created_date', 1),
    initialData: [],
  });

  const { data: analyses, isLoading: loadingAnalysis } = useQuery({
    queryKey: ['analyses'],
    queryFn: () => base44.entities.CareerAnalysis.list('-created_date', 5),
    initialData: [],
  });

  const { data: roadmaps } = useQuery({
    queryKey: ['roadmaps'],
    queryFn: () => base44.entities.Roadmap.list(),
    initialData: [],
  });

  const { data: courses } = useQuery({
    queryKey: ['courses'],
    queryFn: () => base44.entities.CourseRecommendation.list(),
    initialData: [],
  });

  const isLoading = loadingProfile || loadingResume || loadingAnalysis;
  const profile = profiles[0];
  const latestResume = resumes[0];
  const latestAnalysis = analyses[0];

  if (isLoading) return <LoadingSpinner text="Loading dashboard..." />;

  if (!profile) {
    return (
      <EmptyState
        icon={Upload}
        title="Welcome to CareerAI"
        description="Complete your profile setup to get started with AI-powered career guidance."
        actionLabel="Complete Setup"
        onAction={() => navigate('/onboarding')}
      />
    );
  }

  const quickActions = [
    { icon: Upload, label: 'Upload Resume', path: '/resume', color: 'bg-primary/10 text-primary' },
    { icon: Search, label: 'Run Analysis', path: '/analysis', color: 'bg-accent/10 text-accent' },
    { icon: Briefcase, label: 'Browse Jobs', path: '/jobs', color: 'bg-orange-100 text-orange-600' },
    { icon: Map, label: 'View Roadmaps', path: '/roadmaps', color: 'bg-pink-100 text-pink-600' },
  ];

  return (
    <div>
      <PageHeader
        title={`Welcome back, ${profile.full_name?.split(' ')[0] || 'there'}`}
        description={profile.target_role ? `Targeting: ${profile.target_role}` : 'Set up your career goals to get personalized insights'}
      />

      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        <StatCard title="Resume" value={latestResume ? 'Uploaded' : 'Pending'} icon={Upload} color="primary" />
        <StatCard title="Analyses" value={analyses.length} icon={Search} color="accent" />
        <StatCard title="Courses" value={courses.length} icon={BookOpen} color="chart3" />
        <StatCard title="Roadmaps" value={roadmaps.length} icon={Map} color="chart4" />
      </div>

      <div className="grid lg:grid-cols-3 gap-6">
        {/* Latest Analysis */}
        <div className="lg:col-span-2">
          <Card className="p-6">
            <div className="flex items-center justify-between mb-6">
              <h3 className="font-heading font-semibold text-lg">Latest Analysis</h3>
              <Link to="/analysis">
                <Button variant="ghost" size="sm">View All <ArrowRight className="w-4 h-4 ml-1" /></Button>
              </Link>
            </div>
            {latestAnalysis ? (
              <div className="flex flex-col sm:flex-row items-start gap-6">
                <ScoreRing score={latestAnalysis.overall_score || 0} label="Match" />
                <div className="flex-1 space-y-4">
                  <div>
                    <p className="text-sm text-muted-foreground">Target Role</p>
                    <p className="font-medium">{latestAnalysis.target_role}</p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {latestAnalysis.matched_skills?.slice(0, 5).map(s => (
                      <Badge key={s} variant="secondary" className="bg-accent/10 text-accent">
                        <CheckCircle className="w-3 h-3 mr-1" />{s}
                      </Badge>
                    ))}
                    {latestAnalysis.missing_skills?.slice(0, 3).map(s => (
                      <Badge key={s} variant="secondary" className="bg-destructive/10 text-destructive">
                        <AlertCircle className="w-3 h-3 mr-1" />{s}
                      </Badge>
                    ))}
                  </div>
                  {latestAnalysis.summary && (
                    <p className="text-sm text-muted-foreground line-clamp-2">{latestAnalysis.summary}</p>
                  )}
                </div>
              </div>
            ) : (
              <div className="text-center py-8">
                <p className="text-muted-foreground mb-4">No analysis yet. Upload a resume to get started.</p>
                <Button onClick={() => navigate('/resume')}>Upload Resume</Button>
              </div>
            )}
          </Card>
        </div>

        {/* Quick Actions */}
        <Card className="p-6">
          <h3 className="font-heading font-semibold text-lg mb-4">Quick Actions</h3>
          <div className="space-y-3">
            {quickActions.map(a => (
              <Link key={a.path} to={a.path}>
                <div className="flex items-center gap-3 p-3 rounded-xl hover:bg-muted transition-colors cursor-pointer group">
                  <div className={`w-10 h-10 rounded-lg ${a.color} flex items-center justify-center`}>
                    <a.icon className="w-5 h-5" />
                  </div>
                  <span className="text-sm font-medium">{a.label}</span>
                  <ArrowRight className="w-4 h-4 ml-auto text-muted-foreground group-hover:text-foreground transition-colors" />
                </div>
              </Link>
            ))}
          </div>
        </Card>
      </div>

      {/* Recent role matches */}
      {latestAnalysis?.role_matches?.length > 0 && (
        <Card className="mt-6 p-6">
          <h3 className="font-heading font-semibold text-lg mb-4">Top Role Matches</h3>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {latestAnalysis.role_matches.slice(0, 3).map((r, i) => (
              <div key={i} className="p-4 rounded-xl bg-muted/50 space-y-2">
                <div className="flex items-center justify-between">
                  <p className="font-medium text-sm">{r.role}</p>
                  <Badge variant="outline">{r.score}%</Badge>
                </div>
                <p className="text-xs text-muted-foreground line-clamp-2">{r.explanation}</p>
                <div className="flex flex-wrap gap-1">
                  {r.key_matching_skills?.slice(0, 3).map(s => (
                    <span key={s} className="text-xs px-2 py-0.5 rounded-full bg-primary/10 text-primary">{s}</span>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </Card>
      )}
    </div>
  );
}