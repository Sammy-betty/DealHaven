// WebSocket Server for Real-time Messages
const { Server } = require('socket.io');
const jwt = require('jsonwebtoken');

class MessageSocketServer {
  constructor(httpServer) {
    this.io = new Server(httpServer, {
      cors: {
        origin: process.env.CLIENT_URL || "http://localhost:3000",
        methods: ["GET", "POST"],
        credentials: true
      }
    });
    
    this.userSockets = new Map(); // userId -> socketId
    this.conversationUsers = new Map(); // conversationId -> Set of userIds
    this.typingUsers = new Map(); // conversationId -> Map of userId -> timeout
    
    this.setupMiddleware();
    this.setupEventHandlers();
  }

  setupMiddleware() {
    // Authentication middleware
    this.io.use((socket, next) => {
      try {
        const token = socket.handshake.auth.token || socket.handshake.query.token;
        
        if (!token) {
          return next(new Error('Authentication token required'));
        }
        
        // In real app, verify JWT token
        // const decoded = jwt.verify(token, process.env.JWT_SECRET);
        // For demo, just parse user info from token
        const user = { id: 'user-1', name: 'Current User' }; // Mock user
        
        socket.userId = user.id;
        socket.userName = user.name;
        
        next();
      } catch (error) {
        console.error('Socket authentication error:', error);
        next(new Error('Invalid authentication token'));
      }
    });
  }

  setupEventHandlers() {
    this.io.on('connection', (socket) => {
      console.log(`User ${socket.userName} connected (${socket.id})`);
      
      // Store user socket mapping
      this.userSockets.set(socket.userId, socket.id);
      
      // Notify others that user is online
      socket.broadcast.emit('user_online', { userId: socket.userId });
      
      // Join user to their conversation rooms
      this.joinUserConversations(socket);
      
      // Handle typing events
      socket.on('typing_start', (data) => {
        this.handleTypingStart(socket, data);
      });
      
      socket.on('typing_stop', (data) => {
        this.handleTypingStop(socket, data);
      });
      
      // Handle message events
      socket.on('message_sent', (data) => {
        this.handleMessageSent(socket, data);
      });
      
      // Handle conversation events
      socket.on('join_conversation', (data) => {
        this.handleJoinConversation(socket, data);
      });
      
      socket.on('leave_conversation', (data) => {
        this.handleLeaveConversation(socket, data);
      });
      
      // Handle presence updates
      socket.on('update_presence', (data) => {
        this.handlePresenceUpdate(socket, data);
      });
      
      // Handle disconnection
      socket.on('disconnect', () => {
        this.handleDisconnect(socket);
      });
      
      // Handle connection errors
      socket.on('error', (error) => {
        console.error(`Socket error for user ${socket.userName}:`, error);
      });
    });
  }

  async joinUserConversations(socket) {
    try {
      // In real app, fetch user's conversations from database
      const userConversations = [
        'conv-1', 'conv-2' // Mock conversation IDs
      ];
      
      for (const conversationId of userConversations) {
        socket.join(conversationId);
        
        // Track users in conversation
        if (!this.conversationUsers.has(conversationId)) {
          this.conversationUsers.set(conversationId, new Set());
        }
        this.conversationUsers.get(conversationId).add(socket.userId);
      }
      
      console.log(`User ${socket.userName} joined ${userConversations.length} conversations`);
    } catch (error) {
      console.error('Error joining user conversations:', error);
    }
  }

  handleTypingStart(socket, data) {
    try {
      const { conversationId } = data;
      
      if (!conversationId) {
        return socket.emit('error', { message: 'Conversation ID required' });
      }
      
      // Clear existing typing timeout
      const conversationTyping = this.typingUsers.get(conversationId) || new Map();
      const existingTimeout = conversationTyping.get(socket.userId);
      if (existingTimeout) {
        clearTimeout(existingTimeout);
      }
      
      // Set auto-stop timeout (5 seconds)
      const timeout = setTimeout(() => {
        this.handleTypingStop(socket, { conversationId });
      }, 5000);
      
      conversationTyping.set(socket.userId, timeout);
      this.typingUsers.set(conversationId, conversationTyping);
      
      // Broadcast typing start to other users in conversation
      socket.to(conversationId).emit('typing_start', {
        conversationId,
        userId: socket.userId,
        userName: socket.userName,
        timestamp: new Date().toISOString()
      });
      
      console.log(`User ${socket.userName} started typing in ${conversationId}`);
    } catch (error) {
      console.error('Error handling typing start:', error);
      socket.emit('error', { message: 'Failed to process typing indicator' });
    }
  }

  handleTypingStop(socket, data) {
    try {
      const { conversationId } = data;
      
      if (!conversationId) {
        return socket.emit('error', { message: 'Conversation ID required' });
      }
      
      // Clear typing timeout
      const conversationTyping = this.typingUsers.get(conversationId);
      if (conversationTyping) {
        const timeout = conversationTyping.get(socket.userId);
        if (timeout) {
          clearTimeout(timeout);
          conversationTyping.delete(socket.userId);
          
          if (conversationTyping.size === 0) {
            this.typingUsers.delete(conversationId);
          }
        }
      }
      
      // Broadcast typing stop to other users in conversation
      socket.to(conversationId).emit('typing_stop', {
        conversationId,
        userId: socket.userId,
        userName: socket.userName,
        timestamp: new Date().toISOString()
      });
      
      console.log(`User ${socket.userName} stopped typing in ${conversationId}`);
    } catch (error) {
      console.error('Error handling typing stop:', error);
      socket.emit('error', { message: 'Failed to process typing indicator' });
    }
  }

  handleMessageSent(socket, data) {
    try {
      const { conversationId, message } = data;
      
      if (!conversationId || !message) {
        return socket.emit('error', { message: 'Conversation ID and message required' });
      }
      
      // Stop typing for this user
      this.handleTypingStop(socket, { conversationId });
      
      // Broadcast message to other users in conversation
      socket.to(conversationId).emit('message_received', {
        ...message,
        timestamp: new Date().toISOString()
      });
      
      // Update conversation activity
      socket.to(conversationId).emit('conversation_updated', {
        id: conversationId,
        last_message: message,
        updated_at: new Date().toISOString()
      });
      
      console.log(`Message sent by ${socket.userName} in ${conversationId}`);
    } catch (error) {
      console.error('Error handling message sent:', error);
      socket.emit('error', { message: 'Failed to process message' });
    }
  }

  handleJoinConversation(socket, data) {
    try {
      const { conversationId } = data;
      
      if (!conversationId) {
        return socket.emit('error', { message: 'Conversation ID required' });
      }
      
      socket.join(conversationId);
      
      // Track user in conversation
      if (!this.conversationUsers.has(conversationId)) {
        this.conversationUsers.set(conversationId, new Set());
      }
      this.conversationUsers.get(conversationId).add(socket.userId);
      
      // Notify others in conversation
      socket.to(conversationId).emit('user_joined_conversation', {
        conversationId,
        userId: socket.userId,
        userName: socket.userName,
        timestamp: new Date().toISOString()
      });
      
      console.log(`User ${socket.userName} joined conversation ${conversationId}`);
    } catch (error) {
      console.error('Error joining conversation:', error);
      socket.emit('error', { message: 'Failed to join conversation' });
    }
  }

  handleLeaveConversation(socket, data) {
    try {
      const { conversationId } = data;
      
      if (!conversationId) {
        return socket.emit('error', { message: 'Conversation ID required' });
      }
      
      socket.leave(conversationId);
      
      // Remove user from conversation tracking
      const conversationUserSet = this.conversationUsers.get(conversationId);
      if (conversationUserSet) {
        conversationUserSet.delete(socket.userId);
        if (conversationUserSet.size === 0) {
          this.conversationUsers.delete(conversationId);
        }
      }
      
      // Stop typing if user was typing
      this.handleTypingStop(socket, { conversationId });
      
      // Notify others in conversation
      socket.to(conversationId).emit('user_left_conversation', {
        conversationId,
        userId: socket.userId,
        userName: socket.userName,
        timestamp: new Date().toISOString()
      });
      
      console.log(`User ${socket.userName} left conversation ${conversationId}`);
    } catch (error) {
      console.error('Error leaving conversation:', error);
      socket.emit('error', { message: 'Failed to leave conversation' });
    }
  }

  handlePresenceUpdate(socket, data) {
    try {
      const { status } = data; // 'online', 'away', 'busy', 'offline'
      
      // Broadcast presence update to all connected users
      socket.broadcast.emit('user_presence_updated', {
        userId: socket.userId,
        userName: socket.userName,
        status,
        timestamp: new Date().toISOString()
      });
      
      console.log(`User ${socket.userName} updated presence to ${status}`);
    } catch (error) {
      console.error('Error updating presence:', error);
      socket.emit('error', { message: 'Failed to update presence' });
    }
  }

  handleDisconnect(socket) {
    try {
      console.log(`User ${socket.userName} disconnected (${socket.id})`);
      
      // Remove from user sockets mapping
      this.userSockets.delete(socket.userId);
      
      // Clean up typing indicators
      for (const [conversationId, typingMap] of this.typingUsers.entries()) {
        const timeout = typingMap.get(socket.userId);
        if (timeout) {
          clearTimeout(timeout);
          typingMap.delete(socket.userId);
          
          // Notify others that user stopped typing
          socket.to(conversationId).emit('typing_stop', {
            conversationId,
            userId: socket.userId,
            userName: socket.userName,
            timestamp: new Date().toISOString()
          });
        }
        
        if (typingMap.size === 0) {
          this.typingUsers.delete(conversationId);
        }
      }
      
      // Remove from conversation user tracking
      for (const [conversationId, userSet] of this.conversationUsers.entries()) {
        userSet.delete(socket.userId);
        if (userSet.size === 0) {
          this.conversationUsers.delete(conversationId);
        }
      }
      
      // Notify others that user is offline
      socket.broadcast.emit('user_offline', { 
        userId: socket.userId,
        timestamp: new Date().toISOString()
      });
    } catch (error) {
      console.error('Error handling disconnect:', error);
    }
  }

  // Utility methods for external use
  sendMessageToUser(userId, event, data) {
    const socketId = this.userSockets.get(userId);
    if (socketId) {
      this.io.to(socketId).emit(event, data);
      return true;
    }
    return false;
  }

  sendMessageToConversation(conversationId, event, data, excludeUserId = null) {
    const socket = excludeUserId ? this.io.to(conversationId).except(this.userSockets.get(excludeUserId)) : this.io.to(conversationId);
    socket.emit(event, data);
  }

  getOnlineUsers() {
    return Array.from(this.userSockets.keys());
  }

  getConversationUsers(conversationId) {
    return this.conversationUsers.get(conversationId) || new Set();
  }

  isUserOnline(userId) {
    return this.userSockets.has(userId);
  }

  getUsersTypingInConversation(conversationId) {
    const typingMap = this.typingUsers.get(conversationId);
    return typingMap ? Array.from(typingMap.keys()) : [];
  }
}

module.exports = MessageSocketServer;
