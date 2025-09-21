// Individual case study page with detailed success story

import React, { useState, useEffect } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Separator } from '@/components/ui/separator';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { CaseStudy, caseStudiesManager, CaseStudySEO } from '@/lib/case-studies/case-studies-system';
import { SEOHead } from '@/components/seo/SEOHead';
import { 
  ArrowLeft, 
  Building2, 
  MapPin, 
  Users, 
  Quote, 
  TrendingUp, 
  TrendingDown,
  DollarSign,
  Clock,
  Heart,
  Eye,
  Share2,
  Twitter,
  Facebook,
  Linkedin,
  Copy,
  CheckCircle
} from 'lucide-react';
import { toast } from '@/hooks/use-toast';

const CaseStudyDetail: React.FC = () => {
  const { slug } = useParams<{ slug: string }>();
  const navigate = useNavigate();
  const [study, setStudy] = useState<CaseStudy | null>(null);
  const [relatedStudies, setRelatedStudies] = useState<CaseStudy[]>([]);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);

  useEffect(() => {
    if (slug) {
      loadStudy(slug);
    }
  }, [slug]);

  const loadStudy = async (slug: string) => {
    setLoading(true);
    setNotFound(false);
    
    try {
      const studyData = await caseStudiesManager.getCaseStudy(slug);
      if (studyData) {
        setStudy(studyData);
        
        // Load related studies
        const related = await caseStudiesManager.getRelatedCaseStudies(studyData.id, 3);
        setRelatedStudies(related);
      } else {
        setNotFound(true);
      }
    } catch (error) {
      console.error('Error loading case study:', error);
      setNotFound(true);
    } finally {
      setLoading(false);
    }
  };

  const shareStudy = (platform: 'twitter' | 'facebook' | 'linkedin' | 'copy') => {
    if (!study) return;
    
    const url = window.location.href;
    const title = study.title;
    const text = study.results_summary;

    switch (platform) {
      case 'twitter':
        window.open(
          `https://twitter.com/intent/tweet?text=${encodeURIComponent(title)}&url=${encodeURIComponent(url)}`,
          '_blank',
          'width=600,height=400'
        );
        break;
      case 'facebook':
        window.open(
          `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(url)}`,
          '_blank',
          'width=600,height=400'
        );
        break;
      case 'linkedin':
        window.open(
          `https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(url)}`,
          '_blank',
          'width=600,height=400'
        );
        break;
      case 'copy':
        navigator.clipboard.writeText(url);
        toast({
          title: 'Link copied!',
          description: 'The case study URL has been copied to your clipboard.',
        });
        break;
    }
  };

  const getMetricIcon = (iconName: string) => {
    switch (iconName) {
      case 'TrendingUp': return <TrendingUp className="w-6 h-6" />;
      case 'TrendingDown': return <TrendingDown className="w-6 h-6" />;
      case 'DollarSign': return <DollarSign className="w-6 h-6" />;
      case 'Clock': return <Clock className="w-6 h-6" />;
      case 'Heart': return <Heart className="w-6 h-6" />;
      case 'Users': return <Users className="w-6 h-6" />;
      default: return <TrendingUp className="w-6 h-6" />;
    }
  };

  const getMetricColor = (color: string) => {
    switch (color) {
      case 'green': return 'text-green-500';
      case 'blue': return 'text-blue-500';
      case 'red': return 'text-red-500';
      case 'yellow': return 'text-yellow-500';
      default: return 'text-primary';
    }
  };

  const getCompanySizeLabel = (size: string) => {
    const sizes = {
      startup: 'Startup (1-10 employees)',
      small: 'Small (11-50 employees)',
      medium: 'Medium (51-200 employees)',
      large: 'Large (201-1000 employees)',
      enterprise: 'Enterprise (1000+ employees)',
    };
    return sizes[size as keyof typeof sizes] || size;
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-background">
        <header className="sticky top-0 z-40 backdrop-blur supports-[backdrop-filter]:bg-background/80 border-b">
          <nav className="container mx-auto flex items-center justify-between h-16">
            <Link to="/" className="font-bold text-lg">
              DealHaven <span className="text-transparent bg-clip-text bg-gradient-to-r from-[hsl(var(--brand))] to-[hsl(var(--brand-2))]">Suite</span>
            </Link>
          </nav>
        </header>
        <main className="container mx-auto py-8">
          <div className="max-w-4xl mx-auto space-y-6">
            <div className="h-8 bg-muted rounded animate-pulse" />
            <div className="h-6 bg-muted rounded w-3/4 animate-pulse" />
            <div className="aspect-video bg-muted rounded animate-pulse" />
            <div className="grid grid-cols-2 gap-4">
              {Array.from({ length: 4 }).map((_, i) => (
                <div key={i} className="h-20 bg-muted rounded animate-pulse" />
              ))}
            </div>
            <div className="space-y-2">
              {Array.from({ length: 8 }).map((_, i) => (
                <div key={i} className="h-4 bg-muted rounded animate-pulse" />
              ))}
            </div>
          </div>
        </main>
      </div>
    );
  }

  if (notFound || !study) {
    return (
      <div className="min-h-screen bg-background">
        <header className="sticky top-0 z-40 backdrop-blur supports-[backdrop-filter]:bg-background/80 border-b">
          <nav className="container mx-auto flex items-center justify-between h-16">
            <Link to="/" className="font-bold text-lg">
              DealHaven <span className="text-transparent bg-clip-text bg-gradient-to-r from-[hsl(var(--brand))] to-[hsl(var(--brand-2))]">Suite</span>
            </Link>
          </nav>
        </header>
        <main className="container mx-auto py-16">
          <div className="text-center">
            <h1 className="text-4xl font-bold mb-4">Case Study Not Found</h1>
            <p className="text-muted-foreground mb-8">
              The case study you're looking for doesn't exist or has been moved.
            </p>
            <Button onClick={() => navigate('/case-studies')}>
              <ArrowLeft className="w-4 h-4 mr-2" />
              Back to Case Studies
            </Button>
          </div>
        </main>
      </div>
    );
  }

  return (
    <>
      <SEOHead
        title={CaseStudySEO.generateSEOTitle(study)}
        description={CaseStudySEO.generateSEODescription(study)}
        canonical={`${window.location.origin}/case-studies/${study.slug}`}
        ogType="article"
        ogImage={study.featured_image}
        structuredData={CaseStudySEO.generateStructuredData(study)}
        publishedDate={study.published_at}
        modifiedDate={study.updated_at}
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
              <Link to="/demo" className="text-sm hover:text-primary">Demo</Link>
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
          {/* Back Button */}
          <div className="mb-8">
            <Button variant="ghost" onClick={() => navigate('/case-studies')}>
              <ArrowLeft className="w-4 h-4 mr-2" />
              Back to Case Studies
            </Button>
          </div>

          <article className="max-w-6xl mx-auto">
            {/* Header */}
            <header className="mb-8">
              <div className="grid lg:grid-cols-2 gap-8 items-start">
                <div>
                  {/* Tags */}
                  <div className="flex items-center gap-2 mb-4">
                    <Badge variant="outline">{study.client_industry}</Badge>
                    <Badge variant="outline">{getCompanySizeLabel(study.client_size)}</Badge>
                    {study.featured && (
                      <Badge variant="default" className="bg-yellow-500 text-yellow-900">
                        Featured
                      </Badge>
                    )}
                  </div>

                  {/* Title */}
                  <h1 className="text-3xl md:text-4xl font-bold mb-4 leading-tight">
                    {study.title}
                  </h1>

                  {/* Client Info */}
                  <div className="flex items-center gap-6 mb-6 text-muted-foreground">
                    <div className="flex items-center gap-2">
                      <Building2 className="w-4 h-4" />
                      <span className="font-medium">{study.client_name}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <MapPin className="w-4 h-4" />
                      <span>{study.location}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <Eye className="w-4 h-4" />
                      <span>{study.view_count} views</span>
                    </div>
                  </div>

                  {/* Results Summary */}
                  <div className="bg-primary/5 border border-primary/20 rounded-lg p-6 mb-6">
                    <h3 className="font-semibold text-primary mb-2">Key Results</h3>
                    <p className="text-sm leading-relaxed">{study.results_summary}</p>
                  </div>

                  {/* Share Buttons */}
                  <div className="flex items-center gap-2">
                    <span className="text-sm text-muted-foreground mr-2">Share:</span>
                    <Button variant="ghost" size="sm" onClick={() => shareStudy('twitter')}>
                      <Twitter className="w-4 h-4" />
                    </Button>
                    <Button variant="ghost" size="sm" onClick={() => shareStudy('facebook')}>
                      <Facebook className="w-4 h-4" />
                    </Button>
                    <Button variant="ghost" size="sm" onClick={() => shareStudy('linkedin')}>
                      <Linkedin className="w-4 h-4" />
                    </Button>
                    <Button variant="ghost" size="sm" onClick={() => shareStudy('copy')}>
                      <Copy className="w-4 h-4" />
                    </Button>
                  </div>
                </div>

                {/* Featured Image */}
                <div className="lg:order-last">
                  {study.featured_image ? (
                    <div className="aspect-video overflow-hidden rounded-lg">
                      <img
                        src={study.featured_image}
                        alt={study.title}
                        className="w-full h-full object-cover"
                      />
                    </div>
                  ) : (
                    <div className="aspect-video bg-gradient-to-br from-primary/20 to-primary/5 rounded-lg flex items-center justify-center">
                      <Building2 className="w-24 h-24 text-primary/40" />
                    </div>
                  )}
                </div>
              </div>
            </header>

            {/* Key Metrics */}
            {study.metrics.length > 0 && (
              <section className="mb-12">
                <h2 className="text-2xl font-bold mb-6">Key Metrics</h2>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
                  {study.metrics.map((metric) => (
                    <Card key={metric.id}>
                      <CardContent className="p-6 text-center">
                        <div className={`${getMetricColor(metric.color || 'primary')} mb-3 flex justify-center`}>
                          {getMetricIcon(metric.icon || 'TrendingUp')}
                        </div>
                        <div className="text-3xl font-bold mb-2">{metric.value}</div>
                        <div className="text-sm text-muted-foreground mb-1">{metric.label}</div>
                        <div className="text-xs text-primary font-medium">{metric.improvement}</div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              </section>
            )}

            {/* Three Column Overview */}
            <div className="grid md:grid-cols-3 gap-8 mb-12">
              <Card>
                <CardHeader>
                  <CardTitle className="text-lg text-red-600">The Challenge</CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-sm leading-relaxed">{study.challenge_summary}</p>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle className="text-lg text-blue-600">The Solution</CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-sm leading-relaxed">{study.solution_summary}</p>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle className="text-lg text-green-600">The Results</CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-sm leading-relaxed">{study.results_summary}</p>
                </CardContent>
              </Card>
            </div>

            {/* Detailed Content */}
            <section className="mb-12">
              <div 
                className="prose prose-lg max-w-none"
                dangerouslySetInnerHTML={{ __html: study.detailed_content }}
              />
            </section>

            {/* Testimonial */}
            <section className="mb-12">
              <Card className="bg-primary/5 border-primary/20">
                <CardContent className="p-8">
                  <div className="flex items-start gap-6">
                    <Quote className="w-12 h-12 text-primary/40 flex-shrink-0 mt-2" />
                    <div>
                      <blockquote className="text-lg font-medium mb-4 leading-relaxed">
                        "{study.testimonial_quote}"
                      </blockquote>
                      <div className="flex items-center gap-4">
                        <Avatar className="w-12 h-12">
                          <AvatarImage src={study.testimonial_author_avatar} alt={study.testimonial_author} />
                          <AvatarFallback>
                            {study.testimonial_author.split(' ').map(n => n[0]).join('')}
                          </AvatarFallback>
                        </Avatar>
                        <div>
                          <div className="font-semibold">{study.testimonial_author}</div>
                          <div className="text-sm text-muted-foreground">{study.testimonial_author_title}</div>
                          <div className="text-sm text-muted-foreground">{study.client_name}</div>
                        </div>
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </section>

            {/* Tags */}
            {study.tags.length > 0 && (
              <section className="mb-12">
                <h3 className="font-semibold mb-3">Tags</h3>
                <div className="flex flex-wrap gap-2">
                  {study.tags.map((tag) => (
                    <Badge key={tag} variant="secondary">
                      {tag}
                    </Badge>
                  ))}
                </div>
              </section>
            )}

            <Separator className="my-12" />

            {/* CTA Section */}
            <section className="text-center mb-12 py-8">
              <h3 className="text-2xl font-bold mb-4">Ready to Transform Your Business?</h3>
              <p className="text-muted-foreground mb-6 max-w-2xl mx-auto">
                See how DealHaven Suite can help you achieve similar results. Start your free trial today 
                or book a personalized demo with our team.
              </p>
              <div className="flex flex-col sm:flex-row gap-4 justify-center">
                <Button size="lg" asChild>
                  <Link to="/demo">Book a Demo</Link>
                </Button>
                <Button size="lg" variant="outline" asChild>
                  <Link to="/app">Start Free Trial</Link>
                </Button>
              </div>
            </section>

            {/* Related Case Studies */}
            {relatedStudies.length > 0 && (
              <section>
                <h3 className="text-2xl font-bold mb-6">Related Success Stories</h3>
                <div className="grid md:grid-cols-3 gap-6">
                  {relatedStudies.map((relatedStudy) => (
                    <Card key={relatedStudy.id} className="group hover:shadow-lg transition-shadow">
                      {relatedStudy.featured_image ? (
                        <div className="aspect-video overflow-hidden rounded-t-lg">
                          <img
                            src={relatedStudy.featured_image}
                            alt={relatedStudy.title}
                            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                          />
                        </div>
                      ) : (
                        <div className="aspect-video bg-gradient-to-br from-primary/20 to-primary/5 rounded-t-lg flex items-center justify-center">
                          <Building2 className="w-12 h-12 text-primary/40" />
                        </div>
                      )}
                      <CardHeader className="pb-3">
                        <div className="flex items-center gap-2 mb-2">
                          <Badge variant="outline" className="text-xs">
                            {relatedStudy.client_industry}
                          </Badge>
                        </div>
                        <CardTitle className="text-lg line-clamp-2">
                          <Link to={`/case-studies/${relatedStudy.slug}`} className="hover:text-primary">
                            {relatedStudy.title}
                          </Link>
                        </CardTitle>
                      </CardHeader>
                      <CardContent className="pt-0">
                        <div className="flex items-center gap-2 text-sm text-muted-foreground mb-3">
                          <Building2 className="w-3 h-3" />
                          {relatedStudy.client_name}
                        </div>
                        <p className="text-sm text-muted-foreground line-clamp-2">
                          {relatedStudy.results_summary}
                        </p>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              </section>
            )}
          </article>
        </main>
      </div>
    </>
  );
};

export default CaseStudyDetail;
