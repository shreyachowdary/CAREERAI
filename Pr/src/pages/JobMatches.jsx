import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { base44 } from '@/api/base44Client';
import { useQuery } from '@tanstack/react-query';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import PageHeader from '@/components/shared/PageHeader';
import EmptyState from '@/components/shared/EmptyState';
import LoadingSpinner from '@/components/shared/LoadingSpinner';
import { Briefcase, MapPin, ExternalLink, Loader2, Sparkles, Clock } from 'lucide-react';

const workTypeColors = {
  remote: 'bg-accent/10 text-accent',
  hybrid: 'bg-primary/10 text-primary',
  onsite: 'bg-orange-100 text-orange-600',
};

export default function JobMatches() {
  const navigate = useNavigate();
  const [fetching, setFetching] = useState(false);
  const [jobs, setJobs] = useState([]);
  const [filter, setFilter] = useState('all');
  const [hasFetched, setHasFetched] = useState(false);

  const { data: analyses, isLoading } = useQuery({
    queryKey: ['analyses'],
    queryFn: () => base44.entities.CareerAnalysis.list('-created_date', 1),
    initialData: [],
  });

  const { data: resumes } = useQuery({
    queryKey: ['resumes'],
    queryFn: () => base44.entities.Resume.list('-created_date', 1),
    initialData: [],
  });

  const latestAnalysis = analyses[0];
  const resume = resumes[0];

  const fetchJobs = async () => {
    if (!latestAnalysis) return;
    setFetching(true);
    try {
      const targetRole = latestAnalysis.target_role;

      const params = new URLSearchParams({
        query: targetRole || 'software engineer',
        page: '1',
        num_pages: '1',
      });

      const res = await fetch(`https://jsearch.p.rapidapi.com/search?${params}`, {
        headers: {
          'x-rapidapi-host': 'jsearch.p.rapidapi.com',
          'x-rapidapi-key': '42b7192c04msh221558e57021571p13f8dbjsn036ff4c789eb',
        },
      });

      const data = await res.json();
      const rawJobs = (data.data || []).map(job => ({
        title: job.job_title,
        company: job.employer_name,
        location: job.job_city
          ? `${job.job_city}, ${job.job_state || job.job_country}`
          : (job.job_country || 'Remote'),
        work_type: job.job_is_remote ? 'remote' : 'onsite',
        description: job.job_description?.slice(0, 500) || '',
        required_skills: job.job_required_skills || [],
        apply_url: job.job_apply_link ||
          `https://www.linkedin.com/jobs/search/?keywords=${encodeURIComponent(job.job_title + ' ' + job.employer_name)}`,
        post_date: job.job_posted_at_datetime_utc
          ? new Date(job.job_posted_at_datetime_utc).toLocaleDateString()
          : '',
        salary_range: job.job_min_salary && job.job_max_salary
          ? `$${Math.round(job.job_min_salary / 1000)}k - $${Math.round(job.job_max_salary / 1000)}k`
          : '',
        source: job.job_publisher || 'JSearch',
        employer_logo: job.employer_logo || '',
      }));

      // Score jobs against resume skills
      const resumeSkills = [...(resume?.extracted_skills || []), ...(resume?.extracted_tools || [])]
        .map(s => s.toLowerCase());

      const scored = rawJobs.map(job => {
        const jobSkills = (job.required_skills || []).map(s => s.toLowerCase());
        const matching = resumeSkills.filter(s => jobSkills.some(js => js.includes(s) || s.includes(js)));
        const missing = jobSkills.filter(s => !resumeSkills.some(rs => rs.includes(s) || s.includes(rs)));
        const match_score = jobSkills.length > 0
          ? Math.round((matching.length / jobSkills.length) * 100)
          : 50;
        return {
          ...job,
          id: job.apply_url || (job.title + job.company),
          match_score,
          matching_skills: matching.slice(0, 6),
          missing_skills: missing.slice(0, 4),
        };
      });

      setJobs(scored);
      setHasFetched(true);
    } finally {
      setFetching(false);
    }
  };

  const filtered = filter === 'all' ? jobs : jobs.filter(j => j.work_type === filter);

  if (isLoading) return <LoadingSpinner />;

  return (
    <div>
      <PageHeader
        title="Job Matches"
        description="AI-curated job opportunities matched to your profile."
        action={
          <Button onClick={fetchJobs} disabled={fetching || !latestAnalysis}>
            {fetching ? <><Loader2 className="w-4 h-4 mr-2 animate-spin" />Fetching...</> : <><Sparkles className="w-4 h-4 mr-2" />Find Jobs</>}
          </Button>
        }
      />

      {!latestAnalysis ? (
        <EmptyState icon={Briefcase} title="Run analysis first" description="Complete career analysis to see personalized job matches." actionLabel="Run Analysis" onAction={() => navigate('/analysis')} />
      ) : !hasFetched ? (
        <EmptyState icon={Briefcase} title="No job matches yet" description="Find AI-matched jobs based on your resume and career goals." actionLabel="Find Jobs" onAction={fetchJobs} />
      ) : (
        <div className="space-y-6">
          <div className="flex flex-wrap gap-2">
            {['all', 'remote', 'hybrid', 'onsite'].map(f => (
              <button
                key={f}
                onClick={() => setFilter(f)}
                className={`px-3 py-1.5 rounded-full text-sm font-medium transition-colors ${filter === f ? 'bg-primary text-primary-foreground' : 'bg-muted text-muted-foreground hover:bg-muted/80'}`}
              >
                {f === 'all' ? `All (${jobs.length})` : f.charAt(0).toUpperCase() + f.slice(1)}
              </button>
            ))}
          </div>

          <div className="grid gap-4">
            {filtered.map(job => (
              <Card key={job.id} className="p-6 hover:shadow-lg transition-shadow">
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                  <div className="flex-1 space-y-3">
                    <div>
                      <div className="flex flex-wrap items-center gap-2 mb-1">
                        {job.employer_logo && (
                          <img src={job.employer_logo} alt={job.company} className="w-6 h-6 rounded object-contain" onError={e => e.target.style.display='none'} />
                        )}
                        <h3 className="font-heading font-semibold text-lg">{job.title}</h3>
                        {job.work_type && (
                          <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${workTypeColors[job.work_type] || ''}`}>
                            {job.work_type}
                          </span>
                        )}
                      </div>
                      <div className="flex flex-wrap gap-3 text-sm text-muted-foreground">
                        <span className="font-medium text-foreground">{job.company}</span>
                        {job.location && <span className="flex items-center gap-1"><MapPin className="w-3 h-3" />{job.location}</span>}
                        {job.post_date && <span className="flex items-center gap-1"><Clock className="w-3 h-3" />{job.post_date}</span>}
                        {job.salary_range && <span className="font-medium text-accent">{job.salary_range}</span>}
                      </div>
                    </div>
                    {job.description && (
                      <p className="text-sm text-muted-foreground line-clamp-2">{job.description}</p>
                    )}
                    <div className="flex flex-wrap gap-1">
                      {job.matching_skills?.slice(0, 5).map(s => (
                        <span key={s} className="text-xs px-2 py-0.5 rounded-full bg-accent/10 text-accent">✓ {s}</span>
                      ))}
                      {job.missing_skills?.slice(0, 3).map(s => (
                        <span key={s} className="text-xs px-2 py-0.5 rounded-full bg-destructive/10 text-destructive">✗ {s}</span>
                      ))}
                    </div>
                  </div>
                  <div className="flex sm:flex-col items-center sm:items-end gap-3 flex-shrink-0">
                    {job.match_score != null && (
                      <div className="text-center">
                        <div className={`text-3xl font-heading font-bold ${job.match_score >= 80 ? 'text-accent' : job.match_score >= 60 ? 'text-primary' : 'text-orange-500'}`}>
                          {Math.round(job.match_score)}%
                        </div>
                        <p className="text-xs text-muted-foreground">match</p>
                      </div>
                    )}
                    {job.apply_url && (
                      <a href={job.apply_url} target="_blank" rel="noopener noreferrer">
                        <Button size="sm" variant="outline">
                          <ExternalLink className="w-3 h-3 mr-1" /> Apply {job.source ? `on ${job.source}` : ''}
                        </Button>
                      </a>
                    )}
                  </div>
                </div>
              </Card>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
