// Enhanced useMessages Hook with Real API Integration
import { useState, useEffect, useCallback, useMemo, useRef } from "react";
import { useAuth } from "./useAuth";
import { useRealtimeStore } from "@/stores/realtimeStore";
import { useToast } from "./use-toast";
import { 
  messagesApi, 
  wsManager, 
  connectWebSocket,
  ApiResponse,
  SendMessageRequest,
  CreateConversationRequest,
  ConversationsQueryParams
} from "@/api/messagesApi";

export interface Attachment {
  id: string;
  name: string;
  type: string;
  size: number;
  url: string;
}

export interface Message {
  id: string;
  conversation_id: string;
  sender_id: string;
  sender_name: string;
  content: string;
  timestamp: string;
  is_read: boolean;
  message_type: "text" | "attachment" | "rich";
  created_at: string;
  attachments?: Attachment[];
  tags?: string[];
  category?: "inquiry" | "offer" | "follow-up" | "general";
  rich_content?: Record<string, any>;
  reply_to?: string;
  edited_at?: string;
}

export interface CRMContext {
  type: "client" | "property" | "deal" | "appointment";
  id: string;
  title: string;
  details?: Record<string, any>;
}

export interface Conversation {
  id: string;
  title?: string;
  participant_ids: string[];
  participant_names: string[];
  is_group: boolean;
  created_at: string;
  updated_at: string;
  last_message?: Message;
  unread_count: number;
  crm_context?: CRMContext;
  is_archived: boolean;
  priority: "low" | "medium" | "high";
  tags?: string[];
  pinned?: boolean;
}

export interface MessagesState {
  conversations: Conversation[];
  messages: Record<string, Message[]>;
  loading: boolean;
  error: string | null;
  currentConversation: string | null;
  filters: {
    search: string;
    category?: "inquiry" | "offer" | "follow-up" | "general";
    priority?: "low" | "medium" | "high";
    unreadOnly: boolean;
    dateRange?: { start: Date; end: Date };
    crmType?: "client" | "property" | "deal" | "appointment";
  };
  sortBy: "newest" | "oldest" | "unread" | "priority";
  typingUsers: Record<string, string[]>;
  onlineUsers: Set<string>;
  smartReplies: Record<string, string[]>;
  scheduledMessages: Message[];
  // API state
  sendingMessage: boolean;
  uploadingFile: boolean;
  creatingConversation: boolean;
  searchingMessages: boolean;
  connectionStatus: 'connected' | 'disconnected' | 'reconnecting';
  optimisticMessages: Message[];
  messagePageInfo: Record<string, { hasMore: boolean; offset: number }>;
}

export function useMessages() {
  const [state, setState] = useState<MessagesState>({
    conversations: [],
    messages: {},
    loading: true,
    error: null,
    currentConversation: null,
    filters: { search: "", unreadOnly: false },
    sortBy: "newest",
    typingUsers: {},
    onlineUsers: new Set(),
    smartReplies: {},
    scheduledMessages: [],
    sendingMessage: false,
    uploadingFile: false,
    creatingConversation: false,
    searchingMessages: false,
    connectionStatus: 'disconnected',
    optimisticMessages: [],
    messagePageInfo: {},
  });
  
  const { user } = useAuth();
  const { toast } = useToast();
  const { emitEvent } = useRealtimeStore();
  
  const typingTimeoutRef = useRef<Record<string, NodeJS.Timeout>>({});

  // Initialize WebSocket and load data
  useEffect(() => {
    const initializeMessages = async () => {
      if (!user) return;
      
      try {
        setState(prev => ({ ...prev, loading: true, error: null }));
        
        // Connect WebSocket
        const wsConnected = await connectWebSocket(user.access_token);
        setState(prev => ({ 
          ...prev, 
          connectionStatus: wsConnected ? 'connected' : 'disconnected' 
        }));
        
        // Load conversations
        await loadConversations();
        
      } catch (error) {
        console.error('Failed to initialize messages:', error);
        setState(prev => ({
          ...prev,
          loading: false,
          error: error instanceof Error ? error.message : 'Failed to load messages'
        }));
        
        toast({
          title: "Connection Error",
          description: "Failed to connect to messages. Please try again.",
          variant: "destructive",
        });
      }
    };

    initializeMessages();
  }, [user, toast]);

  // Load conversations from API
  const loadConversations = useCallback(async (params?: ConversationsQueryParams) => {
    try {
      const response = await messagesApi.getConversations({
        limit: 50,
        offset: 0,
        ...params
      });
      
      if (response.success && response.data) {
        setState(prev => ({
          ...prev,
          conversations: response.data.items,
          loading: false,
          error: null
        }));
      } else {
        throw new Error(response.error || 'Failed to load conversations');
      }
    } catch (error) {
      console.error('Error loading conversations:', error);
      const errorMessage = error instanceof Error ? error.message : 'Failed to load conversations';
      
      setState(prev => ({
        ...prev,
        loading: false,
        error: errorMessage,
        connectionStatus: 'disconnected'
      }));
      
      // Show user-friendly error toast with retry action
      toast({
        title: "Unable to Load Messages",
        description: errorMessage.includes('Unable to connect') 
          ? "Please check your internet connection and try again." 
          : "There was a problem loading your messages. Please try again.",
        variant: "destructive"
      });
      
      // Fallback to mock data if API is completely unavailable
      if (errorMessage.includes('Unable to connect')) {
        console.log('API unavailable, loading fallback data...');
        loadFallbackData();
      }
    }
  }, []);

  // Fallback data when API is unavailable
  const loadFallbackData = useCallback(() => {
    console.log('Loading fallback demo data...');
    
    const fallbackConversations: Conversation[] = [
      {
        id: 'demo-conv-1',
        title: null,
        participant_ids: ['demo-user-1', 'demo-jennifer'],
        participant_names: ['You', 'Jennifer Martinez'],
        is_group: false,
        created_at: new Date(Date.now() - 86400000).toISOString(),
        updated_at: new Date(Date.now() - 3600000).toISOString(),
        unread_count: 1,
        crm_context: {
          type: 'property',
          id: 'demo-prop-123',
          title: 'Downtown Condo - 123 Main St',
          details: { price: '$450,000', bedrooms: 2, bathrooms: 2 }
        },
        is_archived: false,
        priority: 'high',
        tags: ['urgent', 'property-inquiry'],
        pinned: false,
        last_message: {
          id: 'demo-msg-1',
          conversation_id: 'demo-conv-1',
          sender_id: 'demo-jennifer',
          sender_name: 'Jennifer Martinez',
          content: 'Hi! I\'m interested in the downtown condo listing. Could we schedule a viewing?',
          timestamp: new Date(Date.now() - 3600000).toISOString(),
          is_read: false,
          message_type: 'text',
          created_at: new Date(Date.now() - 3600000).toISOString(),
          category: 'inquiry',
          tags: ['property-inquiry']
        }
      },
      {
        id: 'demo-conv-2',
        title: 'Marketing Team',
        participant_ids: ['demo-user-1', 'demo-sarah', 'demo-mike'],
        participant_names: ['You', 'Sarah Wilson', 'Mike Chen'],
        is_group: true,
        created_at: new Date(Date.now() - 172800000).toISOString(),
        updated_at: new Date(Date.now() - 1800000).toISOString(),
        unread_count: 0,
        is_archived: false,
        priority: 'medium',
        tags: ['team', 'marketing'],
        pinned: true,
        last_message: {
          id: 'demo-msg-2',
          conversation_id: 'demo-conv-2',
          sender_id: 'demo-mike',
          sender_name: 'Mike Chen',
          content: 'The Q4 campaign looks great! Let\'s finalize the budget.',
          timestamp: new Date(Date.now() - 1800000).toISOString(),
          is_read: true,
          message_type: 'text',
          created_at: new Date(Date.now() - 1800000).toISOString(),
          category: 'general',
          tags: ['campaign', 'budget']
        }
      }
    ];

    const fallbackMessages: Record<string, Message[]> = {
      'demo-conv-1': [
        {
          id: 'demo-msg-1',
          conversation_id: 'demo-conv-1',
          sender_id: 'demo-jennifer',
          sender_name: 'Jennifer Martinez',
          content: 'Hi! I\'m interested in the downtown condo listing. Could we schedule a viewing?',
          timestamp: new Date(Date.now() - 3600000).toISOString(),
          is_read: false,
          message_type: 'text',
          created_at: new Date(Date.now() - 3600000).toISOString(),
          category: 'inquiry',
          tags: ['property-inquiry']
        }
      ],
      'demo-conv-2': [
        {
          id: 'demo-msg-2',
          conversation_id: 'demo-conv-2',
          sender_id: 'demo-mike',
          sender_name: 'Mike Chen',
          content: 'The Q4 campaign looks great! Let\'s finalize the budget.',
          timestamp: new Date(Date.now() - 1800000).toISOString(),
          is_read: true,
          message_type: 'text',
          created_at: new Date(Date.now() - 1800000).toISOString(),
          category: 'general',
          tags: ['campaign', 'budget']
        }
      ]
    };

    setState(prev => ({
      ...prev,
      conversations: fallbackConversations,
      messages: fallbackMessages,
      loading: false,
      error: 'Working in offline mode with demo data'
    }));

    toast({
      title: "Offline Mode",
      description: "Using demo data while the server is unavailable.",
      variant: "default"
    });
  }, [toast]);

  // WebSocket event handlers
  useEffect(() => {
    if (state.connectionStatus !== 'connected') return;

    wsManager.subscribe('message_received', (message: Message) => {
      setState(prev => {
        const updatedMessages = { ...prev.messages };
        if (!updatedMessages[message.conversation_id]) {
          updatedMessages[message.conversation_id] = [];
        }
        
        const messageExists = updatedMessages[message.conversation_id].some(m => m.id === message.id);
        if (!messageExists) {
          updatedMessages[message.conversation_id] = [
            ...updatedMessages[message.conversation_id],
            message
          ].sort((a, b) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime());
        }

        const updatedConversations = prev.conversations.map(conv =>
          conv.id === message.conversation_id
            ? {
                ...conv,
                last_message: message,
                updated_at: message.timestamp,
                unread_count: message.sender_id !== user?.id ? conv.unread_count + 1 : conv.unread_count
              }
            : conv
        );

        return {
          ...prev,
          messages: updatedMessages,
          conversations: updatedConversations
        };
      });
    });

    wsManager.subscribe('typing_start', (data: { conversationId: string; userName: string }) => {
      setState(prev => {
        const newTypingUsers = { ...prev.typingUsers };
        if (!newTypingUsers[data.conversationId]) {
          newTypingUsers[data.conversationId] = [];
        }
        if (!newTypingUsers[data.conversationId].includes(data.userName)) {
          newTypingUsers[data.conversationId] = [...newTypingUsers[data.conversationId], data.userName];
        }
        return { ...prev, typingUsers: newTypingUsers };
      });
    });

    wsManager.subscribe('typing_stop', (data: { conversationId: string; userName: string }) => {
      setState(prev => {
        const newTypingUsers = { ...prev.typingUsers };
        if (newTypingUsers[data.conversationId]) {
          newTypingUsers[data.conversationId] = newTypingUsers[data.conversationId].filter(
            name => name !== data.userName
          );
          if (newTypingUsers[data.conversationId].length === 0) {
            delete newTypingUsers[data.conversationId];
          }
        }
        return { ...prev, typingUsers: newTypingUsers };
      });
    });

    return () => {
      wsManager.unsubscribe('message_received');
      wsManager.unsubscribe('typing_start');
      wsManager.unsubscribe('typing_stop');
    };
  }, [state.connectionStatus, user]);

  // Set current conversation and load messages
  const setCurrentConversation = useCallback(async (conversationId: string | null) => {
    setState(prev => ({ ...prev, currentConversation: conversationId }));

    if (conversationId && !state.messages[conversationId]) {
      await loadMessages(conversationId);
    }

    if (conversationId) {
      await markAsRead(conversationId);
    }
  }, [state.messages]);

  // Load messages for a conversation
  const loadMessages = useCallback(async (conversationId: string, offset = 0) => {
    try {
      const response = await messagesApi.getMessages(conversationId, 50, offset);
      
      if (response.success && response.data) {
        setState(prev => {
          const updatedMessages = { ...prev.messages };
          
          if (offset === 0) {
            updatedMessages[conversationId] = response.data.items;
          } else {
            updatedMessages[conversationId] = [
              ...response.data.items,
              ...(updatedMessages[conversationId] || [])
            ];
          }
          
          const updatedPageInfo = { ...prev.messagePageInfo };
          updatedPageInfo[conversationId] = {
            hasMore: response.data.hasMore,
            offset: offset + response.data.items.length
          };
          
          return {
            ...prev,
            messages: updatedMessages,
            messagePageInfo: updatedPageInfo
          };
        });
      }
    } catch (error) {
      console.error('Error loading messages:', error);
      toast({
        title: "Error",
        description: "Failed to load messages",
        variant: "destructive",
      });
    }
  }, [toast]);

  // Send message with optimistic updates
  const sendMessage = useCallback(async (
    conversationId: string, 
    content: string, 
    options?: {
      messageType?: Message['message_type'];
      attachments?: File[];
      category?: Message['category'];
      tags?: string[];
      richContent?: Message['rich_content'];
      replyTo?: string;
      scheduled?: Date;
    }
  ) => {
    if (!content.trim() && (!options?.attachments || options.attachments.length === 0)) {
      toast({
        title: "Error",
        description: "Please enter a message or select a file to send",
        variant: "destructive",
      });
      return null;
    }

    // Create optimistic message
    const optimisticMessage: Message = {
      id: `optimistic-${Date.now()}`,
      conversation_id: conversationId,
      sender_id: user?.id || 'current-user',
      sender_name: user?.user_metadata?.full_name || 'You',
      content: content.trim(),
      timestamp: new Date().toISOString(),
      is_read: true,
      message_type: options?.messageType || 'text',
      created_at: new Date().toISOString(),
      attachments: options?.attachments?.map((file, index) => ({
        id: `temp-${index}`,
        name: file.name,
        type: file.type,
        size: file.size,
        url: URL.createObjectURL(file)
      })),
      category: options?.category || 'general',
      tags: options?.tags,
      rich_content: options?.richContent,
      reply_to: options?.replyTo
    };

    // Add optimistic message immediately
    setState(prev => {
      const updatedMessages = { ...prev.messages };
      if (!updatedMessages[conversationId]) {
        updatedMessages[conversationId] = [];
      }
      updatedMessages[conversationId] = [...updatedMessages[conversationId], optimisticMessage];

      const updatedConversations = prev.conversations.map(conv =>
        conv.id === conversationId
          ? { ...conv, last_message: optimisticMessage, updated_at: optimisticMessage.timestamp }
          : conv
      );

      return {
        ...prev,
        messages: updatedMessages,
        conversations: updatedConversations,
        optimisticMessages: [...prev.optimisticMessages, optimisticMessage],
        sendingMessage: true
      };
    });

    try {
      const request: SendMessageRequest = {
        conversationId,
        content: content.trim(),
        messageType: options?.messageType,
        attachments: options?.attachments,
        replyTo: options?.replyTo,
        category: options?.category,
        tags: options?.tags,
        scheduledFor: options?.scheduled
      };

      const response = await messagesApi.sendMessage(request);

      if (response.success && response.data) {
        // Replace optimistic message with real message
        setState(prev => {
          const optimisticMessages = prev.optimisticMessages.filter(m => m.id !== optimisticMessage.id);
          
          const updatedMessages = { ...prev.messages };
          if (updatedMessages[conversationId]) {
            updatedMessages[conversationId] = updatedMessages[conversationId].map(m =>
              m.id === optimisticMessage.id ? response.data : m
            );
          }

          const updatedConversations = prev.conversations.map(conv =>
            conv.id === conversationId
              ? { ...conv, last_message: response.data, updated_at: response.data.timestamp }
              : conv
          );

          return {
            ...prev,
            messages: updatedMessages,
            conversations: updatedConversations,
            optimisticMessages,
            sendingMessage: false
          };
        });

        // Generate smart replies
        generateSmartReplies(conversationId, content);

        toast({
          title: "Message sent",
          description: "Your message has been delivered",
        });

        return response.data;
      } else {
        throw new Error(response.error || 'Failed to send message');
      }
    } catch (error) {
      console.error('Error sending message:', error);
      
      // Remove optimistic message on failure
      setState(prev => {
        const optimisticMessages = prev.optimisticMessages.filter(m => m.id !== optimisticMessage.id);
        
        const updatedMessages = { ...prev.messages };
        if (updatedMessages[conversationId]) {
          updatedMessages[conversationId] = updatedMessages[conversationId].filter(m => m.id !== optimisticMessage.id);
        }

        return {
          ...prev,
          messages: updatedMessages,
          optimisticMessages,
          sendingMessage: false
        };
      });

      toast({
        title: "Failed to send message",
        description: error instanceof Error ? error.message : "Please try again",
        variant: "destructive",
      });

      return null;
    }
  }, [user, toast]);

  // Other API functions
  const createConversation = useCallback(async (request: CreateConversationRequest) => {
    setState(prev => ({ ...prev, creatingConversation: true }));

    try {
      const response = await messagesApi.createConversation(request);

      if (response.success && response.data) {
        setState(prev => ({
          ...prev,
          conversations: [response.data, ...prev.conversations],
          creatingConversation: false
        }));

        toast({
          title: "Conversation created",
          description: "New conversation started successfully",
        });

        setCurrentConversation(response.data.id);
        return response.data;
      } else {
        throw new Error(response.error || 'Failed to create conversation');
      }
    } catch (error) {
      console.error('Error creating conversation:', error);
      setState(prev => ({ ...prev, creatingConversation: false }));
      
      toast({
        title: "Failed to create conversation",
        description: error instanceof Error ? error.message : "Please try again",
        variant: "destructive",
      });

      return null;
    }
  }, [toast, setCurrentConversation]);

  const markAsRead = useCallback(async (conversationId: string, messageIds?: string[]) => {
    try {
      const response = await messagesApi.markAsRead(conversationId, messageIds);
      
      if (response.success) {
        setState(prev => {
          const updatedMessages = { ...prev.messages };
          if (updatedMessages[conversationId]) {
            updatedMessages[conversationId] = updatedMessages[conversationId].map(msg => ({
              ...msg,
              is_read: true
            }));
          }

          const updatedConversations = prev.conversations.map(conv =>
            conv.id === conversationId ? { ...conv, unread_count: 0 } : conv
          );

          return {
            ...prev,
            messages: updatedMessages,
            conversations: updatedConversations
          };
        });
      }
    } catch (error) {
      console.error('Error marking messages as read:', error);
    }
  }, []);

  const searchConversations = useCallback(async (query: string) => {
    if (!query.trim()) return state.conversations;

    setState(prev => ({ ...prev, searchingMessages: true }));

    try {
      const response = await messagesApi.getConversations({
        search: query,
        limit: 50
      });

      setState(prev => ({ ...prev, searchingMessages: false }));

      if (response.success && response.data) {
        return response.data.items;
      } else {
        throw new Error(response.error || 'Search failed');
      }
    } catch (error) {
      console.error('Error searching conversations:', error);
      setState(prev => ({ ...prev, searchingMessages: false }));
      
      toast({
        title: "Search failed",
        description: "Please try again",
        variant: "destructive",
      });

      return state.conversations;
    }
  }, [state.conversations, toast]);

  const uploadFile = useCallback(async (file: File, conversationId?: string) => {
    setState(prev => ({ ...prev, uploadingFile: true }));

    try {
      const response = await messagesApi.uploadFile(file, conversationId);

      setState(prev => ({ ...prev, uploadingFile: false }));

      if (response.success && response.data) {
        toast({
          title: "File uploaded",
          description: `${file.name} uploaded successfully`,
        });

        return response.data;
      } else {
        throw new Error(response.error || 'Upload failed');
      }
    } catch (error) {
      console.error('Error uploading file:', error);
      setState(prev => ({ ...prev, uploadingFile: false }));
      
      toast({
        title: "Upload failed",
        description: error instanceof Error ? error.message : "Please try again",
        variant: "destructive",
      });

      return null;
    }
  }, [toast]);

  const startTyping = useCallback(async (conversationId: string) => {
    try {
      await messagesApi.startTyping(conversationId);
      wsManager.send('typing_start', { conversationId });
    } catch (error) {
      console.error('Error starting typing:', error);
    }
  }, []);

  const stopTyping = useCallback(async (conversationId: string) => {
    try {
      await messagesApi.stopTyping(conversationId);
      wsManager.send('typing_stop', { conversationId });
    } catch (error) {
      console.error('Error stopping typing:', error);
    }
  }, []);

  // Helper functions
  const generateSmartReplies = useCallback((conversationId: string, lastMessage: string) => {
    const replies = [
      "Thanks for the update!",
      "Let me check on that for you.",
      "I'll get back to you shortly.",
      "That sounds great!",
      "Can we schedule a call to discuss?"
    ];

    setState(prev => ({
      ...prev,
      smartReplies: {
        ...prev.smartReplies,
        [conversationId]: replies
      }
    }));
  }, []);

  const updateFilters = useCallback((newFilters: Partial<typeof state.filters>) => {
    setState(prev => ({
      ...prev,
      filters: { ...prev.filters, ...newFilters }
    }));
  }, []);

  const setSortBy = useCallback((sortBy: typeof state.sortBy) => {
    setState(prev => ({ ...prev, sortBy }));
  }, []);

  // Computed values
  const filteredConversations = useMemo(() => {
    let filtered = [...state.conversations];

    if (state.filters.search) {
      const searchLower = state.filters.search.toLowerCase();
      filtered = filtered.filter(conv =>
        conv.participant_names.some(name => name.toLowerCase().includes(searchLower)) ||
        conv.last_message?.content.toLowerCase().includes(searchLower) ||
        conv.title?.toLowerCase().includes(searchLower)
      );
    }

    if (state.filters.unreadOnly) {
      filtered = filtered.filter(conv => conv.unread_count > 0);
    }

    if (state.filters.priority) {
      filtered = filtered.filter(conv => conv.priority === state.filters.priority);
    }

    if (state.filters.category && state.filters.category !== 'general') {
      filtered = filtered.filter(conv => 
        conv.last_message?.category === state.filters.category
      );
    }

    if (state.filters.crmType) {
      filtered = filtered.filter(conv => 
        conv.crm_context?.type === state.filters.crmType
      );
    }

    // Sort conversations
    filtered.sort((a, b) => {
      switch (state.sortBy) {
        case 'newest':
          const aTime = a.last_message ? new Date(a.last_message.timestamp).getTime() : new Date(a.created_at).getTime();
          const bTime = b.last_message ? new Date(b.last_message.timestamp).getTime() : new Date(b.created_at).getTime();
          return bTime - aTime;
        case 'oldest':
          const aTimeOld = a.last_message ? new Date(a.last_message.timestamp).getTime() : new Date(a.created_at).getTime();
          const bTimeOld = b.last_message ? new Date(b.last_message.timestamp).getTime() : new Date(b.created_at).getTime();
          return aTimeOld - bTimeOld;
        case 'unread':
          return b.unread_count - a.unread_count;
        case 'priority':
          const priorityOrder = { high: 3, medium: 2, low: 1 };
          return priorityOrder[b.priority] - priorityOrder[a.priority];
        default:
          return 0;
      }
    });

    return filtered;
  }, [state.conversations, state.filters, state.sortBy]);

  const getMessagesByConversation = useCallback((conversationId: string) => {
    return state.messages[conversationId] || [];
  }, [state.messages]);

  const getConversationById = useCallback((conversationId: string) => {
    return state.conversations.find(conv => conv.id === conversationId) || null;
  }, [state.conversations]);

  const getTotalUnreadCount = useCallback(() => {
    return state.conversations.reduce((total, conv) => total + conv.unread_count, 0);
  }, [state.conversations]);

  // Return all state and functions
  return {
    ...state,
    conversations: filteredConversations,
    setCurrentConversation,
    sendMessage,
    createConversation,
    loadMessages,
    loadConversations,
    markAsRead,
    searchConversations,
    uploadFile,
    startTyping,
    stopTyping,
    updateFilters,
    setSortBy,
    generateSmartReplies,
    getMessagesByConversation,
    getConversationById,
    getTotalUnreadCount,
    // For compatibility
    addMessageTag: (messageId: string, tag: string) => console.log('addMessageTag:', messageId, tag),
    updateMessageCategory: (messageId: string, category: Message['category']) => console.log('updateMessageCategory:', messageId, category),
    pinConversation: (conversationId: string, pinned: boolean) => console.log('pinConversation:', conversationId, pinned),
    archiveConversation: (conversationId: string, archived: boolean) => console.log('archiveConversation:', conversationId, archived),
    smartReplies: state.smartReplies,
    filteredConversations
  };
}
