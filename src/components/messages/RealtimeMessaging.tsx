import { useState, useEffect, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { useRealtimeStore } from "@/stores/realtimeStore";
import { useToast } from "@/hooks/use-toast";
import {
  MessageSquare,
  Send,
  Phone,
  Video,
  MoreVertical,
  Paperclip,
  Smile,
  Mic,
  Users,
  Clock,
  Check,
  CheckCheck,
  Circle,
  Zap,
  Bell,
  Search,
  Filter,
} from "lucide-react";
import { formatDistanceToNow, format } from "date-fns";

interface Message {
  id: string;
  content: string;
  senderId: string;
  senderName: string;
  senderAvatar?: string;
  timestamp: string;
  status: 'sending' | 'sent' | 'delivered' | 'read';
  type: 'text' | 'file' | 'voice' | 'video';
  edited?: boolean;
  editedAt?: string;
}

interface Conversation {
  id: string;
  participants: Array<{
    id: string;
    name: string;
    avatar?: string;
    status: 'online' | 'away' | 'busy' | 'offline';
  }>;
  lastMessage?: Message;
  unreadCount: number;
  isTyping: boolean;
  typingUsers: string[];
}

interface RealtimeMessagingProps {
  className?: string;
}

export function RealtimeMessaging({ className }: RealtimeMessagingProps) {
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [selectedConversation, setSelectedConversation] = useState<Conversation | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [newMessage, setNewMessage] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [isTyping, setIsTyping] = useState(false);
  
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const typingTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  
  const { 
    currentUser, 
    activeUsers, 
    isConnected,
    setTypingIndicator,
    clearTypingIndicator,
    emitEvent,
    liveData 
  } = useRealtimeStore();
  
  const { toast } = useToast();

  // Initialize mock conversations
  useEffect(() => {
    const mockConversations: Conversation[] = [
      {
        id: 'conv-1',
        participants: [
          { id: 'user-1', name: 'Sarah Johnson', status: 'online' },
          { id: 'user-2', name: 'Mike Rodriguez', status: 'away' },
        ],
        lastMessage: {
          id: 'msg-1',
          content: 'Are you available for the property showing tomorrow?',
          senderId: 'user-1',
          senderName: 'Sarah Johnson',
          timestamp: new Date(Date.now() - 5 * 60 * 1000).toISOString(),
          status: 'delivered',
          type: 'text',
        },
        unreadCount: 2,
        isTyping: false,
        typingUsers: [],
      },
      {
        id: 'conv-2',
        participants: [
          { id: 'user-3', name: 'Lisa Wang', status: 'online' },
        ],
        lastMessage: {
          id: 'msg-2',
          content: 'The contract has been signed! 🎉',
          senderId: 'user-3',
          senderName: 'Lisa Wang',
          timestamp: new Date(Date.now() - 15 * 60 * 1000).toISOString(),
          status: 'read',
          type: 'text',
        },
        unreadCount: 0,
        isTyping: false,
        typingUsers: [],
      },
      {
        id: 'conv-3',
        participants: [
          { id: 'user-4', name: 'David Chen', status: 'busy' },
          { id: 'user-5', name: 'Emma Wilson', status: 'online' },
        ],
        lastMessage: {
          id: 'msg-3',
          content: 'Let me check the documentation and get back to you',
          senderId: 'user-4',
          senderName: 'David Chen',
          timestamp: new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString(),
          status: 'read',
          type: 'text',
        },
        unreadCount: 0,
        isTyping: true,
        typingUsers: ['Emma Wilson'],
      },
    ];

    setConversations(mockConversations);
  }, []);

  // Load messages for selected conversation
  useEffect(() => {
    if (selectedConversation) {
      const mockMessages: Message[] = [
        {
          id: 'msg-1',
          content: 'Hi! I wanted to discuss the property listing for 123 Main Street.',
          senderId: 'user-1',
          senderName: 'Sarah Johnson',
          timestamp: new Date(Date.now() - 60 * 60 * 1000).toISOString(),
          status: 'read',
          type: 'text',
        },
        {
          id: 'msg-2',
          content: 'Sure! I have all the details ready. When would be a good time to meet?',
          senderId: currentUser?.id || 'current-user',
          senderName: currentUser?.name || 'You',
          timestamp: new Date(Date.now() - 55 * 60 * 1000).toISOString(),
          status: 'read',
          type: 'text',
        },
        {
          id: 'msg-3',
          content: 'How about tomorrow at 2 PM? I can show you around the property.',
          senderId: 'user-1',
          senderName: 'Sarah Johnson',
          timestamp: new Date(Date.now() - 50 * 60 * 1000).toISOString(),
          status: 'read',
          type: 'text',
        },
        {
          id: 'msg-4',
          content: 'Perfect! I\'ll be there. Should I bring anything specific?',
          senderId: currentUser?.id || 'current-user',
          senderName: currentUser?.name || 'You',
          timestamp: new Date(Date.now() - 10 * 60 * 1000).toISOString(),
          status: 'delivered',
          type: 'text',
        },
        {
          id: 'msg-5',
          content: 'Are you available for the property showing tomorrow?',
          senderId: 'user-1',
          senderName: 'Sarah Johnson',
          timestamp: new Date(Date.now() - 5 * 60 * 1000).toISOString(),
          status: 'delivered',
          type: 'text',
        },
      ];

      setMessages(mockMessages);
    }
  }, [selectedConversation, currentUser]);

  // Auto-scroll to bottom when new messages arrive
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  // Handle typing indicators
  const handleTyping = (value: string) => {
    setNewMessage(value);
    
    if (selectedConversation && currentUser) {
      if (!isTyping && value.trim()) {
        setIsTyping(true);
        setTypingIndicator(selectedConversation.id, currentUser.name);
      }
      
      // Clear existing timeout
      if (typingTimeoutRef.current) {
        clearTimeout(typingTimeoutRef.current);
      }
      
      // Set new timeout
      typingTimeoutRef.current = setTimeout(() => {
        setIsTyping(false);
        if (selectedConversation && currentUser) {
          clearTypingIndicator(selectedConversation.id, currentUser.name);
        }
      }, 2000);
    }
  };

  const handleSendMessage = async () => {
    if (!newMessage.trim() || !selectedConversation || !currentUser) return;

    const messageId = `msg-${Date.now()}`;
    const newMsg: Message = {
      id: messageId,
      content: newMessage.trim(),
      senderId: currentUser.id,
      senderName: currentUser.name,
      timestamp: new Date().toISOString(),
      status: 'sending',
      type: 'text',
    };

    // Add message optimistically
    setMessages(prev => [...prev, newMsg]);
    setNewMessage("");
    
    // Clear typing indicator
    setIsTyping(false);
    clearTypingIndicator(selectedConversation.id, currentUser.name);

    // Emit real-time event
    emitEvent({
      type: 'message_sent',
      data: {
        id: messageId,
        from: currentUser.name,
        to: selectedConversation.participants.filter(p => p.id !== currentUser.id)[0]?.name || 'Unknown',
        preview: newMessage.trim().substring(0, 50),
        timestamp: new Date().toISOString(),
      },
    });

    try {
      // Simulate sending delay
      await new Promise(resolve => setTimeout(resolve, 500));
      
      // Update message status
      setMessages(prev => prev.map(msg => 
        msg.id === messageId 
          ? { ...msg, status: 'sent' as const }
          : msg
      ));

      // Simulate delivery
      setTimeout(() => {
        setMessages(prev => prev.map(msg => 
          msg.id === messageId 
            ? { ...msg, status: 'delivered' as const }
            : msg
        ));
      }, 1000);

      // Update conversation last message
      setConversations(prev => prev.map(conv =>
        conv.id === selectedConversation.id
          ? { ...conv, lastMessage: { ...newMsg, status: 'sent' } }
          : conv
      ));

    } catch (error) {
      // Handle error
      setMessages(prev => prev.map(msg => 
        msg.id === messageId 
          ? { ...msg, status: 'sent' as const } // Keep as sent for demo
          : msg
      ));
      
      toast({
        title: "Message Error",
        description: "Failed to send message. Please try again.",
        variant: "destructive",
      });
    }
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  };

  const getStatusIcon = (status: Message['status']) => {
    switch (status) {
      case 'sending':
        return <Clock className="h-3 w-3 text-gray-400" />;
      case 'sent':
        return <Check className="h-3 w-3 text-gray-400" />;
      case 'delivered':
        return <CheckCheck className="h-3 w-3 text-gray-400" />;
      case 'read':
        return <CheckCheck className="h-3 w-3 text-blue-500" />;
    }
  };

  const filteredConversations = conversations.filter(conv =>
    !searchQuery || 
    conv.participants.some(p => 
      p.name.toLowerCase().includes(searchQuery.toLowerCase())
    ) ||
    conv.lastMessage?.content.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <TooltipProvider>
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className={className}
      >
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 h-[600px]">
          {/* Conversations List */}
          <Card className="lg:col-span-1">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <MessageSquare className="h-5 w-5" />
                Messages
                <Badge variant="outline" className="ml-auto">
                  {conversations.reduce((sum, conv) => sum + conv.unreadCount, 0)}
                </Badge>
              </CardTitle>
              
              {/* Search */}
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Search conversations..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-10"
                />
              </div>
            </CardHeader>
            
            <CardContent className="p-0">
              <div className="space-y-1 max-h-[500px] overflow-y-auto">
                {filteredConversations.map((conversation, index) => (
                  <motion.div
                    key={conversation.id}
                    initial={{ opacity: 0, x: -20 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: index * 0.05 }}
                    whileHover={{ backgroundColor: 'rgba(0, 0, 0, 0.02)' }}
                    onClick={() => setSelectedConversation(conversation)}
                    className={`p-4 cursor-pointer transition-colors ${
                      selectedConversation?.id === conversation.id 
                        ? 'bg-blue-50 border-r-2 border-r-blue-500' 
                        : 'hover:bg-gray-50'
                    }`}
                  >
                    <div className="flex items-start gap-3">
                      {/* Avatar(s) */}
                      <div className="relative">
                        <Avatar className="h-10 w-10">
                          <AvatarImage src={conversation.participants[0]?.avatar} />
                          <AvatarFallback>
                            {conversation.participants[0]?.name.split(' ').map(n => n[0]).join('')}
                          </AvatarFallback>
                        </Avatar>
                        <div className={`absolute -bottom-1 -right-1 w-3 h-3 border-2 border-white rounded-full ${
                          conversation.participants[0]?.status === 'online' ? 'bg-green-500' :
                          conversation.participants[0]?.status === 'busy' ? 'bg-red-500' :
                          conversation.participants[0]?.status === 'away' ? 'bg-yellow-500' : 'bg-gray-400'
                        }`} />
                      </div>

                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between mb-1">
                          <h4 className="font-medium truncate">
                            {conversation.participants.length === 1 
                              ? conversation.participants[0].name
                              : `${conversation.participants[0].name} +${conversation.participants.length - 1}`
                            }
                          </h4>
                          
                          <div className="flex items-center gap-1">
                            {conversation.lastMessage && (
                              <span className="text-xs text-muted-foreground">
                                {formatDistanceToNow(new Date(conversation.lastMessage.timestamp), { addSuffix: true })}
                              </span>
                            )}
                            {conversation.unreadCount > 0 && (
                              <Badge variant="destructive" className="h-5 w-5 p-0 text-xs">
                                {conversation.unreadCount}
                              </Badge>
                            )}
                          </div>
                        </div>

                        <div className="flex items-center gap-2">
                          {conversation.isTyping ? (
                            <motion.div
                              initial={{ opacity: 0 }}
                              animate={{ opacity: 1 }}
                              className="flex items-center gap-1 text-green-600"
                            >
                              <motion.div
                                animate={{ scale: [1, 1.2, 1] }}
                                transition={{ duration: 1, repeat: Infinity }}
                                className="w-1 h-1 bg-green-600 rounded-full"
                              />
                              <motion.div
                                animate={{ scale: [1, 1.2, 1] }}
                                transition={{ duration: 1, repeat: Infinity, delay: 0.2 }}
                                className="w-1 h-1 bg-green-600 rounded-full"
                              />
                              <motion.div
                                animate={{ scale: [1, 1.2, 1] }}
                                transition={{ duration: 1, repeat: Infinity, delay: 0.4 }}
                                className="w-1 h-1 bg-green-600 rounded-full"
                              />
                              <span className="text-xs ml-1">
                                {conversation.typingUsers[0]} is typing...
                              </span>
                            </motion.div>
                          ) : conversation.lastMessage ? (
                            <p className="text-sm text-muted-foreground truncate">
                              {conversation.lastMessage.content}
                            </p>
                          ) : (
                            <p className="text-sm text-muted-foreground">No messages yet</p>
                          )}
                        </div>
                      </div>
                    </div>
                  </motion.div>
                ))}
              </div>
            </CardContent>
          </Card>

          {/* Chat Window */}
          <Card className="lg:col-span-2">
            {selectedConversation ? (
              <>
                {/* Chat Header */}
                <CardHeader className="border-b">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <Avatar className="h-10 w-10">
                        <AvatarImage src={selectedConversation.participants[0]?.avatar} />
                        <AvatarFallback>
                          {selectedConversation.participants[0]?.name.split(' ').map(n => n[0]).join('')}
                        </AvatarFallback>
                      </Avatar>
                      
                      <div>
                        <h3 className="font-medium">
                          {selectedConversation.participants.length === 1 
                            ? selectedConversation.participants[0].name
                            : `${selectedConversation.participants[0].name} +${selectedConversation.participants.length - 1}`
                          }
                        </h3>
                        
                        <div className="flex items-center gap-2 text-sm text-muted-foreground">
                          <Circle className={`h-2 w-2 fill-current ${
                            selectedConversation.participants[0]?.status === 'online' ? 'text-green-500' :
                            selectedConversation.participants[0]?.status === 'busy' ? 'text-red-500' :
                            selectedConversation.participants[0]?.status === 'away' ? 'text-yellow-500' : 'text-gray-400'
                          }`} />
                          <span className="capitalize">
                            {selectedConversation.participants[0]?.status}
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <Tooltip>
                        <TooltipTrigger>
                          <Button variant="ghost" size="sm">
                            <Phone className="h-4 w-4" />
                          </Button>
                        </TooltipTrigger>
                        <TooltipContent>
                          <p>Voice call</p>
                        </TooltipContent>
                      </Tooltip>
                      
                      <Tooltip>
                        <TooltipTrigger>
                          <Button variant="ghost" size="sm">
                            <Video className="h-4 w-4" />
                          </Button>
                        </TooltipTrigger>
                        <TooltipContent>
                          <p>Video call</p>
                        </TooltipContent>
                      </Tooltip>
                      
                      <Button variant="ghost" size="sm">
                        <MoreVertical className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                </CardHeader>

                {/* Messages */}
                <CardContent className="p-4 flex-1 overflow-y-auto max-h-[400px]">
                  <div className="space-y-4">
                    <AnimatePresence initial={false}>
                      {messages.map((message, index) => {
                        const isOwn = message.senderId === currentUser?.id;
                        const showAvatar = !isOwn && (
                          index === 0 || 
                          messages[index - 1]?.senderId !== message.senderId
                        );

                        return (
                          <motion.div
                            key={message.id}
                            initial={{ opacity: 0, y: 20 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0, y: -20 }}
                            transition={{ duration: 0.3 }}
                            className={`flex gap-3 ${isOwn ? 'justify-end' : 'justify-start'}`}
                          >
                            {!isOwn && showAvatar && (
                              <Avatar className="h-8 w-8 mt-1">
                                <AvatarImage src={message.senderAvatar} />
                                <AvatarFallback className="text-xs">
                                  {message.senderName.split(' ').map(n => n[0]).join('')}
                                </AvatarFallback>
                              </Avatar>
                            )}
                            
                            {!isOwn && !showAvatar && (
                              <div className="w-8" />
                            )}

                            <div className={`max-w-[70%] ${isOwn ? 'order-first' : ''}`}>
                              {!isOwn && showAvatar && (
                                <div className="text-xs text-muted-foreground mb-1">
                                  {message.senderName}
                                </div>
                              )}
                              
                              <div className={`p-3 rounded-lg ${
                                isOwn 
                                  ? 'bg-blue-500 text-white' 
                                  : 'bg-gray-100 text-gray-900'
                              }`}>
                                <p className="text-sm">{message.content}</p>
                              </div>
                              
                              <div className={`flex items-center gap-1 mt-1 ${
                                isOwn ? 'justify-end' : 'justify-start'
                              }`}>
                                <span className="text-xs text-muted-foreground">
                                  {format(new Date(message.timestamp), 'h:mm a')}
                                </span>
                                {isOwn && getStatusIcon(message.status)}
                              </div>
                            </div>
                          </motion.div>
                        );
                      })}
                    </AnimatePresence>
                    
                    {/* Typing Indicator */}
                    <AnimatePresence>
                      {selectedConversation.isTyping && (
                        <motion.div
                          initial={{ opacity: 0, y: 10 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={{ opacity: 0, y: -10 }}
                          className="flex gap-3"
                        >
                          <Avatar className="h-8 w-8">
                            <AvatarImage src={selectedConversation.participants[0]?.avatar} />
                            <AvatarFallback className="text-xs">
                              {selectedConversation.participants[0]?.name.split(' ').map(n => n[0]).join('')}
                            </AvatarFallback>
                          </Avatar>
                          
                          <div className="bg-gray-100 rounded-lg p-3">
                            <div className="flex gap-1">
                              <motion.div
                                animate={{ scale: [1, 1.5, 1] }}
                                transition={{ duration: 1, repeat: Infinity }}
                                className="w-2 h-2 bg-gray-400 rounded-full"
                              />
                              <motion.div
                                animate={{ scale: [1, 1.5, 1] }}
                                transition={{ duration: 1, repeat: Infinity, delay: 0.2 }}
                                className="w-2 h-2 bg-gray-400 rounded-full"
                              />
                              <motion.div
                                animate={{ scale: [1, 1.5, 1] }}
                                transition={{ duration: 1, repeat: Infinity, delay: 0.4 }}
                                className="w-2 h-2 bg-gray-400 rounded-full"
                              />
                            </div>
                          </div>
                        </motion.div>
                      )}
                    </AnimatePresence>
                    
                    <div ref={messagesEndRef} />
                  </div>
                </CardContent>

                {/* Message Input */}
                <div className="border-t p-4">
                  <div className="flex items-center gap-2">
                    <Button variant="ghost" size="sm">
                      <Paperclip className="h-4 w-4" />
                    </Button>
                    
                    <div className="flex-1 relative">
                      <Input
                        placeholder="Type a message..."
                        value={newMessage}
                        onChange={(e) => handleTyping(e.target.value)}
                        onKeyPress={handleKeyPress}
                        className="pr-20"
                      />
                      
                      <div className="absolute right-2 top-1/2 transform -translate-y-1/2 flex gap-1">
                        <Button variant="ghost" size="sm" className="h-8 w-8 p-0">
                          <Smile className="h-4 w-4" />
                        </Button>
                        <Button variant="ghost" size="sm" className="h-8 w-8 p-0">
                          <Mic className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>
                    
                    <Button 
                      onClick={handleSendMessage}
                      disabled={!newMessage.trim()}
                      size="sm"
                    >
                      <Send className="h-4 w-4" />
                    </Button>
                  </div>
                  
                  {/* Connection Status */}
                  <div className="flex items-center justify-center mt-2">
                    <div className="flex items-center gap-2 text-xs text-muted-foreground">
                      <motion.div
                        animate={isConnected ? { scale: [1, 1.2, 1] } : {}}
                        transition={{ duration: 2, repeat: Infinity }}
                        className={`w-1.5 h-1.5 rounded-full ${
                          isConnected ? 'bg-green-500' : 'bg-gray-400'
                        }`}
                      />
                      <span>
                        {isConnected ? 'Connected • Messages sync in real-time' : 'Offline • Messages will sync when connected'}
                      </span>
                    </div>
                  </div>
                </div>
              </>
            ) : (
              <CardContent className="flex items-center justify-center h-full">
                <div className="text-center">
                  <MessageSquare className="h-16 w-16 text-muted-foreground mx-auto mb-4" />
                  <h3 className="text-lg font-medium text-gray-900 mb-2">
                    Select a conversation
                  </h3>
                  <p className="text-muted-foreground">
                    Choose a conversation from the list to start messaging
                  </p>
                </div>
              </CardContent>
            )}
          </Card>
        </div>
      </motion.div>
    </TooltipProvider>
  );
}
