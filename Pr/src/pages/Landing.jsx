import React from 'react';
import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import {
  Sparkles, Upload, Search, Briefcase, FileCheck,
  BookOpen, Map, ArrowRight, CheckCircle, Zap
} from 'lucide-react';
import { motion } from 'framer-motion';

const features = [
  { icon: Upload, title: 'Smart Resume Parsing', desc: 'AI extracts skills, experience, and keywords from your resume automatically.' },
  { icon: Search, title: 'Career Analysis', desc: 'Get matched to the best roles based on your unique skill profile.' },
  { icon: Briefcase, title: 'Live Job Matching', desc: 'Discover real-time job listings that match your qualifications.' },
  { icon: FileCheck, title: 'ATS Optimization', desc: 'Identify missing keywords to pass applicant tracking systems.' },
  { icon: BookOpen, title: 'Course Recommendations', desc: 'Bridge skill gaps with curated courses from top providers.' },
  { icon: Map, title: 'Learning Roadmaps', desc: 'Follow structured paths to reach your career goals.' },
];

const fadeIn = {
  hidden: { opacity: 0, y: 30 },
  visible: (i) => ({ opacity: 1, y: 0, transition: { delay: i * 0.1, duration: 0.5 } })
};

export default function Landing() {
  return (
    <div className="min-h-screen bg-background">
      {/* Nav */}
      <nav className="fixed top-0 left-0 right-0 z-50 bg-background/80 backdrop-blur-xl border-b border-border">
        <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-9 h-9 rounded-xl bg-primary flex items-center justify-center">
              <Sparkles className="w-4 h-4 text-primary-foreground" />
            </div>
            <span className="font-heading font-bold text-xl">CareerAI</span>
          </div>
          <div className="flex items-center gap-3">
            <Link to="/dashboard">
              <Button variant="ghost" size="sm">Log in</Button>
            </Link>
            <Link to="/onboarding">
              <Button size="sm">Get Started</Button>
            </Link>
          </div>
        </div>
      </nav>

      {/* Hero */}
      <section className="pt-32 pb-20 px-6">
        <div className="max-w-4xl mx-auto text-center">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
          >
            <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-primary/10 text-primary text-sm font-medium mb-8">
              <Zap className="w-4 h-4" />
              AI-Powered Career Intelligence
            </div>
            <h1 className="font-heading text-4xl md:text-6xl lg:text-7xl font-bold tracking-tight leading-tight">
              Navigate your career
              <br />
              <span className="text-primary">with AI precision</span>
            </h1>
            <p className="mt-6 text-lg md:text-xl text-muted-foreground max-w-2xl mx-auto leading-relaxed">
              Upload your resume, get matched with real jobs, identify skill gaps,
              and follow personalized learning roadmaps — all powered by intelligent analysis.
            </p>
            <div className="mt-10 flex flex-col sm:flex-row items-center justify-center gap-4">
              <Link to="/onboarding">
                <Button size="lg" className="text-base px-8 h-12 shadow-lg shadow-primary/25">
                  Start Free Analysis
                  <ArrowRight className="ml-2 w-4 h-4" />
                </Button>
              </Link>
              <Link to="/dashboard">
                <Button variant="outline" size="lg" className="text-base px-8 h-12">
                  View Dashboard
                </Button>
              </Link>
            </div>
          </motion.div>
        </div>
      </section>

      {/* Features */}
      <section className="py-20 px-6 bg-card">
        <div className="max-w-6xl mx-auto">
          <div className="text-center mb-16">
            <h2 className="font-heading text-3xl md:text-4xl font-bold">Everything you need to advance</h2>
            <p className="text-muted-foreground mt-3 text-lg">A complete AI toolkit for your career journey</p>
          </div>
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            {features.map((f, i) => (
              <motion.div
                key={f.title}
                custom={i}
                initial="hidden"
                whileInView="visible"
                viewport={{ once: true }}
                variants={fadeIn}
              >
                <Card className="p-6 h-full hover:shadow-lg hover:-translate-y-1 transition-all duration-300 group">
                  <div className="w-12 h-12 rounded-xl bg-primary/10 flex items-center justify-center mb-4 group-hover:bg-primary/20 transition-colors">
                    <f.icon className="w-6 h-6 text-primary" />
                  </div>
                  <h3 className="font-heading font-semibold text-lg mb-2">{f.title}</h3>
                  <p className="text-muted-foreground text-sm leading-relaxed">{f.desc}</p>
                </Card>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* How it works */}
      <section className="py-20 px-6">
        <div className="max-w-4xl mx-auto text-center">
          <h2 className="font-heading text-3xl md:text-4xl font-bold mb-16">How it works</h2>
          <div className="grid md:grid-cols-3 gap-8">
            {[
              { step: '01', title: 'Upload Resume', desc: 'Upload your PDF or DOCX resume for AI parsing.' },
              { step: '02', title: 'Get Analyzed', desc: 'Our engine matches your skills to real job market data.' },
              { step: '03', title: 'Grow & Apply', desc: 'Follow roadmaps, close gaps, and apply to matching jobs.' },
            ].map((s, i) => (
              <motion.div
                key={s.step}
                custom={i}
                initial="hidden"
                whileInView="visible"
                viewport={{ once: true }}
                variants={fadeIn}
                className="text-center"
              >
                <div className="text-5xl font-heading font-bold text-primary/20 mb-4">{s.step}</div>
                <h3 className="font-heading font-semibold text-lg mb-2">{s.title}</h3>
                <p className="text-muted-foreground text-sm">{s.desc}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="py-20 px-6 bg-primary">
        <div className="max-w-3xl mx-auto text-center text-primary-foreground">
          <h2 className="font-heading text-3xl md:text-4xl font-bold mb-4">Ready to supercharge your career?</h2>
          <p className="text-primary-foreground/80 mb-8 text-lg">Join thousands who've transformed their career path with AI guidance.</p>
          <Link to="/onboarding">
            <Button size="lg" variant="secondary" className="text-base px-8 h-12">
              Get Started Free
              <ArrowRight className="ml-2 w-4 h-4" />
            </Button>
          </Link>
        </div>
      </section>

      {/* Footer */}
      <footer className="py-8 px-6 bg-card border-t border-border">
        <div className="max-w-6xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-primary" />
            <span className="font-heading font-semibold">CareerAI</span>
          </div>
          <p className="text-sm text-muted-foreground">Intelligent career guidance powered by AI</p>
        </div>
      </footer>
    </div>
  );
}