// Enhanced Conversation List Component
import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Conversation } from '@/hooks/useMessages';
import { 
  Search, 
  Users,
  MessageCircle,
  Clock,
  Filter,
  SortAsc,
  Pin,
  Archive,
  Home,
  Building,
  HandHeart,
  Calendar,
  Circle,
  CheckCircle2,
  AlertCircle,
  Star,
  Building2,
  UserCheck,
  Tag
} from 'lucide-react';
import { format, isToday, isYesterday } from 'date-fns';

interface ConversationListProps {
  conversations: Conversation[];
  currentConversation: string | null;
  onConversationSelect: (conversationId: string) => void;
  onSearch: (query: string) => Conversation[];
  filters: {
    search: string;
    category?: "inquiry" | "offer" | "follow-up" | "general";
    priority?: "low" | "medium" | "high";
    unreadOnly: boolean;
    crmType?: "client" | "property" | "deal" | "appointment";
  };
  sortBy: "newest" | "oldest" | "unread" | "priority";
  onUpdateFilters: (filters: Partial<ConversationListProps['filters']>) => void;
  onSetSortBy: (sortBy: ConversationListProps['sortBy']) => void;
  onPinConversation: (conversationId: string, pinned: boolean) => void;
  onArchiveConversation: (conversationId: string, archived: boolean) => void;
  onlineUsers: Set<string>;
  typingUsers: Record<string, string[]>;
}

export function ConversationList({ 
  conversations, 
  currentConversation, 
  onConversationSelect, 
  onSearch,
  filters,
  sortBy,
  onUpdateFilters,
  onSetSortBy,
  onPinConversation,
  onArchiveConversation,
  onlineUsers,
  typingUsers
}: ConversationListProps) {
  const [filteredConversations, setFilteredConversations] = useState(conversations);

  const handleSearch = (query: string) => {
    onUpdateFilters({ search: query });
  };

  // Update filtered conversations when conversations prop changes
  React.useEffect(() => {
    setFilteredConversations(conversations);
  }, [conversations]);

  const formatTimestamp = (timestamp: string) => {
    const date = new Date(timestamp);
    
    if (isToday(date)) {
      return format(date, 'h:mm a');
    }
    
    if (isYesterday(date)) {
      return 'Yesterday';
    }
    
    const daysAgo = Math.floor((Date.now() - date.getTime()) / (1000 * 60 * 60 * 24));
    if (daysAgo < 7) {
      return format(date, 'EEE'); // Mon, Tue, etc.
    }
    
    return format(date, 'MMM d');
  };

  const getParticipantDisplay = (conversation: Conversation) => {
    if (conversation.is_group) {
      return conversation.title || 'Group Chat';
    }
    
    // For one-on-one conversations, show the other participant
    const otherParticipant = conversation.participant_names.find(name => name !== 'You');
    return otherParticipant || 'Unknown';
  };

  const getParticipantInitials = (conversation: Conversation) => {
    if (conversation.is_group) {
      return 'GC';
    }
    
    const otherParticipant = conversation.participant_names.find(name => name !== 'You');
    if (!otherParticipant) return 'U';
    
    return otherParticipant
      .split(' ')
      .map(name => name.charAt(0))
      .join('')
      .substring(0, 2)
      .toUpperCase();
  };

  const truncateMessage = (content: string, maxLength: number = 60) => {
    if (content.length <= maxLength) return content;
    return content.substring(0, maxLength) + '...';
  };

  const getCRMIcon = (type: string) => {
    switch (type) {
      case 'client': return UserCheck;
      case 'property': return Home;
      case 'deal': return HandHeart;
      case 'appointment': return Calendar;
      default: return Building2;
    }
  };

  const getPriorityIcon = (priority: string) => {
    switch (priority) {
      case 'high': return AlertCircle;
      case 'medium': return Circle;
      case 'low': return CheckCircle2;
      default: return Circle;
    }
  };

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case 'high': return 'text-red-500';
      case 'medium': return 'text-yellow-500';
      case 'low': return 'text-green-500';
      default: return 'text-gray-500';
    }
  };

  const isUserOnline = (participantIds: string[]) => {
    return participantIds.some(id => onlineUsers.has(id));
  };

  const isTypingInConversation = (conversationId: string) => {
    return typingUsers[conversationId] && typingUsers[conversationId].length > 0;
  };

  return (
    <div className="flex flex-col h-full">
      {/* Enhanced Search & Filter Header */}
      <div className="p-4 border-b bg-white space-y-3">
        {/* Search Bar */}
        <div className="relative">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground h-4 w-4" />
          <Input
            placeholder="Search conversations, CRM records, or messages..."
            value={filters.search}
            onChange={(e) => handleSearch(e.target.value)}
            className="pl-10 pr-20"
          />
          
          {/* Quick Actions */}
          <div className="absolute right-2 top-1/2 transform -translate-y-1/2 flex items-center gap-1">
            <Popover>
              <PopoverTrigger asChild>
                <Button variant="ghost" size="sm" className="h-8 w-8 p-0">
                  <Filter className="h-4 w-4" />
                </Button>
              </PopoverTrigger>
              <PopoverContent className="w-80" align="end">
                <div className="space-y-4">
                  <h4 className="font-medium">Filter Conversations</h4>
                  
                  {/* Priority Filter */}
                  <div className="space-y-2">
                    <label className="text-sm font-medium">Priority</label>
                    <Select 
                      value={filters.priority || ""} 
                      onValueChange={(value) => onUpdateFilters({ priority: value as any || undefined })}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="All priorities" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="">All priorities</SelectItem>
                        <SelectItem value="high">High Priority</SelectItem>
                        <SelectItem value="medium">Medium Priority</SelectItem>
                        <SelectItem value="low">Low Priority</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  {/* CRM Type Filter */}
                  <div className="space-y-2">
                    <label className="text-sm font-medium">CRM Context</label>
                    <Select 
                      value={filters.crmType || ""} 
                      onValueChange={(value) => onUpdateFilters({ crmType: value as any || undefined })}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="All types" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="">All types</SelectItem>
                        <SelectItem value="client">Clients</SelectItem>
                        <SelectItem value="property">Properties</SelectItem>
                        <SelectItem value="deal">Deals</SelectItem>
                        <SelectItem value="appointment">Appointments</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  {/* Category Filter */}
                  <div className="space-y-2">
                    <label className="text-sm font-medium">Message Category</label>
                    <Select 
                      value={filters.category || ""} 
                      onValueChange={(value) => onUpdateFilters({ category: value as any || undefined })}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="All categories" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="">All categories</SelectItem>
                        <SelectItem value="inquiry">Inquiries</SelectItem>
                        <SelectItem value="offer">Offers</SelectItem>
                        <SelectItem value="follow-up">Follow-ups</SelectItem>
                        <SelectItem value="general">General</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  {/* Unread Only Toggle */}
                  <div className="flex items-center space-x-2">
                    <input
                      type="checkbox"
                      id="unread-only"
                      checked={filters.unreadOnly}
                      onChange={(e) => onUpdateFilters({ unreadOnly: e.target.checked })}
                      className="rounded"
                    />
                    <label htmlFor="unread-only" className="text-sm font-medium">
                      Show unread only
                    </label>
                  </div>
                </div>
              </PopoverContent>
            </Popover>

            <Popover>
              <PopoverTrigger asChild>
                <Button variant="ghost" size="sm" className="h-8 w-8 p-0">
                  <SortAsc className="h-4 w-4" />
                </Button>
              </PopoverTrigger>
              <PopoverContent className="w-48" align="end">
                <div className="space-y-2">
                  <h4 className="font-medium">Sort By</h4>
                  <div className="space-y-1">
                    {[
                      { value: "newest", label: "Newest First" },
                      { value: "oldest", label: "Oldest First" },
                      { value: "unread", label: "Unread First" },
                      { value: "priority", label: "Priority" }
                    ].map(option => (
                      <Button
                        key={option.value}
                        variant={sortBy === option.value ? "default" : "ghost"}
                        size="sm"
                        className="w-full justify-start"
                        onClick={() => onSetSortBy(option.value as any)}
                      >
                        {option.label}
                      </Button>
                    ))}
                  </div>
                </div>
              </PopoverContent>
            </Popover>
          </div>
        </div>
        
        {/* Filter Summary */}
        {(filters.search || filters.priority || filters.crmType || filters.category || filters.unreadOnly) && (
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <span>{filteredConversations.length} conversation{filteredConversations.length !== 1 ? 's' : ''}</span>
            {filters.unreadOnly && <Badge variant="secondary">Unread</Badge>}
            {filters.priority && <Badge variant="secondary">{filters.priority} priority</Badge>}
            {filters.crmType && <Badge variant="secondary">{filters.crmType}</Badge>}
            {filters.category && <Badge variant="secondary">{filters.category}</Badge>}
          </div>
        )}
      </div>

      {/* Conversations List */}
      <div className="flex-1 overflow-y-auto">
        <AnimatePresence>
          {filteredConversations.map((conversation, index) => (
            <motion.div
              key={conversation.id}
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              transition={{ duration: 0.2, delay: index * 0.05 }}
              whileHover={{ backgroundColor: 'rgba(0, 0, 0, 0.02)' }}
              className={`p-4 border-b cursor-pointer transition-all duration-200 relative ${
                currentConversation === conversation.id 
                  ? 'bg-blue-50 border-l-4 border-l-blue-500' 
                  : 'hover:bg-gray-50'
              } ${conversation.pinned ? 'bg-yellow-50/50' : ''}`}
              onClick={() => onConversationSelect(conversation.id)}
            >
              {/* Priority & Pin Indicators */}
              <div className="absolute top-2 right-2 flex items-center gap-1">
                {conversation.pinned && (
                  <Pin className="h-3 w-3 text-yellow-600" fill="currentColor" />
                )}
                {React.createElement(getPriorityIcon(conversation.priority), {
                  className: `h-3 w-3 ${getPriorityColor(conversation.priority)}`
                })}
              </div>

              <div className="flex items-start gap-3">
                {/* Enhanced Avatar with Online Status */}
                <div className="relative">
                  <Avatar className="h-12 w-12">
                    <AvatarImage 
                      src={conversation.participant_avatars[0]} 
                      alt={getParticipantDisplay(conversation)} 
                    />
                    <AvatarFallback className={`${
                      conversation.is_group 
                        ? 'bg-purple-100 text-purple-700' 
                        : 'bg-blue-100 text-blue-700'
                    }`}>
                      {conversation.is_group ? (
                        <Users className="h-6 w-6" />
                      ) : (
                        getParticipantInitials(conversation)
                      )}
                    </AvatarFallback>
                  </Avatar>
                  
                  {/* Online Status Indicator */}
                  {!conversation.is_group && isUserOnline(conversation.participant_ids) && (
                    <div className="absolute -bottom-1 -right-1 h-4 w-4 bg-green-500 border-2 border-white rounded-full" />
                  )}
                  
                  {/* Unread Badge */}
                  {conversation.unread_count > 0 && (
                    <motion.div
                      initial={{ scale: 0 }}
                      animate={{ scale: 1 }}
                      className="absolute -top-1 -right-1"
                    >
                      <Badge 
                        variant="destructive" 
                        className="h-5 w-5 p-0 flex items-center justify-center text-xs"
                      >
                        {conversation.unread_count > 9 ? '9+' : conversation.unread_count}
                      </Badge>
                    </motion.div>
                  )}
                </div>

                {/* Enhanced Conversation Details */}
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between mb-1">
                    <div className="flex items-center gap-2 flex-1 min-w-0">
                      <h3 className={`font-medium truncate ${
                        conversation.unread_count > 0 ? 'font-semibold' : ''
                      }`}>
                        {getParticipantDisplay(conversation)}
                      </h3>
                      
                      {/* CRM Context Badge */}
                      {conversation.crm_context && (
                        <div className="flex items-center gap-1">
                          {React.createElement(getCRMIcon(conversation.crm_context.type), {
                            className: "h-3 w-3 text-muted-foreground"
                          })}
                        </div>
                      )}
                    </div>
                    
                    <div className="flex items-center gap-1 text-xs text-muted-foreground">
                      <Clock className="h-3 w-3" />
                      {conversation.last_message 
                        ? formatTimestamp(conversation.last_message.timestamp)
                        : formatTimestamp(conversation.created_at)
                      }
                    </div>
                  </div>

                  {/* CRM Context Info */}
                  {conversation.crm_context && (
                    <div className="text-xs text-muted-foreground mb-1 truncate">
                      {conversation.crm_context.title}
                    </div>
                  )}

                  {/* Last Message or Typing Indicator */}
                  {isTypingInConversation(conversation.id) ? (
                    <motion.div
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      className="flex items-center gap-1 text-sm text-blue-600"
                    >
                      <div className="flex space-x-1">
                        <div className="w-1 h-1 bg-blue-600 rounded-full animate-pulse" />
                        <div className="w-1 h-1 bg-blue-600 rounded-full animate-pulse" style={{ animationDelay: '0.2s' }} />
                        <div className="w-1 h-1 bg-blue-600 rounded-full animate-pulse" style={{ animationDelay: '0.4s' }} />
                      </div>
                      <span className="italic">
                        {typingUsers[conversation.id]?.join(', ')} typing...
                      </span>
                    </motion.div>
                  ) : conversation.last_message ? (
                    <div className="flex items-center gap-1">
                      {conversation.last_message.sender_name === 'You' && (
                        <span className="text-muted-foreground">You: </span>
                      )}
                      <p className={`text-sm truncate ${
                        conversation.unread_count > 0 
                          ? 'text-gray-900 font-medium' 
                          : 'text-muted-foreground'
                      }`}>
                        {truncateMessage(conversation.last_message.content)}
                      </p>
                    </div>
                  ) : (
                    <p className="text-sm text-muted-foreground italic">
                      No messages yet
                    </p>
                  )}

                  {/* Tags */}
                  {conversation.tags && conversation.tags.length > 0 && (
                    <div className="flex items-center gap-1 mt-2">
                      {conversation.tags.slice(0, 2).map((tag, tagIndex) => (
                        <Badge key={tagIndex} variant="outline" className="text-xs px-1 py-0">
                          {tag}
                        </Badge>
                      ))}
                      {conversation.tags.length > 2 && (
                        <span className="text-xs text-muted-foreground">
                          +{conversation.tags.length - 2}
                        </span>
                      )}
                    </div>
                  )}
                </div>
              </div>
            </motion.div>
          ))}
        </AnimatePresence>

        {/* Empty State */}
        {filteredConversations.length === 0 && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="flex flex-col items-center justify-center h-64 text-center p-6"
          >
            <MessageCircle className="h-12 w-12 text-muted-foreground mb-4" />
            <h3 className="text-lg font-medium text-gray-900 mb-2">
              {searchQuery ? 'No conversations found' : 'No conversations yet'}
            </h3>
            <p className="text-muted-foreground max-w-sm">
              {searchQuery 
                ? `No conversations match "${searchQuery}". Try a different search term.`
                : 'Start a conversation to see it appear here.'
              }
            </p>
          </motion.div>
        )}
      </div>

      {/* Enhanced Footer Stats */}
      <div className="p-4 border-t bg-gray-50 space-y-2">
        <div className="flex items-center justify-between text-sm text-muted-foreground">
          <span>{conversations.length} conversations</span>
          <span>
            {conversations.reduce((sum, conv) => sum + conv.unread_count, 0)} unread
          </span>
        </div>
        
        {/* Additional Stats */}
        <div className="grid grid-cols-3 gap-2 text-xs text-muted-foreground">
          <div className="text-center">
            <div className="font-medium text-green-600">
              {conversations.filter(conv => onlineUsers && conv.participant_ids.some(id => onlineUsers.has(id))).length}
            </div>
            <div>online</div>
          </div>
          <div className="text-center">
            <div className="font-medium text-yellow-600">
              {conversations.filter(conv => conv.priority === 'high').length}
            </div>
            <div>high priority</div>
          </div>
          <div className="text-center">
            <div className="font-medium text-blue-600">
              {conversations.filter(conv => conv.pinned).length}
            </div>
            <div>pinned</div>
          </div>
        </div>
      </div>
    </div>
  );
}
