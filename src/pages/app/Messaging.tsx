import { useState } from "react";
import { Seo } from "@/components/seo/Seo";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import { MessageSquare, Send, Plus, Phone, Video } from "lucide-react";

interface Message {
  id: string;
  sender: string;
  content: string;
  timestamp: Date;
  isMe: boolean;
}

interface Conversation {
  id: string;
  client_name: string;
  last_message: string;
  timestamp: Date;
  unread_count: number;
  status: "online" | "offline" | "away";
}

export default function Messaging() {
  const [selectedConversation, setSelectedConversation] = useState<string | null>("1");
  const [newMessage, setNewMessage] = useState("");

  const conversations: Conversation[] = [
    {
      id: "1",
      client_name: "Jennifer Martinez",
      last_message: "Thank you for the property details!",
      timestamp: new Date(Date.now() - 30 * 60 * 1000),
      unread_count: 2,
      status: "online"
    },
    {
      id: "2", 
      client_name: "Robert Chen",
      last_message: "When can we schedule the showing?",
      timestamp: new Date(Date.now() - 2 * 60 * 60 * 1000),
      unread_count: 1,
      status: "away"
    },
    {
      id: "3",
      client_name: "David Park",
      last_message: "I'm ready to make an offer",
      timestamp: new Date(Date.now() - 24 * 60 * 60 * 1000),
      unread_count: 0,
      status: "offline"
    }
  ];

  const messages: Message[] = [
    {
      id: "1",
      sender: "Jennifer Martinez",
      content: "Hi! I saw the listing for the downtown condo. Is it still available?",
      timestamp: new Date(Date.now() - 2 * 60 * 60 * 1000),
      isMe: false
    },
    {
      id: "2",
      sender: "Me",
      content: "Hi Jennifer! Yes, it's still available. Would you like to schedule a showing?",
      timestamp: new Date(Date.now() - 90 * 60 * 1000),
      isMe: true
    },
    {
      id: "3",
      sender: "Jennifer Martinez", 
      content: "That would be great! I'm available this weekend. Also, could you send me more details about the HOA fees?",
      timestamp: new Date(Date.now() - 60 * 60 * 1000),
      isMe: false
    },
    {
      id: "4",
      sender: "Me",
      content: "Perfect! I'll send over the HOA details and we can set up a showing for Saturday afternoon. The HOA fee is $450/month and includes amenities like gym, pool, and concierge service.",
      timestamp: new Date(Date.now() - 45 * 60 * 1000),
      isMe: true
    },
    {
      id: "5",
      sender: "Jennifer Martinez",
      content: "Thank you for the property details!",
      timestamp: new Date(Date.now() - 30 * 60 * 1000),
      isMe: false
    }
  ];

  const handleSendMessage = () => {
    if (!newMessage.trim()) return;
    // TODO: Send message logic
    setNewMessage("");
  };

  const getStatusColor = (status: Conversation["status"]) => {
    switch (status) {
      case "online": return "bg-green-500";
      case "away": return "bg-yellow-500";
      case "offline": return "bg-gray-400";
      default: return "bg-gray-400";
    }
  };

  return (
    <>
      <Seo title="Messaging | DealHaven CRM" description="In-app messages, email/SMS, threads, attachments, automation." canonicalPath="/app/messaging" />
      
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold">Messages</h1>
        <Button>
          <Plus className="h-4 w-4 mr-2" />
          New Message
        </Button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 h-[600px]">
        {/* Conversations List */}
        <Card className="lg:col-span-1">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <MessageSquare className="h-5 w-5" />
              Conversations
            </CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            <ScrollArea className="h-[500px]">
              <div className="space-y-1">
                {conversations.map((conv) => (
                  <div
                    key={conv.id}
                    className={`p-3 hover:bg-accent cursor-pointer transition-colors ${
                      selectedConversation === conv.id ? "bg-accent" : ""
                    }`}
                    onClick={() => setSelectedConversation(conv.id)}
                  >
                    <div className="flex items-start justify-between">
                      <div className="flex items-center gap-2 min-w-0 flex-1">
                        <div className="relative">
                          <div className="w-8 h-8 bg-primary/10 rounded-full flex items-center justify-center">
                            {conv.client_name.charAt(0)}
                          </div>
                          <div 
                            className={`absolute -bottom-0.5 -right-0.5 w-3 h-3 rounded-full border-2 border-white ${getStatusColor(conv.status)}`}
                          />
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="font-medium text-sm truncate">
                            {conv.client_name}
                          </div>
                          <div className="text-xs text-muted-foreground truncate">
                            {conv.last_message}
                          </div>
                        </div>
                      </div>
                      <div className="flex flex-col items-end gap-1">
                        <div className="text-xs text-muted-foreground">
                          {conv.timestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                        </div>
                        {conv.unread_count > 0 && (
                          <Badge variant="default" className="text-xs h-4 w-4 p-0 flex items-center justify-center">
                            {conv.unread_count}
                          </Badge>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </ScrollArea>
          </CardContent>
        </Card>

        {/* Message Thread */}
        <Card className="lg:col-span-2">
          {selectedConversation ? (
            <>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <CardTitle>Jennifer Martinez</CardTitle>
                  <div className="flex items-center gap-2">
                    <Button variant="outline" size="sm">
                      <Phone className="h-4 w-4" />
                    </Button>
                    <Button variant="outline" size="sm">
                      <Video className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              </CardHeader>
              <Separator />
              <CardContent className="flex flex-col h-[450px]">
                <ScrollArea className="flex-1 pr-4">
                  <div className="space-y-4 py-4">
                    {messages.map((message) => (
                      <div
                        key={message.id}
                        className={`flex ${message.isMe ? "justify-end" : "justify-start"}`}
                      >
                        <div
                          className={`max-w-[70%] p-3 rounded-lg ${
                            message.isMe
                              ? "bg-primary text-primary-foreground"
                              : "bg-muted"
                          }`}
                        >
                          <div className="text-sm">{message.content}</div>
                          <div
                            className={`text-xs mt-1 ${
                              message.isMe ? "text-primary-foreground/70" : "text-muted-foreground"
                            }`}
                          >
                            {message.timestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </ScrollArea>
                <Separator className="my-4" />
                <div className="flex items-center gap-2">
                  <Input
                    placeholder="Type your message..."
                    value={newMessage}
                    onChange={(e) => setNewMessage(e.target.value)}
                    onKeyPress={(e) => e.key === "Enter" && handleSendMessage()}
                  />
                  <Button onClick={handleSendMessage} size="sm">
                    <Send className="h-4 w-4" />
                  </Button>
                </div>
              </CardContent>
            </>
          ) : (
            <CardContent className="flex items-center justify-center h-full">
              <div className="text-center text-muted-foreground">
                <MessageSquare className="h-12 w-12 mx-auto mb-4 opacity-50" />
                <p>Select a conversation to start messaging</p>
              </div>
            </CardContent>
          )}
        </Card>
      </div>
    </>
  );
}
