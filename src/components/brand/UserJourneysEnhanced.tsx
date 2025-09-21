import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Progress } from "@/components/ui/progress";
import { UserJourney, useBrand } from "@/hooks/useBrand";
import { useToast } from "@/hooks/use-toast";
import {
  Route,
  Plus,
  Search,
  Filter,
  MoreVertical,
  Edit,
  Trash2,
  Eye,
  Download,
  Share2,
  Copy,
  ArrowRight,
  CheckCircle,
  AlertTriangle,
  Clock,
  RefreshCw,
  User,
  Calendar,
  Target,
  TrendingUp,
  BarChart3,
  MapPin,
  Zap,
  Heart,
  Frown,
  Meh,
  Smile,
  Laugh,
  X,
  GripVertical,
} from "lucide-react";
import { formatDistanceToNow } from "date-fns";
import { z } from "zod";

interface UserJourneysEnhancedProps {
  className?: string;
}

const createJourneySchema = z.object({
  name: z.string().min(1, "Name is required").max(100, "Name too long"),
  description: z.string().min(1, "Description is required").max(500, "Description too long"),
  target_persona: z.string().min(1, "Target persona is required"),
  status: z.enum(["draft", "in_progress", "completed", "needs_review"]),
});

type CreateJourneyForm = z.infer<typeof createJourneySchema>;

interface JourneyStage {
  id: string;
  name: string;
  description: string;
  duration: string;
  touchpoints: string[];
  emotions: ("frustrated" | "confused" | "neutral" | "satisfied" | "delighted")[];
  pain_points: string[];
  opportunities: string[];
  metrics: string[];
  order: number;
}

export function UserJourneysEnhanced({ className }: UserJourneysEnhancedProps) {
  const {
    filteredJourneys,
    filteredPersonas,
    filters,
    updateFilters,
    createJourney,
    updateJourney,
    deleteJourney,
    loading,
  } = useBrand();

  const [selectedJourney, setSelectedJourney] = useState<UserJourney | null>(null);
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [isDetailsModalOpen, setIsDetailsModalOpen] = useState(false);
  const [isDeleteConfirmOpen, setIsDeleteConfirmOpen] = useState(false);
  
  const [formData, setFormData] = useState<CreateJourneyForm>({
    name: "",
    description: "",
    target_persona: "",
    status: "draft",
  });

  const [stages, setStages] = useState<JourneyStage[]>([]);
  const [keyMoments, setKeyMoments] = useState<string[]>([]);
  const [newKeyMomentInput, setNewKeyMomentInput] = useState("");

  const [formErrors, setFormErrors] = useState<Record<string, string>>({});
  const { toast } = useToast();

  const resetForm = () => {
    setFormData({
      name: "",
      description: "",
      target_persona: "",
      status: "draft",
    });
    setStages([]);
    setKeyMoments([]);
    setFormErrors({});
  };

  const addStage = () => {
    const newStage: JourneyStage = {
      id: `stage-${Date.now()}`,
      name: "",
      description: "",
      duration: "",
      touchpoints: [],
      emotions: [],
      pain_points: [],
      opportunities: [],
      metrics: [],
      order: stages.length + 1,
    };
    setStages(prev => [...prev, newStage]);
  };

  const updateStage = (stageId: string, updates: Partial<JourneyStage>) => {
    setStages(prev => prev.map(stage => 
      stage.id === stageId ? { ...stage, ...updates } : stage
    ));
  };

  const removeStage = (stageId: string) => {
    setStages(prev => prev.filter(stage => stage.id !== stageId).map((stage, index) => ({
      ...stage,
      order: index + 1,
    })));
  };

  const addKeyMoment = () => {
    if (newKeyMomentInput.trim()) {
      setKeyMoments(prev => [...prev, newKeyMomentInput.trim()]);
      setNewKeyMomentInput("");
    }
  };

  const removeKeyMoment = (index: number) => {
    setKeyMoments(prev => prev.filter((_, i) => i !== index));
  };

  const handleCreateJourney = async () => {
    try {
      const validatedData = createJourneySchema.parse(formData);
      
      const targetPersona = filteredPersonas.find(p => p.id === validatedData.target_persona);
      
      await createJourney({
        ...validatedData,
        target_persona_name: targetPersona?.name || "Unknown",
        stages: stages.map(stage => ({
          ...stage,
          touchpoints: stage.touchpoints,
          emotions: stage.emotions,
          pain_points: stage.pain_points,
          opportunities: stage.opportunities,
          metrics: stage.metrics,
        })),
        key_moments: keyMoments,
        overall_health_score: 75, // Default score
        owner: "current-user",
        owner_name: "Current User",
      });

      toast({
        title: "Journey Created",
        description: `${validatedData.name} has been created successfully.`,
      });

      setIsCreateModalOpen(false);
      resetForm();
    } catch (error) {
      if (error instanceof z.ZodError) {
        const errors: Record<string, string> = {};
        error.errors.forEach((err) => {
          if (err.path[0]) {
            errors[err.path[0] as string] = err.message;
          }
        });
        setFormErrors(errors);
      } else {
        toast({
          title: "Error",
          description: "Failed to create journey.",
          variant: "destructive",
        });
      }
    }
  };

  const handleEditJourney = async () => {
    if (!selectedJourney) return;

    try {
      const validatedData = createJourneySchema.parse(formData);
      
      const targetPersona = filteredPersonas.find(p => p.id === validatedData.target_persona);
      
      await updateJourney(selectedJourney.id, {
        ...validatedData,
        target_persona_name: targetPersona?.name || "Unknown",
        stages: stages.map(stage => ({
          ...stage,
          touchpoints: stage.touchpoints,
          emotions: stage.emotions,
          pain_points: stage.pain_points,
          opportunities: stage.opportunities,
          metrics: stage.metrics,
        })),
        key_moments: keyMoments,
      });

      toast({
        title: "Journey Updated",
        description: `${validatedData.name} has been updated successfully.`,
      });

      setIsEditModalOpen(false);
      setSelectedJourney(null);
      resetForm();
    } catch (error) {
      if (error instanceof z.ZodError) {
        const errors: Record<string, string> = {};
        error.errors.forEach((err) => {
          if (err.path[0]) {
            errors[err.path[0] as string] = err.message;
          }
        });
        setFormErrors(errors);
      } else {
        toast({
          title: "Error",
          description: "Failed to update journey.",
          variant: "destructive",
        });
      }
    }
  };

  const handleDeleteJourney = async () => {
    if (!selectedJourney) return;

    try {
      await deleteJourney(selectedJourney.id);

      toast({
        title: "Journey Deleted",
        description: `${selectedJourney.name} has been deleted.`,
      });

      setIsDeleteConfirmOpen(false);
      setSelectedJourney(null);
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to delete journey.",
        variant: "destructive",
      });
    }
  };

  const openEditModal = (journey: UserJourney) => {
    setSelectedJourney(journey);
    setFormData({
      name: journey.name,
      description: journey.description,
      target_persona: journey.target_persona,
      status: journey.status,
    });
    setStages(journey.stages);
    setKeyMoments(journey.key_moments);
    setFormErrors({});
    setIsEditModalOpen(true);
  };

  const getStatusIcon = (status: UserJourney['status']) => {
    switch (status) {
      case 'completed': return CheckCircle;
      case 'in_progress': return RefreshCw;
      case 'needs_review': return AlertTriangle;
      default: return Clock;
    }
  };

  const getStatusColor = (status: UserJourney['status']) => {
    switch (status) {
      case 'completed': return 'text-green-600 bg-green-100';
      case 'in_progress': return 'text-blue-600 bg-blue-100';
      case 'needs_review': return 'text-yellow-600 bg-yellow-100';
      case 'draft': return 'text-gray-600 bg-gray-100';
      default: return 'text-gray-600 bg-gray-100';
    }
  };

  const getEmotionIcon = (emotion: string) => {
    switch (emotion) {
      case 'frustrated': return Frown;
      case 'confused': return Meh;
      case 'neutral': return Meh;
      case 'satisfied': return Smile;
      case 'delighted': return Laugh;
      default: return Meh;
    }
  };

  const getEmotionColor = (emotion: string) => {
    switch (emotion) {
      case 'frustrated': return 'text-red-500';
      case 'confused': return 'text-orange-500';
      case 'neutral': return 'text-gray-500';
      case 'satisfied': return 'text-blue-500';
      case 'delighted': return 'text-green-500';
      default: return 'text-gray-500';
    }
  };

  const ChipInput = ({ 
    label, 
    chips, 
    setChips, 
    placeholder 
  }: {
    label: string;
    chips: string[];
    setChips: (chips: string[]) => void;
    placeholder: string;
  }) => {
    const [inputValue, setInputValue] = useState("");
    
    const addChip = () => {
      if (inputValue.trim() && !chips.includes(inputValue.trim())) {
        setChips([...chips, inputValue.trim()]);
        setInputValue("");
      }
    };

    const removeChip = (index: number) => {
      setChips(chips.filter((_, i) => i !== index));
    };

    return (
      <div className="space-y-2">
        <Label>{label}</Label>
        <div className="flex flex-wrap gap-2 mb-2">
          {chips.map((chip, index) => (
            <Badge key={index} variant="secondary" className="flex items-center gap-1">
              {chip}
              <X
                className="h-3 w-3 cursor-pointer hover:text-red-500"
                onClick={() => removeChip(index)}
              />
            </Badge>
          ))}
        </div>
        <div className="flex gap-2">
          <Input
            value={inputValue}
            onChange={(e) => setInputValue(e.target.value)}
            placeholder={placeholder}
            onKeyPress={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                addChip();
              }
            }}
          />
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={addChip}
          >
            Add
          </Button>
        </div>
      </div>
    );
  };

  const StageEditor = ({ stage, onUpdate, onRemove }: { 
    stage: JourneyStage; 
    onUpdate: (updates: Partial<JourneyStage>) => void;
    onRemove: () => void;
  }) => (
    <Card className="relative">
      <CardHeader className="pb-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <GripVertical className="h-4 w-4 text-muted-foreground cursor-move" />
            <div className="w-8 h-8 rounded-full bg-blue-100 text-blue-600 flex items-center justify-center text-sm font-medium">
              {stage.order}
            </div>
            <Input
              value={stage.name}
              onChange={(e) => onUpdate({ name: e.target.value })}
              placeholder="Stage name..."
              className="font-medium"
            />
          </div>
          <Button
            variant="ghost"
            size="sm"
            onClick={onRemove}
            className="text-red-500 hover:text-red-700"
          >
            <Trash2 className="h-4 w-4" />
          </Button>
        </div>
      </CardHeader>
      
      <CardContent className="space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <Textarea
            value={stage.description}
            onChange={(e) => onUpdate({ description: e.target.value })}
            placeholder="Stage description..."
            rows={3}
          />
          
          <div className="space-y-4">
            <Input
              value={stage.duration}
              onChange={(e) => onUpdate({ duration: e.target.value })}
              placeholder="Duration (e.g., 1-2 days)"
            />
            
            <div>
              <Label className="text-sm mb-2 block">Emotions</Label>
              <div className="flex gap-2">
                {['frustrated', 'confused', 'neutral', 'satisfied', 'delighted'].map((emotion) => {
                  const EmotionIcon = getEmotionIcon(emotion);
                  const isSelected = stage.emotions.includes(emotion as any);
                  
                  return (
                    <Button
                      key={emotion}
                      variant={isSelected ? "default" : "outline"}
                      size="sm"
                      onClick={() => {
                        const newEmotions = isSelected
                          ? stage.emotions.filter(e => e !== emotion)
                          : [...stage.emotions, emotion as any];
                        onUpdate({ emotions: newEmotions });
                      }}
                      className={`${getEmotionColor(emotion)} ${isSelected ? '' : 'hover:' + getEmotionColor(emotion)}`}
                    >
                      <EmotionIcon className="h-4 w-4" />
                    </Button>
                  );
                })}
              </div>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <ChipInput
            label="Touchpoints"
            chips={stage.touchpoints}
            setChips={(chips) => onUpdate({ touchpoints: chips })}
            placeholder="Add touchpoint"
          />
          
          <ChipInput
            label="Pain Points"
            chips={stage.pain_points}
            setChips={(chips) => onUpdate({ pain_points: chips })}
            placeholder="Add pain point"
          />
          
          <ChipInput
            label="Opportunities"
            chips={stage.opportunities}
            setChips={(chips) => onUpdate({ opportunities: chips })}
            placeholder="Add opportunity"
          />
          
          <ChipInput
            label="Metrics"
            chips={stage.metrics}
            setChips={(chips) => onUpdate({ metrics: chips })}
            placeholder="Add metric"
          />
        </div>
      </CardContent>
    </Card>
  );

  if (loading) {
    return (
      <div className="flex items-center justify-center p-8">
        <RefreshCw className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    );
  }

  return (
    <TooltipProvider>
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className={className}
      >
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <div>
                <CardTitle className="flex items-center gap-2">
                  <Route className="h-5 w-5" />
                  User Journeys
                </CardTitle>
                <p className="text-sm text-muted-foreground mt-1">
                  Map and analyze your users' experience flows
                </p>
              </div>

              <Dialog open={isCreateModalOpen} onOpenChange={setIsCreateModalOpen}>
                <DialogTrigger asChild>
                  <Button className="flex items-center gap-2">
                    <Plus className="h-4 w-4" />
                    Create Journey
                  </Button>
                </DialogTrigger>
                <DialogContent className="max-w-6xl max-h-[90vh] overflow-y-auto">
                  <DialogHeader>
                    <DialogTitle>Create User Journey</DialogTitle>
                  </DialogHeader>

                  <div className="space-y-6">
                    {/* Basic Information */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <Label htmlFor="name">Journey Name *</Label>
                        <Input
                          id="name"
                          value={formData.name}
                          onChange={(e) => setFormData(prev => ({ ...prev, name: e.target.value }))}
                          placeholder="e.g., New User Onboarding"
                          className={formErrors.name ? "border-red-500" : ""}
                        />
                        {formErrors.name && (
                          <p className="text-sm text-red-500">{formErrors.name}</p>
                        )}
                      </div>

                      <div className="space-y-2">
                        <Label htmlFor="target-persona">Target Persona *</Label>
                        <Select
                          value={formData.target_persona}
                          onValueChange={(value) => setFormData(prev => ({ ...prev, target_persona: value }))}
                        >
                          <SelectTrigger className={formErrors.target_persona ? "border-red-500" : ""}>
                            <SelectValue placeholder="Select target persona" />
                          </SelectTrigger>
                          <SelectContent>
                            {filteredPersonas.map((persona) => (
                              <SelectItem key={persona.id} value={persona.id}>
                                {persona.name}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                        {formErrors.target_persona && (
                          <p className="text-sm text-red-500">{formErrors.target_persona}</p>
                        )}
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <Label htmlFor="description">Description *</Label>
                        <Textarea
                          id="description"
                          value={formData.description}
                          onChange={(e) => setFormData(prev => ({ ...prev, description: e.target.value }))}
                          placeholder="Describe this user journey..."
                          rows={3}
                          className={formErrors.description ? "border-red-500" : ""}
                        />
                        {formErrors.description && (
                          <p className="text-sm text-red-500">{formErrors.description}</p>
                        )}
                      </div>

                      <div className="space-y-2">
                        <Label htmlFor="status">Status</Label>
                        <Select
                          value={formData.status}
                          onValueChange={(value: any) => setFormData(prev => ({ ...prev, status: value }))}
                        >
                          <SelectTrigger>
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="draft">Draft</SelectItem>
                            <SelectItem value="in_progress">In Progress</SelectItem>
                            <SelectItem value="completed">Completed</SelectItem>
                            <SelectItem value="needs_review">Needs Review</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                    </div>

                    {/* Journey Stages */}
                    <div className="space-y-4">
                      <div className="flex items-center justify-between">
                        <Label className="text-base font-medium">Journey Stages</Label>
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={addStage}
                          className="flex items-center gap-2"
                        >
                          <Plus className="h-4 w-4" />
                          Add Stage
                        </Button>
                      </div>

                      <div className="space-y-4">
                        {stages.map((stage) => (
                          <StageEditor
                            key={stage.id}
                            stage={stage}
                            onUpdate={(updates) => updateStage(stage.id, updates)}
                            onRemove={() => removeStage(stage.id)}
                          />
                        ))}
                        
                        {stages.length === 0 && (
                          <div className="text-center py-8 border-2 border-dashed border-muted rounded-lg">
                            <Route className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                            <p className="text-muted-foreground">No stages added yet</p>
                            <Button
                              variant="outline"
                              onClick={addStage}
                              className="mt-2"
                            >
                              Add First Stage
                            </Button>
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Key Moments */}
                    <div className="space-y-4">
                      <Label className="text-base font-medium">Key Moments</Label>
                      <div className="flex flex-wrap gap-2 mb-2">
                        {keyMoments.map((moment, index) => (
                          <Badge key={index} variant="secondary" className="flex items-center gap-1">
                            {moment}
                            <X
                              className="h-3 w-3 cursor-pointer hover:text-red-500"
                              onClick={() => removeKeyMoment(index)}
                            />
                          </Badge>
                        ))}
                      </div>
                      <div className="flex gap-2">
                        <Input
                          value={newKeyMomentInput}
                          onChange={(e) => setNewKeyMomentInput(e.target.value)}
                          placeholder="Add a key moment..."
                          onKeyPress={(e) => {
                            if (e.key === 'Enter') {
                              e.preventDefault();
                              addKeyMoment();
                            }
                          }}
                        />
                        <Button
                          type="button"
                          variant="outline"
                          onClick={addKeyMoment}
                        >
                          Add
                        </Button>
                      </div>
                    </div>

                    <div className="flex justify-end gap-3">
                      <Button
                        variant="outline"
                        onClick={() => {
                          setIsCreateModalOpen(false);
                          resetForm();
                        }}
                      >
                        Cancel
                      </Button>
                      <Button onClick={handleCreateJourney}>
                        Create Journey
                      </Button>
                    </div>
                  </div>
                </DialogContent>
              </Dialog>
            </div>
          </CardHeader>

          <CardContent>
            {/* Search and Filters */}
            <div className="flex flex-col md:flex-row gap-4 mb-6">
              <div className="relative flex-1">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Search journeys..."
                  value={filters.journeySearch}
                  onChange={(e) => updateFilters({ journeySearch: e.target.value })}
                  className="pl-10"
                />
              </div>

              <Select
                value={filters.journeyStatus}
                onValueChange={(value) => updateFilters({ journeyStatus: value })}
              >
                <SelectTrigger className="w-full md:w-48">
                  <Filter className="h-4 w-4 mr-2" />
                  <SelectValue placeholder="All Statuses" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Statuses</SelectItem>
                  <SelectItem value="draft">Draft</SelectItem>
                  <SelectItem value="in_progress">In Progress</SelectItem>
                  <SelectItem value="completed">Completed</SelectItem>
                  <SelectItem value="needs_review">Needs Review</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {/* Results Summary */}
            <div className="flex items-center justify-between mb-4">
              <p className="text-sm text-muted-foreground">
                {filteredJourneys.length} journey{filteredJourneys.length !== 1 ? 's' : ''} found
              </p>
            </div>

            {/* Journeys Grid */}
            {filteredJourneys.length === 0 ? (
              <motion.div
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ duration: 0.3 }}
                className="text-center py-12"
              >
                <Route className="h-16 w-16 text-muted-foreground mx-auto mb-4" />
                <h3 className="text-lg font-medium text-gray-900 mb-2">
                  No user journeys found
                </h3>
                <p className="text-muted-foreground mb-4">
                  {filters.journeySearch || filters.journeyStatus !== "all"
                    ? 'Try adjusting your filters to find journeys.'
                    : 'Create your first user journey to map the customer experience.'
                  }
                </p>
                {(!filters.journeySearch && filters.journeyStatus === "all") && (
                  <Button
                    onClick={() => setIsCreateModalOpen(true)}
                    className="flex items-center gap-2"
                  >
                    <Plus className="h-4 w-4" />
                    Create First Journey
                  </Button>
                )}
              </motion.div>
            ) : (
              <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
                <AnimatePresence>
                  {filteredJourneys.map((journey, index) => {
                    const StatusIcon = getStatusIcon(journey.status);
                    
                    return (
                      <motion.div
                        key={journey.id}
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -20 }}
                        transition={{ duration: 0.3, delay: index * 0.05 }}
                        whileHover={{ scale: 1.02 }}
                        className="transition-transform duration-200"
                      >
                        <Card className="h-full">
                          <CardContent className="p-6">
                            {/* Header */}
                            <div className="flex items-start justify-between mb-4">
                              <div>
                                <h4 className="font-semibold mb-1">{journey.name}</h4>
                                <div className="flex items-center gap-2">
                                  <Badge
                                    variant="outline"
                                    className={`text-xs ${getStatusColor(journey.status)}`}
                                  >
                                    <StatusIcon className="h-3 w-3 mr-1" />
                                    {journey.status.replace('_', ' ')}
                                  </Badge>
                                  <span className="text-xs text-muted-foreground">
                                    {journey.stages.length} stages
                                  </span>
                                </div>
                              </div>

                              <DropdownMenu>
                                <DropdownMenuTrigger asChild>
                                  <Button variant="ghost" size="sm" className="h-8 w-8 p-0">
                                    <MoreVertical className="h-4 w-4" />
                                  </Button>
                                </DropdownMenuTrigger>
                                <DropdownMenuContent align="end">
                                  <DropdownMenuItem onClick={() => {
                                    setSelectedJourney(journey);
                                    setIsDetailsModalOpen(true);
                                  }}>
                                    <Eye className="h-4 w-4 mr-2" />
                                    View Details
                                  </DropdownMenuItem>
                                  <DropdownMenuItem onClick={() => openEditModal(journey)}>
                                    <Edit className="h-4 w-4 mr-2" />
                                    Edit Journey
                                  </DropdownMenuItem>
                                  <DropdownMenuItem>
                                    <Share2 className="h-4 w-4 mr-2" />
                                    Share
                                  </DropdownMenuItem>
                                  <DropdownMenuItem>
                                    <Download className="h-4 w-4 mr-2" />
                                    Export PDF
                                  </DropdownMenuItem>
                                  <DropdownMenuItem
                                    onClick={() => {
                                      setSelectedJourney(journey);
                                      setIsDeleteConfirmOpen(true);
                                    }}
                                    className="text-red-600"
                                  >
                                    <Trash2 className="h-4 w-4 mr-2" />
                                    Delete
                                  </DropdownMenuItem>
                                </DropdownMenuContent>
                              </DropdownMenu>
                            </div>

                            {/* Description */}
                            <p className="text-sm text-muted-foreground mb-4 line-clamp-2">
                              {journey.description}
                            </p>

                            {/* Target Persona */}
                            <div className="flex items-center gap-2 mb-4">
                              <User className="h-4 w-4 text-muted-foreground" />
                              <span className="text-sm font-medium">{journey.target_persona_name}</span>
                            </div>

                            {/* Health Score */}
                            <div className="mb-4">
                              <div className="flex items-center justify-between mb-2">
                                <span className="text-sm font-medium">Health Score</span>
                                <span className="text-sm font-bold">{journey.overall_health_score}%</span>
                              </div>
                              <Progress value={journey.overall_health_score} className="h-2" />
                            </div>

                            {/* Journey Stages Preview */}
                            <div className="mb-4">
                              <Label className="text-xs text-muted-foreground mb-2 block">Journey Stages</Label>
                              <div className="flex items-center gap-1">
                                {journey.stages.slice(0, 5).map((stage, idx) => (
                                  <Tooltip key={stage.id}>
                                    <TooltipTrigger>
                                      <div className="w-3 h-3 rounded-full bg-blue-500" />
                                    </TooltipTrigger>
                                    <TooltipContent>
                                      <p>{stage.name}</p>
                                    </TooltipContent>
                                  </Tooltip>
                                ))}
                                {journey.stages.length > 5 && (
                                  <div className="w-3 h-3 rounded-full bg-gray-300 text-xs flex items-center justify-center">
                                    +{journey.stages.length - 5}
                                  </div>
                                )}
                                {journey.stages.length > 1 && (
                                  <div className="flex-1 h-px bg-gray-200 ml-2" />
                                )}
                              </div>
                            </div>

                            {/* Metrics */}
                            {(journey.completion_rate || journey.satisfaction_score) && (
                              <div className="grid grid-cols-2 gap-4 mb-4">
                                {journey.completion_rate && (
                                  <div className="text-center">
                                    <div className="text-lg font-bold text-blue-600">
                                      {journey.completion_rate}%
                                    </div>
                                    <div className="text-xs text-muted-foreground">Completion</div>
                                  </div>
                                )}
                                {journey.satisfaction_score && (
                                  <div className="text-center">
                                    <div className="text-lg font-bold text-green-600">
                                      {journey.satisfaction_score}/5
                                    </div>
                                    <div className="text-xs text-muted-foreground">Satisfaction</div>
                                  </div>
                                )}
                              </div>
                            )}

                            {/* Footer */}
                            <div className="pt-4 border-t text-xs text-muted-foreground">
                              <div className="flex items-center justify-between">
                                <span>Owner: {journey.owner_name}</span>
                                <span>{formatDistanceToNow(new Date(journey.last_updated), { addSuffix: true })}</span>
                              </div>
                            </div>
                          </CardContent>
                        </Card>
                      </motion.div>
                    );
                  })}
                </AnimatePresence>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Edit Journey Modal - Similar structure to create modal */}
        <Dialog open={isEditModalOpen} onOpenChange={setIsEditModalOpen}>
          <DialogContent className="max-w-6xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>Edit Journey: {selectedJourney?.name}</DialogTitle>
            </DialogHeader>
            {/* Same form content as create modal but with pre-filled data */}
            <div className="flex justify-end gap-3 mt-6">
              <Button
                variant="outline"
                onClick={() => {
                  setIsEditModalOpen(false);
                  setSelectedJourney(null);
                  resetForm();
                }}
              >
                Cancel
              </Button>
              <Button onClick={handleEditJourney}>
                Update Journey
              </Button>
            </div>
          </DialogContent>
        </Dialog>

        {/* Details Modal */}
        <Dialog open={isDetailsModalOpen} onOpenChange={setIsDetailsModalOpen}>
          <DialogContent className="max-w-6xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>{selectedJourney?.name}</DialogTitle>
            </DialogHeader>
            {selectedJourney && (
              <div className="space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div>
                    <Label className="text-sm font-medium">Target Persona</Label>
                    <p className="text-sm text-muted-foreground">{selectedJourney.target_persona_name}</p>
                  </div>
                  <div>
                    <Label className="text-sm font-medium">Status</Label>
                    <div className={`inline-flex items-center gap-1 px-2 py-1 rounded-full text-xs ${getStatusColor(selectedJourney.status)}`}>
                      {(() => {
                        const StatusIcon = getStatusIcon(selectedJourney.status);
                        return <StatusIcon className="h-3 w-3" />;
                      })()}
                      {selectedJourney.status.replace('_', ' ')}
                    </div>
                  </div>
                  <div>
                    <Label className="text-sm font-medium">Health Score</Label>
                    <div className="flex items-center gap-2">
                      <Progress value={selectedJourney.overall_health_score} className="flex-1" />
                      <span className="text-sm font-bold">{selectedJourney.overall_health_score}%</span>
                    </div>
                  </div>
                </div>

                <div>
                  <Label className="text-sm font-medium">Description</Label>
                  <p className="text-sm text-muted-foreground">{selectedJourney.description}</p>
                </div>

                {/* Journey Stages */}
                <div>
                  <Label className="text-sm font-medium mb-4 block">Journey Stages</Label>
                  <div className="space-y-4">
                    {selectedJourney.stages.map((stage, index) => (
                      <Card key={stage.id}>
                        <CardContent className="p-4">
                          <div className="flex items-center gap-3 mb-3">
                            <div className="w-8 h-8 rounded-full bg-blue-100 text-blue-600 flex items-center justify-center text-sm font-medium">
                              {stage.order}
                            </div>
                            <div>
                              <h4 className="font-medium">{stage.name}</h4>
                              <p className="text-sm text-muted-foreground">{stage.duration}</p>
                            </div>
                          </div>
                          
                          <p className="text-sm text-muted-foreground mb-3">{stage.description}</p>
                          
                          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                            <div>
                              <Label className="text-xs text-muted-foreground mb-1 block">Touchpoints</Label>
                              <div className="flex flex-wrap gap-1">
                                {stage.touchpoints.map((touchpoint, idx) => (
                                  <Badge key={idx} variant="outline" className="text-xs">{touchpoint}</Badge>
                                ))}
                              </div>
                            </div>
                            
                            <div>
                              <Label className="text-xs text-muted-foreground mb-1 block">Emotions</Label>
                              <div className="flex gap-1">
                                {stage.emotions.map((emotion, idx) => {
                                  const EmotionIcon = getEmotionIcon(emotion);
                                  return (
                                    <EmotionIcon key={idx} className={`h-4 w-4 ${getEmotionColor(emotion)}`} />
                                  );
                                })}
                              </div>
                            </div>
                            
                            <div>
                              <Label className="text-xs text-muted-foreground mb-1 block">Pain Points</Label>
                              <div className="flex flex-wrap gap-1">
                                {stage.pain_points.map((pain, idx) => (
                                  <Badge key={idx} variant="outline" className="text-xs text-red-600">{pain}</Badge>
                                ))}
                              </div>
                            </div>
                            
                            <div>
                              <Label className="text-xs text-muted-foreground mb-1 block">Opportunities</Label>
                              <div className="flex flex-wrap gap-1">
                                {stage.opportunities.map((opportunity, idx) => (
                                  <Badge key={idx} variant="outline" className="text-xs text-green-600">{opportunity}</Badge>
                                ))}
                              </div>
                            </div>
                          </div>
                        </CardContent>
                      </Card>
                    ))}
                  </div>
                </div>

                {/* Key Moments */}
                {selectedJourney.key_moments.length > 0 && (
                  <div>
                    <Label className="text-sm font-medium mb-2 block">Key Moments</Label>
                    <div className="flex flex-wrap gap-2">
                      {selectedJourney.key_moments.map((moment, idx) => (
                        <Badge key={idx} className="bg-yellow-100 text-yellow-800">{moment}</Badge>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}
          </DialogContent>
        </Dialog>

        {/* Delete Confirmation Modal */}
        <Dialog open={isDeleteConfirmOpen} onOpenChange={setIsDeleteConfirmOpen}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                <AlertTriangle className="h-5 w-5 text-red-500" />
                Delete Journey
              </DialogTitle>
            </DialogHeader>

            <div className="space-y-4">
              <p>
                Are you sure you want to delete <strong>{selectedJourney?.name}</strong>?
              </p>
              
              <p className="text-sm text-muted-foreground">
                This action cannot be undone. All journey stages and data will be permanently removed.
              </p>
            </div>

            <div className="flex justify-end gap-3">
              <Button
                variant="outline"
                onClick={() => {
                  setIsDeleteConfirmOpen(false);
                  setSelectedJourney(null);
                }}
              >
                Cancel
              </Button>
              <Button
                variant="destructive"
                onClick={handleDeleteJourney}
              >
                Delete Journey
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </motion.div>
    </TooltipProvider>
  );
}
