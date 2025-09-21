// Message Tagging and Categorization Component
import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Card, CardContent } from '@/components/ui/card';
import { Message } from '@/hooks/useMessages';
import { 
  Tag, 
  Plus, 
  X, 
  Search,
  Filter,
  Star,
  AlertCircle,
  MessageCircle,
  HandHeart,
  Calendar,
  DollarSign,
  Phone,
  Mail,
  FileText,
  Zap,
  Clock
} from 'lucide-react';

interface MessageTaggingProps {
  message: Message;
  onAddTag: (messageId: string, tag: string) => void;
  onRemoveTag: (messageId: string, tag: string) => void;
  onUpdateCategory: (messageId: string, category: Message['category']) => void;
  availableTags?: string[];
}

interface TagCategoryManagerProps {
  messages: Message[];
  onAddTag: (messageId: string, tag: string) => void;
  onRemoveTag: (messageId: string, tag: string) => void;
  onUpdateCategory: (messageId: string, category: Message['category']) => void;
  onBulkTag: (messageIds: string[], tag: string) => void;
  onBulkCategorize: (messageIds: string[], category: Message['category']) => void;
}

// Predefined tag categories for better organization
const tagCategories = {
  priority: ['urgent', 'important', 'low-priority', 'follow-up-needed'],
  status: ['pending', 'in-progress', 'completed', 'cancelled', 'on-hold'],
  type: ['question', 'request', 'information', 'complaint', 'compliment'],
  business: ['hot-lead', 'cold-lead', 'qualified', 'unqualified', 'high-value'],
  property: ['viewing-requested', 'offer-made', 'negotiation', 'inspection', 'closing'],
  communication: ['phone-call', 'email', 'text', 'meeting', 'document-sent']
};

const categoryIcons = {
  inquiry: MessageCircle,
  offer: DollarSign,
  'follow-up': Clock,
  general: FileText
};

const categoryColors = {
  inquiry: 'bg-blue-100 text-blue-800',
  offer: 'bg-green-100 text-green-800',
  'follow-up': 'bg-yellow-100 text-yellow-800',
  general: 'bg-gray-100 text-gray-800'
};

export function MessageTagging({ 
  message, 
  onAddTag, 
  onRemoveTag, 
  onUpdateCategory,
  availableTags = []
}: MessageTaggingProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [newTag, setNewTag] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('');

  const handleAddTag = () => {
    if (newTag.trim() && !message.tags?.includes(newTag.trim())) {
      onAddTag(message.id, newTag.trim());
      setNewTag('');
    }
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      handleAddTag();
    }
  };

  const handleQuickTag = (tag: string) => {
    if (!message.tags?.includes(tag)) {
      onAddTag(message.id, tag);
    }
  };

  const handleCategoryChange = (category: string) => {
    if (category) {
      onUpdateCategory(message.id, category as Message['category']);
      setSelectedCategory('');
    }
  };

  return (
    <Popover open={isOpen} onOpenChange={setIsOpen}>
      <PopoverTrigger asChild>
        <Button variant="ghost" size="sm" className="h-6 w-6 p-0">
          <Tag className="h-3 w-3" />
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-80" align="end">
        <div className="space-y-4">
          <div className="space-y-2">
            <h4 className="font-medium">Message Category</h4>
            <Select value={message.category || ''} onValueChange={handleCategoryChange}>
              <SelectTrigger>
                <SelectValue placeholder="Select category" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="inquiry">
                  <div className="flex items-center gap-2">
                    <MessageCircle className="h-4 w-4" />
                    Inquiry
                  </div>
                </SelectItem>
                <SelectItem value="offer">
                  <div className="flex items-center gap-2">
                    <DollarSign className="h-4 w-4" />
                    Offer
                  </div>
                </SelectItem>
                <SelectItem value="follow-up">
                  <div className="flex items-center gap-2">
                    <Clock className="h-4 w-4" />
                    Follow-up
                  </div>
                </SelectItem>
                <SelectItem value="general">
                  <div className="flex items-center gap-2">
                    <FileText className="h-4 w-4" />
                    General
                  </div>
                </SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <h4 className="font-medium">Tags</h4>
            
            {/* Current tags */}
            {message.tags && message.tags.length > 0 && (
              <div className="flex flex-wrap gap-1">
                {message.tags.map((tag, index) => (
                  <Badge 
                    key={index} 
                    variant="secondary" 
                    className="text-xs flex items-center gap-1"
                  >
                    {tag}
                    <Button
                      variant="ghost"
                      size="sm"
                      className="h-3 w-3 p-0 hover:bg-red-100"
                      onClick={() => onRemoveTag(message.id, tag)}
                    >
                      <X className="h-2 w-2" />
                    </Button>
                  </Badge>
                ))}
              </div>
            )}

            {/* Add new tag */}
            <div className="flex gap-2">
              <Input
                placeholder="Add tag..."
                value={newTag}
                onChange={(e) => setNewTag(e.target.value)}
                onKeyPress={handleKeyPress}
                className="text-sm"
              />
              <Button onClick={handleAddTag} size="sm" disabled={!newTag.trim()}>
                <Plus className="h-4 w-4" />
              </Button>
            </div>
          </div>

          {/* Quick tags by category */}
          <div className="space-y-3">
            <h4 className="font-medium">Quick Tags</h4>
            {Object.entries(tagCategories).map(([category, tags]) => (
              <div key={category} className="space-y-2">
                <h5 className="text-sm font-medium text-gray-600 capitalize">{category}</h5>
                <div className="flex flex-wrap gap-1">
                  {tags.map((tag) => (
                    <Button
                      key={tag}
                      variant="outline"
                      size="sm"
                      className="text-xs h-6"
                      onClick={() => handleQuickTag(tag)}
                      disabled={message.tags?.includes(tag)}
                    >
                      {tag}
                    </Button>
                  ))}
                </div>
              </div>
            ))}
          </div>

          {/* Suggested tags from conversation */}
          {availableTags.length > 0 && (
            <div className="space-y-2">
              <h4 className="font-medium">From this conversation</h4>
              <div className="flex flex-wrap gap-1">
                {availableTags.slice(0, 6).map((tag) => (
                  <Button
                    key={tag}
                    variant="outline"
                    size="sm"
                    className="text-xs h-6"
                    onClick={() => handleQuickTag(tag)}
                    disabled={message.tags?.includes(tag)}
                  >
                    {tag}
                  </Button>
                ))}
              </div>
            </div>
          )}
        </div>
      </PopoverContent>
    </Popover>
  );
}

export function TagCategoryManager({
  messages,
  onAddTag,
  onRemoveTag,
  onUpdateCategory,
  onBulkTag,
  onBulkCategorize
}: TagCategoryManagerProps) {
  const [selectedMessages, setSelectedMessages] = useState<Set<string>>(new Set());
  const [filterTag, setFilterTag] = useState('');
  const [filterCategory, setFilterCategory] = useState<string>('');
  const [bulkAction, setBulkAction] = useState<'tag' | 'category' | null>(null);
  const [bulkValue, setBulkValue] = useState('');

  // Get all unique tags across messages
  const allTags = Array.from(
    new Set(messages.flatMap(msg => msg.tags || []))
  ).sort();

  // Get tag statistics
  const tagStats = allTags.reduce((acc, tag) => {
    acc[tag] = messages.filter(msg => msg.tags?.includes(tag)).length;
    return acc;
  }, {} as Record<string, number>);

  // Get category statistics
  const categoryStats = {
    inquiry: messages.filter(msg => msg.category === 'inquiry').length,
    offer: messages.filter(msg => msg.category === 'offer').length,
    'follow-up': messages.filter(msg => msg.category === 'follow-up').length,
    general: messages.filter(msg => msg.category === 'general').length,
  };

  // Filter messages based on current filters
  const filteredMessages = messages.filter(msg => {
    const tagMatch = !filterTag || msg.tags?.some(tag => 
      tag.toLowerCase().includes(filterTag.toLowerCase())
    );
    const categoryMatch = !filterCategory || msg.category === filterCategory;
    return tagMatch && categoryMatch;
  });

  const handleSelectAll = () => {
    if (selectedMessages.size === filteredMessages.length) {
      setSelectedMessages(new Set());
    } else {
      setSelectedMessages(new Set(filteredMessages.map(msg => msg.id)));
    }
  };

  const handleBulkAction = () => {
    if (selectedMessages.size === 0 || !bulkValue) return;

    const messageIds = Array.from(selectedMessages);
    
    if (bulkAction === 'tag') {
      onBulkTag(messageIds, bulkValue);
    } else if (bulkAction === 'category') {
      onBulkCategorize(messageIds, bulkValue as Message['category']);
    }

    setSelectedMessages(new Set());
    setBulkAction(null);
    setBulkValue('');
  };

  return (
    <div className="space-y-6">
      {/* Statistics Overview */}
      <Card>
        <CardContent className="p-4">
          <h3 className="font-medium mb-4">Tagging Overview</h3>
          
          {/* Category Stats */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
            {Object.entries(categoryStats).map(([category, count]) => {
              const Icon = categoryIcons[category as keyof typeof categoryIcons];
              return (
                <div key={category} className="text-center">
                  <div className={`inline-flex items-center justify-center w-12 h-12 rounded-lg mb-2 ${
                    categoryColors[category as keyof typeof categoryColors]
                  }`}>
                    <Icon className="h-6 w-6" />
                  </div>
                  <div className="text-2xl font-bold">{count}</div>
                  <div className="text-sm text-gray-600 capitalize">{category}</div>
                </div>
              );
            })}
          </div>

          {/* Top Tags */}
          <div className="space-y-2">
            <h4 className="font-medium">Most Used Tags</h4>
            <div className="flex flex-wrap gap-2">
              {allTags.slice(0, 10).map(tag => (
                <Badge key={tag} variant="outline" className="text-sm">
                  {tag} ({tagStats[tag]})
                </Badge>
              ))}
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Filters and Bulk Actions */}
      <Card>
        <CardContent className="p-4 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-medium">Message Management</h3>
            <div className="text-sm text-gray-600">
              {selectedMessages.size} of {filteredMessages.length} selected
            </div>
          </div>

          {/* Filters */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="space-y-2">
              <label className="text-sm font-medium">Filter by Tag</label>
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
                <Input
                  placeholder="Search tags..."
                  value={filterTag}
                  onChange={(e) => setFilterTag(e.target.value)}
                  className="pl-10"
                />
              </div>
            </div>

            <div className="space-y-2">
              <label className="text-sm font-medium">Filter by Category</label>
              <Select value={filterCategory} onValueChange={setFilterCategory}>
                <SelectTrigger>
                  <SelectValue placeholder="All categories" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="">All categories</SelectItem>
                  <SelectItem value="inquiry">Inquiry</SelectItem>
                  <SelectItem value="offer">Offer</SelectItem>
                  <SelectItem value="follow-up">Follow-up</SelectItem>
                  <SelectItem value="general">General</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <label className="text-sm font-medium">Actions</label>
              <Button 
                variant="outline" 
                onClick={handleSelectAll}
                className="w-full"
              >
                {selectedMessages.size === filteredMessages.length ? 'Deselect All' : 'Select All'}
              </Button>
            </div>
          </div>

          {/* Bulk Actions */}
          {selectedMessages.size > 0 && (
            <motion.div
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              className="border-t pt-4 space-y-4"
            >
              <h4 className="font-medium">Bulk Actions ({selectedMessages.size} messages)</h4>
              
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <Select value={bulkAction || ''} onValueChange={(value) => setBulkAction(value as any)}>
                  <SelectTrigger>
                    <SelectValue placeholder="Choose action" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="tag">Add Tag</SelectItem>
                    <SelectItem value="category">Set Category</SelectItem>
                  </SelectContent>
                </Select>

                {bulkAction === 'tag' && (
                  <Input
                    placeholder="Enter tag name"
                    value={bulkValue}
                    onChange={(e) => setBulkValue(e.target.value)}
                  />
                )}

                {bulkAction === 'category' && (
                  <Select value={bulkValue} onValueChange={setBulkValue}>
                    <SelectTrigger>
                      <SelectValue placeholder="Select category" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="inquiry">Inquiry</SelectItem>
                      <SelectItem value="offer">Offer</SelectItem>
                      <SelectItem value="follow-up">Follow-up</SelectItem>
                      <SelectItem value="general">General</SelectItem>
                    </SelectContent>
                  </Select>
                )}

                <Button 
                  onClick={handleBulkAction}
                  disabled={!bulkAction || !bulkValue}
                  className="w-full"
                >
                  Apply to {selectedMessages.size} messages
                </Button>
              </div>
            </motion.div>
          )}
        </CardContent>
      </Card>

      {/* Message List with Selection */}
      <Card>
        <CardContent className="p-4">
          <h3 className="font-medium mb-4">Messages ({filteredMessages.length})</h3>
          
          <div className="space-y-2 max-h-96 overflow-y-auto">
            {filteredMessages.map((message) => (
              <motion.div
                key={message.id}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className={`p-3 border rounded-lg cursor-pointer transition-colors ${
                  selectedMessages.has(message.id) 
                    ? 'bg-blue-50 border-blue-200' 
                    : 'hover:bg-gray-50'
                }`}
                onClick={() => {
                  const newSelected = new Set(selectedMessages);
                  if (newSelected.has(message.id)) {
                    newSelected.delete(message.id);
                  } else {
                    newSelected.add(message.id);
                  }
                  setSelectedMessages(newSelected);
                }}
              >
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-2">
                      <span className="font-medium text-sm">{message.sender_name}</span>
                      {message.category && (
                        <Badge variant="outline" className={`text-xs ${categoryColors[message.category]}`}>
                          {message.category}
                        </Badge>
                      )}
                    </div>
                    <p className="text-sm text-gray-600 line-clamp-2">{message.content}</p>
                    {message.tags && message.tags.length > 0 && (
                      <div className="flex flex-wrap gap-1 mt-2">
                        {message.tags.map((tag, index) => (
                          <Badge key={index} variant="secondary" className="text-xs">
                            {tag}
                          </Badge>
                        ))}
                      </div>
                    )}
                  </div>
                  <div className="ml-4">
                    <MessageTagging
                      message={message}
                      onAddTag={onAddTag}
                      onRemoveTag={onRemoveTag}
                      onUpdateCategory={onUpdateCategory}
                      availableTags={allTags}
                    />
                  </div>
                </div>
              </motion.div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
