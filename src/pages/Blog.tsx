// Blog listing page with SEO optimization

import React, { useState, useEffect } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Separator } from '@/components/ui/separator';
import { BlogPost, BlogCategory, BlogTag, blogManager } from '@/lib/blog/blog-system';
import { SEOHead } from '@/components/seo/SEOHead';
import { Calendar, Clock, Search, User, TrendingUp } from 'lucide-react';

const Blog: React.FC = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const [posts, setPosts] = useState<BlogPost[]>([]);
  const [categories, setCategories] = useState<BlogCategory[]>([]);
  const [tags, setTags] = useState<BlogTag[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState(searchParams.get('q') || '');
  const [selectedCategory, setSelectedCategory] = useState(searchParams.get('category') || '');
  const [selectedTag, setSelectedTag] = useState(searchParams.get('tag') || '');
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(parseInt(searchParams.get('page') || '1'));

  const postsPerPage = 12;

  useEffect(() => {
    loadBlogData();
  }, [searchQuery, selectedCategory, selectedTag, page]);

  const loadBlogData = async () => {
    setLoading(true);
    
    try {
      // Load posts
      let postsData;
      if (searchQuery) {
        const searchResults = await blogManager.searchPosts(searchQuery, postsPerPage);
        postsData = { posts: searchResults, total: searchResults.length };
      } else {
        postsData = await blogManager.getPosts({
          limit: postsPerPage,
          offset: (page - 1) * postsPerPage,
          category: selectedCategory || undefined,
          tag: selectedTag || undefined,
        });
      }
      
      setPosts(postsData.posts);
      setTotal(postsData.total);

      // Load sidebar data
      const [categoriesData, tagsData] = await Promise.all([
        blogManager.getCategories(),
        blogManager.getTags(),
      ]);
      
      setCategories(categoriesData);
      setTags(tagsData.slice(0, 20)); // Show top 20 tags
    } catch (error) {
      console.error('Error loading blog data:', error);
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
    setSelectedCategory('');
    setSelectedTag('');
    setPage(1);
    setSearchParams({});
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    });
  };

  const totalPages = Math.ceil(total / postsPerPage);

  const seoTitle = searchQuery 
    ? `Search results for "${searchQuery}" | DealHaven Suite Blog`
    : selectedCategory 
    ? `${selectedCategory} Articles | DealHaven Suite Blog`
    : 'Real Estate CRM Blog | DealHaven Suite';

  const seoDescription = searchQuery
    ? `Find articles about "${searchQuery}" in our real estate CRM blog.`
    : selectedCategory
    ? `Read the latest ${selectedCategory.toLowerCase()} articles for real estate professionals.`
    : 'Expert insights, tips, and strategies for real estate professionals. Learn how to grow your business with the latest CRM trends and best practices.';

  return (
    <>
      <SEOHead
        title={seoTitle}
        description={seoDescription}
        canonical={`${window.location.origin}/blog`}
        ogType="website"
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
          {/* Blog Header */}
          <div className="text-center mb-12">
            <h1 className="text-4xl font-bold mb-4">Real Estate CRM Blog</h1>
            <p className="text-xl text-muted-foreground max-w-2xl mx-auto">
              Expert insights, industry trends, and practical tips to help you grow your real estate business.
            </p>
          </div>

          <div className="grid lg:grid-cols-4 gap-8">
            {/* Sidebar */}
            <aside className="lg:col-span-1">
              <div className="sticky top-24 space-y-6">
                {/* Search */}
                <Card>
                  <CardHeader>
                    <CardTitle className="text-lg">Search Articles</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <form onSubmit={handleSearch} className="flex gap-2">
                      <Input
                        placeholder="Search blog..."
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

                {/* Categories */}
                <Card>
                  <CardHeader>
                    <CardTitle className="text-lg">Categories</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-2">
                      <button
                        onClick={() => {
                          setSelectedCategory('');
                          updateSearchParams({ category: '', page: '1' });
                        }}
                        className={`block w-full text-left px-2 py-1 rounded text-sm hover:bg-muted ${
                          !selectedCategory ? 'bg-muted font-medium' : ''
                        }`}
                      >
                        All Categories
                      </button>
                      {categories.map((category) => (
                        <button
                          key={category.id}
                          onClick={() => {
                            setSelectedCategory(category.slug);
                            updateSearchParams({ category: category.slug, page: '1' });
                          }}
                          className={`block w-full text-left px-2 py-1 rounded text-sm hover:bg-muted ${
                            selectedCategory === category.slug ? 'bg-muted font-medium' : ''
                          }`}
                        >
                          {category.name} ({category.post_count})
                        </button>
                      ))}
                    </div>
                  </CardContent>
                </Card>

                {/* Popular Tags */}
                <Card>
                  <CardHeader>
                    <CardTitle className="text-lg flex items-center gap-2">
                      <TrendingUp className="w-4 h-4" />
                      Popular Tags
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="flex flex-wrap gap-2">
                      {tags.slice(0, 15).map((tag) => (
                        <Badge
                          key={tag.id}
                          variant={selectedTag === tag.slug ? 'default' : 'outline'}
                          className="cursor-pointer"
                          onClick={() => {
                            const newTag = selectedTag === tag.slug ? '' : tag.slug;
                            setSelectedTag(newTag);
                            updateSearchParams({ tag: newTag, page: '1' });
                          }}
                        >
                          {tag.name}
                        </Badge>
                      ))}
                    </div>
                  </CardContent>
                </Card>

                {/* Clear Filters */}
                {(searchQuery || selectedCategory || selectedTag) && (
                  <Button variant="outline" onClick={clearFilters} className="w-full">
                    Clear All Filters
                  </Button>
                )}
              </div>
            </aside>

            {/* Main Content */}
            <div className="lg:col-span-3">
              {/* Active Filters */}
              {(searchQuery || selectedCategory || selectedTag) && (
                <div className="mb-6 flex items-center gap-2 flex-wrap">
                  <span className="text-sm text-muted-foreground">Active filters:</span>
                  {searchQuery && (
                    <Badge variant="secondary">
                      Search: "{searchQuery}"
                    </Badge>
                  )}
                  {selectedCategory && (
                    <Badge variant="secondary">
                      Category: {categories.find(c => c.slug === selectedCategory)?.name}
                    </Badge>
                  )}
                  {selectedTag && (
                    <Badge variant="secondary">
                      Tag: {tags.find(t => t.slug === selectedTag)?.name}
                    </Badge>
                  )}
                </div>
              )}

              {/* Results Count */}
              <div className="mb-6">
                <p className="text-sm text-muted-foreground">
                  {loading ? 'Loading...' : `${total} article${total !== 1 ? 's' : ''} found`}
                </p>
              </div>

              {/* Posts Grid */}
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
              ) : posts.length === 0 ? (
                <div className="text-center py-12">
                  <h3 className="text-lg font-semibold mb-2">No articles found</h3>
                  <p className="text-muted-foreground mb-4">
                    Try adjusting your search terms or filters.
                  </p>
                  <Button onClick={clearFilters}>Clear Filters</Button>
                </div>
              ) : (
                <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-6">
                  {posts.map((post) => (
                    <Card key={post.id} className="group hover:shadow-lg transition-shadow">
                      {post.featured_image && (
                        <div className="aspect-video overflow-hidden rounded-t-lg">
                          <img
                            src={post.featured_image}
                            alt={post.title}
                            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                          />
                        </div>
                      )}
                      <CardHeader className="pb-3">
                        <div className="flex items-center gap-2 mb-2">
                          {post.categories.slice(0, 2).map((category) => (
                            <Badge key={category} variant="outline" className="text-xs">
                              {category}
                            </Badge>
                          ))}
                        </div>
                        <CardTitle className="line-clamp-2">
                          <Link to={`/blog/${post.slug}`} className="hover:text-primary">
                            {post.title}
                          </Link>
                        </CardTitle>
                      </CardHeader>
                      <CardContent className="pt-0">
                        <p className="text-sm text-muted-foreground line-clamp-3 mb-4">
                          {post.excerpt}
                        </p>
                        
                        <div className="flex items-center justify-between text-xs text-muted-foreground">
                          <div className="flex items-center gap-4">
                            <div className="flex items-center gap-1">
                              <User className="w-3 h-3" />
                              {post.author.name}
                            </div>
                            <div className="flex items-center gap-1">
                              <Clock className="w-3 h-3" />
                              {post.reading_time} min read
                            </div>
                          </div>
                          <div className="flex items-center gap-1">
                            <Calendar className="w-3 h-3" />
                            {formatDate(post.published_at!)}
                          </div>
                        </div>

                        <Separator className="my-3" />
                        
                        <div className="flex items-center justify-between">
                          <div className="flex flex-wrap gap-1">
                            {post.tags.slice(0, 3).map((tag) => (
                              <Badge key={tag} variant="secondary" className="text-xs">
                                {tag}
                              </Badge>
                            ))}
                          </div>
                          <Link to={`/blog/${post.slug}`}>
                            <Button variant="ghost" size="sm">
                              Read More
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

export default Blog;
