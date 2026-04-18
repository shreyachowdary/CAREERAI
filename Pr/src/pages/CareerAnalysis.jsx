import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { base44 } from '@/api/base44Client';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import PageHeader from '@/components/shared/PageHeader';
import EmptyState from '@/components/shared/EmptyState';
import LoadingSpinner from '@/components/shared/LoadingSpinner';
import ScoreRing from '@/components/shared/ScoreRing';
import {
  Search, CheckCircle, AlertCircle, Loader2, Sparkles, TrendingUp,
  Star, ArrowRight, Clock
} from 'lucide-react';
import { cn } from '@/lib/utils';

export default function CareerAnalysis() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [analyzing, setAnalyzing] = useState(false);
  const [targetRole, setTargetRole] = useState('');

  const { data: resumes } = useQuery({
    queryKey: ['resumes'],
    queryFn: () => base44.entities.Resume.list('-created_date', 1),
    initialData: [],
  });

  const { data: profiles } = useQuery({
    queryKey: ['profiles'],
    queryFn: () => base44.entities.Profile.list(),
    initialData: [],
  });

  const { data: analyses, isLoading } = useQuery({
    queryKey: ['analyses'],
    queryFn: () => base44.entities.CareerAnalysis.list('-created_date'),
    initialData: [],
  });

  const resume = resumes[0];
  const profile = profiles[0];
  const latestAnalysis = analyses[0];

  const runAnalysis = async () => {
    if (!resume?.parsed) return;
    const role = targetRole || profile?.target_role || 'Software Engineer';
    setAnalyzing(true);

    const skills = [...(resume.extracted_skills || []), ...(resume.extracted_tools || [])];
    const experience = resume.extracted_experience?.map(e => `${e.title} at ${e.company}`).join(', ') || '';

    const result = await base44.integrations.Core.InvokeLLM({
      prompt: `You are an expert career analyst. Analyze this resume data and provide a career match analysis.

Resume Skills: ${skills.join(', ')}
Resume Experience: ${experience}
Education: ${(resume.extracted_education || []).join(', ')}
Projects: ${(resume.extracted_projects || []).join(', ')}
Target Role: ${role}

Perform the following:
1. Rate overall match to the target role (0-100)
2. Identify which skills match the target role
3. Identify which skills are missing for the target role
4. Suggest top 5 best-fit job roles with match scores and explanations
5. List key strengths
6. List areas for improvement
7. Write a concise career analysis summary

Use real-world industry knowledge about what skills, tools, and experience these roles typically require. Think like a career consultant using TF-IDF-style keyword importance and cosine-similarity-style relevance matching.`,
      response_json_schema: {
        type: "object",
        properties: {
          overall_score: { type: "number" },
          matched_skills: { type: "array", items: { type: "string" } },
          missing_skills: { type: "array", items: { type: "string" } },
          role_matches: {
            type: "array",
            items: {
              type: "object",
              properties: {
                role: { type: "string" },
                score: { type: "number" },
                explanation: { type: "string" },
                key_matching_skills: { type: "array", items: { type: "string" } }
              }
            }
          },
          strengths: { type: "array", items: { type: "string" } },
          improvement_areas: { type: "array", items: { type: "string" } },
          summary: { type: "string" }
        }
      },
      model: "gemini_3_flash",
      add_context_from_internet: true,
    });

    await base44.entities.CareerAnalysis.create({
      resume_id: resume.id,
      target_role: role,
      overall_score: result.overall_score,
      matched_skills: result.matched_skills,
      missing_skills: result.missing_skills,
      role_matches: result.role_matches,
      strengths: result.strengths,
      improvement_areas: result.improvement_areas,
      summary: result.summary,
      analysis_date: new Date().toISOString(),
    });

    queryClient.invalidateQueries({ queryKey: ['analyses'] });
    setAnalyzing(false);
  };

  if (isLoading) return <LoadingSpinner />;

  if (!resume?.parsed) {
    return (
      <div>
        <PageHeader title="Career Analysis" description="AI-powered career matching and skill analysis." />
        <EmptyState
          icon={Search}
          title="Upload a resume first"
          description="You need a parsed resume to run career analysis."
          actionLabel="Upload Resume"
          onAction={() => navigate('/resume')}
        />
      </div>
    );
  }

  return (
    <div>
      <PageHeader
        title="Career Analysis"
        description="AI-powered career matching and skill analysis."
      />

      {/* Run Analysis */}
      <Card className="p-6 mb-8">
        <div className="flex flex-col sm:flex-row items-end gap-4">
          <div className="flex-1 w-full">
            <Label className="mb-2 block">Target Role</Label>
            <Input
              value={targetRole}
              onChange={e => setTargetRole(e.target.value)}
              placeholder={profile?.target_role || "e.g. Senior Data Scientist"}
            />
          </div>
          <Button onClick={runAnalysis} disabled={analyzing} className="w-full sm:w-auto">
            {analyzing ? (
              <><Loader2 className="w-4 h-4 mr-2 animate-spin" /> Analyzing...</>
            ) : (
              <><Sparkles className="w-4 h-4 mr-2" /> Run Analysis</>
            )}
          </Button>
        </div>
      </Card>

      {/* Results */}
      {latestAnalysis && (
        <div className="space-y-6">
          {/* Score & Summary */}
          <div className="grid lg:grid-cols-3 gap-6">
            <Card className="p-6 flex flex-col items-center justify-center">
              <ScoreRing score={latestAnalysis.overall_score || 0} size={140} label="Match Score" />
              <p className="text-sm text-muted-foreground mt-4 text-center">
                For <span className="font-medium text-foreground">{latestAnalysis.target_role}</span>
              </p>
            </Card>
            <Card className="p-6 lg:col-span-2">
              <h3 className="font-heading font-semibold text-lg mb-3">Analysis Summary</h3>
              <p className="text-muted-foreground text-sm leading-relaxed mb-4">{latestAnalysis.summary}</p>
              <div className="flex flex-wrap gap-4">
                <div className="flex items-center gap-2 text-sm">
                  <CheckCircle className="w-4 h-4 text-accent" />
                  <span>{latestAnalysis.matched_skills?.length || 0} skills matched</span>
                </div>
                <div className="flex items-center gap-2 text-sm">
                  <AlertCircle className="w-4 h-4 text-destructive" />
                  <span>{latestAnalysis.missing_skills?.length || 0} skills to learn</span>
                </div>
                <div className="flex items-center gap-2 text-sm">
                  <Clock className="w-4 h-4 text-muted-foreground" />
                  <span>{new Date(latestAnalysis.analysis_date).toLocaleDateString()}</span>
                </div>
              </div>
            </Card>
          </div>

          {/* Skills Breakdown */}
          <div className="grid md:grid-cols-2 gap-6">
            <Card className="p-6">
              <h3 className="font-heading font-semibold mb-4 flex items-center gap-2">
                <CheckCircle className="w-5 h-5 text-accent" /> Matched Skills
              </h3>
              <div className="flex flex-wrap gap-2">
                {latestAnalysis.matched_skills?.map(s => (
                  <Badge key={s} className="bg-accent/10 text-accent border-accent/20">{s}</Badge>
                ))}
              </div>
            </Card>
            <Card className="p-6">
              <h3 className="font-heading font-semibold mb-4 flex items-center gap-2">
                <AlertCircle className="w-5 h-5 text-destructive" /> Missing Skills
              </h3>
              <div className="flex flex-wrap gap-2">
                {latestAnalysis.missing_skills?.map(s => (
                  <Badge key={s} className="bg-destructive/10 text-destructive border-destructive/20">{s}</Badge>
                ))}
              </div>
            </Card>
          </div>

          {/* Role Matches */}
          <Card className="p-6">
            <h3 className="font-heading font-semibold text-lg mb-4 flex items-center gap-2">
              <Star className="w-5 h-5 text-primary" /> Best-Fit Roles
            </h3>
            <div className="space-y-4">
              {latestAnalysis.role_matches?.map((r, i) => (
                <div key={i} className="flex items-start gap-4 p-4 rounded-xl bg-muted/50 hover:bg-muted transition-colors">
                  <div className="text-center min-w-[60px]">
                    <span className={cn(
                      "text-2xl font-heading font-bold",
                      r.score >= 80 ? "text-accent" : r.score >= 60 ? "text-primary" : "text-orange-500"
                    )}>{r.score}</span>
                    <p className="text-xs text-muted-foreground">score</p>
                  </div>
                  <div className="flex-1">
                    <p className="font-medium">{r.role}</p>
                    <p className="text-sm text-muted-foreground mt-1">{r.explanation}</p>
                    <div className="flex flex-wrap gap-1 mt-2">
                      {r.key_matching_skills?.map(s => (
                        <span key={s} className="text-xs px-2 py-0.5 rounded-full bg-primary/10 text-primary">{s}</span>
                      ))}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </Card>

          {/* Strengths & Improvements */}
          <div className="grid md:grid-cols-2 gap-6">
            <Card className="p-6">
              <h3 className="font-heading font-semibold mb-4 flex items-center gap-2">
                <TrendingUp className="w-5 h-5 text-accent" /> Strengths
              </h3>
              <ul className="space-y-2">
                {latestAnalysis.strengths?.map((s, i) => (
                  <li key={i} className="flex items-start gap-2 text-sm">
                    <CheckCircle className="w-4 h-4 text-accent mt-0.5 flex-shrink-0" />
                    {s}
                  </li>
                ))}
              </ul>
            </Card>
            <Card className="p-6">
              <h3 className="font-heading font-semibold mb-4 flex items-center gap-2">
                <ArrowRight className="w-5 h-5 text-orange-500" /> Areas to Improve
              </h3>
              <ul className="space-y-2">
                {latestAnalysis.improvement_areas?.map((s, i) => (
                  <li key={i} className="flex items-start gap-2 text-sm">
                    <AlertCircle className="w-4 h-4 text-orange-500 mt-0.5 flex-shrink-0" />
                    {s}
                  </li>
                ))}
              </ul>
            </Card>
          </div>

          {/* Actions */}
          <div className="flex flex-wrap gap-4">
            <Button onClick={() => navigate('/ats')}>Run ATS Analysis</Button>
            <Button variant="outline" onClick={() => navigate('/courses')}>View Course Recommendations</Button>
            <Button variant="outline" onClick={() => navigate('/jobs')}>Browse Job Matches</Button>
          </div>

          {/* History */}
          {analyses.length > 1 && (
            <Card className="p-6">
              <h3 className="font-heading font-semibold mb-4">Analysis History</h3>
              <div className="space-y-3">
                {analyses.slice(1).map((a) => (
                  <div key={a.id} className="flex items-center justify-between p-3 rounded-lg bg-muted/50">
                    <div>
                      <p className="font-medium text-sm">{a.target_role}</p>
                      <p className="text-xs text-muted-foreground">{new Date(a.analysis_date).toLocaleDateString()}</p>
                    </div>
                    <Badge variant="outline">{a.overall_score}%</Badge>
                  </div>
                ))}
              </div>
            </Card>
          )}
        </div>
      )}
    </div>
  );
}