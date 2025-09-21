// Backend API Endpoints for Messages (Node.js/Express example)
const express = require('express');
const multer = require('multer');
const { body, validationResult } = require('express-validator');
const router = express.Router();

// Configure multer for file uploads
const storage = multer.memoryStorage();
const upload = multer({ 
  storage,
  limits: { 
    fileSize: 10 * 1024 * 1024 // 10MB limit
  },
  fileFilter: (req, file, cb) => {
    // Allow specific file types
    const allowedTypes = ['image/', 'video/', 'application/pdf', 'text/', 'application/msword'];
    const isAllowed = allowedTypes.some(type => file.mimetype.startsWith(type));
    cb(null, isAllowed);
  }
});

// Mock database (replace with real database in production)
let conversations = [
  {
    id: 'conv-1',
    title: null,
    participant_ids: ['user-1', 'user-jennifer'],
    participant_names: ['You', 'Jennifer Martinez'],
    is_group: false,
    created_at: new Date(Date.now() - 86400000).toISOString(),
    updated_at: new Date(Date.now() - 3600000).toISOString(),
    unread_count: 1,
    crm_context: {
      type: 'property',
      id: 'prop-123',
      title: 'Downtown Condo - 123 Main St',
      details: { price: '$450,000', bedrooms: 2, bathrooms: 2 }
    },
    is_archived: false,
    priority: 'high',
    tags: ['urgent', 'property-inquiry'],
    pinned: false
  }
];

let messages = [
  {
    id: 'msg-1',
    conversation_id: 'conv-1',
    sender_id: 'user-jennifer',
    sender_name: 'Jennifer Martinez',
    content: 'Hi! I\'m interested in the downtown condo listing. Could we schedule a viewing for this weekend?',
    timestamp: new Date(Date.now() - 7200000).toISOString(),
    is_read: true,
    message_type: 'text',
    created_at: new Date(Date.now() - 7200000).toISOString(),
    category: 'inquiry',
    tags: ['property-inquiry', 'viewing']
  }
];

// Middleware for authentication
const authenticateUser = (req, res, next) => {
  const token = req.headers.authorization?.replace('Bearer ', '');
  if (!token) {
    return res.status(401).json({ error: 'Authentication required' });
  }
  
  // In real app, verify JWT token
  req.user = { id: 'user-1', name: 'Current User' };
  next();
};

// GET /api/conversations - List conversations
router.get('/conversations', authenticateUser, (req, res) => {
  try {
    const { search, priority, crmType, category, unreadOnly, limit = 50, offset = 0 } = req.query;
    
    let filtered = [...conversations];
    
    // Apply filters
    if (search) {
      const searchLower = search.toLowerCase();
      filtered = filtered.filter(conv => 
        conv.participant_names.some(name => name.toLowerCase().includes(searchLower)) ||
        conv.title?.toLowerCase().includes(searchLower)
      );
    }
    
    if (priority) {
      filtered = filtered.filter(conv => conv.priority === priority);
    }
    
    if (crmType) {
      filtered = filtered.filter(conv => conv.crm_context?.type === crmType);
    }
    
    if (unreadOnly === 'true') {
      filtered = filtered.filter(conv => conv.unread_count > 0);
    }
    
    // Add last message to each conversation
    filtered = filtered.map(conv => {
      const lastMessage = messages
        .filter(msg => msg.conversation_id === conv.id)
        .sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime())[0];
      
      return { ...conv, last_message: lastMessage };
    });
    
    // Sort by latest activity
    filtered.sort((a, b) => {
      const aTime = a.last_message ? new Date(a.last_message.timestamp) : new Date(a.created_at);
      const bTime = b.last_message ? new Date(b.last_message.timestamp) : new Date(b.created_at);
      return bTime.getTime() - aTime.getTime();
    });
    
    // Pagination
    const total = filtered.length;
    const paginatedResults = filtered.slice(offset, offset + parseInt(limit));
    
    res.json({
      success: true,
      data: {
        items: paginatedResults,
        total,
        page: Math.floor(offset / limit) + 1,
        pageSize: parseInt(limit),
        hasMore: offset + parseInt(limit) < total
      }
    });
  } catch (error) {
    console.error('Error fetching conversations:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// POST /api/conversations - Create new conversation
router.post('/conversations', 
  authenticateUser,
  [
    body('participantIds').isArray().withMessage('Participant IDs must be an array'),
    body('isGroup').isBoolean().withMessage('isGroup must be boolean'),
    body('title').optional().isString(),
    body('priority').optional().isIn(['low', 'medium', 'high'])
  ],
  (req, res) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ error: 'Validation failed', details: errors.array() });
      }
      
      const { participantIds, title, isGroup, crmContext, priority = 'medium' } = req.body;
      
      const newConversation = {
        id: `conv-${Date.now()}`,
        title,
        participant_ids: [...participantIds, req.user.id],
        participant_names: ['You', ...participantIds.map(id => `User ${id}`)], // In real app, fetch names
        is_group: isGroup,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
        unread_count: 0,
        crm_context: crmContext,
        is_archived: false,
        priority,
        tags: [],
        pinned: false
      };
      
      conversations.unshift(newConversation);
      
      res.status(201).json({
        success: true,
        data: newConversation,
        message: 'Conversation created successfully'
      });
    } catch (error) {
      console.error('Error creating conversation:', error);
      res.status(500).json({ error: 'Internal server error' });
    }
  }
);

// GET /api/messages/:conversationId - Get messages for conversation
router.get('/messages/:conversationId', authenticateUser, (req, res) => {
  try {
    const { conversationId } = req.params;
    const { limit = 50, offset = 0 } = req.query;
    
    // Verify user has access to this conversation
    const conversation = conversations.find(conv => 
      conv.id === conversationId && conv.participant_ids.includes(req.user.id)
    );
    
    if (!conversation) {
      return res.status(404).json({ error: 'Conversation not found' });
    }
    
    const conversationMessages = messages
      .filter(msg => msg.conversation_id === conversationId)
      .sort((a, b) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime());
    
    const total = conversationMessages.length;
    const paginatedMessages = conversationMessages.slice(
      Math.max(0, total - offset - parseInt(limit)), 
      total - offset
    );
    
    res.json({
      success: true,
      data: {
        items: paginatedMessages,
        total,
        page: Math.floor(offset / limit) + 1,
        pageSize: parseInt(limit),
        hasMore: offset + parseInt(limit) < total
      }
    });
  } catch (error) {
    console.error('Error fetching messages:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// POST /api/messages - Send new message
router.post('/messages',
  upload.array('attachments', 5), // Allow up to 5 attachments
  authenticateUser,
  [
    body('conversationId').isString().notEmpty(),
    body('content').isString(),
    body('messageType').optional().isIn(['text', 'attachment', 'rich']),
    body('category').optional().isIn(['inquiry', 'offer', 'follow-up', 'general']),
    body('replyTo').optional().isString(),
    body('tags').optional().isArray()
  ],
  async (req, res) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ error: 'Validation failed', details: errors.array() });
      }
      
      const { conversationId, content, messageType = 'text', category = 'general', replyTo, tags } = req.body;
      const files = req.files;
      
      // Verify conversation exists and user has access
      const conversation = conversations.find(conv => 
        conv.id === conversationId && conv.participant_ids.includes(req.user.id)
      );
      
      if (!conversation) {
        return res.status(404).json({ error: 'Conversation not found' });
      }
      
      // Process file attachments
      let attachments = [];
      if (files && files.length > 0) {
        attachments = files.map((file, index) => ({
          id: `att-${Date.now()}-${index}`,
          name: file.originalname,
          type: file.mimetype,
          size: file.size,
          url: `/uploads/${Date.now()}-${file.originalname}` // In real app, save to storage and return URL
        }));
      }
      
      const newMessage = {
        id: `msg-${Date.now()}`,
        conversation_id: conversationId,
        sender_id: req.user.id,
        sender_name: req.user.name,
        content: content || '',
        timestamp: new Date().toISOString(),
        is_read: true, // Sender has read their own message
        message_type: messageType,
        created_at: new Date().toISOString(),
        attachments,
        category,
        tags: tags ? JSON.parse(tags) : [],
        reply_to: replyTo
      };
      
      messages.push(newMessage);
      
      // Update conversation
      const convIndex = conversations.findIndex(conv => conv.id === conversationId);
      if (convIndex !== -1) {
        conversations[convIndex] = {
          ...conversations[convIndex],
          last_message: newMessage,
          updated_at: newMessage.timestamp
        };
      }
      
      // In real app, emit WebSocket event to other participants
      // io.to(conversationId).emit('message_received', newMessage);
      
      res.status(201).json({
        success: true,
        data: newMessage,
        message: 'Message sent successfully'
      });
    } catch (error) {
      console.error('Error sending message:', error);
      res.status(500).json({ error: 'Internal server error' });
    }
  }
);

// POST /api/messages/:conversationId/read - Mark messages as read
router.post('/messages/:conversationId/read', authenticateUser, (req, res) => {
  try {
    const { conversationId } = req.params;
    const { messageIds } = req.body;
    
    // Verify user has access to conversation
    const conversation = conversations.find(conv => 
      conv.id === conversationId && conv.participant_ids.includes(req.user.id)
    );
    
    if (!conversation) {
      return res.status(404).json({ error: 'Conversation not found' });
    }
    
    // Mark messages as read
    if (messageIds && messageIds.length > 0) {
      messages.forEach(msg => {
        if (messageIds.includes(msg.id) && msg.conversation_id === conversationId) {
          msg.is_read = true;
        }
      });
    } else {
      // Mark all messages in conversation as read
      messages.forEach(msg => {
        if (msg.conversation_id === conversationId) {
          msg.is_read = true;
        }
      });
    }
    
    // Update conversation unread count
    const convIndex = conversations.findIndex(conv => conv.id === conversationId);
    if (convIndex !== -1) {
      conversations[convIndex].unread_count = 0;
    }
    
    res.json({
      success: true,
      data: true,
      message: 'Messages marked as read'
    });
  } catch (error) {
    console.error('Error marking messages as read:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// GET /api/messages/search - Search messages
router.get('/messages/search', authenticateUser, (req, res) => {
  try {
    const { q: query, conversationId } = req.query;
    
    if (!query) {
      return res.status(400).json({ error: 'Search query is required' });
    }
    
    let searchResults = messages.filter(msg => {
      const hasAccess = conversations.some(conv => 
        conv.id === msg.conversation_id && conv.participant_ids.includes(req.user.id)
      );
      
      if (!hasAccess) return false;
      
      if (conversationId && msg.conversation_id !== conversationId) {
        return false;
      }
      
      return msg.content.toLowerCase().includes(query.toLowerCase());
    });
    
    // Sort by relevance/timestamp
    searchResults.sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
    
    res.json({
      success: true,
      data: searchResults.slice(0, 100) // Limit results
    });
  } catch (error) {
    console.error('Error searching messages:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// POST /api/files/upload - Upload file
router.post('/files/upload', 
  upload.single('file'),
  authenticateUser,
  (req, res) => {
    try {
      if (!req.file) {
        return res.status(400).json({ error: 'No file uploaded' });
      }
      
      const { conversationId } = req.body;
      
      // In real app, save file to cloud storage (AWS S3, etc.)
      const attachment = {
        id: `att-${Date.now()}`,
        name: req.file.originalname,
        type: req.file.mimetype,
        size: req.file.size,
        url: `/uploads/${Date.now()}-${req.file.originalname}`
      };
      
      res.json({
        success: true,
        data: attachment,
        message: 'File uploaded successfully'
      });
    } catch (error) {
      console.error('Error uploading file:', error);
      res.status(500).json({ error: 'Internal server error' });
    }
  }
);

// Typing indicator endpoints
router.post('/conversations/:conversationId/typing/start', authenticateUser, (req, res) => {
  try {
    const { conversationId } = req.params;
    
    // In real app, emit WebSocket event
    // io.to(conversationId).emit('typing_start', {
    //   conversationId,
    //   userId: req.user.id,
    //   userName: req.user.name
    // });
    
    res.json({ success: true, data: true });
  } catch (error) {
    console.error('Error starting typing:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

router.post('/conversations/:conversationId/typing/stop', authenticateUser, (req, res) => {
  try {
    const { conversationId } = req.params;
    
    // In real app, emit WebSocket event
    // io.to(conversationId).emit('typing_stop', {
    //   conversationId,
    //   userId: req.user.id,
    //   userName: req.user.name
    // });
    
    res.json({ success: true, data: true });
  } catch (error) {
    console.error('Error stopping typing:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Error handling middleware
router.use((error, req, res, next) => {
  console.error('API Error:', error);
  
  if (error instanceof multer.MulterError) {
    if (error.code === 'LIMIT_FILE_SIZE') {
      return res.status(400).json({ error: 'File too large. Maximum size is 10MB.' });
    }
    if (error.code === 'LIMIT_FILE_COUNT') {
      return res.status(400).json({ error: 'Too many files. Maximum is 5 files.' });
    }
  }
  
  res.status(500).json({ error: 'Internal server error' });
});

module.exports = router;
