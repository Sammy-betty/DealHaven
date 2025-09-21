// Interactive guided demo page

import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { Separator } from '@/components/ui/separator';
import { DemoFlow, DemoStep, useDemo } from '@/lib/demo/demo-system';
import { SEOHead, SEOConfigs } from '@/components/seo/SEOHead';
import { DemoOverlay } from '@/components/demo/DemoOverlay';
import { DemoMockup } from '@/components/demo/DemoMockup';
import { 
  Play, 
  Clock, 
  CheckCircle, 
  ArrowRight, 
  ArrowLeft, 
  X, 
  RotateCcw,
  Star,
  Users,
  BarChart3,
  Home,
  Building2,
  Target
} from 'lucide-react';

const Demo: React.FC = () => {
  const { manager, progress, currentStep, flows, featuredFlows, startDemo, nextStep, previousStep, stopDemo, completeDemo } = useDemo();
  const [selectedFlow, setSelectedFlow] = useState<DemoFlow | null>(null);
  const [showDemoOverlay, setShowDemoOverlay] = useState(false);

  // Handle demo completion
  useEffect(() => {
    if (progress?.completed) {
      setShowDemoOverlay(false);
      // Could show completion modal here
    }
  }, [progress?.completed]);

  const getCategoryIcon = (category: string) => {
    switch (category) {
      case 'overview': return <Star className="w-5 h-5" />;
      case 'crm': return <Users className="w-5 h-5" />;
      case 'deals': return <Target className="w-5 h-5" />;
      case 'properties': return <Building2 className="w-5 h-5" />;
      case 'analytics': return <BarChart3 className="w-5 h-5" />;
      default: return <Home className="w-5 h-5" />;
    }
  };

  const getCategoryColor = (category: string) => {
    switch (category) {
      case 'overview': return 'text-yellow-500';
      case 'crm': return 'text-blue-500';
      case 'deals': return 'text-green-500';
      case 'properties': return 'text-purple-500';
      case 'analytics': return 'text-orange-500';
      default: return 'text-gray-500';
    }
  };

  const handleStartDemo = (flow: DemoFlow) => {
    setSelectedFlow(flow);
    startDemo(flow.id);
    setShowDemoOverlay(true);
  };

  const handleStopDemo = () => {
    stopDemo();
    setShowDemoOverlay(false);
    setSelectedFlow(null);
  };

  const progressPercentage = progress ? ((progress.currentStep + 1) / progress.totalSteps) * 100 : 0;

  return (
    <>
      <SEOHead
        {...SEOConfigs.demo}
        canonical={`${window.location.origin}/demo`}
      />
      
      <div className="min-h-screen bg-background">
        {/* Header */}
        <header className="sticky top-0 z-40 backdrop-blur supports-[backdrop-filter]:bg-background/80 border-b">
          <nav className="container mx-auto flex items-center justify-between h-16">
            <Link to="/" className="font-bold text-lg">
              DealHaven <span className="text-transparent bg-clip-text bg-gradient-to-r from-[hsl(var(--brand))] to-[hsl(var(--brand-2))]">Suite</span>
            </Link>
            <div className="flex items-center gap-4">
              <Link to="/blog" className="text-sm hover:text-primary">Blog</Link>
              <Link to="/case-studies" className="text-sm hover:text-primary">Case Studies</Link>
              <Link to="/demo" className="text-sm hover:text-primary font-medium">Demo</Link>
              <Button variant="outline" asChild>
                <Link to="/auth">Sign In</Link>
              </Button>
              <Button asChild>
                <Link to="/app">Open App</Link>
              </Button>
            </div>
          </nav>
        </header>

        <main className="container mx-auto py-8">
          {/* Demo in Progress Banner */}
          {progress && !progress.completed && (
            <div className="mb-8">
              <Card className="bg-primary/5 border-primary/20">
                <CardContent className="p-6">
                  <div className="flex items-center justify-between mb-4">
                    <div className="flex items-center gap-3">
                      <div className={`${getCategoryColor(selectedFlow?.category || 'overview')}`}>
                        {getCategoryIcon(selectedFlow?.category || 'overview')}
                      </div>
                      <div>
                        <h3 className="font-semibold">{selectedFlow?.name}</h3>
                        <p className="text-sm text-muted-foreground">
                          Step {progress.currentStep + 1} of {progress.totalSteps}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <Button variant="outline" size="sm" onClick={() => setShowDemoOverlay(true)}>
                        Continue Demo
                      </Button>
                      <Button variant="ghost" size="sm" onClick={handleStopDemo}>
                        <X className="w-4 h-4" />
                      </Button>
                    </div>
                  </div>
                  <Progress value={progressPercentage} className="mb-2" />
                  <p className="text-xs text-muted-foreground">
                    {Math.round(progressPercentage)}% complete
                  </p>
                </CardContent>
              </Card>
            </div>
          )}

          {/* Header */}
          <div className="text-center mb-12">
            <h1 className="text-4xl font-bold mb-4">Interactive Product Demo</h1>
            <p className="text-xl text-muted-foreground max-w-3xl mx-auto">
              Experience DealHaven Suite firsthand with our interactive demos. 
              See exactly how our real estate CRM can transform your business.
            </p>
          </div>

          {/* Featured Demos */}
          {featuredFlows.length > 0 && (
            <section className="mb-12">
              <h2 className="text-2xl font-bold mb-6">Featured Demos</h2>
              <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
                {featuredFlows.map((flow) => (
                  <Card key={flow.id} className="group hover:shadow-lg transition-shadow">
                    <CardHeader>
                      <div className="flex items-center justify-between mb-2">
                        <div className={`${getCategoryColor(flow.category)}`}>
                          {getCategoryIcon(flow.category)}
                        </div>
                        <Badge variant="secondary">
                          <Star className="w-3 h-3 mr-1" />
                          Featured
                        </Badge>
                      </div>
                      <CardTitle className="group-hover:text-primary transition-colors">
                        {flow.name}
                      </CardTitle>
                    </CardHeader>
                    <CardContent>
                      <p className="text-sm text-muted-foreground mb-4 line-clamp-3">
                        {flow.description}
                      </p>
                      
                      <div className="flex items-center gap-4 mb-4 text-xs text-muted-foreground">
                        <div className="flex items-center gap-1">
                          <Clock className="w-3 h-3" />
                          {flow.duration} min
                        </div>
                        <div className="flex items-center gap-1">
                          <Play className="w-3 h-3" />
                          {flow.steps.length} steps
                        </div>
                      </div>

                      <Button 
                        className="w-full" 
                        onClick={() => handleStartDemo(flow)}
                      >
                        <Play className="w-4 h-4 mr-2" />
                        Start Demo
                      </Button>
                    </CardContent>
                  </Card>
                ))}
              </div>
            </section>
          )}

          <Separator className="my-12" />

          {/* All Demos by Category */}
          <section>
            <h2 className="text-2xl font-bold mb-8">Explore All Features</h2>
            
            {/* Category Tabs */}
            <div className="grid grid-cols-2 md:grid-cols-5 gap-4 mb-8">
              {['overview', 'crm', 'deals', 'properties', 'analytics'].map((category) => {
                const categoryFlows = flows.filter(f => f.category === category);
                const categoryNames = {
                  overview: 'Overview',
                  crm: 'CRM',
                  deals: 'Deals',
                  properties: 'Properties',
                  analytics: 'Analytics',
                };
                
                return (
                  <Card key={category} className="text-center hover:shadow-md transition-shadow cursor-pointer">
                    <CardContent className="p-4">
                      <div className={`${getCategoryColor(category)} mb-2 flex justify-center`}>
                        {getCategoryIcon(category)}
                      </div>
                      <div className="font-medium text-sm mb-1">
                        {categoryNames[category as keyof typeof categoryNames]}
                      </div>
                      <div className="text-xs text-muted-foreground">
                        {categoryFlows.length} demo{categoryFlows.length !== 1 ? 's' : ''}
                      </div>
                    </CardContent>
                  </Card>
                );
              })}
            </div>

            {/* All Demo Flows */}
            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
              {flows.map((flow) => (
                <Card key={flow.id} className="group hover:shadow-lg transition-shadow">
                  <CardHeader>
                    <div className="flex items-center justify-between mb-2">
                      <div className={`${getCategoryColor(flow.category)}`}>
                        {getCategoryIcon(flow.category)}
                      </div>
                      {flow.featured && (
                        <Badge variant="secondary">
                          <Star className="w-3 h-3 mr-1" />
                          Featured
                        </Badge>
                      )}
                    </div>
                    <CardTitle className="group-hover:text-primary transition-colors">
                      {flow.name}
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <p className="text-sm text-muted-foreground mb-4">
                      {flow.description}
                    </p>
                    
                    <div className="flex items-center gap-4 mb-4 text-xs text-muted-foreground">
                      <div className="flex items-center gap-1">
                        <Clock className="w-3 h-3" />
                        {flow.duration} min
                      </div>
                      <div className="flex items-center gap-1">
                        <Play className="w-3 h-3" />
                        {flow.steps.length} steps
                      </div>
                    </div>

                    <Button 
                      className="w-full" 
                      variant={flow.featured ? 'default' : 'outline'}
                      onClick={() => handleStartDemo(flow)}
                    >
                      <Play className="w-4 h-4 mr-2" />
                      Start Demo
                    </Button>
                  </CardContent>
                </Card>
              ))}
            </div>
          </section>

          {/* CTA Section */}
          <section className="text-center mt-16 py-12 bg-muted/30 rounded-lg">
            <h3 className="text-2xl font-bold mb-4">Ready to Get Started?</h3>
            <p className="text-muted-foreground mb-6 max-w-2xl mx-auto">
              After exploring our demos, take the next step and experience the full power of DealHaven Suite 
              with your own data and workflows.
            </p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <Button size="lg" asChild>
                <Link to="/app">Start Free Trial</Link>
              </Button>
              <Button size="lg" variant="outline" asChild>
                <Link to="/#demo">Book Live Demo</Link>
              </Button>
            </div>
          </section>
        </main>

        {/* Demo Overlay */}
        {showDemoOverlay && progress && currentStep && selectedFlow && (
          <DemoOverlay
            step={currentStep}
            progress={progress}
            flow={selectedFlow}
            onNext={nextStep}
            onPrevious={previousStep}
            onClose={handleStopDemo}
            onComplete={completeDemo}
          />
        )}
      </div>
    </>
  );
};

export default Demo;
