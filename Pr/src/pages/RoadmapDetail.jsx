import React from 'react';
import { useNavigate } from 'react-router-dom';
import { base44 } from '@/api/base44Client';
import { useQuery } from '@tanstack/react-query';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import PageHeader from '@/components/shared/PageHeader';
import LoadingSpinner from '@/components/shared/LoadingSpinner';
import {
  ArrowLeft, Clock, Layers, Target, CheckCircle, Wrench,
  FolderOpen, BookOpen, ChevronRight
} from 'lucide-react';
import { cn } from '@/lib/utils';

export default function RoadmapDetail() {
  const navigate = useNavigate();
  const urlParams = new URLSearchParams(window.location.search);
  const roadmapId = urlParams.get('id');

  const { data: roadmaps, isLoading } = useQuery({
    queryKey: ['roadmaps'],
    queryFn: () => base44.entities.Roadmap.list(),
    initialData: [],
  });

  const roadmap = roadmaps.find(r => r.id === roadmapId);

  if (isLoading) return <LoadingSpinner />;

  if (!roadmap) {
    return (
      <div className="text-center py-16">
        <p className="text-muted-foreground mb-4">Roadmap not found</p>
        <Button variant="outline" onClick={() => navigate('/roadmaps')}>Back to Roadmaps</Button>
      </div>
    );
  }

  const difficultyColors = {
    beginner: 'bg-accent/10 text-accent',
    intermediate: 'bg-primary/10 text-primary',
    advanced: 'bg-pink-100 text-pink-600',
  };

  return (
    <div>
      <Button variant="ghost" className="mb-4" onClick={() => navigate('/roadmaps')}>
        <ArrowLeft className="w-4 h-4 mr-2" /> Back to Roadmaps
      </Button>

      <PageHeader
        title={roadmap.title}
        description={roadmap.expected_outcome}
      />

      {/* Meta */}
      <div className="flex flex-wrap gap-3 mb-8">
        <Badge className={difficultyColors[roadmap.difficulty]}>{roadmap.difficulty}</Badge>
        <Badge variant="outline"><Clock className="w-3 h-3 mr-1" />{roadmap.estimated_duration}</Badge>
        <Badge variant="outline"><Target className="w-3 h-3 mr-1" />{roadmap.skill_focus}</Badge>
        <Badge variant="outline"><Layers className="w-3 h-3 mr-1" />{roadmap.stages?.length || 0} stages</Badge>
      </div>

      {/* Stages */}
      <div className="space-y-6">
        {roadmap.stages?.map((stage, i) => (
          <Card key={i} className="p-6 relative overflow-hidden">
            {/* Stage connector line */}
            {i < (roadmap.stages?.length || 0) - 1 && (
              <div className="absolute left-[39px] top-[76px] bottom-0 w-0.5 bg-border -mb-6 hidden lg:block" />
            )}

            <div className="flex items-start gap-4">
              {/* Stage number */}
              <div className="w-12 h-12 rounded-full bg-primary text-primary-foreground flex items-center justify-center font-heading font-bold text-lg flex-shrink-0">
                {stage.stage_number || i + 1}
              </div>

              <div className="flex-1 min-w-0">
                <div className="flex items-start justify-between gap-4 mb-3">
                  <div>
                    <h3 className="font-heading font-semibold text-lg">{stage.title}</h3>
                    <div className="flex items-center gap-2 mt-1">
                      <Badge variant="outline" className="text-xs"><Clock className="w-3 h-3 mr-1" />{stage.duration}</Badge>
                    </div>
                  </div>
                </div>

                <p className="text-sm text-muted-foreground mb-4">{stage.description}</p>

                <div className="grid sm:grid-cols-2 gap-4">
                  {/* Prerequisites */}
                  {stage.prerequisites?.length > 0 && (
                    <div>
                      <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider mb-2">Prerequisites</p>
                      <ul className="space-y-1">
                        {stage.prerequisites.map((p, j) => (
                          <li key={j} className="text-sm flex items-start gap-1.5">
                            <ChevronRight className="w-3 h-3 mt-1 text-muted-foreground flex-shrink-0" />{p}
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {/* Tools */}
                  {stage.tools?.length > 0 && (
                    <div>
                      <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider mb-2">Tools & Technologies</p>
                      <div className="flex flex-wrap gap-1.5">
                        {stage.tools.map((t, j) => (
                          <Badge key={j} variant="secondary" className="text-xs">
                            <Wrench className="w-3 h-3 mr-1" />{t}
                          </Badge>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Mini Projects */}
                  {stage.mini_projects?.length > 0 && (
                    <div>
                      <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider mb-2">Mini Projects</p>
                      <ul className="space-y-1">
                        {stage.mini_projects.map((p, j) => (
                          <li key={j} className="text-sm flex items-start gap-1.5">
                            <FolderOpen className="w-3 h-3 mt-1 text-primary flex-shrink-0" />{p}
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {/* Learning Outcomes */}
                  {stage.learning_outcomes?.length > 0 && (
                    <div>
                      <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider mb-2">Learning Outcomes</p>
                      <ul className="space-y-1">
                        {stage.learning_outcomes.map((o, j) => (
                          <li key={j} className="text-sm flex items-start gap-1.5">
                            <CheckCircle className="w-3 h-3 mt-1 text-accent flex-shrink-0" />{o}
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>

                {/* Resources */}
                {stage.resources?.length > 0 && (
                  <div className="mt-4">
                    <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider mb-2">Resources</p>
                    <div className="flex flex-wrap gap-2">
                      {stage.resources.map((r, j) => (
                        <span key={j} className="text-xs px-2 py-1 rounded-lg bg-muted text-muted-foreground flex items-center gap-1">
                          <BookOpen className="w-3 h-3" />{r}
                        </span>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
}