// Mobile-Optimized Messages Layout
import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Sheet, SheetContent, SheetTrigger } from '@/components/ui/sheet';
import { Conversation, Message } from '@/hooks/useMessages';
import { ConversationList } from './ConversationList';
import { ChatWindow } from './ChatWindow';
import { 
  ArrowLeft, 
  Menu, 
  Search, 
  Phone, 
  Video, 
  MoreVertical,
  Users,
  MessageCircle,
  Send,
  Smile,
  Paperclip,
  Plus,
  Settings
} from 'lucide-react';
import { format, isToday, isYesterday } from 'date-fns';

interface MobileMessagesLayoutProps {
  conversations: Conversation[];
  currentConversation: string | null;
  messages: Message[];
  onConversationSelect: (conversationId: string) => void;
  onSendMessage: (conversationId: string, content: string, options?: any) => void;
  onSearch: (query: string) => Conversation[];
  filters: any;
  sortBy: any;
  onUpdateFilters: any;
  onSetSortBy: any;
  onPinConversation: any;
  onArchiveConversation: any;
  onlineUsers: Set<string>;
  typingUsers: Record<string, string[]>;
  onAddMessageTag?: (messageId: string, tag: string) => void;
  onUpdateMessageCategory?: (messageId: string, category: Message['category']) => void;
}

export function MobileMessagesLayout({
  conversations,
  currentConversation,
  messages,
  onConversationSelect,
  onSendMessage,
  onSearch,
  filters,
  sortBy,
  onUpdateFilters,
  onSetSortBy,
  onPinConversation,
  onArchiveConversation,
  onlineUsers,
  typingUsers,
  onAddMessageTag,
  onUpdateMessageCategory
}: MobileMessagesLayoutProps) {
  const [view, setView] = useState<'list' | 'chat'>('list');
  const [showConversationInfo, setShowConversationInfo] = useState(false);

  const currentConversationData = conversations.find(conv => conv.id === currentConversation);

  useEffect(() => {
    // Auto-switch to chat view when conversation is selected
    if (currentConversation) {
      setView('chat');
    }
  }, [currentConversation]);

  const handleBackToList = () => {
    setView('list');
    onConversationSelect('');
  };

  const handleConversationSelect = (conversationId: string) => {
    onConversationSelect(conversationId);
    setView('chat');
  };

  const getParticipantDisplay = (conversation: Conversation) => {
    if (conversation.is_group) {
      return conversation.title || 'Group Chat';
    }
    const otherParticipant = conversation.participant_names.find(name => name !== 'You');
    return otherParticipant || 'Unknown';
  };

  const isUserOnline = (participantIds: string[]) => {
    return participantIds.some(id => onlineUsers.has(id));
  };

  // Mobile-optimized conversation list
  const MobileConversationList = () => (
    <div className="h-full flex flex-col bg-white">
      {/* Header */}
      <div className="p-4 border-b bg-white sticky top-0 z-10">
        <div className="flex items-center justify-between mb-4">
          <h1 className="text-xl font-bold">Messages</h1>
          <div className="flex items-center gap-2">
            <Button variant="ghost" size="sm" className="h-8 w-8 p-0">
              <Search className="h-4 w-4" />
            </Button>
            <Button variant="ghost" size="sm" className="h-8 w-8 p-0">
              <Plus className="h-4 w-4" />
            </Button>
            <Button variant="ghost" size="sm" className="h-8 w-8 p-0">
              <Settings className="h-4 w-4" />
            </Button>
          </div>
        </div>

        {/* Quick stats */}
        <div className="grid grid-cols-3 gap-4 text-center">
          <div>
            <div className="text-lg font-bold text-blue-600">{conversations.length}</div>
            <div className="text-xs text-gray-600">Total</div>
          </div>
          <div>
            <div className="text-lg font-bold text-green-600">
              {conversations.reduce((sum, conv) => sum + conv.unread_count, 0)}
            </div>
            <div className="text-xs text-gray-600">Unread</div>
          </div>
          <div>
            <div className="text-lg font-bold text-orange-600">
              {conversations.filter(conv => conv.priority === 'high').length}
            </div>
            <div className="text-xs text-gray-600">Priority</div>
          </div>
        </div>
      </div>

      {/* Conversations */}
      <div className="flex-1 overflow-y-auto">
        {conversations.map((conversation, index) => (
          <motion.div
            key={conversation.id}
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: index * 0.05 }}
            className="p-4 border-b active:bg-gray-50 transition-colors"
            onClick={() => handleConversationSelect(conversation.id)}
          >
            <div className="flex items-center gap-3">
              <div className="relative">
                <Avatar className="h-12 w-12">
                  <AvatarFallback className={`${
                    conversation.is_group 
                      ? 'bg-purple-100 text-purple-700' 
                      : 'bg-blue-100 text-blue-700'
                  }`}>
                    {conversation.is_group ? (
                      <Users className="h-6 w-6" />
                    ) : (
                      getParticipantDisplay(conversation).charAt(0)
                    )}
                  </AvatarFallback>
                </Avatar>
                
                {!conversation.is_group && isUserOnline(conversation.participant_ids) && (
                  <div className="absolute -bottom-1 -right-1 h-4 w-4 bg-green-500 border-2 border-white rounded-full" />
                )}
                
                {conversation.unread_count > 0 && (
                  <div className="absolute -top-1 -right-1">
                    <Badge variant="destructive" className="h-5 w-5 p-0 flex items-center justify-center text-xs">
                      {conversation.unread_count > 9 ? '9+' : conversation.unread_count}
                    </Badge>
                  </div>
                )}
              </div>

              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between mb-1">
                  <h3 className={`font-medium truncate ${
                    conversation.unread_count > 0 ? 'font-semibold' : ''
                  }`}>
                    {getParticipantDisplay(conversation)}
                  </h3>
                  <span className="text-xs text-gray-500">
                    {conversation.last_message 
                      ? format(new Date(conversation.last_message.timestamp), 'HH:mm')
                      : ''
                    }
                  </span>
                </div>

                {conversation.last_message ? (
                  <div className="flex items-center gap-1">
                    {conversation.last_message.sender_name === 'You' && (
                      <span className="text-gray-500 text-sm">You: </span>
                    )}
                    <p className={`text-sm truncate ${
                      conversation.unread_count > 0 
                        ? 'text-gray-900 font-medium' 
                        : 'text-gray-500'
                    }`}>
                      {conversation.last_message.content}
                    </p>
                  </div>
                ) : (
                  <p className="text-sm text-gray-500 italic">No messages yet</p>
                )}

                {/* Tags */}
                {conversation.tags && conversation.tags.length > 0 && (
                  <div className="flex gap-1 mt-1">
                    {conversation.tags.slice(0, 2).map((tag, tagIndex) => (
                      <Badge key={tagIndex} variant="outline" className="text-xs px-1 py-0">
                        {tag}
                      </Badge>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </motion.div>
        ))}
      </div>
    </div>
  );

  // Mobile-optimized chat view
  const MobileChatView = () => {
    if (!currentConversationData) return null;

    return (
      <div className="h-full flex flex-col bg-white">
        {/* Chat Header */}
        <div className="p-4 border-b bg-white flex items-center gap-3 sticky top-0 z-10">
          <Button variant="ghost" size="sm" className="h-8 w-8 p-0" onClick={handleBackToList}>
            <ArrowLeft className="h-4 w-4" />
          </Button>
          
          <div className="flex items-center gap-3 flex-1 min-w-0">
            <Avatar className="h-8 w-8">
              <AvatarFallback className={`${
                currentConversationData.is_group 
                  ? 'bg-purple-100 text-purple-700' 
                  : 'bg-blue-100 text-blue-700'
              }`}>
                {currentConversationData.is_group ? (
                  <Users className="h-4 w-4" />
                ) : (
                  getParticipantDisplay(currentConversationData).charAt(0)
                )}
              </AvatarFallback>
            </Avatar>
            
            <div className="flex-1 min-w-0">
              <h2 className="font-medium truncate">{getParticipantDisplay(currentConversationData)}</h2>
              {!currentConversationData.is_group && isUserOnline(currentConversationData.participant_ids) && (
                <p className="text-xs text-green-600">Online</p>
              )}
              {typingUsers[currentConversationData.id] && typingUsers[currentConversationData.id].length > 0 && (
                <p className="text-xs text-blue-600">Typing...</p>
              )}
            </div>
          </div>

          <div className="flex items-center gap-1">
            <Button variant="ghost" size="sm" className="h-8 w-8 p-0">
              <Phone className="h-4 w-4" />
            </Button>
            <Button variant="ghost" size="sm" className="h-8 w-8 p-0">
              <Video className="h-4 w-4" />
            </Button>
            <Button variant="ghost" size="sm" className="h-8 w-8 p-0" onClick={() => setShowConversationInfo(true)}>
              <MoreVertical className="h-4 w-4" />
            </Button>
          </div>
        </div>

        {/* CRM Context (Mobile) */}
        {currentConversationData.crm_context && (
          <div className="mx-4 mt-2">
            <div className="bg-blue-50 border border-blue-200 rounded-lg p-3">
              <div className="flex items-center gap-2">
                <div className="h-6 w-6 rounded bg-blue-100 flex items-center justify-center">
                  <MessageCircle className="h-3 w-3 text-blue-600" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="text-sm font-medium text-blue-900 truncate">
                    {currentConversationData.crm_context.title}
                  </div>
                  <div className="text-xs text-blue-700 capitalize">
                    {currentConversationData.crm_context.type}
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Messages */}
        <div className="flex-1 overflow-y-auto p-4 space-y-4">
          {messages.map((message, index) => {
            const isCurrentUser = message.sender_name === 'You';
            return (
              <motion.div
                key={message.id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.02 }}
                className={`flex ${isCurrentUser ? 'justify-end' : 'justify-start'}`}
              >
                <div className={`max-w-[75%] ${isCurrentUser ? 'order-1' : ''}`}>
                  {!isCurrentUser && (
                    <div className="flex items-center gap-2 mb-1">
                      <Avatar className="h-6 w-6">
                        <AvatarFallback className="text-xs">
                          {message.sender_name.charAt(0)}
                        </AvatarFallback>
                      </Avatar>
                      <span className="text-xs text-gray-600">{message.sender_name}</span>
                    </div>
                  )}
                  
                  <div className={`rounded-2xl px-4 py-2 ${
                    isCurrentUser
                      ? 'bg-blue-500 text-white rounded-br-md'
                      : 'bg-gray-100 text-gray-900 rounded-bl-md'
                  }`}>
                    <p className="text-sm whitespace-pre-wrap break-words">{message.content}</p>
                    <div className={`flex items-center gap-1 mt-1 ${
                      isCurrentUser ? 'text-blue-100' : 'text-gray-500'
                    }`}>
                      <span className="text-xs">
                        {format(new Date(message.timestamp), 'HH:mm')}
                      </span>
                      {isCurrentUser && (
                        <div className="text-xs">
                          {message.is_read ? '✓✓' : '✓'}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </motion.div>
            );
          })}
        </div>

        {/* Mobile Message Input */}
        <div className="p-4 border-t bg-white">
          <div className="flex items-end gap-2">
            <Button variant="ghost" size="sm" className="h-8 w-8 p-0 mb-1">
              <Plus className="h-4 w-4" />
            </Button>
            
            <div className="flex-1 relative">
              <input
                type="text"
                placeholder="Type a message..."
                className="w-full px-4 py-2 pr-20 border border-gray-300 rounded-full focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
              <div className="absolute right-2 top-1/2 transform -translate-y-1/2 flex items-center gap-1">
                <Button variant="ghost" size="sm" className="h-6 w-6 p-0">
                  <Paperclip className="h-3 w-3" />
                </Button>
                <Button variant="ghost" size="sm" className="h-6 w-6 p-0">
                  <Smile className="h-3 w-3" />
                </Button>
              </div>
            </div>
            
            <Button size="sm" className="h-8 w-8 p-0 rounded-full">
              <Send className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="h-full relative">
      <AnimatePresence mode="wait">
        {view === 'list' ? (
          <motion.div
            key="list"
            initial={{ x: -300, opacity: 0 }}
            animate={{ x: 0, opacity: 1 }}
            exit={{ x: -300, opacity: 0 }}
            transition={{ type: 'spring', stiffness: 300, damping: 30 }}
            className="h-full"
          >
            <MobileConversationList />
          </motion.div>
        ) : (
          <motion.div
            key="chat"
            initial={{ x: 300, opacity: 0 }}
            animate={{ x: 0, opacity: 1 }}
            exit={{ x: 300, opacity: 0 }}
            transition={{ type: 'spring', stiffness: 300, damping: 30 }}
            className="h-full"
          >
            <MobileChatView />
          </motion.div>
        )}
      </AnimatePresence>

      {/* Conversation Info Sheet */}
      <Sheet open={showConversationInfo} onOpenChange={setShowConversationInfo}>
        <SheetContent side="right" className="w-full sm:w-96">
          {currentConversationData && (
            <div className="space-y-6">
              <div className="text-center">
                <Avatar className="h-20 w-20 mx-auto mb-4">
                  <AvatarFallback className="text-xl">
                    {getParticipantDisplay(currentConversationData).charAt(0)}
                  </AvatarFallback>
                </Avatar>
                <h2 className="text-xl font-bold">{getParticipantDisplay(currentConversationData)}</h2>
                <p className="text-gray-600">
                  {isUserOnline(currentConversationData.participant_ids) ? 'Online' : 'Offline'}
                </p>
              </div>

              {currentConversationData.crm_context && (
                <div className="space-y-2">
                  <h3 className="font-medium">CRM Context</h3>
                  <div className="bg-blue-50 p-3 rounded-lg">
                    <p className="font-medium">{currentConversationData.crm_context.title}</p>
                    <p className="text-sm text-gray-600 capitalize">{currentConversationData.crm_context.type}</p>
                  </div>
                </div>
              )}

              <div className="space-y-2">
                <h3 className="font-medium">Actions</h3>
                <div className="space-y-2">
                  <Button variant="outline" className="w-full justify-start gap-2">
                    <Phone className="h-4 w-4" />
                    Call
                  </Button>
                  <Button variant="outline" className="w-full justify-start gap-2">
                    <Video className="h-4 w-4" />
                    Video Call
                  </Button>
                  <Button 
                    variant="outline" 
                    className="w-full justify-start gap-2"
                    onClick={() => onPinConversation(currentConversationData.id, !currentConversationData.pinned)}
                  >
                    <MessageCircle className="h-4 w-4" />
                    {currentConversationData.pinned ? 'Unpin' : 'Pin'} Conversation
                  </Button>
                </div>
              </div>
            </div>
          )}
        </SheetContent>
      </Sheet>
    </div>
  );
}
