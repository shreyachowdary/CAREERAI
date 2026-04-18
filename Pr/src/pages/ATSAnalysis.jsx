import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { base44 } from '@/api/base44Client';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import PageHeader from '@/components/shared/PageHeader';
import EmptyState from '@/components/shared/EmptyState';
import LoadingSpinner from '@/components/shared/LoadingSpinner';
import ScoreRing from '@/components/shared/ScoreRing';
import { FileCheck, CheckCircle, AlertCircle, Loader2, Sparkles, Info } from 'lucide-react';

const importanceColors = {
  critical: 'bg-destructive/10 text-destructive border-destructive/20',
  important: 'bg-orange-100 text-orange-600 border-orange-200',
  nice_to_have: 'bg-muted text-muted-foreground border-border',
};

export default function ATSAnalysis() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [analyzing, setAnalyzing] = useState(false);

  const { data: resumes } = useQuery({
    queryKey: ['resumes'],
    queryFn: () => base44.entities.Resume.list('-created_date', 1),
    initialData: [],
  });

  const { data: analyses } = useQuery({
    queryKey: ['analyses'],
    queryFn: () => base44.entities.CareerAnalysis.list('-created_date', 1),
    initialData: [],
  });

  const { data: atsResults, isLoading } = useQuery({
    queryKey: ['ats-analyses'],
    queryFn: () => base44.entities.ATSAnalysis.list('-created_date'),
    initialData: [],
  });

  const resume = resumes[0];
  const latestAnalysis = analyses[0];
  const latestATS = atsResults[0];

  const runATSAnalysis = async () => {
    if (!resume?.parsed || !latestAnalysis) return;
    setAnalyzing(true);

    const skills = [...(resume.extracted_skills || []), ...(resume.extracted_tools || [])];
    const resumeText = resume.extracted_text || skills.join(' ');

    const result = await base44.integrations.Core.InvokeLLM({
      prompt: `You are an expert ATS (Applicant Tracking System) consultant. Analyze this resume for ATS compatibility.

Target Role: ${latestAnalysis.target_role}
Resume Skills: ${skills.join(', ')}
Resume Content Summary: ${resumeText.slice(0, 2000)}

Perform a thorough ATS analysis:
1. Score the ATS compatibility (0-100) for the target role
2. List ATS keywords FOUND in the resume (keywords that ATS systems look for)
3. List ATS keywords MISSING from the resume (high-value keywords for this role)
4. For each missing keyword, provide the importance level and a specific suggestion for how to incorporate it
5. Provide formatting tips to improve ATS parsing

Base this on current ATS systems used by major companies (Workday, Greenhouse, Lever, Taleo, etc.) and what keywords they prioritize for this role.`,
      add_context_from_internet: true,
      model: 'gemini_3_flash',
      response_json_schema: {
        type: 'object',
        properties: {
          ats_score: { type: 'number' },
          matched_keywords: { type: 'array', items: { type: 'string' } },
          missing_keywords: { type: 'array', items: { type: 'string' } },
          suggestions: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                keyword: { type: 'string' },
                importance: { type: 'string', enum: ['critical', 'important', 'nice_to_have'] },
                suggestion: { type: 'string' }
              }
            }
          },
          formatting_tips: { type: 'array', items: { type: 'string' } }
        }
      }
    });

    await base44.entities.ATSAnalysis.create({
      resume_id: resume.id,
      analysis_id: latestAnalysis.id,
      target_role: latestAnalysis.target_role,
      ats_score: result.ats_score,
      matched_keywords: result.matched_keywords,
      missing_keywords: result.missing_keywords,
      suggestions: result.suggestions,
      formatting_tips: result.formatting_tips,
      analysis_date: new Date().toISOString(),
    });

    queryClient.invalidateQueries({ queryKey: ['ats-analyses'] });
    setAnalyzing(false);
  };

  if (isLoading) return <LoadingSpinner />;

  if (!resume?.parsed) {
    return (
      <div>
        <PageHeader title="ATS Analysis" />
        <EmptyState icon={FileCheck} title="Upload a resume first" description="ATS analysis requires a parsed resume." actionLabel="Upload Resume" onAction={() => navigate('/resume')} />
      </div>
    );
  }

  return (
    <div>
      <PageHeader
        title="ATS Keyword Analysis"
        description="Optimize your resume for Applicant Tracking Systems."
        action={
          <Button onClick={runATSAnalysis} disabled={analyzing || !latestAnalysis}>
            {analyzing ? <><Loader2 className="w-4 h-4 mr-2 animate-spin" />Analyzing...</> : <><Sparkles className="w-4 h-4 mr-2" />Run ATS Analysis</>}
          </Button>
        }
      />

      {!latestAnalysis && (
        <Card className="p-4 mb-6 flex items-center gap-3 bg-orange-50 border-orange-200">
          <Info className="w-5 h-5 text-orange-500 flex-shrink-0" />
          <p className="text-sm text-orange-700">Run a Career Analysis first to enable ATS analysis.</p>
        </Card>
      )}

      {latestATS ? (
        <div className="space-y-6">
          {/* Score overview */}
          <div className="grid lg:grid-cols-3 gap-6">
            <Card className="p-6 flex flex-col items-center justify-center">
              <ScoreRing score={latestATS.ats_score || 0} size={140} label="ATS Score" />
              <p className="text-sm text-muted-foreground mt-4 text-center">
                For <span className="font-medium text-foreground">{latestATS.target_role}</span>
              </p>
            </Card>

            <Card className="p-6 lg:col-span-2 space-y-4">
              <h3 className="font-heading font-semibold text-lg">ATS Compatibility Overview</h3>
              <div className="space-y-3">
                <div>
                  <div className="flex justify-between text-sm mb-1">
                    <span className="text-muted-foreground">Keywords Matched</span>
                    <span className="font-medium text-accent">{latestATS.matched_keywords?.length || 0}</span>
                  </div>
                  <Progress value={latestATS.matched_keywords?.length ? Math.min(100, (latestATS.matched_keywords.length / 20) * 100) : 0} className="h-2" />
                </div>
                <div>
                  <div className="flex justify-between text-sm mb-1">
                    <span className="text-muted-foreground">Keywords Missing</span>
                    <span className="font-medium text-destructive">{latestATS.missing_keywords?.length || 0}</span>
                  </div>
                  <Progress value={latestATS.missing_keywords?.length ? Math.min(100, (latestATS.missing_keywords.length / 20) * 100) : 0} className="h-2 [&>div]:bg-destructive" />
                </div>
              </div>
              <p className="text-sm text-muted-foreground">
                {latestATS.ats_score >= 80 ? '✅ Excellent ATS compatibility. Your resume should pass most screening systems.' :
                  latestATS.ats_score >= 60 ? '⚠️ Good compatibility but room for improvement. Add the critical missing keywords.' :
                    '❌ Low ATS compatibility. Add the missing keywords below to significantly improve your chances.'}
              </p>
            </Card>
          </div>

          {/* Keywords */}
          <div className="grid md:grid-cols-2 gap-6">
            <Card className="p-6">
              <h3 className="font-heading font-semibold mb-4 flex items-center gap-2">
                <CheckCircle className="w-5 h-5 text-accent" /> Matched ATS Keywords
              </h3>
              <div className="flex flex-wrap gap-2">
                {latestATS.matched_keywords?.map(k => (
                  <Badge key={k} className="bg-accent/10 text-accent border-accent/20">{k}</Badge>
                ))}
                {!latestATS.matched_keywords?.length && <p className="text-sm text-muted-foreground">None found</p>}
              </div>
            </Card>

            <Card className="p-6">
              <h3 className="font-heading font-semibold mb-4 flex items-center gap-2">
                <AlertCircle className="w-5 h-5 text-destructive" /> Missing ATS Keywords
              </h3>
              <div className="flex flex-wrap gap-2">
                {latestATS.missing_keywords?.map(k => (
                  <Badge key={k} className="bg-destructive/10 text-destructive border-destructive/20">{k}</Badge>
                ))}
                {!latestATS.missing_keywords?.length && <p className="text-sm text-muted-foreground">None — great job!</p>}
              </div>
            </Card>
          </div>

          {/* Suggestions */}
          {latestATS.suggestions?.length > 0 && (
            <Card className="p-6">
              <h3 className="font-heading font-semibold text-lg mb-4">Improvement Suggestions</h3>
              <div className="space-y-3">
                {latestATS.suggestions.map((s, i) => (
                  <div key={i} className="flex items-start gap-4 p-4 rounded-xl bg-muted/50">
                    <Badge variant="outline" className={importanceColors[s.importance] || ''}>
                      {s.importance?.replace('_', ' ')}
                    </Badge>
                    <div>
                      <p className="font-medium text-sm">{s.keyword}</p>
                      <p className="text-sm text-muted-foreground mt-0.5">{s.suggestion}</p>
                    </div>
                  </div>
                ))}
              </div>
            </Card>
          )}

          {/* Formatting Tips */}
          {latestATS.formatting_tips?.length > 0 && (
            <Card className="p-6">
              <h3 className="font-heading font-semibold text-lg mb-4">Formatting Tips</h3>
              <ul className="space-y-2">
                {latestATS.formatting_tips.map((tip, i) => (
                  <li key={i} className="flex items-start gap-2 text-sm">
                    <Info className="w-4 h-4 text-primary mt-0.5 flex-shrink-0" />
                    {tip}
                  </li>
                ))}
              </ul>
            </Card>
          )}
        </div>
      ) : (
        <EmptyState
          icon={FileCheck}
          title="No ATS analysis yet"
          description="Run an ATS analysis to see how your resume performs against applicant tracking systems."
          actionLabel="Run ATS Analysis"
          onAction={runATSAnalysis}
        />
      )}
    </div>
  );
}