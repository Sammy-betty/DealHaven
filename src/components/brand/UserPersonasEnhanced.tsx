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
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { UserPersona, useBrand } from "@/hooks/useBrand";
import { useToast } from "@/hooks/use-toast";
import {
  Users,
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
  Target,
  Heart,
  Smartphone,
  MapPin,
  Briefcase,
  GraduationCap,
  DollarSign,
  Quote,
  Tag,
  RefreshCw,
  AlertTriangle,
  X,
  TrendingUp,
  Star,
  MessageCircle,
  Zap,
} from "lucide-react";
import { formatDistanceToNow } from "date-fns";
import { z } from "zod";

interface UserPersonasEnhancedProps {
  className?: string;
}

const createPersonaSchema = z.object({
  name: z.string().min(1, "Name is required").max(50, "Name too long"),
  summary: z.string().min(1, "Summary is required").max(200, "Summary too long"),
  age_range: z.string().min(1, "Age range is required"),
  location: z.string().min(1, "Location is required"),
  income_level: z.string().min(1, "Income level is required"),
  occupation: z.string().min(1, "Occupation is required"),
  education: z.string().min(1, "Education is required"),
  lifestyle: z.string().min(1, "Lifestyle is required"),
  technology_comfort: z.enum(["low", "medium", "high"]),
  quote: z.string().optional(),
});

type CreatePersonaForm = z.infer<typeof createPersonaSchema>;

export function UserPersonasEnhanced({ className }: UserPersonasEnhancedProps) {
  const {
    filteredPersonas,
    filters,
    updateFilters,
    createPersona,
    updatePersona,
    deletePersona,
    loading,
  } = useBrand();

  const [selectedPersona, setSelectedPersona] = useState<UserPersona | null>(null);
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [isDetailsModalOpen, setIsDetailsModalOpen] = useState(false);
  const [isDeleteConfirmOpen, setIsDeleteConfirmOpen] = useState(false);
  
  const [formData, setFormData] = useState<CreatePersonaForm>({
    name: "",
    summary: "",
    age_range: "",
    location: "",
    income_level: "",
    occupation: "",
    education: "",
    lifestyle: "",
    technology_comfort: "medium",
    quote: "",
  });

  const [personalityTraits, setPersonalityTraits] = useState<string[]>([]);
  const [values, setValues] = useState<string[]>([]);
  const [interests, setInterests] = useState<string[]>([]);
  const [goals, setGoals] = useState<string[]>([]);
  const [painPoints, setPainPoints] = useState<string[]>([]);
  const [motivations, setMotivations] = useState<string[]>([]);
  const [preferredChannels, setPreferredChannels] = useState<string[]>([]);
  const [segments, setSegments] = useState<string[]>([]);
  const [tags, setTags] = useState<string[]>([]);

  const [newTraitInput, setNewTraitInput] = useState("");
  const [newValueInput, setNewValueInput] = useState("");
  const [newInterestInput, setNewInterestInput] = useState("");
  const [newGoalInput, setNewGoalInput] = useState("");
  const [newPainPointInput, setNewPainPointInput] = useState("");
  const [newMotivationInput, setNewMotivationInput] = useState("");
  const [newChannelInput, setNewChannelInput] = useState("");
  const [newSegmentInput, setNewSegmentInput] = useState("");
  const [newTagInput, setNewTagInput] = useState("");

  const [formErrors, setFormErrors] = useState<Record<string, string>>({});
  const { toast } = useToast();

  const resetForm = () => {
    setFormData({
      name: "",
      summary: "",
      age_range: "",
      location: "",
      income_level: "",
      occupation: "",
      education: "",
      lifestyle: "",
      technology_comfort: "medium",
      quote: "",
    });
    setPersonalityTraits([]);
    setValues([]);
    setInterests([]);
    setGoals([]);
    setPainPoints([]);
    setMotivations([]);
    setPreferredChannels([]);
    setSegments([]);
    setTags([]);
    setFormErrors({});
  };

  const handleCreatePersona = async () => {
    try {
      const validatedData = createPersonaSchema.parse(formData);
      
      await createPersona({
        ...validatedData,
        demographics: {
          age_range: validatedData.age_range,
          location: validatedData.location,
          income_level: validatedData.income_level,
          occupation: validatedData.occupation,
          education: validatedData.education,
        },
        psychographics: {
          personality_traits: personalityTraits,
          values: values,
          interests: interests,
          lifestyle: validatedData.lifestyle,
        },
        goals,
        pain_points: painPoints,
        motivations,
        preferred_channels: preferredChannels,
        segments,
        tags,
        created_by: "current-user",
        created_by_name: "Current User",
      });

      toast({
        title: "Persona Created",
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
          description: "Failed to create persona.",
          variant: "destructive",
        });
      }
    }
  };

  const handleEditPersona = async () => {
    if (!selectedPersona) return;

    try {
      const validatedData = createPersonaSchema.parse(formData);
      
      await updatePersona(selectedPersona.id, {
        ...validatedData,
        demographics: {
          age_range: validatedData.age_range,
          location: validatedData.location,
          income_level: validatedData.income_level,
          occupation: validatedData.occupation,
          education: validatedData.education,
        },
        psychographics: {
          personality_traits: personalityTraits,
          values: values,
          interests: interests,
          lifestyle: validatedData.lifestyle,
        },
        goals,
        pain_points: painPoints,
        motivations,
        preferred_channels: preferredChannels,
        segments,
        tags,
      });

      toast({
        title: "Persona Updated",
        description: `${validatedData.name} has been updated successfully.`,
      });

      setIsEditModalOpen(false);
      setSelectedPersona(null);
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
          description: "Failed to update persona.",
          variant: "destructive",
        });
      }
    }
  };

  const handleDeletePersona = async () => {
    if (!selectedPersona) return;

    try {
      await deletePersona(selectedPersona.id);

      toast({
        title: "Persona Deleted",
        description: `${selectedPersona.name} has been deleted.`,
      });

      setIsDeleteConfirmOpen(false);
      setSelectedPersona(null);
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to delete persona.",
        variant: "destructive",
      });
    }
  };

  const openEditModal = (persona: UserPersona) => {
    setSelectedPersona(persona);
    setFormData({
      name: persona.name,
      summary: persona.summary,
      age_range: persona.demographics.age_range,
      location: persona.demographics.location,
      income_level: persona.demographics.income_level,
      occupation: persona.demographics.occupation,
      education: persona.demographics.education,
      lifestyle: persona.psychographics.lifestyle,
      technology_comfort: persona.technology_comfort,
      quote: persona.quote || "",
    });
    setPersonalityTraits(persona.psychographics.personality_traits);
    setValues(persona.psychographics.values);
    setInterests(persona.psychographics.interests);
    setGoals(persona.goals);
    setPainPoints(persona.pain_points);
    setMotivations(persona.motivations);
    setPreferredChannels(persona.preferred_channels);
    setSegments(persona.segments);
    setTags(persona.tags);
    setFormErrors({});
    setIsEditModalOpen(true);
  };

  const getTechnologyComfortColor = (level: UserPersona['technology_comfort']) => {
    switch (level) {
      case 'high': return 'text-green-600 bg-green-100';
      case 'medium': return 'text-yellow-600 bg-yellow-100';
      case 'low': return 'text-red-600 bg-red-100';
      default: return 'text-gray-600 bg-gray-100';
    }
  };

  const getInitials = (name: string) => {
    return name.split(' ').map(word => word[0]).join('').toUpperCase().slice(0, 2);
  };

  const addChip = (value: string, setter: React.Dispatch<React.SetStateAction<string[]>>, inputSetter: React.Dispatch<React.SetStateAction<string>>) => {
    if (value.trim() && !setter) {
      setter(prev => [...prev, value.trim()]);
      inputSetter("");
    }
  };

  const removeChip = (index: number, setter: React.Dispatch<React.SetStateAction<string[]>>) => {
    setter(prev => prev.filter((_, i) => i !== index));
  };

  const ChipInput = ({ 
    label, 
    chips, 
    setChips, 
    inputValue, 
    setInputValue, 
    placeholder 
  }: {
    label: string;
    chips: string[];
    setChips: React.Dispatch<React.SetStateAction<string[]>>;
    inputValue: string;
    setInputValue: React.Dispatch<React.SetStateAction<string>>;
    placeholder: string;
  }) => (
    <div className="space-y-2">
      <Label>{label}</Label>
      <div className="flex flex-wrap gap-2 mb-2">
        {chips.map((chip, index) => (
          <Badge key={index} variant="secondary" className="flex items-center gap-1">
            {chip}
            <X
              className="h-3 w-3 cursor-pointer hover:text-red-500"
              onClick={() => removeChip(index, setChips)}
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
              addChip(inputValue, setChips, setInputValue);
            }
          }}
        />
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => addChip(inputValue, setChips, setInputValue)}
        >
          Add
        </Button>
      </div>
    </div>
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
                  <Users className="h-5 w-5" />
                  User Personas
                </CardTitle>
                <p className="text-sm text-muted-foreground mt-1">
                  Define and manage your target user personas
                </p>
              </div>

              <Dialog open={isCreateModalOpen} onOpenChange={setIsCreateModalOpen}>
                <DialogTrigger asChild>
                  <Button className="flex items-center gap-2">
                    <Plus className="h-4 w-4" />
                    Create Persona
                  </Button>
                </DialogTrigger>
                <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
                  <DialogHeader>
                    <DialogTitle>Create User Persona</DialogTitle>
                  </DialogHeader>

                  <div className="space-y-6">
                    {/* Basic Information */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <Label htmlFor="name">Persona Name *</Label>
                        <Input
                          id="name"
                          value={formData.name}
                          onChange={(e) => setFormData(prev => ({ ...prev, name: e.target.value }))}
                          placeholder="e.g., Tech-Savvy Manager"
                          className={formErrors.name ? "border-red-500" : ""}
                        />
                        {formErrors.name && (
                          <p className="text-sm text-red-500">{formErrors.name}</p>
                        )}
                      </div>

                      <div className="space-y-2">
                        <Label htmlFor="technology-comfort">Technology Comfort *</Label>
                        <Select
                          value={formData.technology_comfort}
                          onValueChange={(value: any) => setFormData(prev => ({ ...prev, technology_comfort: value }))}
                        >
                          <SelectTrigger className={formErrors.technology_comfort ? "border-red-500" : ""}>
                            <SelectValue placeholder="Select comfort level" />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="low">Low - Prefers simple tools</SelectItem>
                            <SelectItem value="medium">Medium - Comfortable with standard tools</SelectItem>
                            <SelectItem value="high">High - Early adopter of new technology</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="summary">Summary *</Label>
                      <Textarea
                        id="summary"
                        value={formData.summary}
                        onChange={(e) => setFormData(prev => ({ ...prev, summary: e.target.value }))}
                        placeholder="Brief description of this persona..."
                        rows={3}
                        className={formErrors.summary ? "border-red-500" : ""}
                      />
                      {formErrors.summary && (
                        <p className="text-sm text-red-500">{formErrors.summary}</p>
                      )}
                    </div>

                    {/* Demographics */}
                    <div className="space-y-4">
                      <Label className="text-base font-medium">Demographics</Label>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div className="space-y-2">
                          <Label htmlFor="age-range">Age Range *</Label>
                          <Input
                            id="age-range"
                            value={formData.age_range}
                            onChange={(e) => setFormData(prev => ({ ...prev, age_range: e.target.value }))}
                            placeholder="e.g., 25-35"
                            className={formErrors.age_range ? "border-red-500" : ""}
                          />
                        </div>

                        <div className="space-y-2">
                          <Label htmlFor="location">Location *</Label>
                          <Input
                            id="location"
                            value={formData.location}
                            onChange={(e) => setFormData(prev => ({ ...prev, location: e.target.value }))}
                            placeholder="e.g., Urban/Suburban"
                            className={formErrors.location ? "border-red-500" : ""}
                          />
                        </div>

                        <div className="space-y-2">
                          <Label htmlFor="income-level">Income Level *</Label>
                          <Input
                            id="income-level"
                            value={formData.income_level}
                            onChange={(e) => setFormData(prev => ({ ...prev, income_level: e.target.value }))}
                            placeholder="e.g., $50,000 - $75,000"
                            className={formErrors.income_level ? "border-red-500" : ""}
                          />
                        </div>

                        <div className="space-y-2">
                          <Label htmlFor="occupation">Occupation *</Label>
                          <Input
                            id="occupation"
                            value={formData.occupation}
                            onChange={(e) => setFormData(prev => ({ ...prev, occupation: e.target.value }))}
                            placeholder="e.g., Real Estate Manager"
                            className={formErrors.occupation ? "border-red-500" : ""}
                          />
                        </div>

                        <div className="space-y-2">
                          <Label htmlFor="education">Education *</Label>
                          <Input
                            id="education"
                            value={formData.education}
                            onChange={(e) => setFormData(prev => ({ ...prev, education: e.target.value }))}
                            placeholder="e.g., Bachelor's Degree"
                            className={formErrors.education ? "border-red-500" : ""}
                          />
                        </div>

                        <div className="space-y-2">
                          <Label htmlFor="lifestyle">Lifestyle *</Label>
                          <Input
                            id="lifestyle"
                            value={formData.lifestyle}
                            onChange={(e) => setFormData(prev => ({ ...prev, lifestyle: e.target.value }))}
                            placeholder="e.g., Busy professional"
                            className={formErrors.lifestyle ? "border-red-500" : ""}
                          />
                        </div>
                      </div>
                    </div>

                    {/* Psychographics */}
                    <div className="space-y-4">
                      <Label className="text-base font-medium">Psychographics</Label>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <ChipInput
                          label="Personality Traits"
                          chips={personalityTraits}
                          setChips={setPersonalityTraits}
                          inputValue={newTraitInput}
                          setInputValue={setNewTraitInput}
                          placeholder="e.g., Analytical"
                        />

                        <ChipInput
                          label="Values"
                          chips={values}
                          setChips={setValues}
                          inputValue={newValueInput}
                          setInputValue={setNewValueInput}
                          placeholder="e.g., Efficiency"
                        />

                        <ChipInput
                          label="Interests"
                          chips={interests}
                          setChips={setInterests}
                          inputValue={newInterestInput}
                          setInputValue={setNewInterestInput}
                          placeholder="e.g., Technology"
                        />

                        <ChipInput
                          label="Preferred Channels"
                          chips={preferredChannels}
                          setChips={setPreferredChannels}
                          inputValue={newChannelInput}
                          setInputValue={setNewChannelInput}
                          placeholder="e.g., Email"
                        />
                      </div>
                    </div>

                    {/* Goals, Pain Points, Motivations */}
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                      <ChipInput
                        label="Goals"
                        chips={goals}
                        setChips={setGoals}
                        inputValue={newGoalInput}
                        setInputValue={setNewGoalInput}
                        placeholder="e.g., Increase productivity"
                      />

                      <ChipInput
                        label="Pain Points"
                        chips={painPoints}
                        setChips={setPainPoints}
                        inputValue={newPainPointInput}
                        setInputValue={setNewPainPointInput}
                        placeholder="e.g., Too much manual work"
                      />

                      <ChipInput
                        label="Motivations"
                        chips={motivations}
                        setChips={setMotivations}
                        inputValue={newMotivationInput}
                        setInputValue={setNewMotivationInput}
                        placeholder="e.g., Career advancement"
                      />
                    </div>

                    {/* Segments and Tags */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <ChipInput
                        label="Segments"
                        chips={segments}
                        setChips={setSegments}
                        inputValue={newSegmentInput}
                        setInputValue={setNewSegmentInput}
                        placeholder="e.g., Management"
                      />

                      <ChipInput
                        label="Tags"
                        chips={tags}
                        setChips={setTags}
                        inputValue={newTagInput}
                        setInputValue={setNewTagInput}
                        placeholder="e.g., tech-savvy"
                      />
                    </div>

                    {/* Quote */}
                    <div className="space-y-2">
                      <Label htmlFor="quote">Representative Quote (Optional)</Label>
                      <Textarea
                        id="quote"
                        value={formData.quote}
                        onChange={(e) => setFormData(prev => ({ ...prev, quote: e.target.value }))}
                        placeholder="A quote that represents this persona's mindset..."
                        rows={2}
                      />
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
                      <Button onClick={handleCreatePersona}>
                        Create Persona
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
                  placeholder="Search personas..."
                  value={filters.personaSearch}
                  onChange={(e) => updateFilters({ personaSearch: e.target.value })}
                  className="pl-10"
                />
              </div>

              <Select
                value={filters.personaSegment}
                onValueChange={(value) => updateFilters({ personaSegment: value })}
              >
                <SelectTrigger className="w-full md:w-48">
                  <Filter className="h-4 w-4 mr-2" />
                  <SelectValue placeholder="All Segments" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Segments</SelectItem>
                  <SelectItem value="Management">Management</SelectItem>
                  <SelectItem value="Power Users">Power Users</SelectItem>
                  <SelectItem value="New Users">New Users</SelectItem>
                  <SelectItem value="Traditional Users">Traditional Users</SelectItem>
                  <SelectItem value="Digital Natives">Digital Natives</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {/* Results Summary */}
            <div className="flex items-center justify-between mb-4">
              <p className="text-sm text-muted-foreground">
                {filteredPersonas.length} persona{filteredPersonas.length !== 1 ? 's' : ''} found
              </p>
            </div>

            {/* Personas Grid */}
            {filteredPersonas.length === 0 ? (
              <motion.div
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ duration: 0.3 }}
                className="text-center py-12"
              >
                <Users className="h-16 w-16 text-muted-foreground mx-auto mb-4" />
                <h3 className="text-lg font-medium text-gray-900 mb-2">
                  No user personas found
                </h3>
                <p className="text-muted-foreground mb-4">
                  {filters.personaSearch || filters.personaSegment !== "all"
                    ? 'Try adjusting your filters to find personas.'
                    : 'Create your first user persona to better understand your target audience.'
                  }
                </p>
                {(!filters.personaSearch && filters.personaSegment === "all") && (
                  <Button
                    onClick={() => setIsCreateModalOpen(true)}
                    className="flex items-center gap-2"
                  >
                    <Plus className="h-4 w-4" />
                    Create First Persona
                  </Button>
                )}
              </motion.div>
            ) : (
              <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
                <AnimatePresence>
                  {filteredPersonas.map((persona, index) => (
                    <motion.div
                      key={persona.id}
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
                            <div className="flex items-center gap-3">
                              <Avatar className="h-12 w-12">
                                <AvatarImage src={persona.avatar_url} />
                                <AvatarFallback className="bg-gradient-to-br from-blue-500 to-purple-600 text-white">
                                  {getInitials(persona.name)}
                                </AvatarFallback>
                              </Avatar>
                              <div>
                                <h4 className="font-semibold">{persona.name}</h4>
                                <p className="text-sm text-muted-foreground">
                                  {persona.demographics.occupation}
                                </p>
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
                                  setSelectedPersona(persona);
                                  setIsDetailsModalOpen(true);
                                }}>
                                  <Eye className="h-4 w-4 mr-2" />
                                  View Details
                                </DropdownMenuItem>
                                <DropdownMenuItem onClick={() => openEditModal(persona)}>
                                  <Edit className="h-4 w-4 mr-2" />
                                  Edit Persona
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
                                    setSelectedPersona(persona);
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

                          {/* Summary */}
                          <p className="text-sm text-muted-foreground mb-4 line-clamp-2">
                            {persona.summary}
                          </p>

                          {/* Key Info */}
                          <div className="space-y-3 mb-4">
                            <div className="flex items-center justify-between text-sm">
                              <div className="flex items-center gap-2">
                                <MapPin className="h-4 w-4 text-muted-foreground" />
                                <span>Age & Location</span>
                              </div>
                              <span className="font-medium">
                                {persona.demographics.age_range}, {persona.demographics.location}
                              </span>
                            </div>

                            <div className="flex items-center justify-between text-sm">
                              <div className="flex items-center gap-2">
                                <DollarSign className="h-4 w-4 text-muted-foreground" />
                                <span>Income Level</span>
                              </div>
                              <span className="font-medium">{persona.demographics.income_level}</span>
                            </div>

                            <div className="flex items-center justify-between text-sm">
                              <div className="flex items-center gap-2">
                                <Smartphone className="h-4 w-4 text-muted-foreground" />
                                <span>Tech Comfort</span>
                              </div>
                              <Badge className={`text-xs ${getTechnologyComfortColor(persona.technology_comfort)}`}>
                                {persona.technology_comfort}
                              </Badge>
                            </div>
                          </div>

                          {/* Segments */}
                          <div className="mb-4">
                            <Label className="text-xs text-muted-foreground mb-2 block">Segments</Label>
                            <div className="flex flex-wrap gap-1">
                              {persona.segments.slice(0, 3).map((segment, idx) => (
                                <Badge key={idx} variant="outline" className="text-xs">
                                  {segment}
                                </Badge>
                              ))}
                              {persona.segments.length > 3 && (
                                <Badge variant="outline" className="text-xs">
                                  +{persona.segments.length - 3} more
                                </Badge>
                              )}
                            </div>
                          </div>

                          {/* Quote */}
                          {persona.quote && (
                            <div className="p-3 bg-muted/50 rounded-lg">
                              <Quote className="h-4 w-4 text-muted-foreground mb-2" />
                              <p className="text-sm italic">{persona.quote}</p>
                            </div>
                          )}

                          {/* Footer */}
                          <div className="mt-4 pt-4 border-t text-xs text-muted-foreground">
                            <div className="flex items-center justify-between">
                              <span>Created by {persona.created_by_name}</span>
                              <span>{formatDistanceToNow(new Date(persona.last_updated), { addSuffix: true })}</span>
                            </div>
                          </div>
                        </CardContent>
                      </Card>
                    </motion.div>
                  ))}
                </AnimatePresence>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Edit Persona Modal - Similar structure to create modal */}
        <Dialog open={isEditModalOpen} onOpenChange={setIsEditModalOpen}>
          <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>Edit Persona: {selectedPersona?.name}</DialogTitle>
            </DialogHeader>
            {/* Same form content as create modal but with pre-filled data */}
            <div className="flex justify-end gap-3 mt-6">
              <Button
                variant="outline"
                onClick={() => {
                  setIsEditModalOpen(false);
                  setSelectedPersona(null);
                  resetForm();
                }}
              >
                Cancel
              </Button>
              <Button onClick={handleEditPersona}>
                Update Persona
              </Button>
            </div>
          </DialogContent>
        </Dialog>

        {/* Details Modal */}
        <Dialog open={isDetailsModalOpen} onOpenChange={setIsDetailsModalOpen}>
          <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-3">
                <Avatar className="h-10 w-10">
                  <AvatarImage src={selectedPersona?.avatar_url} />
                  <AvatarFallback className="bg-gradient-to-br from-blue-500 to-purple-600 text-white">
                    {selectedPersona ? getInitials(selectedPersona.name) : '??'}
                  </AvatarFallback>
                </Avatar>
                {selectedPersona?.name}
              </DialogTitle>
            </DialogHeader>
            {selectedPersona && (
              <div className="space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {/* Demographics */}
                  <Card>
                    <CardHeader>
                      <CardTitle className="text-base flex items-center gap-2">
                        <Users className="h-4 w-4" />
                        Demographics
                      </CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-3">
                      <div className="flex justify-between">
                        <span className="text-sm text-muted-foreground">Age Range:</span>
                        <span className="text-sm font-medium">{selectedPersona.demographics.age_range}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-sm text-muted-foreground">Location:</span>
                        <span className="text-sm font-medium">{selectedPersona.demographics.location}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-sm text-muted-foreground">Income:</span>
                        <span className="text-sm font-medium">{selectedPersona.demographics.income_level}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-sm text-muted-foreground">Occupation:</span>
                        <span className="text-sm font-medium">{selectedPersona.demographics.occupation}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-sm text-muted-foreground">Education:</span>
                        <span className="text-sm font-medium">{selectedPersona.demographics.education}</span>
                      </div>
                    </CardContent>
                  </Card>

                  {/* Psychographics */}
                  <Card>
                    <CardHeader>
                      <CardTitle className="text-base flex items-center gap-2">
                        <Heart className="h-4 w-4" />
                        Psychographics
                      </CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      <div>
                        <Label className="text-sm text-muted-foreground">Personality Traits</Label>
                        <div className="flex flex-wrap gap-1 mt-1">
                          {selectedPersona.psychographics.personality_traits.map((trait, idx) => (
                            <Badge key={idx} variant="outline" className="text-xs">{trait}</Badge>
                          ))}
                        </div>
                      </div>
                      <div>
                        <Label className="text-sm text-muted-foreground">Values</Label>
                        <div className="flex flex-wrap gap-1 mt-1">
                          {selectedPersona.psychographics.values.map((value, idx) => (
                            <Badge key={idx} variant="outline" className="text-xs">{value}</Badge>
                          ))}
                        </div>
                      </div>
                      <div>
                        <Label className="text-sm text-muted-foreground">Interests</Label>
                        <div className="flex flex-wrap gap-1 mt-1">
                          {selectedPersona.psychographics.interests.map((interest, idx) => (
                            <Badge key={idx} variant="outline" className="text-xs">{interest}</Badge>
                          ))}
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                </div>

                {/* Goals, Pain Points, Motivations */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <Card>
                    <CardHeader>
                      <CardTitle className="text-base flex items-center gap-2">
                        <Target className="h-4 w-4 text-green-600" />
                        Goals
                      </CardTitle>
                    </CardHeader>
                    <CardContent>
                      <ul className="space-y-2">
                        {selectedPersona.goals.map((goal, idx) => (
                          <li key={idx} className="text-sm flex items-start gap-2">
                            <Star className="h-3 w-3 text-green-600 mt-0.5 flex-shrink-0" />
                            {goal}
                          </li>
                        ))}
                      </ul>
                    </CardContent>
                  </Card>

                  <Card>
                    <CardHeader>
                      <CardTitle className="text-base flex items-center gap-2">
                        <AlertTriangle className="h-4 w-4 text-red-600" />
                        Pain Points
                      </CardTitle>
                    </CardHeader>
                    <CardContent>
                      <ul className="space-y-2">
                        {selectedPersona.pain_points.map((pain, idx) => (
                          <li key={idx} className="text-sm flex items-start gap-2">
                            <X className="h-3 w-3 text-red-600 mt-0.5 flex-shrink-0" />
                            {pain}
                          </li>
                        ))}
                      </ul>
                    </CardContent>
                  </Card>

                  <Card>
                    <CardHeader>
                      <CardTitle className="text-base flex items-center gap-2">
                        <Zap className="h-4 w-4 text-blue-600" />
                        Motivations
                      </CardTitle>
                    </CardHeader>
                    <CardContent>
                      <ul className="space-y-2">
                        {selectedPersona.motivations.map((motivation, idx) => (
                          <li key={idx} className="text-sm flex items-start gap-2">
                            <TrendingUp className="h-3 w-3 text-blue-600 mt-0.5 flex-shrink-0" />
                            {motivation}
                          </li>
                        ))}
                      </ul>
                    </CardContent>
                  </Card>
                </div>

                {/* Quote */}
                {selectedPersona.quote && (
                  <Card>
                    <CardHeader>
                      <CardTitle className="text-base flex items-center gap-2">
                        <MessageCircle className="h-4 w-4" />
                        Representative Quote
                      </CardTitle>
                    </CardHeader>
                    <CardContent>
                      <blockquote className="text-lg italic text-center p-4 bg-muted/50 rounded-lg">
                        "{selectedPersona.quote}"
                      </blockquote>
                    </CardContent>
                  </Card>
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
                Delete Persona
              </DialogTitle>
            </DialogHeader>

            <div className="space-y-4">
              <p>
                Are you sure you want to delete <strong>{selectedPersona?.name}</strong>?
              </p>
              
              <p className="text-sm text-muted-foreground">
                This action cannot be undone. All associated data will be permanently removed.
              </p>
            </div>

            <div className="flex justify-end gap-3">
              <Button
                variant="outline"
                onClick={() => {
                  setIsDeleteConfirmOpen(false);
                  setSelectedPersona(null);
                }}
              >
                Cancel
              </Button>
              <Button
                variant="destructive"
                onClick={handleDeletePersona}
              >
                Delete Persona
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </motion.div>
    </TooltipProvider>
  );
}
