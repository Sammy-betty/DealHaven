import { useState, useEffect, useMemo } from "react";
import { useAuth } from "./useAuth";
import { useRealtimeStore } from "@/stores/realtimeStore";

export interface BrandGuideline {
  id: string;
  title: string;
  purpose: string;
  voice_tone: string;
  typography: {
    primary_font: string;
    secondary_font: string;
    font_sizes: Record<string, string>;
  };
  color_palette: {
    primary: string;
    secondary: string;
    accent: string;
    neutral: string[];
    semantic: Record<string, string>;
  };
  logo_usage: {
    primary_logo_url?: string;
    variations: string[];
    minimum_size: string;
    clear_space: string;
    do_not_use: string[];
  };
  dos_donts: {
    dos: string[];
    donts: string[];
  };
  attachments: {
    id: string;
    name: string;
    url: string;
    type: string;
    size: number;
  }[];
  owner: string;
  owner_name: string;
  status: "draft" | "review" | "approved" | "archived";
  category: "visual" | "voice" | "digital" | "print" | "comprehensive";
  version: string;
  last_updated: string;
  created_at: string;
}

export interface UserPersona {
  id: string;
  name: string;
  summary: string;
  demographics: {
    age_range: string;
    location: string;
    income_level: string;
    occupation: string;
    education: string;
  };
  psychographics: {
    personality_traits: string[];
    values: string[];
    interests: string[];
    lifestyle: string;
  };
  goals: string[];
  pain_points: string[];
  motivations: string[];
  preferred_channels: string[];
  technology_comfort: "low" | "medium" | "high";
  segments: string[];
  tags: string[];
  quote?: string;
  avatar_url?: string;
  created_by: string;
  created_by_name: string;
  last_updated: string;
  created_at: string;
}

export interface UserJourney {
  id: string;
  name: string;
  description: string;
  target_persona: string;
  target_persona_name: string;
  stages: {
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
  }[];
  key_moments: string[];
  overall_health_score: number;
  completion_rate?: number;
  satisfaction_score?: number;
  owner: string;
  owner_name: string;
  status: "draft" | "in_progress" | "completed" | "needs_review";
  last_updated: string;
  created_at: string;
}

export interface BrandAsset {
  id: string;
  name: string;
  description?: string;
  file_url: string;
  file_type: string;
  file_size: number;
  asset_type: "logo" | "color_tokens" | "typography" | "imagery" | "icons" | "templates" | "other";
  thumbnail_url?: string;
  version: string;
  tags: string[];
  metadata: Record<string, any>;
  is_public: boolean;
  share_url?: string;
  share_expires_at?: string;
  uploaded_by: string;
  uploaded_by_name: string;
  last_updated: string;
  created_at: string;
}

export interface BrandActivity {
  id: string;
  action: "created" | "updated" | "deleted" | "shared" | "exported" | "imported" | "approved" | "archived";
  resource_type: "guideline" | "persona" | "journey" | "asset";
  resource_id: string;
  resource_name: string;
  actor_id: string;
  actor_name: string;
  details: Record<string, any>;
  timestamp: string;
}

export interface BrandStats {
  total_guidelines: number;
  total_personas: number;
  total_journeys: number;
  total_assets: number;
  guidelines_completeness: number;
  persona_coverage: number;
  journey_mapping_progress: number;
  assets_health: number;
  recent_activity_count: number;
  changes_this_week: number;
  changes_this_month: number;
}

export interface BrandState {
  guidelines: BrandGuideline[];
  personas: UserPersona[];
  journeys: UserJourney[];
  assets: BrandAsset[];
  activities: BrandActivity[];
  stats: BrandStats;
  loading: boolean;
  error: string | null;
  filters: {
    guidelineSearch: string;
    guidelineStatus: string;
    guidelineCategory: string;
    personaSearch: string;
    personaSegment: string;
    journeySearch: string;
    journeyStatus: string;
    assetSearch: string;
    assetType: string;
    activitySearch: string;
    activityType: string;
  };
}

export function useBrand() {
  const [state, setState] = useState<BrandState>({
    guidelines: [],
    personas: [],
    journeys: [],
    assets: [],
    activities: [],
    stats: {
      total_guidelines: 0,
      total_personas: 0,
      total_journeys: 0,
      total_assets: 0,
      guidelines_completeness: 0,
      persona_coverage: 0,
      journey_mapping_progress: 0,
      assets_health: 0,
      recent_activity_count: 0,
      changes_this_week: 0,
      changes_this_month: 0,
    },
    loading: true,
    error: null,
    filters: {
      guidelineSearch: "",
      guidelineStatus: "all",
      guidelineCategory: "all",
      personaSearch: "",
      personaSegment: "all",
      journeySearch: "",
      journeyStatus: "all",
      assetSearch: "",
      assetType: "all",
      activitySearch: "",
      activityType: "all",
    },
  });

  const { user } = useAuth();
  const { emitEvent, addActivity } = useRealtimeStore();

  useEffect(() => {
    const loadBrandData = async () => {
      try {
        // Simulate loading delay
        await new Promise(resolve => setTimeout(resolve, 1000));

        // Mock brand guidelines
        const mockGuidelines: BrandGuideline[] = [
          {
            id: "guideline-1",
            title: "Primary Brand Guidelines",
            purpose: "Comprehensive brand identity guide for DealHaven CRM",
            voice_tone: "Professional, approachable, and trustworthy. We speak with confidence while remaining accessible to users of all technical levels.",
            typography: {
              primary_font: "Inter",
              secondary_font: "Roboto Mono",
              font_sizes: {
                "heading-1": "2.5rem",
                "heading-2": "2rem",
                "heading-3": "1.5rem",
                "body": "1rem",
                "caption": "0.875rem",
              },
            },
            color_palette: {
              primary: "#2563eb",
              secondary: "#7c3aed",
              accent: "#059669",
              neutral: ["#f8fafc", "#e2e8f0", "#64748b", "#1e293b"],
              semantic: {
                "success": "#059669",
                "warning": "#d97706",
                "error": "#dc2626",
                "info": "#2563eb",
              },
            },
            logo_usage: {
              primary_logo_url: "/assets/logo-primary.svg",
              variations: ["horizontal", "vertical", "icon-only", "monochrome"],
              minimum_size: "24px",
              clear_space: "Minimum clear space equals the height of the logo",
              do_not_use: ["Don't stretch or distort", "Don't change colors", "Don't add effects"],
            },
            dos_donts: {
              dos: [
                "Use approved color combinations",
                "Maintain consistent spacing",
                "Follow typography hierarchy",
                "Use high-quality images",
                "Ensure accessibility compliance",
              ],
              donts: [
                "Don't use unapproved fonts",
                "Don't compromise readability",
                "Don't use low-resolution assets",
                "Don't ignore accessibility guidelines",
                "Don't alter logo proportions",
              ],
            },
            attachments: [
              {
                id: "att-1",
                name: "Brand Style Guide.pdf",
                url: "/assets/brand-guide.pdf",
                type: "application/pdf",
                size: 2547832,
              },
              {
                id: "att-2",
                name: "Logo Package.zip",
                url: "/assets/logo-package.zip",
                type: "application/zip",
                size: 1024000,
              },
            ],
            owner: user?.id || "user-1",
            owner_name: user?.name || "Brand Manager",
            status: "approved",
            category: "comprehensive",
            version: "2.1",
            last_updated: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString(),
            created_at: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString(),
          },
          {
            id: "guideline-2",
            title: "Digital Brand Guidelines",
            purpose: "Specific guidelines for digital platforms and web presence",
            voice_tone: "Modern, innovative, and user-focused for digital touchpoints",
            typography: {
              primary_font: "Inter",
              secondary_font: "JetBrains Mono",
              font_sizes: {
                "heading-1": "3rem",
                "heading-2": "2.25rem",
                "heading-3": "1.75rem",
                "body": "1rem",
                "caption": "0.875rem",
              },
            },
            color_palette: {
              primary: "#3b82f6",
              secondary: "#8b5cf6",
              accent: "#10b981",
              neutral: ["#ffffff", "#f1f5f9", "#475569", "#0f172a"],
              semantic: {
                "success": "#10b981",
                "warning": "#f59e0b",
                "error": "#ef4444",
                "info": "#3b82f6",
              },
            },
            logo_usage: {
              primary_logo_url: "/assets/logo-digital.svg",
              variations: ["standard", "compact", "icon", "wordmark"],
              minimum_size: "20px",
              clear_space: "Equal to logo height on all sides",
              do_not_use: ["No gradients", "No shadows", "No rotation"],
            },
            dos_donts: {
              dos: [
                "Optimize for screen readability",
                "Use appropriate contrast ratios",
                "Implement responsive typography",
                "Maintain loading performance",
              ],
              donts: [
                "Don't use print-specific colors",
                "Don't ignore mobile optimization",
                "Don't compromise accessibility",
                "Don't use fixed layouts",
              ],
            },
            attachments: [],
            owner: user?.id || "user-2",
            owner_name: "Digital Designer",
            status: "review",
            category: "digital",
            version: "1.3",
            last_updated: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000).toISOString(),
            created_at: new Date(Date.now() - 15 * 24 * 60 * 60 * 1000).toISOString(),
          },
        ];

        // Mock user personas
        const mockPersonas: UserPersona[] = [
          {
            id: "persona-1",
            name: "Tech-Savvy Manager",
            summary: "Experienced real estate manager who embraces technology to streamline operations and improve team productivity.",
            demographics: {
              age_range: "35-45",
              location: "Urban/Suburban",
              income_level: "$75,000 - $120,000",
              occupation: "Real Estate Manager",
              education: "Bachelor's Degree",
            },
            psychographics: {
              personality_traits: ["Goal-oriented", "Detail-focused", "Team-oriented", "Analytical"],
              values: ["Efficiency", "Growth", "Innovation", "Team success"],
              interests: ["Technology", "Leadership", "Process optimization", "Data analysis"],
              lifestyle: "Busy professional balancing work and family responsibilities",
            },
            goals: [
              "Increase team productivity by 25%",
              "Reduce administrative overhead",
              "Improve client satisfaction scores",
              "Streamline reporting processes",
              "Enhance team collaboration",
            ],
            pain_points: [
              "Manual data entry takes too much time",
              "Difficult to track team performance",
              "Client communication scattered across platforms",
              "Reporting is time-consuming and error-prone",
              "Hard to maintain consistency across team",
            ],
            motivations: [
              "Team success and recognition",
              "Career advancement opportunities",
              "Operational efficiency gains",
              "Technology adoption benefits",
            ],
            preferred_channels: ["Email", "Mobile app", "Web dashboard", "Video calls", "Slack"],
            technology_comfort: "high",
            segments: ["Management", "Power Users", "Early Adopters"],
            tags: ["manager", "tech-savvy", "efficiency-focused", "team-leader"],
            quote: "I need tools that help my team work smarter, not harder.",
            created_by: user?.id || "user-1",
            created_by_name: user?.name || "UX Researcher",
            last_updated: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000).toISOString(),
            created_at: new Date(Date.now() - 20 * 24 * 60 * 60 * 1000).toISOString(),
          },
          {
            id: "persona-2",
            name: "Traditional Sales Agent",
            summary: "Experienced sales professional who values relationship-building and prefers proven methods over new technology.",
            demographics: {
              age_range: "45-60",
              location: "Suburban/Rural",
              income_level: "$50,000 - $85,000",
              occupation: "Real Estate Agent",
              education: "High School/Some College",
            },
            psychographics: {
              personality_traits: ["Relationship-focused", "Experienced", "Cautious", "Persistent"],
              values: ["Trust", "Reliability", "Personal connections", "Proven methods"],
              interests: ["Networking", "Community involvement", "Traditional marketing", "Client relationships"],
              lifestyle: "Community-focused with established routines and preferences",
            },
            goals: [
              "Maintain strong client relationships",
              "Increase referral business",
              "Simplify daily workflows",
              "Reduce technology complexity",
              "Focus on high-value activities",
            ],
            pain_points: [
              "Too many complex software systems",
              "Constant technology changes",
              "Time spent learning new tools",
              "Fear of making mistakes with technology",
              "Preference for phone/in-person communication",
            ],
            motivations: [
              "Client satisfaction and referrals",
              "Maintaining competitive edge",
              "Simple, effective tools",
              "Personal relationship building",
            ],
            preferred_channels: ["Phone", "Email", "In-person meetings", "Print materials"],
            technology_comfort: "low",
            segments: ["Traditional Users", "Relationship-focused", "Experience-driven"],
            tags: ["traditional", "relationship-focused", "cautious", "experienced"],
            quote: "I just want simple tools that help me serve my clients better.",
            created_by: user?.id || "user-2",
            created_by_name: "Product Manager",
            last_updated: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString(),
            created_at: new Date(Date.now() - 25 * 24 * 60 * 60 * 1000).toISOString(),
          },
          {
            id: "persona-3",
            name: "New Graduate Agent",
            summary: "Recent graduate entering real estate with high digital expectations and eagerness to learn modern tools.",
            demographics: {
              age_range: "22-28",
              location: "Urban",
              income_level: "$35,000 - $55,000",
              occupation: "Junior Real Estate Agent",
              education: "Bachelor's/Master's Degree",
            },
            psychographics: {
              personality_traits: ["Eager to learn", "Digital native", "Ambitious", "Social"],
              values: ["Growth", "Innovation", "Work-life balance", "Collaboration"],
              interests: ["Social media", "Technology", "Networking", "Professional development"],
              lifestyle: "Fast-paced, social, and technology-integrated daily routine",
            },
            goals: [
              "Build professional network quickly",
              "Learn industry best practices",
              "Establish personal brand",
              "Achieve first successful deals",
              "Develop expertise efficiently",
            ],
            pain_points: [
              "Overwhelming amount of information to learn",
              "Limited industry connections",
              "Budget constraints for tools/training",
              "Imposter syndrome in professional settings",
              "Difficulty standing out in competitive market",
            ],
            motivations: [
              "Career growth and recognition",
              "Financial independence",
              "Professional achievement",
              "Learning and development",
            ],
            preferred_channels: ["Mobile app", "Social media", "Video content", "Online training", "Peer networks"],
            technology_comfort: "high",
            segments: ["New Users", "Digital Natives", "Growth-oriented"],
            tags: ["new-graduate", "digital-native", "ambitious", "learning-focused"],
            quote: "I want tools that help me learn fast and connect with the right people.",
            created_by: user?.id || "user-3",
            created_by_name: "UX Designer",
            last_updated: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000).toISOString(),
            created_at: new Date(Date.now() - 10 * 24 * 60 * 60 * 1000).toISOString(),
          },
        ];

        // Mock user journeys
        const mockJourneys: UserJourney[] = [
          {
            id: "journey-1",
            name: "New User Onboarding",
            description: "Complete onboarding experience for new real estate agents joining the platform",
            target_persona: "persona-3",
            target_persona_name: "New Graduate Agent",
            stages: [
              {
                id: "stage-1",
                name: "Discovery",
                description: "User learns about the platform and decides to sign up",
                duration: "1-3 days",
                touchpoints: ["Website", "Social media", "Referrals", "Demo videos"],
                emotions: ["curious", "hopeful"],
                pain_points: ["Information overload", "Skepticism about ROI"],
                opportunities: ["Clear value proposition", "Social proof", "Free trial"],
                metrics: ["Conversion rate", "Time to signup", "Source attribution"],
                order: 1,
              },
              {
                id: "stage-2",
                name: "Registration",
                description: "User creates account and completes initial setup",
                duration: "30 minutes",
                touchpoints: ["Signup form", "Email verification", "Welcome sequence"],
                emotions: ["excited", "slightly confused"],
                pain_points: ["Complex forms", "Too many steps", "Technical issues"],
                opportunities: ["Progressive disclosure", "Clear guidance", "Quick wins"],
                metrics: ["Completion rate", "Drop-off points", "Support tickets"],
                order: 2,
              },
              {
                id: "stage-3",
                name: "Initial Setup",
                description: "Profile completion and basic configuration",
                duration: "1-2 hours",
                touchpoints: ["Profile wizard", "Settings", "Tutorials", "Help center"],
                emotions: ["engaged", "overwhelmed"],
                pain_points: ["Too many options", "Unclear priorities", "Time investment"],
                opportunities: ["Smart defaults", "Guided setup", "Progress indicators"],
                metrics: ["Setup completion", "Feature adoption", "Time to value"],
                order: 3,
              },
              {
                id: "stage-4",
                name: "First Success",
                description: "User completes first meaningful action in the system",
                duration: "1-2 weeks",
                touchpoints: ["Core features", "Support", "Training materials", "Mentorship"],
                emotions: ["accomplished", "confident"],
                pain_points: ["Learning curve", "Feature discovery", "Best practices"],
                opportunities: ["Celebration moments", "Next step guidance", "Peer connection"],
                metrics: ["Feature usage", "Success rate", "Engagement"],
                order: 4,
              },
              {
                id: "stage-5",
                name: "Habit Formation",
                description: "User develops regular usage patterns and sees ongoing value",
                duration: "30-60 days",
                touchpoints: ["Daily workflows", "Reporting", "Team collaboration", "Mobile app"],
                emotions: ["satisfied", "productive"],
                pain_points: ["Workflow optimization", "Advanced features", "Integration needs"],
                opportunities: ["Advanced training", "Power user features", "Community"],
                metrics: ["Daily active users", "Feature depth", "Retention"],
                order: 5,
              },
            ],
            key_moments: [
              "First successful login",
              "Profile completion",
              "First contact added",
              "First deal created",
              "First report generated",
            ],
            overall_health_score: 78,
            completion_rate: 65,
            satisfaction_score: 4.2,
            owner: user?.id || "user-1",
            owner_name: user?.name || "Product Manager",
            status: "completed",
            last_updated: new Date(Date.now() - 4 * 24 * 60 * 60 * 1000).toISOString(),
            created_at: new Date(Date.now() - 35 * 24 * 60 * 60 * 1000).toISOString(),
          },
          {
            id: "journey-2",
            name: "Deal Management Workflow",
            description: "End-to-end process for managing deals from lead to closing",
            target_persona: "persona-1",
            target_persona_name: "Tech-Savvy Manager",
            stages: [
              {
                id: "stage-6",
                name: "Lead Qualification",
                description: "Initial contact and qualification of potential deals",
                duration: "1-3 days",
                touchpoints: ["Lead forms", "Phone calls", "Email", "CRM"],
                emotions: ["hopeful", "analytical"],
                pain_points: ["Lead quality", "Response time", "Data entry"],
                opportunities: ["Automated scoring", "Quick capture", "Integration"],
                metrics: ["Lead quality score", "Response time", "Conversion rate"],
                order: 1,
              },
              {
                id: "stage-7",
                name: "Proposal Development",
                description: "Creating and presenting proposals to qualified leads",
                duration: "3-7 days",
                touchpoints: ["Proposal tools", "Templates", "Collaboration", "Review process"],
                emotions: ["focused", "collaborative"],
                pain_points: ["Template management", "Approval delays", "Version control"],
                opportunities: ["Smart templates", "Real-time collaboration", "Mobile access"],
                metrics: ["Proposal speed", "Win rate", "Client feedback"],
                order: 2,
              },
              {
                id: "stage-8",
                name: "Negotiation",
                description: "Back-and-forth negotiation and agreement finalization",
                duration: "1-4 weeks",
                touchpoints: ["Communication tools", "Document management", "Calendar", "Mobile"],
                emotions: ["tense", "strategic"],
                pain_points: ["Communication tracking", "Document versions", "Timeline pressure"],
                opportunities: ["Unified communication", "Smart notifications", "Progress tracking"],
                metrics: ["Negotiation cycles", "Close rate", "Time to close"],
                order: 3,
              },
              {
                id: "stage-9",
                name: "Closing",
                description: "Final paperwork, signatures, and deal completion",
                duration: "1-2 weeks",
                touchpoints: ["Document signing", "Payment processing", "Compliance", "Celebration"],
                emotions: ["relieved", "accomplished"],
                pain_points: ["Paperwork complexity", "Compliance requirements", "Coordination"],
                opportunities: ["Digital signatures", "Automated compliance", "Celebration"],
                metrics: ["Closing success rate", "Time to close", "Satisfaction"],
                order: 4,
              },
            ],
            key_moments: [
              "First qualified lead",
              "Proposal accepted",
              "Contract signed",
              "Deal closed",
              "Commission received",
            ],
            overall_health_score: 85,
            completion_rate: 72,
            satisfaction_score: 4.5,
            owner: user?.id || "user-2",
            owner_name: "Sales Director",
            status: "in_progress",
            last_updated: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000).toISOString(),
            created_at: new Date(Date.now() - 45 * 24 * 60 * 60 * 1000).toISOString(),
          },
        ];

        // Mock brand assets
        const mockAssets: BrandAsset[] = [
          {
            id: "asset-1",
            name: "Primary Logo Package",
            description: "Complete logo package with all variations and formats",
            file_url: "/assets/logo-package.zip",
            file_type: "application/zip",
            file_size: 2048000,
            asset_type: "logo",
            thumbnail_url: "/assets/logo-thumbnail.png",
            version: "3.1",
            tags: ["logo", "primary", "brand", "identity"],
            metadata: {
              formats: ["SVG", "PNG", "JPG", "EPS"],
              variations: ["horizontal", "vertical", "icon", "monochrome"],
              colors: ["full-color", "black", "white"],
            },
            is_public: true,
            share_url: "https://brand.dealhaven.com/assets/logo-package",
            uploaded_by: user?.id || "user-1",
            uploaded_by_name: user?.name || "Brand Manager",
            last_updated: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString(),
            created_at: new Date(Date.now() - 60 * 24 * 60 * 60 * 1000).toISOString(),
          },
          {
            id: "asset-2",
            name: "Color Palette Tokens",
            description: "Design tokens for the complete brand color system",
            file_url: "/assets/color-tokens.json",
            file_type: "application/json",
            file_size: 15420,
            asset_type: "color_tokens",
            version: "2.3",
            tags: ["colors", "tokens", "design-system", "css"],
            metadata: {
              format: "Design Tokens",
              usage: "CSS, Figma, Sketch",
              colors_count: 48,
            },
            is_public: false,
            uploaded_by: user?.id || "user-2",
            uploaded_by_name: "Design System Lead",
            last_updated: new Date(Date.now() - 12 * 24 * 60 * 60 * 1000).toISOString(),
            created_at: new Date(Date.now() - 40 * 24 * 60 * 60 * 1000).toISOString(),
          },
          {
            id: "asset-3",
            name: "Typography Scale",
            description: "Complete typography scale and font specifications",
            file_url: "/assets/typography-guide.pdf",
            file_type: "application/pdf",
            file_size: 890000,
            asset_type: "typography",
            thumbnail_url: "/assets/typography-thumbnail.png",
            version: "1.8",
            tags: ["typography", "fonts", "scale", "guidelines"],
            metadata: {
              fonts: ["Inter", "Roboto Mono"],
              scales: ["Mobile", "Desktop", "Print"],
              languages: ["English", "Spanish", "French"],
            },
            is_public: true,
            share_url: "https://brand.dealhaven.com/assets/typography-guide",
            uploaded_by: user?.id || "user-3",
            uploaded_by_name: "Typography Specialist",
            last_updated: new Date(Date.now() - 18 * 24 * 60 * 60 * 1000).toISOString(),
            created_at: new Date(Date.now() - 55 * 24 * 60 * 60 * 1000).toISOString(),
          },
        ];

        // Mock activities
        const mockActivities: BrandActivity[] = [
          {
            id: "activity-1",
            action: "updated",
            resource_type: "guideline",
            resource_id: "guideline-1",
            resource_name: "Primary Brand Guidelines",
            actor_id: user?.id || "user-1",
            actor_name: user?.name || "Brand Manager",
            details: { field: "color_palette", change: "Added new semantic colors" },
            timestamp: new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString(),
          },
          {
            id: "activity-2",
            action: "created",
            resource_type: "persona",
            resource_id: "persona-3",
            resource_name: "New Graduate Agent",
            actor_id: user?.id || "user-3",
            actor_name: "UX Designer",
            details: { segments: ["New Users", "Digital Natives"] },
            timestamp: new Date(Date.now() - 4 * 60 * 60 * 1000).toISOString(),
          },
          {
            id: "activity-3",
            action: "updated",
            resource_type: "journey",
            resource_id: "journey-1",
            resource_name: "New User Onboarding",
            actor_id: user?.id || "user-1",
            actor_name: "Product Manager",
            details: { stage: "Habit Formation", metric: "Increased retention to 65%" },
            timestamp: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000).toISOString(),
          },
          {
            id: "activity-4",
            action: "shared",
            resource_type: "asset",
            resource_id: "asset-1",
            resource_name: "Primary Logo Package",
            actor_id: user?.id || "user-1",
            actor_name: "Brand Manager",
            details: { share_method: "public_link", expires: "30 days" },
            timestamp: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString(),
          },
        ];

        // Calculate stats
        const stats: BrandStats = {
          total_guidelines: mockGuidelines.length,
          total_personas: mockPersonas.length,
          total_journeys: mockJourneys.length,
          total_assets: mockAssets.length,
          guidelines_completeness: 85,
          persona_coverage: 92,
          journey_mapping_progress: 78,
          assets_health: 94,
          recent_activity_count: mockActivities.length,
          changes_this_week: mockActivities.filter(a => 
            new Date(a.timestamp) > new Date(Date.now() - 7 * 24 * 60 * 60 * 1000)
          ).length,
          changes_this_month: mockActivities.filter(a => 
            new Date(a.timestamp) > new Date(Date.now() - 30 * 24 * 60 * 60 * 1000)
          ).length,
        };

        setState({
          guidelines: mockGuidelines,
          personas: mockPersonas,
          journeys: mockJourneys,
          assets: mockAssets,
          activities: mockActivities,
          stats,
          loading: false,
          error: null,
          filters: {
            guidelineSearch: "",
            guidelineStatus: "all",
            guidelineCategory: "all",
            personaSearch: "",
            personaSegment: "all",
            journeySearch: "",
            journeyStatus: "all",
            assetSearch: "",
            assetType: "all",
            activitySearch: "",
            activityType: "all",
          },
        });

      } catch (error) {
        setState(prev => ({
          ...prev,
          loading: false,
          error: 'Failed to load brand data'
        }));
      }
    };

    loadBrandData();
  }, [user]);

  // Filtered data based on current filters
  const filteredGuidelines = useMemo(() => {
    return state.guidelines.filter(guideline => {
      if (state.filters.guidelineSearch && !guideline.title.toLowerCase().includes(state.filters.guidelineSearch.toLowerCase())) {
        return false;
      }
      if (state.filters.guidelineStatus !== "all" && guideline.status !== state.filters.guidelineStatus) {
        return false;
      }
      if (state.filters.guidelineCategory !== "all" && guideline.category !== state.filters.guidelineCategory) {
        return false;
      }
      return true;
    });
  }, [state.guidelines, state.filters.guidelineSearch, state.filters.guidelineStatus, state.filters.guidelineCategory]);

  const filteredPersonas = useMemo(() => {
    return state.personas.filter(persona => {
      if (state.filters.personaSearch && !persona.name.toLowerCase().includes(state.filters.personaSearch.toLowerCase())) {
        return false;
      }
      if (state.filters.personaSegment !== "all" && !persona.segments.includes(state.filters.personaSegment)) {
        return false;
      }
      return true;
    });
  }, [state.personas, state.filters.personaSearch, state.filters.personaSegment]);

  const filteredJourneys = useMemo(() => {
    return state.journeys.filter(journey => {
      if (state.filters.journeySearch && !journey.name.toLowerCase().includes(state.filters.journeySearch.toLowerCase())) {
        return false;
      }
      if (state.filters.journeyStatus !== "all" && journey.status !== state.filters.journeyStatus) {
        return false;
      }
      return true;
    });
  }, [state.journeys, state.filters.journeySearch, state.filters.journeyStatus]);

  const filteredAssets = useMemo(() => {
    return state.assets.filter(asset => {
      if (state.filters.assetSearch && !asset.name.toLowerCase().includes(state.filters.assetSearch.toLowerCase())) {
        return false;
      }
      if (state.filters.assetType !== "all" && asset.asset_type !== state.filters.assetType) {
        return false;
      }
      return true;
    });
  }, [state.assets, state.filters.assetSearch, state.filters.assetType]);

  const filteredActivities = useMemo(() => {
    return state.activities.filter(activity => {
      if (state.filters.activitySearch && !activity.resource_name.toLowerCase().includes(state.filters.activitySearch.toLowerCase())) {
        return false;
      }
      if (state.filters.activityType !== "all" && activity.resource_type !== state.filters.activityType) {
        return false;
      }
      return true;
    });
  }, [state.activities, state.filters.activitySearch, state.filters.activityType]);

  // Actions
  const updateFilters = (newFilters: Partial<typeof state.filters>) => {
    setState(prev => ({
      ...prev,
      filters: { ...prev.filters, ...newFilters },
    }));
  };

  const createGuideline = async (guidelineData: Omit<BrandGuideline, 'id' | 'created_at' | 'last_updated'>) => {
    const newGuideline: BrandGuideline = {
      ...guidelineData,
      id: `guideline-${Date.now()}`,
      created_at: new Date().toISOString(),
      last_updated: new Date().toISOString(),
    };

    setState(prev => ({
      ...prev,
      guidelines: [newGuideline, ...prev.guidelines],
      stats: {
        ...prev.stats,
        total_guidelines: prev.stats.total_guidelines + 1,
      },
    }));

    // Emit real-time event
    emitEvent({
      type: 'user_viewing',
      data: {
        module: 'brand',
        recordId: newGuideline.id,
        user: user?.name || 'Unknown',
        timestamp: new Date().toISOString(),
      },
    });

    // Add activity
    const activity: BrandActivity = {
      id: `activity-${Date.now()}`,
      action: "created",
      resource_type: "guideline",
      resource_id: newGuideline.id,
      resource_name: newGuideline.title,
      actor_id: user?.id || "unknown",
      actor_name: user?.name || "Unknown User",
      details: { category: newGuideline.category, status: newGuideline.status },
      timestamp: new Date().toISOString(),
    };

    setState(prev => ({
      ...prev,
      activities: [activity, ...prev.activities],
    }));

    return newGuideline;
  };

  const updateGuideline = async (id: string, updates: Partial<BrandGuideline>) => {
    setState(prev => ({
      ...prev,
      guidelines: prev.guidelines.map(guideline =>
        guideline.id === id
          ? { ...guideline, ...updates, last_updated: new Date().toISOString() }
          : guideline
      ),
    }));

    // Add activity
    const activity: BrandActivity = {
      id: `activity-${Date.now()}`,
      action: "updated",
      resource_type: "guideline",
      resource_id: id,
      resource_name: updates.title || "Guideline",
      actor_id: user?.id || "unknown",
      actor_name: user?.name || "Unknown User",
      details: updates,
      timestamp: new Date().toISOString(),
    };

    setState(prev => ({
      ...prev,
      activities: [activity, ...prev.activities],
    }));
  };

  const deleteGuideline = async (id: string) => {
    const guideline = state.guidelines.find(g => g.id === id);
    
    setState(prev => ({
      ...prev,
      guidelines: prev.guidelines.filter(g => g.id !== id),
      stats: {
        ...prev.stats,
        total_guidelines: prev.stats.total_guidelines - 1,
      },
    }));

    if (guideline) {
      const activity: BrandActivity = {
        id: `activity-${Date.now()}`,
        action: "deleted",
        resource_type: "guideline",
        resource_id: id,
        resource_name: guideline.title,
        actor_id: user?.id || "unknown",
        actor_name: user?.name || "Unknown User",
        details: { category: guideline.category },
        timestamp: new Date().toISOString(),
      };

      setState(prev => ({
        ...prev,
        activities: [activity, ...prev.activities],
      }));
    }
  };

  const createPersona = async (personaData: Omit<UserPersona, 'id' | 'created_at' | 'last_updated'>) => {
    const newPersona: UserPersona = {
      ...personaData,
      id: `persona-${Date.now()}`,
      created_at: new Date().toISOString(),
      last_updated: new Date().toISOString(),
    };

    setState(prev => ({
      ...prev,
      personas: [newPersona, ...prev.personas],
      stats: {
        ...prev.stats,
        total_personas: prev.stats.total_personas + 1,
      },
    }));

    // Add activity
    const activity: BrandActivity = {
      id: `activity-${Date.now()}`,
      action: "created",
      resource_type: "persona",
      resource_id: newPersona.id,
      resource_name: newPersona.name,
      actor_id: user?.id || "unknown",
      actor_name: user?.name || "Unknown User",
      details: { segments: newPersona.segments, tags: newPersona.tags },
      timestamp: new Date().toISOString(),
    };

    setState(prev => ({
      ...prev,
      activities: [activity, ...prev.activities],
    }));

    return newPersona;
  };

  const updatePersona = async (id: string, updates: Partial<UserPersona>) => {
    setState(prev => ({
      ...prev,
      personas: prev.personas.map(persona =>
        persona.id === id
          ? { ...persona, ...updates, last_updated: new Date().toISOString() }
          : persona
      ),
    }));
  };

  const deletePersona = async (id: string) => {
    const persona = state.personas.find(p => p.id === id);
    
    setState(prev => ({
      ...prev,
      personas: prev.personas.filter(p => p.id !== id),
      stats: {
        ...prev.stats,
        total_personas: prev.stats.total_personas - 1,
      },
    }));

    if (persona) {
      const activity: BrandActivity = {
        id: `activity-${Date.now()}`,
        action: "deleted",
        resource_type: "persona",
        resource_id: id,
        resource_name: persona.name,
        actor_id: user?.id || "unknown",
        actor_name: user?.name || "Unknown User",
        details: { segments: persona.segments },
        timestamp: new Date().toISOString(),
      };

      setState(prev => ({
        ...prev,
        activities: [activity, ...prev.activities],
      }));
    }
  };

  const createJourney = async (journeyData: Omit<UserJourney, 'id' | 'created_at' | 'last_updated'>) => {
    const newJourney: UserJourney = {
      ...journeyData,
      id: `journey-${Date.now()}`,
      created_at: new Date().toISOString(),
      last_updated: new Date().toISOString(),
    };

    setState(prev => ({
      ...prev,
      journeys: [newJourney, ...prev.journeys],
      stats: {
        ...prev.stats,
        total_journeys: prev.stats.total_journeys + 1,
      },
    }));

    return newJourney;
  };

  const updateJourney = async (id: string, updates: Partial<UserJourney>) => {
    setState(prev => ({
      ...prev,
      journeys: prev.journeys.map(journey =>
        journey.id === id
          ? { ...journey, ...updates, last_updated: new Date().toISOString() }
          : journey
      ),
    }));
  };

  const deleteJourney = async (id: string) => {
    setState(prev => ({
      ...prev,
      journeys: prev.journeys.filter(j => j.id !== id),
      stats: {
        ...prev.stats,
        total_journeys: prev.stats.total_journeys - 1,
      },
    }));
  };

  const uploadAsset = async (assetData: Omit<BrandAsset, 'id' | 'created_at' | 'last_updated'>) => {
    const newAsset: BrandAsset = {
      ...assetData,
      id: `asset-${Date.now()}`,
      created_at: new Date().toISOString(),
      last_updated: new Date().toISOString(),
    };

    setState(prev => ({
      ...prev,
      assets: [newAsset, ...prev.assets],
      stats: {
        ...prev.stats,
        total_assets: prev.stats.total_assets + 1,
      },
    }));

    return newAsset;
  };

  const deleteAsset = async (id: string) => {
    setState(prev => ({
      ...prev,
      assets: prev.assets.filter(a => a.id !== id),
      stats: {
        ...prev.stats,
        total_assets: prev.stats.total_assets - 1,
      },
    }));
  };

  const exportBrandData = async (selectedTypes: string[]) => {
    const exportData: any = {};
    
    if (selectedTypes.includes('guidelines')) {
      exportData.guidelines = state.guidelines;
    }
    if (selectedTypes.includes('personas')) {
      exportData.personas = state.personas;
    }
    if (selectedTypes.includes('journeys')) {
      exportData.journeys = state.journeys;
    }
    if (selectedTypes.includes('assets')) {
      exportData.assets = state.assets;
    }

    const dataStr = JSON.stringify(exportData, null, 2);
    const dataBlob = new Blob([dataStr], { type: 'application/json' });
    const url = URL.createObjectURL(dataBlob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `brand_data_${new Date().toISOString().split('T')[0]}.json`;
    link.click();
    URL.revokeObjectURL(url);
  };

  return {
    ...state,
    filteredGuidelines,
    filteredPersonas,
    filteredJourneys,
    filteredAssets,
    filteredActivities,
    updateFilters,
    createGuideline,
    updateGuideline,
    deleteGuideline,
    createPersona,
    updatePersona,
    deletePersona,
    createJourney,
    updateJourney,
    deleteJourney,
    uploadAsset,
    deleteAsset,
    exportBrandData,
  };
}
