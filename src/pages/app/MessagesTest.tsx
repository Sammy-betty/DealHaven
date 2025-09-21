// Messages Test Page - Development Testing Interface
import React from 'react';
import { Seo } from "@/components/seo/Seo";
import { MessagesTestSuite } from "@/components/messages/MessagesTestSuite";

export default function MessagesTest() {
  return (
    <>
      <Seo 
        title="Messages Test Suite | DealHaven CRM" 
        description="Comprehensive testing interface for Messages functionality" 
        canonicalPath="/app/messages/test" 
      />
      
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold">Messages Test Suite</h1>
          <p className="text-muted-foreground">
            Comprehensive testing interface for all Messages functionality
          </p>
        </div>

        <MessagesTestSuite />
      </div>
    </>
  );
}
