import React, { useState, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { base44 } from '@/api/base44Client';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import PageHeader from '@/components/shared/PageHeader';
import LoadingSpinner from '@/components/shared/LoadingSpinner';
import {
  Upload, FileText, CheckCircle, X, Loader2, Briefcase, GraduationCap, Wrench, FolderOpen
} from 'lucide-react';
import { cn } from '@/lib/utils';

export default function ResumeUpload() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [uploading, setUploading] = useState(false);
  const [parsing, setParsing] = useState(false);
  const [dragActive, setDragActive] = useState(false);

  const { data: resumes, isLoading } = useQuery({
    queryKey: ['resumes'],
    queryFn: () => base44.entities.Resume.list('-created_date'),
    initialData: [],
  });

  const latestResume = resumes[0];

  const handleFileUpload = async (file) => {
    if (!file) return;
    const validTypes = ['application/pdf', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'];
    if (!validTypes.includes(file.type)) {
      alert('Please upload a PDF or DOCX file');
      return;
    }

    setUploading(true);
    const { file_url } = await base44.integrations.Core.UploadFile({ file });
    const resume = await base44.entities.Resume.create({
      file_url,
      file_name: file.name,
      parsed: false,
    });
    queryClient.invalidateQueries({ queryKey: ['resumes'] });
    setUploading(false);

    // Auto-parse
    await parseResume(resume);
  };

  const parseResume = async (resume) => {
    setParsing(true);
    const extracted = await base44.integrations.Core.ExtractDataFromUploadedFile({
      file_url: resume.file_url,
      json_schema: {
        type: "object",
        properties: {
          extracted_text: { type: "string", description: "Full text content of the resume" },
          skills: { type: "array", items: { type: "string" }, description: "Technical and soft skills" },
          tools: { type: "array", items: { type: "string" }, description: "Tools and technologies" },
          education: { type: "array", items: { type: "string" }, description: "Education details" },
          experience: {
            type: "array",
            items: {
              type: "object",
              properties: {
                title: { type: "string" },
                company: { type: "string" },
                duration: { type: "string" },
                description: { type: "string" }
              }
            }
          },
          projects: { type: "array", items: { type: "string" }, description: "Notable projects" }
        }
      }
    });

    if (extracted.status === 'success') {
      const data = extracted.output;
      await base44.entities.Resume.update(resume.id, {
        extracted_text: data.extracted_text || '',
        extracted_skills: data.skills || [],
        extracted_tools: data.tools || [],
        extracted_education: data.education || [],
        extracted_experience: data.experience || [],
        extracted_projects: data.projects || [],
        parsed: true,
        parse_date: new Date().toISOString(),
      });
      queryClient.invalidateQueries({ queryKey: ['resumes'] });
    }
    setParsing(false);
  };

  const handleDrop = useCallback((e) => {
    e.preventDefault();
    setDragActive(false);
    const file = e.dataTransfer.files?.[0];
    if (file) handleFileUpload(file);
  }, []);

  if (isLoading) return <LoadingSpinner />;

  return (
    <div>
      <PageHeader
        title="Resume"
        description="Upload and parse your resume for AI-powered career analysis."
      />

      {/* Upload Zone */}
      <Card className="p-8 mb-8">
        <div
          className={cn(
            "border-2 border-dashed rounded-2xl p-12 text-center transition-all duration-300 cursor-pointer",
            dragActive ? "border-primary bg-primary/5" : "border-border hover:border-primary/50 hover:bg-muted/50"
          )}
          onDragOver={(e) => { e.preventDefault(); setDragActive(true); }}
          onDragLeave={() => setDragActive(false)}
          onDrop={handleDrop}
          onClick={() => document.getElementById('resume-input').click()}
        >
          <input
            id="resume-input"
            type="file"
            accept=".pdf,.docx"
            className="hidden"
            onChange={(e) => handleFileUpload(e.target.files?.[0])}
          />
          {uploading || parsing ? (
            <div className="flex flex-col items-center">
              <Loader2 className="w-12 h-12 text-primary animate-spin mb-4" />
              <p className="font-medium">{uploading ? 'Uploading...' : 'Parsing resume with AI...'}</p>
              <p className="text-sm text-muted-foreground mt-1">This may take a moment</p>
            </div>
          ) : (
            <div className="flex flex-col items-center">
              <div className="w-16 h-16 rounded-2xl bg-primary/10 flex items-center justify-center mb-4">
                <Upload className="w-8 h-8 text-primary" />
              </div>
              <p className="font-heading font-semibold text-lg mb-1">Drop your resume here</p>
              <p className="text-muted-foreground text-sm">or click to browse. PDF or DOCX accepted.</p>
            </div>
          )}
        </div>
      </Card>

      {/* Parsed Resume */}
      {latestResume?.parsed && (
        <div className="space-y-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <FileText className="w-5 h-5 text-primary" />
              <div>
                <p className="font-medium">{latestResume.file_name}</p>
                <p className="text-xs text-muted-foreground">Parsed {new Date(latestResume.parse_date).toLocaleDateString()}</p>
              </div>
            </div>
            <Button onClick={() => navigate('/analysis')}>
              Run Career Analysis
            </Button>
          </div>

          <div className="grid md:grid-cols-2 gap-6">
            {/* Skills */}
            <Card className="p-6">
              <div className="flex items-center gap-2 mb-4">
                <Wrench className="w-5 h-5 text-primary" />
                <h3 className="font-heading font-semibold">Skills & Tools</h3>
              </div>
              <div className="flex flex-wrap gap-2">
                {[...(latestResume.extracted_skills || []), ...(latestResume.extracted_tools || [])].map((s, i) => (
                  <Badge key={i} variant="secondary" className="bg-primary/10 text-primary">{s}</Badge>
                ))}
                {!(latestResume.extracted_skills?.length || latestResume.extracted_tools?.length) && (
                  <p className="text-sm text-muted-foreground">No skills extracted</p>
                )}
              </div>
            </Card>

            {/* Education */}
            <Card className="p-6">
              <div className="flex items-center gap-2 mb-4">
                <GraduationCap className="w-5 h-5 text-accent" />
                <h3 className="font-heading font-semibold">Education</h3>
              </div>
              <div className="space-y-2">
                {latestResume.extracted_education?.map((e, i) => (
                  <p key={i} className="text-sm">{e}</p>
                ))}
                {!latestResume.extracted_education?.length && (
                  <p className="text-sm text-muted-foreground">No education data extracted</p>
                )}
              </div>
            </Card>

            {/* Experience */}
            <Card className="p-6">
              <div className="flex items-center gap-2 mb-4">
                <Briefcase className="w-5 h-5 text-orange-500" />
                <h3 className="font-heading font-semibold">Experience</h3>
              </div>
              <div className="space-y-3">
                {latestResume.extracted_experience?.map((exp, i) => (
                  <div key={i} className="p-3 rounded-lg bg-muted/50">
                    <p className="font-medium text-sm">{exp.title}</p>
                    <p className="text-xs text-muted-foreground">{exp.company} · {exp.duration}</p>
                  </div>
                ))}
                {!latestResume.extracted_experience?.length && (
                  <p className="text-sm text-muted-foreground">No experience data extracted</p>
                )}
              </div>
            </Card>

            {/* Projects */}
            <Card className="p-6">
              <div className="flex items-center gap-2 mb-4">
                <FolderOpen className="w-5 h-5 text-pink-500" />
                <h3 className="font-heading font-semibold">Projects</h3>
              </div>
              <div className="space-y-2">
                {latestResume.extracted_projects?.map((p, i) => (
                  <p key={i} className="text-sm">{p}</p>
                ))}
                {!latestResume.extracted_projects?.length && (
                  <p className="text-sm text-muted-foreground">No projects extracted</p>
                )}
              </div>
            </Card>
          </div>
        </div>
      )}
    </div>
  );
}