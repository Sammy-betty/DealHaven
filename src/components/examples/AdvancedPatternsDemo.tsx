import React, { useState } from 'react';
import { 
  AdminOnly, 
  ManagerOrAdmin, 
  AgentOrAbove,
  useUserRole 
} from '@/components/auth/RoleGuard';
import { VirtualizedTable, VirtualizedColumn } from '@/components/primitives/VirtualizedTable';
import { DocumentPageSkeleton } from '@/components/documents/DocumentSkeleton';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import {
  Drawer,
  DrawerContent,
  DrawerDescription,
  DrawerFooter,
  DrawerHeader,
  DrawerTitle,
  DrawerTrigger,
} from '@/components/ui/drawer';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { 
  Shield, 
  Eye, 
  Edit, 
  Trash2, 
  Settings, 
  Database,
  Zap,
  Layout,
  Layers
} from 'lucide-react';

interface DemoItem {
  id: string;
  name: string;
  role: string;
  action: string;
  timestamp: string;
}

const demoData: DemoItem[] = Array.from({ length: 1000 }, (_, i) => ({
  id: `item-${i}`,
  name: `Demo Item ${i + 1}`,
  role: ['admin', 'manager', 'agent', 'viewer'][i % 4],
  action: ['create', 'read', 'update', 'delete'][i % 4],
  timestamp: new Date(Date.now() - Math.random() * 10000000000).toISOString(),
}));

export function AdvancedPatternsDemo() {
  const [selectedItem, setSelectedItem] = useState<DemoItem | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const userRole = useUserRole();

  // Simulate loading
  const handleSimulateLoading = () => {
    setIsLoading(true);
    setTimeout(() => setIsLoading(false), 3000);
  };

  // Optimistic update simulation
  const handleOptimisticUpdate = () => {
    // This would normally be handled by TanStack Query mutations
    console.log('Optimistic update triggered');
  };

  const columns: VirtualizedColumn<DemoItem>[] = [
    {
      key: 'name',
      header: 'Name',
      width: 200,
      sortable: true,
      render: (item) => (
        <div className="font-medium">{item.name}</div>
      )
    },
    {
      key: 'role',
      header: 'Role',
      width: 120,
      sortable: true,
      render: (item) => (
        <Badge variant={
          item.role === 'admin' ? 'default' :
          item.role === 'manager' ? 'secondary' :
          item.role === 'agent' ? 'outline' : 'destructive'
        }>
          {item.role}
        </Badge>
      )
    },
    {
      key: 'action',
      header: 'Action',
      width: 100,
      sortable: true,
      render: (item) => (
        <span className="capitalize">{item.action}</span>
      )
    },
    {
      key: 'timestamp',
      header: 'Time',
      width: 150,
      sortable: true,
      render: (item) => (
        <span className="text-sm text-muted-foreground">
          {new Date(item.timestamp).toLocaleString()}
        </span>
      )
    },
    {
      key: 'actions',
      header: 'Actions',
      width: 200,
      render: (item) => (
        <div className="flex items-center gap-1">
          <Button variant="outline" size="sm">
            <Eye className="h-3 w-3" />
          </Button>
          
          <AgentOrAbove hideWhenRestricted>
            <Button variant="outline" size="sm">
              <Edit className="h-3 w-3" />
            </Button>
          </AgentOrAbove>
          
          <AdminOnly hideWhenRestricted>
            <Button variant="outline" size="sm">
              <Trash2 className="h-3 w-3" />
            </Button>
          </AdminOnly>
        </div>
      )
    }
  ];

  if (isLoading) {
    return <DocumentPageSkeleton />;
  }

  return (
    <div className="space-y-6 p-6">
      <div className="text-center space-y-2">
        <h1 className="text-3xl font-bold">Advanced Frontend Patterns Demo</h1>
        <p className="text-muted-foreground">
          Showcasing TanStack Query, virtualization, role-based access, and drawer patterns
        </p>
      </div>

      {/* Pattern Overview Cards */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-2">
              <Database className="h-4 w-4 text-blue-500" />
              <div>
                <div className="text-sm font-medium">TanStack Query</div>
                <div className="text-xs text-muted-foreground">Caching & Optimistic Updates</div>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-2">
              <Zap className="h-4 w-4 text-yellow-500" />
              <div>
                <div className="text-sm font-medium">Virtualization</div>
                <div className="text-xs text-muted-foreground">High Performance Tables</div>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-2">
              <Shield className="h-4 w-4 text-green-500" />
              <div>
                <div className="text-sm font-medium">Role Guards</div>
                <div className="text-xs text-muted-foreground">Access Control</div>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-2">
              <Layout className="h-4 w-4 text-purple-500" />
              <div>
                <div className="text-sm font-medium">Drawer UI</div>
                <div className="text-xs text-muted-foreground">Quick Edit Patterns</div>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Current User Role Display */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Shield className="h-5 w-5" />
            Current User Role & Permissions
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid gap-4 md:grid-cols-2">
            <div>
              <h4 className="font-medium mb-2">Role Information</h4>
              <div className="space-y-1 text-sm">
                <p><strong>Role:</strong> {userRole.role}</p>
                <p><strong>Can Create:</strong> {userRole.canCreate ? '✅' : '❌'}</p>
                <p><strong>Can Edit:</strong> {userRole.canEdit ? '✅' : '❌'}</p>
                <p><strong>Can Delete:</strong> {userRole.canDelete ? '✅' : '❌'}</p>
                <p><strong>View Financials:</strong> {userRole.canViewFinancials ? '✅' : '❌'}</p>
              </div>
            </div>
            <div>
              <h4 className="font-medium mb-2">Conditional Content</h4>
              <div className="space-y-2">
                <AdminOnly fallback={<Badge variant="outline">Admin Only Content Hidden</Badge>}>
                  <Badge variant="default">🔒 Admin-only content visible</Badge>
                </AdminOnly>
                
                <ManagerOrAdmin fallback={<Badge variant="outline">Manager+ Content Hidden</Badge>}>
                  <Badge variant="secondary">👑 Manager+ content visible</Badge>
                </ManagerOrAdmin>
                
                <AgentOrAbove fallback={<Badge variant="outline">Agent+ Content Hidden</Badge>}>
                  <Badge>🏢 Agent+ content visible</Badge>
                </AgentOrAbove>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Demo Controls */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Settings className="h-5 w-5" />
            Demo Controls
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex gap-2">
            <Button onClick={handleSimulateLoading} variant="outline">
              <Layers className="h-4 w-4 mr-2" />
              Show Loading Skeleton
            </Button>
            
            <Button onClick={handleOptimisticUpdate} variant="outline">
              <Zap className="h-4 w-4 mr-2" />
              Simulate Optimistic Update
            </Button>

            <Drawer>
              <DrawerTrigger asChild>
                <Button variant="outline">
                  <Layout className="h-4 w-4 mr-2" />
                  Open Drawer Demo
                </Button>
              </DrawerTrigger>
              <DrawerContent>
                <DrawerHeader>
                  <DrawerTitle>Quick Edit Demo</DrawerTitle>
                  <DrawerDescription>
                    This demonstrates the drawer pattern for quick edits
                  </DrawerDescription>
                </DrawerHeader>
                <div className="p-6 space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="demo-name">Name</Label>
                    <Input id="demo-name" placeholder="Enter name..." />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="demo-desc">Description</Label>
                    <Input id="demo-desc" placeholder="Enter description..." />
                  </div>
                </div>
                <DrawerFooter>
                  <Button>Save Changes</Button>
                  <Button variant="outline">Cancel</Button>
                </DrawerFooter>
              </DrawerContent>
            </Drawer>
          </div>
        </CardContent>
      </Card>

      {/* Virtualized Table Demo */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Zap className="h-5 w-5" />
            Virtualized Table Demo ({demoData.length.toLocaleString()} rows)
          </CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          <VirtualizedTable
            data={demoData}
            columns={columns}
            searchable
            searchPlaceholder="Search through 1000+ items..."
            onRowClick={(item) => setSelectedItem(item)}
            getRowId={(item) => item.id}
          />
        </CardContent>
      </Card>

      {selectedItem && (
        <Card>
          <CardHeader>
            <CardTitle>Selected Item</CardTitle>
          </CardHeader>
          <CardContent>
            <pre className="text-sm bg-muted p-4 rounded">
              {JSON.stringify(selectedItem, null, 2)}
            </pre>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
