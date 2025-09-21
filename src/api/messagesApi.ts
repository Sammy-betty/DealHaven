// Messages API Service Layer
import { Message, Conversation, CRMContext, Attachment } from '@/hooks/useMessages';

// API Configuration - Vite Environment Variables
const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:3001/api';
const WS_URL = import.meta.env.VITE_WS_URL || 'ws://localhost:3001';

// Types for API requests/responses
export interface SendMessageRequest {
  conversationId: string;
  content: string;
  messageType?: 'text' | 'attachment' | 'rich';
  attachments?: File[];
  replyTo?: string;
  category?: 'inquiry' | 'offer' | 'follow-up' | 'general';
  tags?: string[];
  scheduledFor?: Date;
}

export interface CreateConversationRequest {
  participantIds: string[];
  title?: string;
  isGroup: boolean;
  crmContext?: CRMContext;
  priority?: 'low' | 'medium' | 'high';
}

export interface ConversationsQueryParams {
  search?: string;
  priority?: string;
  crmType?: string;
  category?: string;
  unreadOnly?: boolean;
  limit?: number;
  offset?: number;
}

export interface ApiResponse<T> {
  success: boolean;
  data: T;
  error?: string;
  message?: string;
}

export interface PaginatedResponse<T> {
  items: T[];
  total: number;
  page: number;
  pageSize: number;
  hasMore: boolean;
}

// API Client Class
class MessagesApiClient {
  private baseUrl: string;
  private authToken: string | null = null;
  private maxRetries: number = 3;
  private retryDelay: number = 1000; // 1 second

  constructor(baseUrl: string) {
    this.baseUrl = baseUrl;
    this.initializeAuth();
  }

  private initializeAuth() {
    // Get auth token from localStorage or session storage
    this.authToken = localStorage.getItem('auth_token') || sessionStorage.getItem('auth_token');
  }

  private getHeaders(): Record<string, string> {
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
    };
    
    if (this.authToken) {
      headers['Authorization'] = `Bearer ${this.authToken}`;
    }
    
    return headers;
  }

  private getMultipartHeaders(): Record<string, string> {
    const headers: Record<string, string> = {};
    
    if (this.authToken) {
      headers['Authorization'] = `Bearer ${this.authToken}`;
    }
    
    return headers;
  }

  private async handleResponse<T>(response: Response): Promise<ApiResponse<T>> {
    try {
      const data = await response.json();
      
      if (!response.ok) {
        let errorMessage = data.error || 'An error occurred';
        
        // Provide more specific error messages based on status code
        switch (response.status) {
          case 401:
            errorMessage = 'Authentication required. Please log in again.';
            break;
          case 403:
            errorMessage = 'Access denied. You don\'t have permission for this action.';
            break;
          case 404:
            errorMessage = 'Resource not found. The requested item may have been deleted.';
            break;
          case 429:
            errorMessage = 'Too many requests. Please wait a moment and try again.';
            break;
          case 500:
            errorMessage = 'Server error. Please try again later.';
            break;
          case 502:
          case 503:
          case 504:
            errorMessage = 'Service temporarily unavailable. Please try again later.';
            break;
        }
        
        return {
          success: false,
          data: null as T,
          error: errorMessage,
          message: data.message
        };
      }
      
      return {
        success: true,
        data: data.data || data,
        message: data.message
      };
    } catch (error) {
      // Handle JSON parsing errors or network errors
      let errorMessage = 'Network error';
      
      if (error instanceof TypeError && error.message.includes('fetch')) {
        errorMessage = 'Unable to connect to server. Please check your internet connection.';
      } else if (error instanceof SyntaxError) {
        errorMessage = 'Invalid response from server. Please try again.';
      }
      
      return {
        success: false,
        data: null as T,
        error: errorMessage
      };
    }
  }

  private async retryRequest<T>(
    requestFn: () => Promise<Response>, 
    retries: number = this.maxRetries
  ): Promise<Response> {
    try {
      const response = await requestFn();
      
      // Retry on specific status codes (500, 502, 503, 504)
      if ((response.status >= 500 && response.status <= 504) && retries > 0) {
        console.log(`Request failed with status ${response.status}, retrying... (${this.maxRetries - retries + 1}/${this.maxRetries})`);
        await new Promise(resolve => setTimeout(resolve, this.retryDelay * (this.maxRetries - retries + 1)));
        return this.retryRequest(requestFn, retries - 1);
      }
      
      return response;
    } catch (error) {
      // Retry on network errors
      if (retries > 0 && (error instanceof TypeError || error instanceof Error && error.message.includes('fetch'))) {
        console.log(`Network error, retrying... (${this.maxRetries - retries + 1}/${this.maxRetries})`);
        await new Promise(resolve => setTimeout(resolve, this.retryDelay * (this.maxRetries - retries + 1)));
        return this.retryRequest(requestFn, retries - 1);
      }
      
      throw error;
    }
  }

  // Conversations API
  async getConversations(params?: ConversationsQueryParams): Promise<ApiResponse<PaginatedResponse<Conversation>>> {
    const searchParams = new URLSearchParams();
    
    if (params) {
      Object.entries(params).forEach(([key, value]) => {
        if (value !== undefined && value !== null) {
          searchParams.append(key, value.toString());
        }
      });
    }
    
    const url = `${this.baseUrl}/conversations${searchParams.toString() ? `?${searchParams.toString()}` : ''}`;
    
    try {
      const response = await this.retryRequest(() => 
        fetch(url, {
          method: 'GET',
          headers: this.getHeaders(),
        })
      );
      
      return this.handleResponse<PaginatedResponse<Conversation>>(response);
    } catch (error) {
      return {
        success: false,
        data: null as PaginatedResponse<Conversation>,
        error: error instanceof Error ? error.message : 'Unable to connect to server. Please check your connection and try again.'
      };
    }
  }

  async createConversation(request: CreateConversationRequest): Promise<ApiResponse<Conversation>> {
    try {
      const response = await fetch(`${this.baseUrl}/conversations`, {
        method: 'POST',
        headers: this.getHeaders(),
        body: JSON.stringify(request),
      });
      
      return this.handleResponse<Conversation>(response);
    } catch (error) {
      return {
        success: false,
        data: null as Conversation,
        error: error instanceof Error ? error.message : 'Network error'
      };
    }
  }

  async getConversation(conversationId: string): Promise<ApiResponse<Conversation>> {
    try {
      const response = await fetch(`${this.baseUrl}/conversations/${conversationId}`, {
        method: 'GET',
        headers: this.getHeaders(),
      });
      
      return this.handleResponse<Conversation>(response);
    } catch (error) {
      return {
        success: false,
        data: null as Conversation,
        error: error instanceof Error ? error.message : 'Network error'
      };
    }
  }

  async updateConversation(conversationId: string, updates: Partial<Conversation>): Promise<ApiResponse<Conversation>> {
    try {
      const response = await fetch(`${this.baseUrl}/conversations/${conversationId}`, {
        method: 'PATCH',
        headers: this.getHeaders(),
        body: JSON.stringify(updates),
      });
      
      return this.handleResponse<Conversation>(response);
    } catch (error) {
      return {
        success: false,
        data: null as Conversation,
        error: error instanceof Error ? error.message : 'Network error'
      };
    }
  }

  // Messages API
  async getMessages(conversationId: string, limit?: number, offset?: number): Promise<ApiResponse<PaginatedResponse<Message>>> {
    const searchParams = new URLSearchParams();
    if (limit) searchParams.append('limit', limit.toString());
    if (offset) searchParams.append('offset', offset.toString());
    
    const url = `${this.baseUrl}/messages/${conversationId}${searchParams.toString() ? `?${searchParams.toString()}` : ''}`;
    
    try {
      const response = await fetch(url, {
        method: 'GET',
        headers: this.getHeaders(),
      });
      
      return this.handleResponse<PaginatedResponse<Message>>(response);
    } catch (error) {
      return {
        success: false,
        data: null as PaginatedResponse<Message>,
        error: error instanceof Error ? error.message : 'Network error'
      };
    }
  }

  async sendMessage(request: SendMessageRequest): Promise<ApiResponse<Message>> {
    try {
      let response: Response;
      
      if (request.attachments && request.attachments.length > 0) {
        // Handle file uploads
        const formData = new FormData();
        formData.append('conversationId', request.conversationId);
        formData.append('content', request.content);
        formData.append('messageType', request.messageType || 'attachment');
        
        if (request.replyTo) formData.append('replyTo', request.replyTo);
        if (request.category) formData.append('category', request.category);
        if (request.tags) formData.append('tags', JSON.stringify(request.tags));
        if (request.scheduledFor) formData.append('scheduledFor', request.scheduledFor.toISOString());
        
        request.attachments.forEach((file, index) => {
          formData.append(`attachments[${index}]`, file);
        });
        
        response = await fetch(`${this.baseUrl}/messages`, {
          method: 'POST',
          headers: this.getMultipartHeaders(),
          body: formData,
        });
      } else {
        // Regular text message
        response = await fetch(`${this.baseUrl}/messages`, {
          method: 'POST',
          headers: this.getHeaders(),
          body: JSON.stringify(request),
        });
      }
      
      return this.handleResponse<Message>(response);
    } catch (error) {
      return {
        success: false,
        data: null as Message,
        error: error instanceof Error ? error.message : 'Network error'
      };
    }
  }

  async updateMessage(messageId: string, updates: Partial<Message>): Promise<ApiResponse<Message>> {
    try {
      const response = await fetch(`${this.baseUrl}/messages/${messageId}`, {
        method: 'PATCH',
        headers: this.getHeaders(),
        body: JSON.stringify(updates),
      });
      
      return this.handleResponse<Message>(response);
    } catch (error) {
      return {
        success: false,
        data: null as Message,
        error: error instanceof Error ? error.message : 'Network error'
      };
    }
  }

  async deleteMessage(messageId: string): Promise<ApiResponse<boolean>> {
    try {
      const response = await fetch(`${this.baseUrl}/messages/${messageId}`, {
        method: 'DELETE',
        headers: this.getHeaders(),
      });
      
      return this.handleResponse<boolean>(response);
    } catch (error) {
      return {
        success: false,
        data: false,
        error: error instanceof Error ? error.message : 'Network error'
      };
    }
  }

  async markAsRead(conversationId: string, messageIds?: string[]): Promise<ApiResponse<boolean>> {
    try {
      const response = await fetch(`${this.baseUrl}/messages/${conversationId}/read`, {
        method: 'POST',
        headers: this.getHeaders(),
        body: JSON.stringify({ messageIds }),
      });
      
      return this.handleResponse<boolean>(response);
    } catch (error) {
      return {
        success: false,
        data: false,
        error: error instanceof Error ? error.message : 'Network error'
      };
    }
  }

  // Search API
  async searchMessages(query: string, conversationId?: string): Promise<ApiResponse<Message[]>> {
    const searchParams = new URLSearchParams();
    searchParams.append('q', query);
    if (conversationId) searchParams.append('conversationId', conversationId);
    
    try {
      const response = await fetch(`${this.baseUrl}/messages/search?${searchParams.toString()}`, {
        method: 'GET',
        headers: this.getHeaders(),
      });
      
      return this.handleResponse<Message[]>(response);
    } catch (error) {
      return {
        success: false,
        data: [],
        error: error instanceof Error ? error.message : 'Network error'
      };
    }
  }

  // File Upload API
  async uploadFile(file: File, conversationId?: string): Promise<ApiResponse<Attachment>> {
    try {
      const formData = new FormData();
      formData.append('file', file);
      if (conversationId) formData.append('conversationId', conversationId);
      
      const response = await fetch(`${this.baseUrl}/files/upload`, {
        method: 'POST',
        headers: this.getMultipartHeaders(),
        body: formData,
      });
      
      return this.handleResponse<Attachment>(response);
    } catch (error) {
      return {
        success: false,
        data: null as Attachment,
        error: error instanceof Error ? error.message : 'Network error'
      };
    }
  }

  // Typing Indicators API
  async startTyping(conversationId: string): Promise<ApiResponse<boolean>> {
    try {
      const response = await fetch(`${this.baseUrl}/conversations/${conversationId}/typing/start`, {
        method: 'POST',
        headers: this.getHeaders(),
      });
      
      return this.handleResponse<boolean>(response);
    } catch (error) {
      return {
        success: false,
        data: false,
        error: error instanceof Error ? error.message : 'Network error'
      };
    }
  }

  async stopTyping(conversationId: string): Promise<ApiResponse<boolean>> {
    try {
      const response = await fetch(`${this.baseUrl}/conversations/${conversationId}/typing/stop`, {
        method: 'POST',
        headers: this.getHeaders(),
      });
      
      return this.handleResponse<boolean>(response);
    } catch (error) {
      return {
        success: false,
        data: false,
        error: error instanceof Error ? error.message : 'Network error'
      };
    }
  }
}

// WebSocket Manager
class WebSocketManager {
  private ws: WebSocket | null = null;
  private url: string;
  private reconnectAttempts = 0;
  private maxReconnectAttempts = 5;
  private reconnectDelay = 1000;
  private messageHandlers: Map<string, (data: any) => void> = new Map();
  private isConnecting = false;

  constructor(url: string) {
    this.url = url;
  }

  connect(token?: string): Promise<void> {
    return new Promise((resolve, reject) => {
      if (this.isConnecting || (this.ws && this.ws.readyState === WebSocket.OPEN)) {
        resolve();
        return;
      }

      this.isConnecting = true;
      const wsUrl = token ? `${this.url}?token=${token}` : this.url;
      
      try {
        this.ws = new WebSocket(wsUrl);
        
        this.ws.onopen = () => {
          console.log('WebSocket connected');
          this.isConnecting = false;
          this.reconnectAttempts = 0;
          resolve();
        };
        
        this.ws.onmessage = (event) => {
          try {
            const data = JSON.parse(event.data);
            this.handleMessage(data);
          } catch (error) {
            console.error('Error parsing WebSocket message:', error);
          }
        };
        
        this.ws.onclose = () => {
          console.log('WebSocket disconnected');
          this.isConnecting = false;
          this.scheduleReconnect();
        };
        
        this.ws.onerror = (error) => {
          console.error('WebSocket error:', error);
          this.isConnecting = false;
          reject(error);
        };
      } catch (error) {
        this.isConnecting = false;
        reject(error);
      }
    });
  }

  disconnect() {
    if (this.ws) {
      this.ws.close();
      this.ws = null;
    }
    this.reconnectAttempts = this.maxReconnectAttempts; // Prevent reconnection
  }

  private scheduleReconnect() {
    if (this.reconnectAttempts >= this.maxReconnectAttempts) {
      console.error('Max reconnection attempts reached');
      return;
    }

    this.reconnectAttempts++;
    const delay = this.reconnectDelay * Math.pow(2, this.reconnectAttempts - 1);
    
    setTimeout(() => {
      console.log(`Attempting to reconnect... (${this.reconnectAttempts}/${this.maxReconnectAttempts})`);
      this.connect();
    }, delay);
  }

  private handleMessage(data: any) {
    const { type, payload } = data;
    const handler = this.messageHandlers.get(type);
    if (handler) {
      handler(payload);
    }
  }

  subscribe(eventType: string, handler: (data: any) => void) {
    this.messageHandlers.set(eventType, handler);
  }

  unsubscribe(eventType: string) {
    this.messageHandlers.delete(eventType);
  }

  send(type: string, payload: any) {
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify({ type, payload }));
    } else {
      console.warn('WebSocket not connected. Cannot send message:', { type, payload });
    }
  }

  isConnected(): boolean {
    return this.ws !== null && this.ws.readyState === WebSocket.OPEN;
  }
}

// Singleton instances
export const messagesApi = new MessagesApiClient(API_BASE_URL);
export const wsManager = new WebSocketManager(WS_URL);

// Helper functions
export const connectWebSocket = async (token?: string) => {
  try {
    await wsManager.connect(token);
    return true;
  } catch (error) {
    console.error('Failed to connect WebSocket:', error);
    return false;
  }
};

export const disconnectWebSocket = () => {
  wsManager.disconnect();
};

// Export types
export type { ApiResponse, PaginatedResponse, SendMessageRequest, CreateConversationRequest, ConversationsQueryParams };
