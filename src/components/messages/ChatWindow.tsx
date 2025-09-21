// Enhanced Chat Window Component
import React, { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { useToast } from '@/hooks/use-toast';
import { Conversation, Message, CRMContext } from '@/hooks/useMessages';
import { MessageTagging } from './MessageTagging';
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
  Clock
} from 'lucide-react';
import { format, isToday, isYesterday } from 'date-fns';

interface ChatWindowProps {
  conversation: Conversation | null;
  messages: Message[];
  onSendMessage: (conversationId: string, content: string, options?: any) => void;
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
}

export function ChatWindow({ 
  conversation, 
  messages, 
  onSendMessage,
  typingUsers = [],
  onlineUsers = new Set(),
  smartReplies = [],
  onStartTyping,
  onStopTyping,
  onPinConversation,
  onArchiveConversation,
  onAddMessageTag,
  onRemoveMessageTag,
  onUpdateMessageCategory
}: ChatWindowProps) {
  const [messageInput, setMessageInput] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const [showSmartReplies, setShowSmartReplies] = useState(false);
  const [replyToMessage, setReplyToMessage] = useState<Message | null>(null);
  const [showEmojiPicker, setShowEmojiPicker] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const messagesContainerRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const typingTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const { toast } = useToast();

  // Auto-scroll to bottom when new messages arrive
  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  // Auto-focus textarea when conversation changes
  useEffect(() => {
    if (conversation && textareaRef.current) {
      textareaRef.current.focus();
    }
  }, [conversation]);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  const handleSendMessage = () => {
    if (!messageInput.trim() || !conversation) return;

    setIsTyping(true);
    
    // Send message with enhanced options
    onSendMessage(conversation.id, messageInput.trim(), {
      replyTo: replyToMessage?.id,
      category: 'general'
    });
    
    setMessageInput('');
    setReplyToMessage(null);
    setShowSmartReplies(false);
    
    // Stop typing indicator
    if (onStopTyping) {
      onStopTyping(conversation.id);
    }
    
    // Reset typing indicator after a short delay
    setTimeout(() => setIsTyping(false), 500);
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  };

  const handleExportPDF = async () => {
    if (!conversation || messages.length === 0) return;

    try {
      toast({
        title: "Generating PDF",
        description: "Creating conversation export...",
      });

      const { jsPDF } = await import('jspdf');
      
      const doc = new jsPDF();
      const pageWidth = doc.internal.pageSize.getWidth();
      const margin = 20;
      let yPosition = margin;

      const addText = (text: string, x: number, y: number, options: any = {}) => {
        try {
          doc.text(String(text || ''), x, y, options);
        } catch (error) {
          console.warn('Text addition failed:', error);
          doc.text('Error displaying text', x, y, options);
        }
      };

      // Header
      doc.setFontSize(18);
      doc.setFont('helvetica', 'bold');
      addText('Conversation Export', pageWidth / 2, yPosition, { align: 'center' });
      yPosition += 15;

      // Conversation details
      doc.setFontSize(12);
      doc.setFont('helvetica', 'normal');
      const participantNames = conversation.participant_names.filter(name => name !== 'You').join(', ');
      addText(`Participants: ${participantNames}`, margin, yPosition);
      yPosition += 8;
      
      const dateRange = messages.length > 0 
        ? `${format(new Date(messages[0].timestamp), 'MMM d, yyyy')} - ${format(new Date(messages[messages.length - 1].timestamp), 'MMM d, yyyy')}`
        : format(new Date(), 'MMM d, yyyy');
      addText(`Date Range: ${dateRange}`, margin, yPosition);
      yPosition += 8;
      
      addText(`Total Messages: ${messages.length}`, margin, yPosition);
      yPosition += 15;

      // Messages
      doc.setFontSize(10);
      messages.forEach((message, index) => {
        if (yPosition > 250) {
          doc.addPage();
          yPosition = margin;
        }

        // Message timestamp and sender
        const timestamp = format(new Date(message.timestamp), 'MMM d, yyyy h:mm a');
        doc.setFont('helvetica', 'bold');
        addText(`${message.sender_name} - ${timestamp}`, margin, yPosition);
        yPosition += 6;

        // Message content
        doc.setFont('helvetica', 'normal');
        const splitContent = doc.splitTextToSize(message.content, pageWidth - margin * 2);
        doc.text(splitContent, margin, yPosition);
        yPosition += splitContent.length * 4 + 8;
      });

      // Footer
      const finalY = doc.internal.pageSize.getHeight() - 20;
      doc.setFontSize(8);
      addText('Generated by DealHaven CRM', pageWidth / 2, finalY, { align: 'center' });

      const fileName = `conversation_${participantNames.replace(/[^a-zA-Z0-9]/g, '_')}_${format(new Date(), 'yyyy-MM-dd')}.pdf`;
      doc.save(fileName);

      toast({
        title: "Export Complete",
        description: `Downloaded ${fileName}`,
      });

    } catch (error) {
      console.error('PDF export failed:', error);
      toast({
        title: "Export Failed",
        description: "Could not generate PDF. Please try again.",
        variant: "destructive",
      });
    }
  };

  const formatMessageTimestamp = (timestamp: string) => {
    const date = new Date(timestamp);
    
    if (isToday(date)) {
      return format(date, 'h:mm a');
    }
    
    if (isYesterday(date)) {
      return `Yesterday ${format(date, 'h:mm a')}`;
    }
    
    return format(date, 'MMM d, h:mm a');
  };

  const getMessageGrouping = (messages: Message[]) => {
    const groups: { date: string; messages: Message[] }[] = [];
    let currentGroup: { date: string; messages: Message[] } | null = null;

    messages.forEach(message => {
      const messageDate = format(new Date(message.timestamp), 'yyyy-MM-dd');
      
      if (!currentGroup || currentGroup.date !== messageDate) {
        currentGroup = { date: messageDate, messages: [message] };
        groups.push(currentGroup);
      } else {
        currentGroup.messages.push(message);
      }
    });

    return groups;
  };

  const formatDateSeparator = (dateString: string) => {
    const date = new Date(dateString);
    
    if (isToday(date)) {
      return 'Today';
    }
    
    if (isYesterday(date)) {
      return 'Yesterday';
    }
    
    return format(date, 'EEEE, MMMM d, yyyy');
  };

  const getParticipantDisplay = (conversation: Conversation) => {
    if (conversation.is_group) {
      return conversation.title || 'Group Chat';
    }
    
    const otherParticipant = conversation.participant_names.find(name => name !== 'You');
    return otherParticipant || 'Unknown';
  };

  const getParticipantInitials = (senderName: string) => {
    if (senderName === 'You') return 'Y';
    
    return senderName
      .split(' ')
      .map(name => name.charAt(0))
      .join('')
      .substring(0, 2)
      .toUpperCase();
  };

  // Enhanced typing handling
  const handleTypingStart = () => {
    if (conversation && onStartTyping) {
      onStartTyping(conversation.id);
      
      // Clear existing timeout
      if (typingTimeoutRef.current) {
        clearTimeout(typingTimeoutRef.current);
      }
      
      // Set timeout to stop typing indicator
      typingTimeoutRef.current = setTimeout(() => {
        if (conversation && onStopTyping) {
          onStopTyping(conversation.id);
        }
      }, 3000);
    }
  };

  const handleInputChange = (value: string) => {
    setMessageInput(value);
    
    // Show smart replies when input is empty
    setShowSmartReplies(value.trim() === '' && smartReplies.length > 0);
    
    // Handle typing indicator
    if (value.trim() !== '' && !isTyping) {
      setIsTyping(true);
      handleTypingStart();
    } else if (value.trim() === '' && isTyping) {
      setIsTyping(false);
      if (conversation && onStopTyping) {
        onStopTyping(conversation.id);
      }
    } else if (value.trim() !== '') {
      handleTypingStart();
    }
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

  const handleQuickReply = (reply: string) => {
    setMessageInput(reply);
    setShowSmartReplies(false);
    if (textareaRef.current) {
      textareaRef.current.focus();
    }
  };

  const handleReplyToMessage = (message: Message) => {
    setReplyToMessage(message);
    if (textareaRef.current) {
      textareaRef.current.focus();
    }
  };

  const handleCopyMessage = (content: string) => {
    navigator.clipboard.writeText(content);
    toast({
      title: "Copied",
      description: "Message copied to clipboard",
    });
  };

  const emojis = ['👍', '❤️', '😊', '😂', '😢', '😮', '😡', '🎉', '👏', '🙏'];

  if (!conversation) {
    return (
      <div className="flex-1 flex items-center justify-center bg-gray-50">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-center p-8"
        >
          <MessageCircle className="h-16 w-16 text-muted-foreground mx-auto mb-4" />
          <h3 className="text-xl font-medium text-gray-900 mb-2">
            Select a conversation
          </h3>
          <p className="text-muted-foreground max-w-sm">
            Choose a conversation from the sidebar to start messaging.
          </p>
        </motion.div>
      </div>
    );
  }

  const messageGroups = getMessageGrouping(messages);

  return (
    <div className="flex-1 flex flex-col h-full">
      {/* Chat Header */}
      <motion.div 
        initial={{ y: -20, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        className="p-4 border-b bg-white flex items-center justify-between"
      >
        <div className="flex items-center gap-3">
          <Avatar className="h-10 w-10">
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
                <Users className="h-5 w-5" />
              ) : (
                getParticipantInitials(getParticipantDisplay(conversation))
              )}
            </AvatarFallback>
          </Avatar>
          
          <div>
            <h2 className="font-semibold">{getParticipantDisplay(conversation)}</h2>
            {conversation.is_group && (
              <p className="text-sm text-muted-foreground">
                {conversation.participant_names.length} participants
              </p>
            )}
          </div>
        </div>

        <div className="flex items-center gap-2">
          <Button
            variant="ghost"
            size="sm"
            onClick={handleExportPDF}
            className="text-muted-foreground hover:text-foreground"
          >
            <Download className="h-4 w-4" />
          </Button>
          <Button
            variant="ghost"
            size="sm"
            className="text-muted-foreground hover:text-foreground"
          >
            <MoreHorizontal className="h-4 w-4" />
          </Button>
        </div>
      </motion.div>

      {/* CRM Context Card */}
      {conversation.crm_context && (
        <motion.div
          initial={{ y: -10, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          className="mx-4 mt-2"
        >
          <Card className="bg-blue-50 border-blue-200">
            <CardContent className="p-3">
              <div className="flex items-center gap-3">
                <div className="h-8 w-8 rounded-lg bg-blue-100 flex items-center justify-center">
                  {React.createElement(getCRMIcon(conversation.crm_context.type), {
                    className: "h-4 w-4 text-blue-600"
                  })}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="font-medium text-blue-900 truncate">
                    {conversation.crm_context.title}
                  </div>
                  <div className="text-sm text-blue-700 capitalize">
                    {conversation.crm_context.type}
                  </div>
                </div>
                <Button variant="ghost" size="sm" className="h-8 w-8 p-0 text-blue-600">
                  <Eye className="h-4 w-4" />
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
          <Card className="bg-gray-50 border-gray-200">
            <CardContent className="p-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 flex-1 min-w-0">
                  <Reply className="h-4 w-4 text-gray-500" />
                  <div className="text-sm text-gray-600 truncate">
                    Replying to {replyToMessage.sender_name}: {replyToMessage.content}
                  </div>
                </div>
                <Button 
                  variant="ghost" 
                  size="sm" 
                  className="h-6 w-6 p-0"
                  onClick={() => setReplyToMessage(null)}
                >
                  ×
                </Button>
              </div>
            </CardContent>
          </Card>
        </motion.div>
      )}

      {/* Messages Container */}
      <div 
        ref={messagesContainerRef}
        className="flex-1 overflow-y-auto p-4 space-y-4"
      >
        <AnimatePresence>
          {messageGroups.map((group, groupIndex) => (
            <div key={group.date}>
              {/* Date Separator */}
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="flex items-center justify-center my-6"
              >
                <div className="bg-gray-100 text-gray-600 text-xs px-3 py-1 rounded-full">
                  {formatDateSeparator(group.date)}
                </div>
              </motion.div>

              {/* Messages for this date */}
              {group.messages.map((message, messageIndex) => {
                const isCurrentUser = message.sender_name === 'You';
                const globalIndex = groupIndex * 100 + messageIndex;

                return (
                  <motion.div
                    key={message.id}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.3, delay: globalIndex * 0.05 }}
                    whileHover={{ scale: 1.02 }}
                    className={`flex ${isCurrentUser ? 'justify-end' : 'justify-start'} mb-4`}
                  >
                    <div className={`flex items-end gap-2 max-w-[70%] ${
                      isCurrentUser ? 'flex-row-reverse' : 'flex-row'
                    }`}>
                      {/* Avatar (only for other users) */}
                      {!isCurrentUser && (
                        <Avatar className="h-8 w-8">
                          <AvatarImage src="" alt={message.sender_name} />
                          <AvatarFallback className="bg-gray-100 text-gray-700 text-xs">
                            {getParticipantInitials(message.sender_name)}
                          </AvatarFallback>
                        </Avatar>
                      )}

                      {/* Enhanced Message Bubble */}
                      <div className="group relative">
                        <div className={`rounded-lg px-4 py-2 ${
                          isCurrentUser
                            ? 'bg-blue-500 text-white'
                            : 'bg-gray-100 text-gray-900'
                        }`}>
                          {/* Reply reference */}
                          {message.reply_to && (
                            <div className={`text-xs mb-2 p-2 rounded border-l-2 ${
                              isCurrentUser 
                                ? 'bg-blue-400 border-blue-200' 
                                : 'bg-gray-200 border-gray-400'
                            }`}>
                              <Reply className="h-3 w-3 inline mr-1" />
                              Replying to message
                            </div>
                          )}

                          {/* Sender name (for group chats) */}
                          {conversation.is_group && !isCurrentUser && (
                            <p className="text-xs text-gray-600 mb-1 font-medium">
                              {message.sender_name}
                            </p>
                          )}
                          
                          {/* Message content */}
                          <p className="text-sm whitespace-pre-wrap break-words">
                            {message.content}
                          </p>

                          {/* Message tags */}
                          {message.tags && message.tags.length > 0 && (
                            <div className="flex gap-1 mt-2">
                              {message.tags.map((tag, index) => (
                                <Badge key={index} variant="outline" className={`text-xs px-1 py-0 ${
                                  isCurrentUser ? 'bg-blue-400 text-white border-blue-200' : ''
                                }`}>
                                  {tag}
                                </Badge>
                              ))}
                            </div>
                          )}
                          
                          {/* Timestamp and status */}
                          <div className={`flex items-center gap-1 mt-1 ${
                            isCurrentUser ? 'text-blue-100' : 'text-gray-500'
                          }`}>
                            <p className="text-xs">
                              {formatMessageTimestamp(message.timestamp)}
                            </p>
                            
                            {/* Read receipt for sent messages */}
                            {isCurrentUser && (
                              <div className="flex items-center">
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
                              <Button variant="ghost" size="sm" className="h-6 w-6 p-0 bg-white shadow-sm">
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
                                  onClick={() => handleCopyMessage(message.content)}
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
                                {(onAddMessageTag && onRemoveMessageTag && onUpdateMessageCategory) && (
                                  <div className="border-t pt-1 mt-1">
                                    <div className="flex items-center justify-center p-1">
                                      <MessageTagging
                                        message={message}
                                        onAddTag={onAddMessageTag}
                                        onRemoveTag={onRemoveMessageTag}
                                        onUpdateCategory={onUpdateMessageCategory}
                                        availableTags={messages.flatMap(m => m.tags || [])}
                                      />
                                    </div>
                                  </div>
                                )}
                              </div>
                            </PopoverContent>
                          </Popover>
                        </div>

                        {/* Quick reactions */}
                        <div className="absolute -bottom-2 left-4 opacity-0 group-hover:opacity-100 transition-opacity">
                          <div className="flex gap-1 bg-white rounded-full shadow-md p-1">
                            {['👍', '❤️', '😊'].map((emoji, index) => (
                              <Button 
                                key={index}
                                variant="ghost" 
                                size="sm" 
                                className="h-6 w-6 p-0 text-xs hover:bg-gray-100"
                                onClick={() => {
                                  toast({
                                    title: "Reaction added",
                                    description: `Added ${emoji} reaction`,
                                  });
                                }}
                              >
                                {emoji}
                              </Button>
                            ))}
                          </div>
                        </div>
                      </div>
                    </div>
                  </motion.div>
                );
              })}
            </div>
          ))}
        </AnimatePresence>

        {/* Real-time Typing Indicators */}
        {typingUsers.length > 0 && (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="flex justify-start"
          >
            <div className="bg-gray-100 rounded-lg px-4 py-2 max-w-[70%]">
              <div className="flex items-center gap-2">
                <div className="flex space-x-1">
                  <div className="w-2 h-2 bg-gray-500 rounded-full animate-pulse" />
                  <div className="w-2 h-2 bg-gray-500 rounded-full animate-pulse" style={{ animationDelay: '0.2s' }} />
                  <div className="w-2 h-2 bg-gray-500 rounded-full animate-pulse" style={{ animationDelay: '0.4s' }} />
                </div>
                <p className="text-sm text-gray-600">
                  {typingUsers.join(', ')} {typingUsers.length === 1 ? 'is' : 'are'} typing...
                </p>
              </div>
            </div>
          </motion.div>
        )}

        {/* Sending Indicator */}
        {isTyping && (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="flex justify-end"
          >
            <div className="bg-blue-500 text-white rounded-lg px-4 py-2 max-w-[70%]">
              <p className="text-sm">Sending...</p>
            </div>
          </motion.div>
        )}

        {/* Empty state for no messages */}
        {messages.length === 0 && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="flex flex-col items-center justify-center h-64 text-center"
          >
            <MessageCircle className="h-12 w-12 text-muted-foreground mb-4" />
            <h3 className="text-lg font-medium text-gray-900 mb-2">
              Start the conversation
            </h3>
            <p className="text-muted-foreground max-w-sm">
              Send a message to {getParticipantDisplay(conversation)} to get started.
            </p>
          </motion.div>
        )}

        <div ref={messagesEndRef} />
      </div>

      {/* Smart Replies */}
      {showSmartReplies && smartReplies.length > 0 && (
        <motion.div
          initial={{ y: 10, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: 10, opacity: 0 }}
          className="px-4 py-2 border-t bg-gray-50"
        >
          <div className="flex items-center gap-2 mb-2">
            <Clock className="h-4 w-4 text-gray-500" />
            <span className="text-sm text-gray-600 font-medium">Quick replies</span>
          </div>
          <div className="flex flex-wrap gap-2">
            {smartReplies.map((reply, index) => (
              <Button
                key={index}
                variant="outline"
                size="sm"
                className="text-sm"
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
          <div className="flex-1 relative">
            <Textarea
              ref={textareaRef}
              placeholder={`Message ${getParticipantDisplay(conversation)}...`}
              value={messageInput}
              onChange={(e) => handleInputChange(e.target.value)}
              onKeyPress={handleKeyPress}
              className="min-h-[44px] max-h-32 resize-none pr-20"
              rows={1}
            />
            
            <div className="absolute right-2 bottom-2 flex items-center gap-1">
              {/* Emoji Picker */}
              <Popover open={showEmojiPicker} onOpenChange={setShowEmojiPicker}>
                <PopoverTrigger asChild>
                  <Button
                    variant="ghost"
                    size="sm"
                    className="h-8 w-8 p-0 text-muted-foreground hover:text-foreground"
                  >
                    <Smile className="h-4 w-4" />
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-64" align="end">
                  <div className="space-y-2">
                    <h4 className="font-medium">Emojis</h4>
                    <div className="grid grid-cols-5 gap-2">
                      {emojis.map((emoji, index) => (
                        <Button
                          key={index}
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
                  </div>
                </PopoverContent>
              </Popover>
              
              {/* File Attachment */}
              <Popover>
                <PopoverTrigger asChild>
                  <Button
                    variant="ghost"
                    size="sm"
                    className="h-8 w-8 p-0 text-muted-foreground hover:text-foreground"
                  >
                    <Paperclip className="h-4 w-4" />
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-48" align="end">
                  <div className="space-y-1">
                    <Button variant="ghost" size="sm" className="w-full justify-start gap-2">
                      <Paperclip className="h-4 w-4" />
                      Choose File
                    </Button>
                    <Button variant="ghost" size="sm" className="w-full justify-start gap-2">
                      <Calendar className="h-4 w-4" />
                      Schedule Message
                    </Button>
                  </div>
                </PopoverContent>
              </Popover>
            </div>
          </div>
          
          <motion.div
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
          >
            <Button
              onClick={handleSendMessage}
              disabled={!messageInput.trim() || isTyping}
              className="h-11 px-6"
            >
              <Send className="h-4 w-4" />
            </Button>
          </motion.div>
        </div>
      </motion.div>
    </div>
  );
}
