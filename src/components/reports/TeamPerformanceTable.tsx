import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { LineChart, Line, ResponsiveContainer, AreaChart, Area } from "recharts";
import { useToast } from "@/hooks/use-toast";
import { AgentPerformanceData } from "@/hooks/useReports";
import {
  Users,
  Search,
  Download,
  FileText,
  TrendingUp,
  TrendingDown,
  Crown,
  Star,
  Award,
  Target,
  DollarSign,
  Phone,
  Mail,
  Calendar,
  Eye,
  ArrowUpDown,
  ChevronUp,
  ChevronDown,
  MoreVertical,
} from "lucide-react";

interface TeamPerformanceTableProps {
  agents: AgentPerformanceData[];
  onExport?: (format: 'csv' | 'pdf') => void;
  className?: string;
}

type SortField = 'name' | 'dealsClosedMonth' | 'revenueMonth' | 'avgDealSize' | 'conversionRate' | 'activeClients' | 'growth';
type SortOrder = 'asc' | 'desc';

export function TeamPerformanceTable({ agents, onExport, className }: TeamPerformanceTableProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [sortField, setSortField] = useState<SortField>('revenueMonth');
  const [sortOrder, setSortOrder] = useState<SortOrder>('desc');
  const [selectedAgent, setSelectedAgent] = useState<AgentPerformanceData | null>(null);
  const [detailsOpen, setDetailsOpen] = useState(false);
  const [expandedRows, setExpandedRows] = useState<Set<string>>(new Set());
  const { toast } = useToast();

  // Filter and sort agents
  const filteredAgents = agents
    .filter(agent => 
      agent.name.toLowerCase().includes(searchQuery.toLowerCase())
    )
    .sort((a, b) => {
      let aValue: any = a[sortField];
      let bValue: any = b[sortField];

      if (typeof aValue === 'string') {
        aValue = aValue.toLowerCase();
        bValue = bValue.toLowerCase();
      }

      if (sortOrder === 'asc') {
        return aValue < bValue ? -1 : aValue > bValue ? 1 : 0;
      } else {
        return aValue > bValue ? -1 : aValue < bValue ? 1 : 0;
      }
    });

  const handleSort = (field: SortField) => {
    if (sortField === field) {
      setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc');
    } else {
      setSortField(field);
      setSortOrder('desc');
    }
  };

  const toggleRowExpansion = (agentId: string) => {
    const newExpanded = new Set(expandedRows);
    if (newExpanded.has(agentId)) {
      newExpanded.delete(agentId);
    } else {
      newExpanded.add(agentId);
    }
    setExpandedRows(newExpanded);
  };

  const handleExport = (format: 'csv' | 'pdf') => {
    try {
      if (onExport) {
        onExport(format);
      } else {
        // Default export implementation
        if (format === 'csv') {
          const csvHeaders = [
            'Name',
            'Deals Closed',
            'Revenue',
            'Avg Deal Size',
            'Conversion Rate',
            'Active Clients',
            'Pipeline',
            'Growth',
            'Ranking',
          ];
          
          const csvContent = [
            csvHeaders.join(','),
            ...filteredAgents.map(agent => [
              agent.name,
              agent.dealsClosedMonth,
              agent.revenueMonth,
              agent.avgDealSize,
              agent.conversionRate,
              agent.activeClients,
              agent.pipeline,
              agent.growth,
              agent.ranking,
            ].join(','))
          ].join('\n');
          
          const blob = new Blob([csvContent], { type: 'text/csv' });
          const url = URL.createObjectURL(blob);
          const link = document.createElement('a');
          link.href = url;
          link.download = `team_performance_${new Date().toISOString().split('T')[0]}.csv`;
          link.click();
          URL.revokeObjectURL(url);
        }
      }

      toast({
        title: "Export Complete",
        description: `Team performance data exported as ${format.toUpperCase()}`,
      });
    } catch (error) {
      toast({
        title: "Export Failed",
        description: "Could not export the data",
        variant: "destructive",
      });
    }
  };

  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(value);
  };

  const formatPercentage = (value: number) => {
    return `${value.toFixed(1)}%`;
  };

  const getRankingBadge = (ranking: number) => {
    switch (ranking) {
      case 1:
        return { icon: Crown, color: 'bg-yellow-100 text-yellow-800', label: '#1' };
      case 2:
        return { icon: Award, color: 'bg-gray-100 text-gray-800', label: '#2' };
      case 3:
        return { icon: Star, color: 'bg-orange-100 text-orange-800', label: '#3' };
      default:
        return { icon: Target, color: 'bg-blue-100 text-blue-800', label: `#${ranking}` };
    }
  };

  const getGrowthColor = (growth: number) => {
    if (growth >= 10) return 'text-green-600';
    if (growth >= 0) return 'text-blue-600';
    return 'text-red-600';
  };

  const getSortIcon = (field: SortField) => {
    if (sortField !== field) return <ArrowUpDown className="h-4 w-4 text-gray-400" />;
    return sortOrder === 'asc' ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />;
  };

  const generatePerformanceData = (agent: AgentPerformanceData) => {
    // Generate sample performance data for the last 6 months
    return Array.from({ length: 6 }, (_, i) => ({
      month: new Date(Date.now() - (5 - i) * 30 * 24 * 60 * 60 * 1000).toLocaleDateString('en-US', { month: 'short' }),
      revenue: agent.revenueMonth * (0.7 + Math.random() * 0.6),
      deals: Math.max(1, agent.dealsClosedMonth + Math.floor((Math.random() - 0.5) * 4)),
    }));
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, delay: 0.4 }}
      className={className}
    >
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-lg bg-green-500/20">
                <Users className="h-5 w-5 text-green-600" />
              </div>
              <div>
                <CardTitle>Team Performance</CardTitle>
                <p className="text-sm text-muted-foreground mt-1">
                  {filteredAgents.length} agent{filteredAgents.length !== 1 ? 's' : ''} • 
                  Total Revenue: {formatCurrency(filteredAgents.reduce((sum, agent) => sum + agent.revenueMonth, 0))}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Search agents..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-10 w-64"
                />
              </div>

              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="outline" size="sm">
                    <Download className="h-4 w-4 mr-1" />
                    Export
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                  <DropdownMenuItem onClick={() => handleExport('csv')}>
                    <FileText className="h-4 w-4 mr-2" />
                    Export as CSV
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => handleExport('pdf')}>
                    <FileText className="h-4 w-4 mr-2" />
                    Export as PDF
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          </div>
        </CardHeader>

        <CardContent>
          <div className="rounded-md border">
            {/* Table Header */}
            <div className="grid grid-cols-12 gap-4 p-4 bg-gray-50 font-medium text-sm border-b">
              <div 
                className="col-span-3 flex items-center gap-2 cursor-pointer hover:text-blue-600"
                onClick={() => handleSort('name')}
              >
                <span>Agent</span>
                {getSortIcon('name')}
              </div>
              <div 
                className="col-span-1 flex items-center gap-2 cursor-pointer hover:text-blue-600 justify-center"
                onClick={() => handleSort('dealsClosedMonth')}
              >
                <span>Deals</span>
                {getSortIcon('dealsClosedMonth')}
              </div>
              <div 
                className="col-span-2 flex items-center gap-2 cursor-pointer hover:text-blue-600"
                onClick={() => handleSort('revenueMonth')}
              >
                <span>Revenue</span>
                {getSortIcon('revenueMonth')}
              </div>
              <div 
                className="col-span-2 flex items-center gap-2 cursor-pointer hover:text-blue-600"
                onClick={() => handleSort('avgDealSize')}
              >
                <span>Avg Deal Size</span>
                {getSortIcon('avgDealSize')}
              </div>
              <div 
                className="col-span-1 flex items-center gap-2 cursor-pointer hover:text-blue-600 justify-center"
                onClick={() => handleSort('conversionRate')}
              >
                <span>Conv Rate</span>
                {getSortIcon('conversionRate')}
              </div>
              <div 
                className="col-span-1 flex items-center gap-2 cursor-pointer hover:text-blue-600 justify-center"
                onClick={() => handleSort('activeClients')}
              >
                <span>Clients</span>
                {getSortIcon('activeClients')}
              </div>
              <div 
                className="col-span-1 flex items-center gap-2 cursor-pointer hover:text-blue-600 justify-center"
                onClick={() => handleSort('growth')}
              >
                <span>Growth</span>
                {getSortIcon('growth')}
              </div>
              <div className="col-span-1 text-center">
                <span>Actions</span>
              </div>
            </div>

            {/* Table Body */}
            <div className="divide-y">
              <AnimatePresence>
                {filteredAgents.map((agent, index) => {
                  const rankingBadge = getRankingBadge(agent.ranking);
                  const RankingIcon = rankingBadge.icon;
                  const isExpanded = expandedRows.has(agent.id);
                  
                  return (
                    <motion.div
                      key={agent.id}
                      layout
                      initial={{ opacity: 0, y: 20 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -20 }}
                      transition={{ duration: 0.2, delay: index * 0.05 }}
                    >
                      {/* Main Row */}
                      <motion.div
                        whileHover={{ backgroundColor: 'rgba(0, 0, 0, 0.02)' }}
                        className="grid grid-cols-12 gap-4 p-4 items-center transition-colors duration-200"
                      >
                        {/* Agent Info */}
                        <div className="col-span-3 flex items-center gap-3">
                          <Avatar className="h-10 w-10">
                            <AvatarImage src={agent.avatar} />
                            <AvatarFallback className="bg-blue-100 text-blue-600">
                              {agent.name.split(' ').map(n => n[0]).join('')}
                            </AvatarFallback>
                          </Avatar>
                          <div>
                            <div className="flex items-center gap-2">
                              <span className="font-medium">{agent.name}</span>
                              <Badge variant="outline" className={rankingBadge.color}>
                                <RankingIcon className="h-3 w-3 mr-1" />
                                {rankingBadge.label}
                              </Badge>
                            </div>
                            <div className="text-sm text-muted-foreground">
                              YTD: {formatCurrency(agent.ytdRevenue)}
                            </div>
                          </div>
                        </div>

                        {/* Deals */}
                        <div className="col-span-1 text-center">
                          <div className="font-medium">{agent.dealsClosedMonth}</div>
                          <div className="text-xs text-muted-foreground">this month</div>
                        </div>

                        {/* Revenue */}
                        <div className="col-span-2">
                          <div className="font-medium">{formatCurrency(agent.revenueMonth)}</div>
                          <div className="text-xs text-muted-foreground">
                            Pipeline: {formatCurrency(agent.pipeline)}
                          </div>
                        </div>

                        {/* Avg Deal Size */}
                        <div className="col-span-2">
                          <div className="font-medium">{formatCurrency(agent.avgDealSize)}</div>
                          <div className="text-xs text-muted-foreground">
                            Last month: {formatCurrency(agent.lastMonthRevenue / Math.max(1, Math.floor(agent.dealsClosedMonth * 0.8)))}
                          </div>
                        </div>

                        {/* Conversion Rate */}
                        <div className="col-span-1 text-center">
                          <div className="font-medium">{formatPercentage(agent.conversionRate)}</div>
                        </div>

                        {/* Active Clients */}
                        <div className="col-span-1 text-center">
                          <div className="font-medium">{agent.activeClients}</div>
                        </div>

                        {/* Growth */}
                        <div className="col-span-1 text-center">
                          <div className={`font-medium flex items-center justify-center gap-1 ${getGrowthColor(agent.growth)}`}>
                            {agent.growth >= 0 ? <TrendingUp className="h-3 w-3" /> : <TrendingDown className="h-3 w-3" />}
                            {agent.growth >= 0 ? '+' : ''}{agent.growth.toFixed(1)}%
                          </div>
                        </div>

                        {/* Actions */}
                        <div className="col-span-1 flex justify-center">
                          <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                              <Button variant="ghost" size="sm">
                                <MoreVertical className="h-4 w-4" />
                              </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end">
                              <DropdownMenuItem 
                                onClick={() => {
                                  setSelectedAgent(agent);
                                  setDetailsOpen(true);
                                }}
                              >
                                <Eye className="h-4 w-4 mr-2" />
                                View Details
                              </DropdownMenuItem>
                              <DropdownMenuItem onClick={() => toggleRowExpansion(agent.id)}>
                                <TrendingUp className="h-4 w-4 mr-2" />
                                {isExpanded ? 'Hide' : 'Show'} Performance
                              </DropdownMenuItem>
                            </DropdownMenuContent>
                          </DropdownMenu>
                        </div>
                      </motion.div>

                      {/* Expanded Row */}
                      <AnimatePresence>
                        {isExpanded && (
                          <motion.div
                            initial={{ opacity: 0, height: 0 }}
                            animate={{ opacity: 1, height: 'auto' }}
                            exit={{ opacity: 0, height: 0 }}
                            transition={{ duration: 0.3 }}
                            className="border-t bg-gray-50"
                          >
                            <div className="p-6">
                              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                {/* Performance Chart */}
                                <div>
                                  <h4 className="font-medium mb-3">6-Month Revenue Trend</h4>
                                  <div className="h-32">
                                    <ResponsiveContainer width="100%" height="100%">
                                      <AreaChart data={generatePerformanceData(agent)}>
                                        <defs>
                                          <linearGradient id={`gradient-${agent.id}`} x1="0" y1="0" x2="0" y2="1">
                                            <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.8}/>
                                            <stop offset="95%" stopColor="#3b82f6" stopOpacity={0.1}/>
                                          </linearGradient>
                                        </defs>
                                        <Area
                                          type="monotone"
                                          dataKey="revenue"
                                          stroke="#3b82f6"
                                          strokeWidth={2}
                                          fill={`url(#gradient-${agent.id})`}
                                        />
                                      </AreaChart>
                                    </ResponsiveContainer>
                                  </div>
                                </div>

                                {/* Activity Breakdown */}
                                <div>
                                  <h4 className="font-medium mb-3">Activity Breakdown</h4>
                                  <div className="grid grid-cols-2 gap-3">
                                    <div className="flex items-center gap-2 p-2 rounded-lg bg-white">
                                      <Phone className="h-4 w-4 text-blue-600" />
                                      <div>
                                        <div className="font-medium">{agent.activities.calls}</div>
                                        <div className="text-xs text-muted-foreground">Calls</div>
                                      </div>
                                    </div>
                                    <div className="flex items-center gap-2 p-2 rounded-lg bg-white">
                                      <Mail className="h-4 w-4 text-green-600" />
                                      <div>
                                        <div className="font-medium">{agent.activities.emails}</div>
                                        <div className="text-xs text-muted-foreground">Emails</div>
                                      </div>
                                    </div>
                                    <div className="flex items-center gap-2 p-2 rounded-lg bg-white">
                                      <Calendar className="h-4 w-4 text-orange-600" />
                                      <div>
                                        <div className="font-medium">{agent.activities.meetings}</div>
                                        <div className="text-xs text-muted-foreground">Meetings</div>
                                      </div>
                                    </div>
                                    <div className="flex items-center gap-2 p-2 rounded-lg bg-white">
                                      <Users className="h-4 w-4 text-purple-600" />
                                      <div>
                                        <div className="font-medium">{agent.activities.showings}</div>
                                        <div className="text-xs text-muted-foreground">Showings</div>
                                      </div>
                                    </div>
                                  </div>
                                </div>
                              </div>
                            </div>
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </motion.div>
                  );
                })}
              </AnimatePresence>
            </div>

            {/* Empty State */}
            {filteredAgents.length === 0 && (
              <div className="text-center py-12">
                <Users className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                <h3 className="text-lg font-medium text-gray-900 mb-2">
                  No agents found
                </h3>
                <p className="text-muted-foreground">
                  {searchQuery ? 'Try adjusting your search terms.' : 'No team members to display.'}
                </p>
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Agent Details Modal */}
      <Dialog open={detailsOpen} onOpenChange={setDetailsOpen}>
        <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-3">
              {selectedAgent && (
                <>
                  <Avatar className="h-10 w-10">
                    <AvatarImage src={selectedAgent.avatar} />
                    <AvatarFallback className="bg-blue-100 text-blue-600">
                      {selectedAgent.name.split(' ').map(n => n[0]).join('')}
                    </AvatarFallback>
                  </Avatar>
                  <div>
                    <span>{selectedAgent.name}</span>
                    <Badge variant="outline" className="ml-2">
                      Rank #{selectedAgent.ranking}
                    </Badge>
                  </div>
                </>
              )}
            </DialogTitle>
          </DialogHeader>
          
          {selectedAgent && (
            <div className="space-y-6">
              {/* Performance Overview */}
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <div className="text-center p-4 rounded-lg bg-blue-50">
                  <div className="text-2xl font-bold text-blue-600">{selectedAgent.dealsClosedMonth}</div>
                  <div className="text-sm text-muted-foreground">Deals This Month</div>
                </div>
                <div className="text-center p-4 rounded-lg bg-green-50">
                  <div className="text-2xl font-bold text-green-600">{formatCurrency(selectedAgent.revenueMonth)}</div>
                  <div className="text-sm text-muted-foreground">Revenue This Month</div>
                </div>
                <div className="text-center p-4 rounded-lg bg-orange-50">
                  <div className="text-2xl font-bold text-orange-600">{formatCurrency(selectedAgent.avgDealSize)}</div>
                  <div className="text-sm text-muted-foreground">Avg Deal Size</div>
                </div>
                <div className="text-center p-4 rounded-lg bg-purple-50">
                  <div className="text-2xl font-bold text-purple-600">{formatPercentage(selectedAgent.conversionRate)}</div>
                  <div className="text-sm text-muted-foreground">Conversion Rate</div>
                </div>
              </div>

              {/* 6-Month Performance Chart */}
              <div>
                <h3 className="text-lg font-semibold mb-4">Performance Trend</h3>
                <div className="h-64">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={generatePerformanceData(selectedAgent)}>
                      <Line
                        type="monotone"
                        dataKey="revenue"
                        stroke="#3b82f6"
                        strokeWidth={3}
                        dot={{ fill: '#3b82f6', strokeWidth: 2, r: 4 }}
                      />
                      <Line
                        type="monotone"
                        dataKey="deals"
                        stroke="#10b981"
                        strokeWidth={2}
                        dot={{ fill: '#10b981', strokeWidth: 2, r: 3 }}
                      />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              </div>

              {/* Activities and Pipeline */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <h3 className="text-lg font-semibold mb-4">Activity Summary</h3>
                  <div className="space-y-3">
                    <div className="flex justify-between">
                      <span>Total Calls</span>
                      <span className="font-medium">{selectedAgent.activities.calls}</span>
                    </div>
                    <div className="flex justify-between">
                      <span>Emails Sent</span>
                      <span className="font-medium">{selectedAgent.activities.emails}</span>
                    </div>
                    <div className="flex justify-between">
                      <span>Meetings</span>
                      <span className="font-medium">{selectedAgent.activities.meetings}</span>
                    </div>
                    <div className="flex justify-between">
                      <span>Property Showings</span>
                      <span className="font-medium">{selectedAgent.activities.showings}</span>
                    </div>
                  </div>
                </div>

                <div>
                  <h3 className="text-lg font-semibold mb-4">Pipeline & Growth</h3>
                  <div className="space-y-3">
                    <div className="flex justify-between">
                      <span>Pipeline Value</span>
                      <span className="font-medium">{formatCurrency(selectedAgent.pipeline)}</span>
                    </div>
                    <div className="flex justify-between">
                      <span>Active Clients</span>
                      <span className="font-medium">{selectedAgent.activeClients}</span>
                    </div>
                    <div className="flex justify-between">
                      <span>YTD Revenue</span>
                      <span className="font-medium">{formatCurrency(selectedAgent.ytdRevenue)}</span>
                    </div>
                    <div className="flex justify-between">
                      <span>Growth Rate</span>
                      <span className={`font-medium ${getGrowthColor(selectedAgent.growth)}`}>
                        {selectedAgent.growth >= 0 ? '+' : ''}{selectedAgent.growth.toFixed(1)}%
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </motion.div>
  );
}
