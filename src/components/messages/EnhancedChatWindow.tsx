// Enhanced ChatWindow with Full Button Functionality
import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { Progress } from '@/components/ui/progress';
import { useToast } from '@/hooks/use-toast';
import { Conversation, Message, CRMContext } from '@/hooks/useMessages';
import { 
  Send, 
  Download,
  MoreHorizontal,
  Users,
  MessageCircle,
  Smile,
  Paperclip,
  Check,
  CheckCheck,
  Reply,
  Heart,
  ThumbsUp,
  Eye,
  Pin,
  Archive,
  Tag,
  Calendar,
  Home,
  UserCheck,
  HandHeart,
  Building2,
  Copy,
  Edit3,
  RotateCcw,
  Clock,
  X,
  Plus,
  Loader2,
  AlertCircle,
  Upload,
  FileText,
  Image as ImageIcon,
  Video,
  Mic,
  Phone,
  VideoIcon
} from 'lucide-react';
import { format, isToday, isYesterday } from 'date-fns';

interface EnhancedChatWindowProps {
  conversation: Conversation | null;
  messages: Message[];
  onSendMessage: (conversationId: string, content: string, options?: any) => Promise<Message | null>;
  onUploadFile: (file: File, conversationId?: string) => Promise<any>;
  typingUsers?: string[];
  onlineUsers?: Set<string>;
  smartReplies?: string[];
  onStartTyping?: (conversationId: string) => void;
  onStopTyping?: (conversationId: string) => void;
  onPinConversation?: (conversationId: string, pinned: boolean) => void;
  onArchiveConversation?: (conversationId: string, archived: boolean) => void;
  onAddMessageTag?: (messageId: string, tag: string) => void;
  onRemoveMessageTag?: (messageId: string, tag: string) => void;
  onUpdateMessageCategory?: (messageId: string, category: Message['category']) => void;
  sendingMessage?: boolean;
  uploadingFile?: boolean;
  connectionStatus?: 'connected' | 'disconnected' | 'reconnecting';
}

export function EnhancedChatWindow({ 
  conversation, 
  messages, 
  onSendMessage,
  onUploadFile,
  typingUsers = [],
  onlineUsers = new Set(),
  smartReplies = [],
  onStartTyping,
  onStopTyping,
  onPinConversation,
  onArchiveConversation,
  onAddMessageTag,
  onRemoveMessageTag,
  onUpdateMessageCategory,
  sendingMessage = false,
  uploadingFile = false,
  connectionStatus = 'disconnected'
}: EnhancedChatWindowProps) {
  const [messageInput, setMessageInput] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const [showSmartReplies, setShowSmartReplies] = useState(false);
  const [replyToMessage, setReplyToMessage] = useState<Message | null>(null);
  const [showEmojiPicker, setShowEmojiPicker] = useState(false);
  const [selectedFiles, setSelectedFiles] = useState<File[]>([]);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [showFilePreview, setShowFilePreview] = useState(false);
  
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const messageInputRef = useRef<HTMLTextAreaElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const typingTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  
  const { toast } = useToast();

  // Auto-scroll to bottom when new messages arrive
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  // Focus message input when conversation changes
  useEffect(() => {
    if (conversation && messageInputRef.current) {
      messageInputRef.current.focus();
    }
  }, [conversation]);

  // Handle message input changes and typing indicators
  const handleInputChange = useCallback((value: string) => {
    setMessageInput(value);
    
    if (conversation && onStartTyping && onStopTyping) {
      if (value.trim() && !isTyping) {
        setIsTyping(true);
        onStartTyping(conversation.id);
      } else if (!value.trim() && isTyping) {
        setIsTyping(false);
        onStopTyping(conversation.id);
      }
      
      // Auto-stop typing after 3 seconds of inactivity
      if (typingTimeoutRef.current) {
        clearTimeout(typingTimeoutRef.current);
      }
      
      typingTimeoutRef.current = setTimeout(() => {
        if (isTyping) {
          setIsTyping(false);
          onStopTyping(conversation.id);
        }
      }, 3000);
    }

    // Show smart replies if message is short
    setShowSmartReplies(value.length > 0 && value.length < 20 && smartReplies.length > 0);
  }, [conversation, isTyping, onStartTyping, onStopTyping, smartReplies.length]);

  // Send message handler
  const handleSendMessage = useCallback(async () => {
    if (!conversation || !messageInput.trim() && selectedFiles.length === 0) return;

    const content = messageInput.trim();
    const files = [...selectedFiles];
    
    // Clear input immediately for better UX
    setMessageInput('');
    setSelectedFiles([]);
    setReplyToMessage(null);
    setShowSmartReplies(false);
    setShowFilePreview(false);
    
    if (isTyping && onStopTyping) {
      setIsTyping(false);
      onStopTyping(conversation.id);
    }

    try {
      const options: any = {};
      
      if (files.length > 0) {
        options.attachments = files;
        options.messageType = 'attachment';
      }
      
      if (replyToMessage) {
        options.replyTo = replyToMessage.id;
      }

      const result = await onSendMessage(conversation.id, content, options);
      
      if (!result) {
        // Restore input on failure
        setMessageInput(content);
        setSelectedFiles(files);
      }
    } catch (error) {
      console.error('Error sending message:', error);
      setMessageInput(content);
      setSelectedFiles(files);
    }
  }, [conversation, messageInput, selectedFiles, replyToMessage, isTyping, onSendMessage, onStopTyping]);

  // Handle Enter key press
  const handleKeyPress = useCallback((e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  }, [handleSendMessage]);

  // File upload handlers
  const handleFileSelect = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (files.length > 0) {
      setSelectedFiles(prev => [...prev, ...files]);
      setShowFilePreview(true);
      
      // Clear the input so the same file can be selected again
      e.target.value = '';
    }
  }, []);

  const handleFileUpload = useCallback(async (file: File) => {
    if (!conversation || !onUploadFile) return;

    try {
      setUploadProgress(0);
      
      // Dynamically import upload utilities only when needed
      const { validateFile, processFileForUpload } = await import('@/utils/fileUploadHelpers');
      
      // Validate file before upload
      const validationResult = validateFile(file);
      if (!validationResult.isValid) {
        toast({
          title: "Invalid file",
          description: validationResult.error,
          variant: "destructive",
        });
        return null;
      }

      // Process file (compress images, etc.)
      const processedFile = await processFileForUpload(file);
      
      // Simulate upload progress (in real implementation, this would come from the upload API)
      const progressInterval = setInterval(() => {
        setUploadProgress(prev => {
          if (prev >= 90) {
            clearInterval(progressInterval);
            return prev;
          }
          return prev + 10;
        });
      }, 100);

      const result = await onUploadFile(processedFile, conversation.id);
      
      clearInterval(progressInterval);
      setUploadProgress(100);
      
      setTimeout(() => setUploadProgress(0), 1000);

      if (result) {
        toast({
          title: "File uploaded",
          description: `${file.name} uploaded successfully`,
        });
      }
      
      return result;
    } catch (error) {
      setUploadProgress(0);
      console.error('Upload error:', error);
      toast({
        title: "Upload failed",
        description: error instanceof Error ? error.message : "Please try again",
        variant: "destructive",
      });
    }
  }, [conversation, onUploadFile, toast]);

  const removeSelectedFile = useCallback((index: number) => {
    setSelectedFiles(prev => prev.filter((_, i) => i !== index));
  }, []);

  // Smart reply handler
  const handleQuickReply = useCallback((reply: string) => {
    setMessageInput(reply);
    setShowSmartReplies(false);
    messageInputRef.current?.focus();
  }, []);

  // Message action handlers
  const handleReplyToMessage = useCallback((message: Message) => {
    setReplyToMessage(message);
    messageInputRef.current?.focus();
  }, []);

  const handleCopyMessage = useCallback(async (message: Message) => {
    try {
      await navigator.clipboard.writeText(message.content);
      toast({
        title: "Message copied",
        description: "Message content copied to clipboard",
      });
    } catch (error) {
      console.error('Copy failed:', error);
      toast({
        title: "Copy failed",
        description: "Could not copy message to clipboard",
        variant: "destructive",
      });
    }
  }, [toast]);

  // Helper functions
  const getCRMIcon = (type: CRMContext['type']) => {
    switch (type) {
      case 'client': return UserCheck;
      case 'property': return Home;
      case 'deal': return HandHeart;
      case 'appointment': return Calendar;
      default: return Building2;
    }
  };

  const formatMessageTime = (timestamp: string) => {
    const date = new Date(timestamp);
    if (isToday(date)) {
      return format(date, 'HH:mm');
    } else if (isYesterday(date)) {
      return `Yesterday ${format(date, 'HH:mm')}`;
    } else {
      return format(date, 'MMM dd, HH:mm');
    }
  };

  const getFileIcon = (type: string) => {
    if (type.startsWith('image/')) return ImageIcon;
    if (type.startsWith('video/')) return Video;
    return FileText;
  };

  // Group messages by date
  const messageGroups = useMemo(() => {
    const groups: { date: string; messages: Message[] }[] = [];
    
    messages.forEach(message => {
      const date = format(new Date(message.timestamp), 'yyyy-MM-dd');
      const existingGroup = groups.find(group => group.date === date);
      
      if (existingGroup) {
        existingGroup.messages.push(message);
      } else {
        groups.push({ date, messages: [message] });
      }
    });
    
    return groups;
  }, [messages]);

  const emojis = ['👍', '❤️', '😊', '😢', '😮', '😡', '🎉', '🔥'];

  if (!conversation) {
    return (
      <div className="flex-1 flex items-center justify-center bg-gray-50">
        <div className="text-center space-y-4">
          <MessageCircle className="h-16 w-16 text-gray-400 mx-auto" />
          <div>
            <h3 className="text-lg font-medium text-gray-900">Select a conversation</h3>
            <p className="text-gray-500">Choose a conversation from the list to start messaging</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <TooltipProvider>
      <div className="flex-1 flex flex-col h-full">
        {/* Chat Header */}
        <motion.div
          initial={{ y: -20, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          className="p-4 border-b bg-white flex items-center justify-between"
        >
          <div className="flex items-center gap-3">
            <div className="relative">
              <Avatar className="h-10 w-10">
                <AvatarFallback className={`${
                  conversation.is_group 
                    ? 'bg-purple-100 text-purple-700' 
                    : 'bg-blue-100 text-blue-700'
                }`}>
                  {conversation.is_group ? (
                    <Users className="h-5 w-5" />
                  ) : (
                    conversation.participant_names.find(name => name !== 'You')?.charAt(0) || 'U'
                  )}
                </AvatarFallback>
              </Avatar>
              
              {/* Connection status indicator */}
              <div className={`absolute -bottom-1 -right-1 h-3 w-3 rounded-full border-2 border-white ${
                connectionStatus === 'connected' ? 'bg-green-500' : 
                connectionStatus === 'reconnecting' ? 'bg-yellow-500' : 'bg-red-500'
              }`} />
            </div>
            
            <div className="flex-1">
              <h2 className="font-medium text-gray-900">
                {conversation.is_group 
                  ? conversation.title || 'Group Chat'
                  : conversation.participant_names.find(name => name !== 'You') || 'Unknown'
                }
              </h2>
              <div className="flex items-center gap-2 text-sm text-gray-500">
                {typingUsers.length > 0 ? (
                  <span className="text-blue-600">
                    {typingUsers.join(', ')} {typingUsers.length === 1 ? 'is' : 'are'} typing...
                  </span>
                ) : (
                  <span>
                    {conversation.is_group ? `${conversation.participant_names.length} members` : 'Direct message'}
                  </span>
                )}
                {conversation.unread_count > 0 && (
                  <Badge variant="secondary">{conversation.unread_count} unread</Badge>
                )}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {/* Action buttons */}
            <Tooltip>
              <TooltipTrigger asChild>
                <Button variant="ghost" size="sm" className="h-8 w-8 p-0">
                  <Phone className="h-4 w-4" />
                </Button>
              </TooltipTrigger>
              <TooltipContent>Voice call</TooltipContent>
            </Tooltip>

            <Tooltip>
              <TooltipTrigger asChild>
                <Button variant="ghost" size="sm" className="h-8 w-8 p-0">
                  <VideoIcon className="h-4 w-4" />
                </Button>
              </TooltipTrigger>
              <TooltipContent>Video call</TooltipContent>
            </Tooltip>

            <Tooltip>
              <TooltipTrigger asChild>
                <Button variant="ghost" size="sm" className="h-8 w-8 p-0">
                  <Download className="h-4 w-4" />
                </Button>
              </TooltipTrigger>
              <TooltipContent>Export conversation</TooltipContent>
            </Tooltip>

            <Popover>
              <PopoverTrigger asChild>
                <Button variant="ghost" size="sm" className="h-8 w-8 p-0">
                  <MoreHorizontal className="h-4 w-4" />
                </Button>
              </PopoverTrigger>
              <PopoverContent className="w-56" align="end">
                <div className="space-y-1">
                  <Button 
                    variant="ghost" 
                    size="sm" 
                    className="w-full justify-start gap-2"
                    onClick={() => onPinConversation?.(conversation.id, !conversation.pinned)}
                  >
                    <Pin className="h-4 w-4" />
                    {conversation.pinned ? 'Unpin' : 'Pin'} conversation
                  </Button>
                  <Button 
                    variant="ghost" 
                    size="sm" 
                    className="w-full justify-start gap-2"
                    onClick={() => onArchiveConversation?.(conversation.id, !conversation.is_archived)}
                  >
                    <Archive className="h-4 w-4" />
                    {conversation.is_archived ? 'Unarchive' : 'Archive'} conversation
                  </Button>
                </div>
              </PopoverContent>
            </Popover>
          </div>
        </motion.div>

        {/* CRM Context Card */}
        {conversation.crm_context && (
          <motion.div
            initial={{ y: -10, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            className="mx-4 mt-4"
          >
            <Card>
              <CardContent className="p-3">
                <div className="flex items-center gap-3">
                  <div className="p-2 rounded-lg bg-blue-50">
                    {React.createElement(getCRMIcon(conversation.crm_context.type), {
                      className: "h-4 w-4 text-blue-600"
                    })}
                  </div>
                  <div className="flex-1">
                    <h4 className="font-medium text-sm">{conversation.crm_context.title}</h4>
                    <p className="text-xs text-gray-500 capitalize">{conversation.crm_context.type}</p>
                  </div>
                  <Button variant="outline" size="sm">
                    <Eye className="h-3 w-3 mr-1" />
                    View
                  </Button>
                </div>
              </CardContent>
            </Card>
          </motion.div>
        )}

        {/* Reply Context */}
        {replyToMessage && (
          <motion.div
            initial={{ y: -10, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            className="mx-4 mt-2"
          >
            <Card>
              <CardContent className="p-3">
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-1">
                      <Reply className="h-3 w-3 text-gray-500" />
                      <span className="text-xs font-medium text-gray-700">
                        Replying to {replyToMessage.sender_name}
                      </span>
                    </div>
                    <p className="text-sm text-gray-600 line-clamp-2">{replyToMessage.content}</p>
                  </div>
                  <Button
                    variant="ghost"
                    size="sm"
                    className="h-6 w-6 p-0"
                    onClick={() => setReplyToMessage(null)}
                  >
                    <X className="h-3 w-3" />
                  </Button>
                </div>
              </CardContent>
            </Card>
          </motion.div>
        )}

        {/* Messages Container */}
        <div className="flex-1 overflow-y-auto p-4 space-y-4">
          <AnimatePresence>
            {messageGroups.map((group, groupIndex) => (
              <div key={group.date}>
                {/* Date Separator */}
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  className="flex items-center justify-center my-4"
                >
                  <div className="bg-gray-100 px-3 py-1 rounded-full">
                    <span className="text-xs text-gray-500">
                      {isToday(new Date(group.date)) ? 'Today' :
                       isYesterday(new Date(group.date)) ? 'Yesterday' :
                       format(new Date(group.date), 'MMMM dd, yyyy')}
                    </span>
                  </div>
                </motion.div>

                {/* Messages for this date */}
                {group.messages.map((message, messageIndex) => {
                  const isCurrentUser = message.sender_name === 'You';
                  return (
                    <motion.div
                      key={message.id}
                      initial={{ opacity: 0, y: 20 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: (groupIndex * 0.1) + (messageIndex * 0.05) }}
                      className={`flex items-end gap-2 max-w-[85%] ${
                        isCurrentUser ? 'flex-row-reverse ml-auto' : 'flex-row'
                      }`}
                    >
                      {!isCurrentUser && (
                        <Avatar className="h-8 w-8">
                          <AvatarFallback className="text-xs">
                            {message.sender_name.charAt(0)}
                          </AvatarFallback>
                        </Avatar>
                      )}

                      <div className="group relative">
                        <div className={`rounded-2xl px-4 py-2 ${
                          isCurrentUser
                            ? 'bg-blue-500 text-white rounded-br-md'
                            : 'bg-gray-100 text-gray-900 rounded-bl-md'
                        }`}>
                          {/* Reply reference */}
                          {message.reply_to && (
                            <div className={`mb-2 pb-2 border-b ${
                              isCurrentUser ? 'border-blue-400' : 'border-gray-300'
                            }`}>
                              <div className="flex items-center gap-1 opacity-75">
                                <Reply className="h-3 w-3" />
                                <span className="text-xs">Reply</span>
                              </div>
                            </div>
                          )}

                          {/* Group sender name */}
                          {conversation.is_group && !isCurrentUser && (
                            <p className="text-xs font-medium mb-1 opacity-75">
                              {message.sender_name}
                            </p>
                          )}

                          {/* Message content */}
                          <p className="whitespace-pre-wrap break-words">{message.content}</p>

                          {/* Attachments */}
                          {message.attachments && message.attachments.length > 0 && (
                            <div className="mt-2 space-y-2">
                              {message.attachments.map((attachment, index) => {
                                const Icon = getFileIcon(attachment.type);
                                return (
                                  <div key={index} className={`flex items-center gap-2 p-2 rounded ${
                                    isCurrentUser ? 'bg-blue-400' : 'bg-gray-200'
                                  }`}>
                                    <Icon className="h-4 w-4" />
                                    <span className="text-sm truncate">{attachment.name}</span>
                                    <Button variant="ghost" size="sm" className="h-6 w-6 p-0">
                                      <Download className="h-3 w-3" />
                                    </Button>
                                  </div>
                                );
                              })}
                            </div>
                          )}

                          {/* Message tags */}
                          {message.tags && message.tags.length > 0 && (
                            <div className="flex flex-wrap gap-1 mt-2">
                              {message.tags.map((tag, index) => (
                                <Badge key={index} variant="outline" className="text-xs h-5">
                                  {tag}
                                </Badge>
                              ))}
                            </div>
                          )}

                          {/* Message timestamp and status */}
                          <div className={`flex items-center gap-1 mt-1 ${
                            isCurrentUser ? 'text-blue-100' : 'text-gray-500'
                          }`}>
                            <span className="text-xs">{formatMessageTime(message.timestamp)}</span>
                            {isCurrentUser && (
                              <div className="text-xs">
                                {message.is_read ? (
                                  <CheckCheck className="h-3 w-3" />
                                ) : (
                                  <Check className="h-3 w-3" />
                                )}
                              </div>
                            )}
                          </div>
                        </div>

                        {/* Message Actions Menu */}
                        <div className="absolute top-0 right-0 opacity-0 group-hover:opacity-100 transition-opacity">
                          <Popover>
                            <PopoverTrigger asChild>
                              <Button variant="ghost" size="sm" className="h-6 w-6 p-0">
                                <MoreHorizontal className="h-3 w-3" />
                              </Button>
                            </PopoverTrigger>
                            <PopoverContent className="w-48" align="end">
                              <div className="space-y-1">
                                <Button 
                                  variant="ghost" 
                                  size="sm" 
                                  className="w-full justify-start gap-2"
                                  onClick={() => handleReplyToMessage(message)}
                                >
                                  <Reply className="h-4 w-4" />
                                  Reply
                                </Button>
                                <Button 
                                  variant="ghost" 
                                  size="sm" 
                                  className="w-full justify-start gap-2"
                                  onClick={() => handleCopyMessage(message)}
                                >
                                  <Copy className="h-4 w-4" />
                                  Copy
                                </Button>
                                {isCurrentUser && (
                                  <Button 
                                    variant="ghost" 
                                    size="sm" 
                                    className="w-full justify-start gap-2"
                                  >
                                    <Edit3 className="h-4 w-4" />
                                    Edit
                                  </Button>
                                )}
                              </div>
                            </PopoverContent>
                          </Popover>
                        </div>

                        {/* Quick reactions */}
                        <div className="absolute -bottom-2 left-4 opacity-0 group-hover:opacity-100 transition-opacity">
                          <div className="flex gap-1 bg-white rounded-full shadow-md p-1">
                            {emojis.slice(0, 3).map((emoji) => (
                              <Button
                                key={emoji}
                                variant="ghost"
                                size="sm"
                                className="h-6 w-6 p-0 text-xs hover:bg-gray-100"
                              >
                                {emoji}
                              </Button>
                            ))}
                          </div>
                        </div>
                      </div>
                    </motion.div>
                  );
                })}
              </div>
            ))}
          </AnimatePresence>

          {/* Typing Indicators */}
          {typingUsers.length > 0 && (
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 10 }}
              className="flex items-center gap-2"
            >
              <Avatar className="h-6 w-6">
                <AvatarFallback className="text-xs">
                  {typingUsers[0].charAt(0)}
                </AvatarFallback>
              </Avatar>
              <div className="bg-gray-100 rounded-lg px-3 py-2">
                <div className="flex space-x-1">
                  <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" />
                  <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '0.1s' }} />
                  <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '0.2s' }} />
                </div>
              </div>
            </motion.div>
          )}

          {/* Sending Indicator */}
          {sendingMessage && (
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="flex items-center gap-2 justify-end"
            >
              <div className="bg-blue-100 rounded-lg px-3 py-2 flex items-center gap-2">
                <Loader2 className="h-3 w-3 animate-spin text-blue-600" />
                <span className="text-xs text-blue-600">Sending...</span>
              </div>
            </motion.div>
          )}

          <div ref={messagesEndRef} />
        </div>

        {/* File Preview */}
        {showFilePreview && selectedFiles.length > 0 && (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="mx-4 mb-2"
          >
            <Card>
              <CardContent className="p-3">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-sm font-medium">Selected files ({selectedFiles.length})</span>
                  <Button
                    variant="ghost"
                    size="sm"
                    className="h-6 w-6 p-0"
                    onClick={() => setShowFilePreview(false)}
                  >
                    <X className="h-3 w-3" />
                  </Button>
                </div>
                <div className="space-y-2">
                  {selectedFiles.map((file, index) => {
                    const Icon = getFileIcon(file.type);
                    return (
                      <div key={index} className="flex items-center gap-2 p-2 bg-gray-50 rounded">
                        <Icon className="h-4 w-4 text-gray-500" />
                        <span className="text-sm flex-1 truncate">{file.name}</span>
                        <span className="text-xs text-gray-500">
                          {(file.size / 1024 / 1024).toFixed(1)} MB
                        </span>
                        <Button
                          variant="ghost"
                          size="sm"
                          className="h-6 w-6 p-0"
                          onClick={() => removeSelectedFile(index)}
                        >
                          <X className="h-3 w-3" />
                        </Button>
                      </div>
                    );
                  })}
                </div>
                {uploadProgress > 0 && (
                  <div className="mt-2">
                    <Progress value={uploadProgress} className="h-2" />
                    <span className="text-xs text-gray-500">{uploadProgress}% uploaded</span>
                  </div>
                )}
              </CardContent>
            </Card>
          </motion.div>
        )}

        {/* Smart Replies */}
        {showSmartReplies && smartReplies.length > 0 && (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="mx-4 mb-2"
          >
            <div className="flex flex-wrap gap-2">
              {smartReplies.map((reply, index) => (
                <Button
                  key={index}
                  variant="outline"
                  size="sm"
                  className="text-xs"
                  onClick={() => handleQuickReply(reply)}
                >
                  {reply}
                </Button>
              ))}
            </div>
          </motion.div>
        )}

        {/* Message Input */}
        <motion.div
          initial={{ y: 20, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          className="p-4 border-t bg-white"
        >
          <div className="flex items-end gap-3">
            {/* Attachment button */}
            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  variant="ghost"
                  size="sm"
                  className="h-9 w-9 p-0"
                  onClick={() => fileInputRef.current?.click()}
                  disabled={uploadingFile}
                >
                  {uploadingFile ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Paperclip className="h-4 w-4" />
                  )}
                </Button>
              </TooltipTrigger>
              <TooltipContent>Attach file</TooltipContent>
            </Tooltip>

            {/* Hidden file input */}
            <input
              ref={fileInputRef}
              type="file"
              multiple
              className="hidden"
              onChange={handleFileSelect}
              accept="image/*,video/*,.pdf,.doc,.docx,.txt"
            />

            {/* Message input */}
            <div className="flex-1 relative">
              <Textarea
                ref={messageInputRef}
                placeholder="Type a message..."
                value={messageInput}
                onChange={(e) => handleInputChange(e.target.value)}
                onKeyPress={handleKeyPress}
                className="min-h-[44px] max-h-32 resize-none pr-20 py-3"
                disabled={sendingMessage}
              />
              
              <div className="absolute right-2 bottom-2 flex items-center gap-1">
                {/* Emoji picker */}
                <Popover open={showEmojiPicker} onOpenChange={setShowEmojiPicker}>
                  <PopoverTrigger asChild>
                    <Button variant="ghost" size="sm" className="h-6 w-6 p-0">
                      <Smile className="h-3 w-3" />
                    </Button>
                  </PopoverTrigger>
                  <PopoverContent className="w-80" align="end">
                    <div className="grid grid-cols-8 gap-2 p-2">
                      {emojis.map((emoji) => (
                        <Button
                          key={emoji}
                          variant="ghost"
                          size="sm"
                          className="h-8 w-8 p-0 text-lg hover:bg-gray-100"
                          onClick={() => {
                            setMessageInput(prev => prev + emoji);
                            setShowEmojiPicker(false);
                          }}
                        >
                          {emoji}
                        </Button>
                      ))}
                    </div>
                  </PopoverContent>
                </Popover>

                {/* Voice message button */}
                <Tooltip>
                  <TooltipTrigger asChild>
                    <Button variant="ghost" size="sm" className="h-6 w-6 p-0">
                      <Mic className="h-3 w-3" />
                    </Button>
                  </TooltipTrigger>
                  <TooltipContent>Voice message</TooltipContent>
                </Tooltip>
              </div>
            </div>

            {/* Send button */}
            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  onClick={handleSendMessage}
                  disabled={(!messageInput.trim() && selectedFiles.length === 0) || sendingMessage}
                  className="h-9 w-9 p-0 rounded-full"
                >
                  {sendingMessage ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Send className="h-4 w-4" />
                  )}
                </Button>
              </TooltipTrigger>
              <TooltipContent>Send message (Enter)</TooltipContent>
            </Tooltip>
          </div>

          {/* Connection status */}
          {connectionStatus !== 'connected' && (
            <div className="flex items-center justify-center mt-2">
              <div className={`flex items-center gap-2 px-3 py-1 rounded-full text-xs ${
                connectionStatus === 'reconnecting' 
                  ? 'bg-yellow-100 text-yellow-700' 
                  : 'bg-red-100 text-red-700'
              }`}>
                <AlertCircle className="h-3 w-3" />
                {connectionStatus === 'reconnecting' ? 'Reconnecting...' : 'Disconnected'}
              </div>
            </div>
          )}
        </motion.div>
      </div>
    </TooltipProvider>
  );
}
