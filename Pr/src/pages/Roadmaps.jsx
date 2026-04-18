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
import { Map, Loader2, Sparkles, Clock, ArrowRight, CheckCircle, ChevronDown, ChevronUp } from 'lucide-react';

const difficultyColors = {
  beginner: 'bg-accent/10 text-accent',
  intermediate: 'bg-primary/10 text-primary',
  advanced: 'bg-orange-100 text-orange-600',
};

function RoadmapStage({ stage, index }) {
  const [open, setOpen] = useState(index === 0);
  return (
    <div className="border border-border rounded-xl overflow-hidden">
      <button
        onClick={() => setOpen(!open)}
        className="w-full flex items-center justify-between p-4 bg-muted/30 hover:bg-muted/50 transition-colors text-left"
      >
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-full bg-primary text-primary-foreground flex items-center justify-center text-sm font-bold flex-shrink-0">
            {stage.stage_number}
          </div>
          <div>
            <p className="font-medium">{stage.title}</p>
            {stage.duration && <p className="text-xs text-muted-foreground">{stage.duration}</p>}
          </div>
        </div>
        {open ? <ChevronUp className="w-4 h-4 text-muted-foreground" /> : <ChevronDown className="w-4 h-4 text-muted-foreground" />}
      </button>
      {open && (
        <div className="p-4 space-y-4">
          {stage.description && <p className="text-sm text-muted-foreground">{stage.description}</p>}
          <div className="grid sm:grid-cols-2 gap-4">
            {stage.prerequisites?.length > 0 && (
              <div>
                <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-2">Prerequisites</p>
                <ul className="space-y-1">{stage.prerequisites.map((p, i) => <li key={i} className="text-sm flex items-center gap-2"><span className="w-1.5 h-1.5 rounded-full bg-muted-foreground flex-shrink-0" />{p}</li>)}</ul>
              </div>
            )}
            {stage.tools?.length > 0 && (
              <div>
                <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-2">Tools to Learn</p>
                <div className="flex flex-wrap gap-1">{stage.tools.map((t, i) => <span key={i} className="text-xs px-2 py-0.5 rounded-full bg-primary/10 text-primary">{t}</span>)}</div>
              </div>
            )}
            {stage.mini_projects?.length > 0 && (
              <div>
                <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-2">Mini Projects</p>
                <ul className="space-y-1">{stage.mini_projects.map((p, i) => <li key={i} className="text-sm flex items-start gap-2"><ArrowRight className="w-3 h-3 text-primary mt-0.5 flex-shrink-0" />{p}</li>)}</ul>
              </div>
            )}
            {stage.learning_outcomes?.length > 0 && (
              <div>
                <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-2">Learning Outcomes</p>
                <ul className="space-y-1">{stage.learning_outcomes.map((o, i) => <li key={i} className="text-sm flex items-start gap-2"><CheckCircle className="w-3 h-3 text-accent mt-0.5 flex-shrink-0" />{o}</li>)}</ul>
              </div>
            )}
          </div>
          {stage.resources?.length > 0 && (
            <div>
              <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-2">Resources</p>
              <ul className="space-y-1">{stage.resources.map((r, i) => <li key={i} className="text-sm text-primary">{r}</li>)}</ul>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export default function Roadmaps() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [generating, setGenerating] = useState(false);
  const [selectedId, setSelectedId] = useState(null);

  const { data: analyses } = useQuery({
    queryKey: ['analyses'],
    queryFn: () => base44.entities.CareerAnalysis.list('-created_date', 1),
    initialData: [],
  });

  const { data: roadmaps, isLoading } = useQuery({
    queryKey: ['roadmaps'],
    queryFn: () => base44.entities.Roadmap.list('-created_date'),
    initialData: [],
  });

  const latestAnalysis = analyses[0];
  const selected = roadmaps.find(r => r.id === selectedId) || roadmaps.find(r => r.selected);

  const generateRoadmaps = async () => {
    if (!latestAnalysis) return;
    setGenerating(true);

    const result = await base44.integrations.Core.InvokeLLM({
      prompt: `You are an expert career development specialist. Generate 3 detailed, actionable learning roadmaps for someone targeting the role of "${latestAnalysis.target_role}".

Missing Skills: ${(latestAnalysis.missing_skills || []).join(', ')}
Improvement Areas: ${(latestAnalysis.improvement_areas || []).join(', ')}

Create 3 distinct roadmaps:
1. Fast Track (focused on highest-impact skills, 3-4 months)
2. Comprehensive Path (full skill development, 6-9 months)
3. Specialized Deep Dive (mastery of one critical area, 4-6 months)

Each roadmap must have 4-6 detailed stages with:
- Clear stage titles and descriptions
- Prerequisites
- Specific tools to learn
- Mini-project ideas (practical, buildable projects)
- Learning outcomes
- Resource recommendations (specific books, courses, docs)

Make the roadmaps feel like they were written by an experienced mentor who knows the industry inside-out.`,
      add_context_from_internet: true,
      model: 'gemini_3_flash',
      response_json_schema: {
        type: 'object',
        properties: {
          roadmaps: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                title: { type: 'string' },
                target_role: { type: 'string' },
                skill_focus: { type: 'string' },
                estimated_duration: { type: 'string' },
                difficulty: { type: 'string', enum: ['beginner', 'intermediate', 'advanced'] },
                expected_outcome: { type: 'string' },
                stages: {
                  type: 'array',
                  items: {
                    type: 'object',
                    properties: {
                      stage_number: { type: 'number' },
                      title: { type: 'string' },
                      description: { type: 'string' },
                      duration: { type: 'string' },
                      prerequisites: { type: 'array', items: { type: 'string' } },
                      tools: { type: 'array', items: { type: 'string' } },
                      mini_projects: { type: 'array', items: { type: 'string' } },
                      learning_outcomes: { type: 'array', items: { type: 'string' } },
                      resources: { type: 'array', items: { type: 'string' } }
                    }
                  }
                }
              }
            }
          }
        }
      }
    });

    const oldRoadmaps = roadmaps.filter(r => r.analysis_id === latestAnalysis.id);
    for (const r of oldRoadmaps) await base44.entities.Roadmap.delete(r.id);

    for (const rm of (result.roadmaps || [])) {
      await base44.entities.Roadmap.create({ ...rm, analysis_id: latestAnalysis.id, selected: false, progress: 0 });
    }

    queryClient.invalidateQueries({ queryKey: ['roadmaps'] });
    setGenerating(false);
  };

  const selectRoadmap = async (roadmap) => {
    for (const r of roadmaps) {
      if (r.id !== roadmap.id && r.selected) {
        await base44.entities.Roadmap.update(r.id, { selected: false });
      }
    }
    await base44.entities.Roadmap.update(roadmap.id, { selected: true });
    queryClient.invalidateQueries({ queryKey: ['roadmaps'] });
    setSelectedId(roadmap.id);
  };

  if (isLoading) return <LoadingSpinner />;

  return (
    <div>
      <PageHeader
        title="Learning Roadmaps"
        description="Structured learning paths to reach your career goals."
        action={
          <Button onClick={generateRoadmaps} disabled={generating || !latestAnalysis}>
            {generating ? <><Loader2 className="w-4 h-4 mr-2 animate-spin" />Generating...</> : <><Sparkles className="w-4 h-4 mr-2" />Generate Roadmaps</>}
          </Button>
        }
      />

      {!latestAnalysis ? (
        <EmptyState icon={Map} title="Run analysis first" description="Career analysis is needed to generate personalized learning roadmaps." actionLabel="Run Analysis" onAction={() => navigate('/analysis')} />
      ) : roadmaps.length === 0 ? (
        <EmptyState icon={Map} title="No roadmaps yet" description="Generate AI-powered learning roadmaps tailored to your career goals." actionLabel="Generate Roadmaps" onAction={generateRoadmaps} />
      ) : selected && selectedId !== null ? (
        // Detailed roadmap view
        <div className="space-y-6">
          <div className="flex items-center gap-3">
            <Button variant="outline" size="sm" onClick={() => setSelectedId(null)}>
              ← All Roadmaps
            </Button>
            <Badge variant="outline" className={difficultyColors[selected.difficulty] || ''}>{selected.difficulty}</Badge>
          </div>

          <Card className="p-6">
            <h2 className="font-heading text-2xl font-bold mb-2">{selected.title}</h2>
            <div className="flex flex-wrap gap-4 text-sm text-muted-foreground mb-4">
              <span className="flex items-center gap-1"><Clock className="w-4 h-4" />{selected.estimated_duration}</span>
              <span>Focus: {selected.skill_focus}</span>
            </div>
            <p className="text-muted-foreground">{selected.expected_outcome}</p>
          </Card>

          <div className="space-y-3">
            {selected.stages?.map((stage, i) => (
              <RoadmapStage key={i} stage={stage} index={i} />
            ))}
          </div>
        </div>
      ) : (
        // Roadmap selection grid
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
          {roadmaps.map(roadmap => (
            <Card
              key={roadmap.id}
              className={`p-6 cursor-pointer hover:shadow-lg transition-all duration-300 hover:-translate-y-1 ${roadmap.selected ? 'ring-2 ring-primary' : ''}`}
              onClick={() => setSelectedId(roadmap.id)}
            >
              <div className="flex items-start justify-between mb-3">
                <Badge variant="outline" className={difficultyColors[roadmap.difficulty] || ''}>{roadmap.difficulty}</Badge>
                {roadmap.selected && <CheckCircle className="w-5 h-5 text-primary" />}
              </div>
              <h3 className="font-heading font-semibold text-lg mb-2">{roadmap.title}</h3>
              <p className="text-sm text-muted-foreground mb-4 line-clamp-2">{roadmap.expected_outcome}</p>
              <div className="flex items-center justify-between text-xs text-muted-foreground mb-4">
                <span className="flex items-center gap-1"><Clock className="w-3 h-3" />{roadmap.estimated_duration}</span>
                <span>{roadmap.stages?.length || 0} stages</span>
              </div>
              {roadmap.progress > 0 && (
                <div className="mb-4">
                  <Progress value={roadmap.progress} className="h-1.5" />
                  <p className="text-xs text-muted-foreground mt-1">{roadmap.progress}% complete</p>
                </div>
              )}
              <div className="flex gap-2">
                <Button size="sm" variant="outline" className="flex-1" onClick={e => { e.stopPropagation(); setSelectedId(roadmap.id); }}>
                  View Details
                </Button>
                {!roadmap.selected && (
                  <Button size="sm" className="flex-1" onClick={e => { e.stopPropagation(); selectRoadmap(roadmap); }}>
                    Select
                  </Button>
                )}
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}