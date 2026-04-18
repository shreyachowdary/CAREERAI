import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { base44 } from '@/api/base44Client';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import PageHeader from '@/components/shared/PageHeader';
import EmptyState from '@/components/shared/EmptyState';
import LoadingSpinner from '@/components/shared/LoadingSpinner';
import { BookOpen, ExternalLink, Loader2, Sparkles, Clock, Star, Bookmark, BookmarkCheck } from 'lucide-react';
import { useMutation } from '@tanstack/react-query';

const levelColors = {
  beginner: 'bg-accent/10 text-accent',
  intermediate: 'bg-primary/10 text-primary',
  advanced: 'bg-orange-100 text-orange-600',
};

const priorityColors = {
  high: 'bg-destructive/10 text-destructive',
  medium: 'bg-orange-100 text-orange-600',
  low: 'bg-muted text-muted-foreground',
};

export default function Courses() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [generating, setGenerating] = useState(false);
  const [filter, setFilter] = useState('all');

  const { data: analyses } = useQuery({
    queryKey: ['analyses'],
    queryFn: () => base44.entities.CareerAnalysis.list('-created_date', 1),
    initialData: [],
  });

  const { data: courses, isLoading } = useQuery({
    queryKey: ['courses'],
    queryFn: () => base44.entities.CourseRecommendation.list('-created_date'),
    initialData: [],
  });

  const latestAnalysis = analyses[0];

  const saveMutation = useMutation({
    mutationFn: ({ id, saved }) => base44.entities.CourseRecommendation.update(id, { saved }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['courses'] }),
  });

  const generateCourses = async () => {
    if (!latestAnalysis) return;
    setGenerating(true);

    const result = await base44.integrations.Core.InvokeLLM({
      prompt: `You are an expert learning advisor. Generate detailed course recommendations for someone wanting to become a ${latestAnalysis.target_role}.

Missing Skills to Address: ${(latestAnalysis.missing_skills || []).join(', ')}
Improvement Areas: ${(latestAnalysis.improvement_areas || []).join(', ')}

Generate 10 highly relevant course recommendations. For each:
- Map it to a specific missing skill
- Use real courses from Coursera, Udemy, edX, LinkedIn Learning, Pluralsight, or freeCodeCamp
- Be specific about the actual course title and instructor if known
- Provide realistic URLs (format: https://www.coursera.org/learn/course-name, etc.)
- Set priority based on how critical the skill is for the target role
- Give a specific, personalized reason why this course matters

Focus on practical, hands-on courses that lead to real job readiness.`,
      add_context_from_internet: true,
      model: 'gemini_3_flash',
      response_json_schema: {
        type: 'object',
        properties: {
          courses: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                skill: { type: 'string' },
                title: { type: 'string' },
                provider: { type: 'string' },
                level: { type: 'string', enum: ['beginner', 'intermediate', 'advanced'] },
                duration: { type: 'string' },
                reason: { type: 'string' },
                url: { type: 'string' },
                priority: { type: 'string', enum: ['high', 'medium', 'low'] }
              }
            }
          }
        }
      }
    });

    // Clear old courses for this analysis
    const oldCourses = courses.filter(c => c.analysis_id === latestAnalysis.id);
    for (const c of oldCourses) await base44.entities.CourseRecommendation.delete(c.id);

    for (const course of (result.courses || [])) {
      await base44.entities.CourseRecommendation.create({ ...course, analysis_id: latestAnalysis.id, saved: false });
    }

    queryClient.invalidateQueries({ queryKey: ['courses'] });
    setGenerating(false);
  };

  const filtered = filter === 'all' ? courses :
    filter === 'saved' ? courses.filter(c => c.saved) :
      courses.filter(c => c.priority === filter);

  if (isLoading) return <LoadingSpinner />;

  return (
    <div>
      <PageHeader
        title="Course Recommendations"
        description="Personalized courses to close your skill gaps."
        action={
          <Button onClick={generateCourses} disabled={generating || !latestAnalysis}>
            {generating ? <><Loader2 className="w-4 h-4 mr-2 animate-spin" />Generating...</> : <><Sparkles className="w-4 h-4 mr-2" />Generate Courses</>}
          </Button>
        }
      />

      {!latestAnalysis ? (
        <EmptyState icon={BookOpen} title="Run analysis first" description="Career analysis is required to generate personalized course recommendations." actionLabel="Run Analysis" onAction={() => navigate('/analysis')} />
      ) : courses.length === 0 ? (
        <EmptyState icon={BookOpen} title="No courses yet" description="Generate personalized course recommendations based on your skill gaps." actionLabel="Generate Courses" onAction={generateCourses} />
      ) : (
        <div className="space-y-6">
          {/* Filter tabs */}
          <div className="flex flex-wrap gap-2">
            {['all', 'high', 'medium', 'low', 'saved'].map(f => (
              <button
                key={f}
                onClick={() => setFilter(f)}
                className={`px-3 py-1.5 rounded-full text-sm font-medium transition-colors ${filter === f ? 'bg-primary text-primary-foreground' : 'bg-muted text-muted-foreground hover:bg-muted/80'}`}
              >
                {f === 'all' ? `All (${courses.length})` :
                  f === 'saved' ? `Saved (${courses.filter(c => c.saved).length})` :
                    `${f.charAt(0).toUpperCase() + f.slice(1)} Priority`}
              </button>
            ))}
          </div>

          <div className="grid md:grid-cols-2 gap-4">
            {filtered.map(course => (
              <Card key={course.id} className="p-6 hover:shadow-lg transition-shadow flex flex-col">
                <div className="flex items-start justify-between gap-3 mb-3">
                  <div className="flex-1">
                    <div className="flex flex-wrap gap-2 mb-2">
                      <Badge variant="outline" className={levelColors[course.level] || ''}>{course.level}</Badge>
                      <Badge variant="outline" className={priorityColors[course.priority] || ''}>{course.priority} priority</Badge>
                    </div>
                    <h3 className="font-heading font-semibold leading-tight">{course.title}</h3>
                    <p className="text-sm text-muted-foreground mt-0.5">{course.provider}</p>
                  </div>
                  <button
                    onClick={() => saveMutation.mutate({ id: course.id, saved: !course.saved })}
                    className="text-muted-foreground hover:text-primary transition-colors flex-shrink-0"
                  >
                    {course.saved ? <BookmarkCheck className="w-5 h-5 text-primary" /> : <Bookmark className="w-5 h-5" />}
                  </button>
                </div>

                <div className="flex items-center gap-3 text-xs text-muted-foreground mb-3">
                  <span className="px-2 py-1 rounded-full bg-primary/10 text-primary font-medium">{course.skill}</span>
                  {course.duration && <span className="flex items-center gap-1"><Clock className="w-3 h-3" />{course.duration}</span>}
                </div>

                <p className="text-sm text-muted-foreground flex-1 mb-4">{course.reason}</p>

                {course.url && (
                  <a href={course.url} target="_blank" rel="noopener noreferrer">
                    <Button variant="outline" size="sm" className="w-full">
                      <ExternalLink className="w-3 h-3 mr-2" /> View Course
                    </Button>
                  </a>
                )}
              </Card>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}