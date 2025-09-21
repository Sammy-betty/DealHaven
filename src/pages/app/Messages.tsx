import { useState, useMemo } from "react";
import { motion } from "framer-motion";
import { useNavigate } from "react-router-dom";
import { Seo } from "@/components/seo/Seo";
import { Card } from "@/components/ui/card";
import { useMessages } from "@/hooks/useMessages";
import { ConversationList } from "@/components/messages/ConversationList";
import { EnhancedChatWindow } from "@/components/messages/EnhancedChatWindow";
import { MobileMessagesLayout } from "@/components/messages/MobileMessagesLayout";
import { MessagesErrorBoundary, useMessageErrors } from "@/components/messages/MessagesErrorBoundary";
import { MessageCircle, Users, Loader2 } from "lucide-react";

export default function Messages() {
  const navigate = useNavigate();
  const { error: messageError, handleApiError, clearError } = useMessageErrors();
  
  const { 
    conversations, 
    messages,
    loading, 
    error,
    currentConversation,
    setCurrentConversation,
    sendMessage,
    createConversation,
    uploadFile,
    searchConversations,
    getMessagesByConversation,
    filters,
    sortBy,
    updateFilters,
    setSortBy,
    pinConversation,
    archiveConversation,
    onlineUsers,
    typingUsers,
    startTyping,
    stopTyping,
    sendingMessage,
    uploadingFile,
    connectionStatus,
    addMessageTag,
    updateMessageCategory,
    loadConversations
  } = useMessages();

  const currentConversationData = useMemo(() => {
    return conversations.find(conv => conv.id === currentConversation) || null;
  }, [conversations, currentConversation]);

  const currentMessages = useMemo(() => {
    return currentConversation ? getMessagesByConversation(currentConversation) : [];
  }, [currentConversation, getMessagesByConversation]);

  const handleConversationSelect = (conversationId: string) => {
    setCurrentConversation(conversationId);
  };

  const handleSendMessage = (conversationId: string, content: string) => {
    sendMessage(conversationId, content);
  };

  const handleRetry = () => {
    clearError();
    loadConversations();
  };

  const handleRefresh = () => {
    window.location.reload();
  };

  const handleGoHome = () => {
    navigate('/app');
  };

  const handleOpenSettings = () => {
    navigate('/app/settings');
  };

  // Convert error string to MessageError object
  const messageErrorObj = error ? {
    type: error.includes('Unable to connect') ? 'network' as const : 
          error.includes('Authentication') ? 'auth' as const : 
          error.includes('server') ? 'server' as const : 'unknown' as const,
    message: error,
    timestamp: new Date(),
    retryable: true
  } : null;

  if (loading && !error) {
    return (
      <div className="flex items-center justify-center h-[calc(100vh-200px)]">
        <div className="flex flex-col items-center gap-4">
          <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
          <div className="text-muted-foreground">Loading messages...</div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex items-center justify-center h-[calc(100vh-200px)]">
        <div className="text-center">
          <MessageCircle className="h-16 w-16 text-muted-foreground mx-auto mb-4" />
          <h3 className="text-lg font-medium text-gray-900 mb-2">
            Failed to load messages
          </h3>
          <p className="text-muted-foreground">
            {typeof error === 'string' ? error : 'An unexpected error occurred'}
          </p>
        </div>
      </div>
    );
  }

  return (
    <>
      <Seo 
        title="Messages | DealHaven CRM" 
        description="Communicate with clients and team members in real-time." 
        canonicalPath="/app/messages" 
      />
      
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold">Messages</h1>
          <p className="text-muted-foreground">
            Stay connected with your clients and team
          </p>
        </div>
      </div>

      {/* Error Boundary */}
      <MessagesErrorBoundary
        error={messageErrorObj}
        loading={loading}
        connectionStatus={connectionStatus}
        onRetry={handleRetry}
        onRefresh={handleRefresh}
        onGoHome={handleGoHome}
        onOpenSettings={handleOpenSettings}
      />

      {/* Messages Interface */}
      {!error && (
        <motion.div
          initial={{ y: 20, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ duration: 0.3 }}
          className="h-[calc(100vh-200px)]"
        >
        {/* Desktop Layout */}
        <div className="hidden md:block h-full">
          <Card className="h-full overflow-hidden">
            <div className="flex h-full">
              {/* Conversations Sidebar */}
              <div className="w-80 border-r bg-white">
                <ConversationList
                  conversations={conversations}
                  currentConversation={currentConversation}
                  onConversationSelect={handleConversationSelect}
                  onSearch={(query) => {
                    searchConversations(query);
                    return [];
                  }}
                  filters={filters}
                  sortBy={sortBy}
                  onUpdateFilters={updateFilters}
                  onSetSortBy={setSortBy}
                  onPinConversation={pinConversation}
                  onArchiveConversation={archiveConversation}
                  onlineUsers={onlineUsers}
                  typingUsers={typingUsers}
                />
              </div>

              {/* Chat Area */}
              <div className="flex-1 bg-gray-50">
                <EnhancedChatWindow
                  conversation={currentConversationData}
                  messages={currentMessages}
                  onSendMessage={async (conversationId, content, options) => {
                    handleSendMessage(conversationId, content);
                    return null;
                  }}
                  onUploadFile={uploadFile}
                  typingUsers={currentConversation ? typingUsers[currentConversation] : []}
                  onlineUsers={onlineUsers}
                  smartReplies={currentConversation ? [] : []} // Will be populated by useMessages
                  onStartTyping={startTyping}
                  onStopTyping={stopTyping}
                  onPinConversation={pinConversation}
                  onArchiveConversation={archiveConversation}
                  onAddMessageTag={addMessageTag}
                  onRemoveMessageTag={addMessageTag}
                  onUpdateMessageCategory={updateMessageCategory}
                  sendingMessage={sendingMessage}
                  uploadingFile={uploadingFile}
                  connectionStatus={connectionStatus}
                />
              </div>
            </div>
          </Card>
        </div>

        {/* Mobile Layout */}
        <div className="md:hidden h-full">
          <MobileMessagesLayout
            conversations={conversations}
            currentConversation={currentConversation}
            messages={currentMessages}
            onConversationSelect={handleConversationSelect}
            onSendMessage={async (conversationId, content, options) => {
              handleSendMessage(conversationId, content);
              return null;
            }}
            onSearch={(query) => {
              searchConversations(query);
              return [];
            }}
            filters={filters}
            sortBy={sortBy}
            onUpdateFilters={updateFilters}
            onSetSortBy={setSortBy}
            onPinConversation={pinConversation}
            onArchiveConversation={archiveConversation}
            onlineUsers={onlineUsers}
            typingUsers={typingUsers}
            onAddMessageTag={addMessageTag}
            onUpdateMessageCategory={updateMessageCategory}
          />
        </div>
      </motion.div>
      )}

      {/* Quick Stats Footer */}
      <motion.div
        initial={{ y: 20, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ duration: 0.3, delay: 0.1 }}
        className="mt-6"
      >
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <Card className="p-4">
            <div className="flex items-center gap-3">
              <div className="h-10 w-10 rounded-lg bg-blue-100 flex items-center justify-center">
                <MessageCircle className="h-5 w-5 text-blue-600" />
              </div>
              <div>
                <p className="text-sm font-medium text-muted-foreground">Total Conversations</p>
                <p className="text-2xl font-bold">{conversations.length}</p>
              </div>
            </div>
          </Card>

          <Card className="p-4">
            <div className="flex items-center gap-3">
              <div className="h-10 w-10 rounded-lg bg-green-100 flex items-center justify-center">
                <Users className="h-5 w-5 text-green-600" />
              </div>
              <div>
                <p className="text-sm font-medium text-muted-foreground">Active Chats</p>
                <p className="text-2xl font-bold">
                  {conversations.filter(conv => conv.last_message && 
                    new Date(conv.last_message.timestamp).getTime() > Date.now() - 24 * 60 * 60 * 1000
                  ).length}
                </p>
              </div>
            </div>
          </Card>

          <Card className="p-4">
            <div className="flex items-center gap-3">
              <div className="h-10 w-10 rounded-lg bg-orange-100 flex items-center justify-center">
                <MessageCircle className="h-5 w-5 text-orange-600" />
              </div>
              <div>
                <p className="text-sm font-medium text-muted-foreground">Unread Messages</p>
                <p className="text-2xl font-bold">
                  {conversations.reduce((sum, conv) => sum + conv.unread_count, 0)}
                </p>
              </div>
            </div>
          </Card>
        </div>
      </motion.div>

      {/* Mobile Responsive Overlay */}
      {currentConversation && (
        <div className="md:hidden fixed inset-0 bg-white z-50">
          <div className="h-full">
            <EnhancedChatWindow
              conversation={currentConversationData}
              messages={currentMessages}
              onSendMessage={async (conversationId, content, options) => {
                handleSendMessage(conversationId, content);
                return null;
              }}
              onUploadFile={uploadFile}
              sendingMessage={sendingMessage}
              uploadingFile={uploadingFile}
              connectionStatus={connectionStatus}
            />
          </div>
          <button
            onClick={() => setCurrentConversation(null)}
            className="absolute top-4 left-4 p-2 rounded-lg bg-gray-100 hover:bg-gray-200 transition-colors"
          >
            ← Back
          </button>
        </div>
      )}
    </>
  );
}
