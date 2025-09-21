// Case studies listing page with filtering and search

import React, { useState, useEffect } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Separator } from '@/components/ui/separator';
import { CaseStudy, CaseStudyStats, caseStudiesManager } from '@/lib/case-studies/case-studies-system';
import { SEOHead, SEOConfigs } from '@/components/seo/SEOHead';
import { 
  Search, 
  Building2, 
  Users, 
  MapPin, 
  TrendingUp, 
  Eye, 
  Quote,
  Star,
  Award
} from 'lucide-react';

const CaseStudies: React.FC = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const [studies, setStudies] = useState<CaseStudy[]>([]);
  const [stats, setStats] = useState<CaseStudyStats | null>(null);
  const [industries, setIndustries] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState(searchParams.get('q') || '');
  const [selectedIndustry, setSelectedIndustry] = useState(searchParams.get('industry') || 'all');
  const [selectedSize, setSelectedSize] = useState(searchParams.get('size') || 'all');
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(parseInt(searchParams.get('page') || '1'));

  const studiesPerPage = 9;
  const companySizes = [
    { value: 'startup', label: 'Startup (1-10 employees)' },
    { value: 'small', label: 'Small (11-50 employees)' },
    { value: 'medium', label: 'Medium (51-200 employees)' },
    { value: 'large', label: 'Large (201-1000 employees)' },
    { value: 'enterprise', label: 'Enterprise (1000+ employees)' },
  ];

  useEffect(() => {
    loadData();
  }, [searchQuery, selectedIndustry, selectedSize, page]);

  const loadData = async () => {
    setLoading(true);
    
    try {
      // Load case studies
      let studiesData;
      if (searchQuery) {
        const searchResults = await caseStudiesManager.searchCaseStudies(searchQuery, studiesPerPage);
        studiesData = { studies: searchResults, total: searchResults.length };
      } else {
        studiesData = await caseStudiesManager.getCaseStudies({
          limit: studiesPerPage,
          offset: (page - 1) * studiesPerPage,
          industry: selectedIndustry === 'all' ? undefined : selectedIndustry,
          size: selectedSize === 'all' ? undefined : selectedSize,
        });
      }
      
      setStudies(studiesData.studies);
      setTotal(studiesData.total);

      // Load sidebar data
      const [statsData, industriesData] = await Promise.all([
        caseStudiesManager.getStats(),
        caseStudiesManager.getIndustries(),
      ]);
      
      setStats(statsData);
      setIndustries(industriesData);
    } catch (error) {
      console.error('Error loading case studies:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    updateSearchParams({ q: searchQuery, page: '1' });
  };

  const updateSearchParams = (params: Record<string, string>) => {
    const newParams = new URLSearchParams(searchParams);
    Object.entries(params).forEach(([key, value]) => {
      if (value) {
        newParams.set(key, value);
      } else {
        newParams.delete(key);
      }
    });
    setSearchParams(newParams);
  };

  const clearFilters = () => {
    setSearchQuery('');
    setSelectedIndustry('');
    setSelectedSize('');
    setPage(1);
    setSearchParams({});
  };

  const getCompanySizeLabel = (size: string) => {
    return companySizes.find(s => s.value === size)?.label || size;
  };

  const totalPages = Math.ceil(total / studiesPerPage);

  return (
    <>
      <SEOHead
        {...SEOConfigs.caseStudies}
        canonical={`${window.location.origin}/case-studies`}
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
              <Link to="/case-studies" className="text-sm hover:text-primary font-medium">Case Studies</Link>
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
          {/* Header Section */}
          <div className="text-center mb-12">
            <h1 className="text-4xl font-bold mb-4">Customer Success Stories</h1>
            <p className="text-xl text-muted-foreground max-w-3xl mx-auto">
              Discover how real estate professionals are transforming their businesses with DealHaven Suite. 
              Read detailed case studies showcasing measurable results and success stories.
            </p>
          </div>

          {/* Stats Section */}
          {stats && (
            <div className="grid grid-cols-2 md:grid-cols-4 gap-6 mb-12">
              <Card>
                <CardContent className="p-6 text-center">
                  <div className="text-3xl font-bold text-primary mb-2">{stats.total_studies}+</div>
                  <div className="text-sm text-muted-foreground">Success Stories</div>
                </CardContent>
              </Card>
              <Card>
                <CardContent className="p-6 text-center">
                  <div className="text-3xl font-bold text-primary mb-2">{stats.industries_covered.length}+</div>
                  <div className="text-sm text-muted-foreground">Industries</div>
                </CardContent>
              </Card>
              <Card>
                <CardContent className="p-6 text-center">
                  <div className="text-3xl font-bold text-primary mb-2">{stats.average_improvement.deals_closed}%</div>
                  <div className="text-sm text-muted-foreground">Avg. Deal Increase</div>
                </CardContent>
              </Card>
              <Card>
                <CardContent className="p-6 text-center">
                  <div className="text-3xl font-bold text-primary mb-2">{stats.average_improvement.response_time}%</div>
                  <div className="text-sm text-muted-foreground">Faster Response</div>
                </CardContent>
              </Card>
            </div>
          )}

          <div className="grid lg:grid-cols-4 gap-8">
            {/* Sidebar */}
            <aside className="lg:col-span-1">
              <div className="sticky top-24 space-y-6">
                {/* Search */}
                <Card>
                  <CardHeader>
                    <CardTitle className="text-lg">Search Case Studies</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <form onSubmit={handleSearch} className="flex gap-2">
                      <Input
                        placeholder="Search stories..."
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        className="flex-1"
                      />
                      <Button type="submit" size="icon">
                        <Search className="w-4 h-4" />
                      </Button>
                    </form>
                  </CardContent>
                </Card>

                {/* Filters */}
                <Card>
                  <CardHeader>
                    <CardTitle className="text-lg">Filter by Industry</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <Select value={selectedIndustry} onValueChange={(value) => {
                      setSelectedIndustry(value);
                      updateSearchParams({ industry: value === 'all' ? '' : value, page: '1' });
                    }}>
                      <SelectTrigger>
                        <SelectValue placeholder="All Industries" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="all">All Industries</SelectItem>
                        {industries.map((industry) => (
                          <SelectItem key={industry} value={industry}>
                            {industry}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader>
                    <CardTitle className="text-lg">Filter by Company Size</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <Select value={selectedSize} onValueChange={(value) => {
                      setSelectedSize(value);
                      updateSearchParams({ size: value === 'all' ? '' : value, page: '1' });
                    }}>
                      <SelectTrigger>
                        <SelectValue placeholder="All Sizes" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="all">All Sizes</SelectItem>
                        {companySizes.map((size) => (
                          <SelectItem key={size.value} value={size.value}>
                            {size.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </CardContent>
                </Card>

                {/* Clear Filters */}
                {(searchQuery || selectedIndustry || selectedSize) && (
                  <Button variant="outline" onClick={clearFilters} className="w-full">
                    Clear All Filters
                  </Button>
                )}

                {/* Featured Stories */}
                {stats?.featured_studies && stats.featured_studies.length > 0 && (
                  <Card>
                    <CardHeader>
                      <CardTitle className="text-lg flex items-center gap-2">
                        <Star className="w-4 h-4 text-yellow-500" />
                        Featured Stories
                      </CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="space-y-3">
                        {stats.featured_studies.slice(0, 3).map((study) => (
                          <div key={study.id} className="border rounded-lg p-3">
                            <Link 
                              to={`/case-studies/${study.slug}`}
                              className="text-sm font-medium hover:text-primary line-clamp-2"
                            >
                              {study.title}
                            </Link>
                            <div className="text-xs text-muted-foreground mt-1">
                              {study.client_name}
                            </div>
                          </div>
                        ))}
                      </div>
                    </CardContent>
                  </Card>
                )}
              </div>
            </aside>

            {/* Main Content */}
            <div className="lg:col-span-3">
              {/* Active Filters */}
              {(searchQuery || selectedIndustry || selectedSize) && (
                <div className="mb-6 flex items-center gap-2 flex-wrap">
                  <span className="text-sm text-muted-foreground">Active filters:</span>
                  {searchQuery && (
                    <Badge variant="secondary">
                      Search: "{searchQuery}"
                    </Badge>
                  )}
                  {selectedIndustry && (
                    <Badge variant="secondary">
                      Industry: {selectedIndustry}
                    </Badge>
                  )}
                  {selectedSize && (
                    <Badge variant="secondary">
                      Size: {getCompanySizeLabel(selectedSize)}
                    </Badge>
                  )}
                </div>
              )}

              {/* Results Count */}
              <div className="mb-6">
                <p className="text-sm text-muted-foreground">
                  {loading ? 'Loading...' : `${total} case stud${total !== 1 ? 'ies' : 'y'} found`}
                </p>
              </div>

              {/* Case Studies Grid */}
              {loading ? (
                <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-6">
                  {Array.from({ length: 6 }).map((_, i) => (
                    <Card key={i} className="animate-pulse">
                      <div className="aspect-video bg-muted rounded-t-lg" />
                      <CardHeader>
                        <div className="h-4 bg-muted rounded w-3/4 mb-2" />
                        <div className="h-3 bg-muted rounded w-full mb-1" />
                        <div className="h-3 bg-muted rounded w-2/3" />
                      </CardHeader>
                    </Card>
                  ))}
                </div>
              ) : studies.length === 0 ? (
                <div className="text-center py-12">
                  <h3 className="text-lg font-semibold mb-2">No case studies found</h3>
                  <p className="text-muted-foreground mb-4">
                    Try adjusting your search terms or filters.
                  </p>
                  <Button onClick={clearFilters}>Clear Filters</Button>
                </div>
              ) : (
                <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-6">
                  {studies.map((study) => (
                    <Card key={study.id} className="group hover:shadow-lg transition-shadow overflow-hidden">
                      {/* Featured Badge */}
                      {study.featured && (
                        <div className="absolute top-4 right-4 z-10">
                          <Badge variant="default" className="bg-yellow-500 text-yellow-900">
                            <Award className="w-3 h-3 mr-1" />
                            Featured
                          </Badge>
                        </div>
                      )}

                      {/* Image */}
                      {study.featured_image ? (
                        <div className="aspect-video overflow-hidden">
                          <img
                            src={study.featured_image}
                            alt={study.title}
                            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                          />
                        </div>
                      ) : (
                        <div className="aspect-video bg-gradient-to-br from-primary/20 to-primary/5 flex items-center justify-center">
                          <Building2 className="w-16 h-16 text-primary/40" />
                        </div>
                      )}

                      <CardHeader className="pb-3">
                        {/* Client Info */}
                        <div className="flex items-center gap-2 mb-3">
                          <Badge variant="outline" className="text-xs">
                            {study.client_industry}
                          </Badge>
                          <Badge variant="outline" className="text-xs">
                            {getCompanySizeLabel(study.client_size)}
                          </Badge>
                        </div>

                        <CardTitle className="line-clamp-2 group-hover:text-primary transition-colors">
                          <Link to={`/case-studies/${study.slug}`}>
                            {study.title}
                          </Link>
                        </CardTitle>
                      </CardHeader>

                      <CardContent className="pt-0">
                        {/* Client Name & Location */}
                        <div className="flex items-center gap-4 mb-3 text-sm text-muted-foreground">
                          <div className="flex items-center gap-1">
                            <Building2 className="w-3 h-3" />
                            {study.client_name}
                          </div>
                          <div className="flex items-center gap-1">
                            <MapPin className="w-3 h-3" />
                            {study.location}
                          </div>
                        </div>

                        {/* Results Summary */}
                        <p className="text-sm text-muted-foreground line-clamp-2 mb-4">
                          {study.results_summary}
                        </p>

                        {/* Key Metrics */}
                        {study.metrics.length > 0 && (
                          <div className="grid grid-cols-2 gap-2 mb-4">
                            {study.metrics.slice(0, 2).map((metric) => (
                              <div key={metric.id} className="text-center p-2 bg-muted/50 rounded">
                                <div className="font-bold text-primary text-lg">{metric.value}</div>
                                <div className="text-xs text-muted-foreground">{metric.label}</div>
                              </div>
                            ))}
                          </div>
                        )}

                        <Separator className="my-3" />

                        {/* Footer */}
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-2 text-xs text-muted-foreground">
                            <Eye className="w-3 h-3" />
                            {study.view_count} views
                          </div>
                          <Link to={`/case-studies/${study.slug}`}>
                            <Button variant="ghost" size="sm">
                              Read Story
                            </Button>
                          </Link>
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              )}

              {/* Pagination */}
              {totalPages > 1 && (
                <div className="flex justify-center gap-2 mt-8">
                  <Button
                    variant="outline"
                    disabled={page === 1}
                    onClick={() => updateSearchParams({ page: String(page - 1) })}
                  >
                    Previous
                  </Button>
                  
                  {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
                    const pageNum = Math.max(1, Math.min(totalPages - 4, page - 2)) + i;
                    return (
                      <Button
                        key={pageNum}
                        variant={pageNum === page ? 'default' : 'outline'}
                        onClick={() => updateSearchParams({ page: String(pageNum) })}
                      >
                        {pageNum}
                      </Button>
                    );
                  })}
                  
                  <Button
                    variant="outline"
                    disabled={page === totalPages}
                    onClick={() => updateSearchParams({ page: String(page + 1) })}
                  >
                    Next
                  </Button>
                </div>
              )}
            </div>
          </div>
        </main>
      </div>
    </>
  );
};

export default CaseStudies;
