// Demo overlay component for guided tours

import React, { useEffect, useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { DemoStep, DemoFlow, DemoProgress } from '@/lib/demo/demo-system';
import { DemoMockup } from './DemoMockup';
import { 
  ArrowRight, 
  ArrowLeft, 
  X, 
  Play, 
  CheckCircle, 
  SkipForward,
  Lightbulb
} from 'lucide-react';

interface DemoOverlayProps {
  step: DemoStep;
  progress: DemoProgress;
  flow: DemoFlow;
  onNext: () => boolean;
  onPrevious: () => boolean;
  onClose: () => void;
  onComplete: () => void;
}

export const DemoOverlay: React.FC<DemoOverlayProps> = ({
  step,
  progress,
  flow,
  onNext,
  onPrevious,
  onClose,
  onComplete,
}) => {
  const [isVisible, setIsVisible] = useState(true);
  const [showHighlight, setShowHighlight] = useState(false);

  const progressPercentage = ((progress.currentStep + 1) / progress.totalSteps) * 100;
  const isFirstStep = progress.currentStep === 0;
  const isLastStep = progress.currentStep === progress.totalSteps - 1;

  useEffect(() => {
    setIsVisible(true);
    setShowHighlight(false);
    
    // Add highlight effect for targeted elements
    if (step.targetElement && step.position !== 'center') {
      const timer = setTimeout(() => setShowHighlight(true), 500);
      return () => clearTimeout(timer);
    }
  }, [step]);

  const handleNext = () => {
    if (isLastStep) {
      onComplete();
    } else {
      const hasNext = onNext();
      if (!hasNext) {
        onComplete();
      }
    }
  };

  const getPositionClasses = (position: string) => {
    switch (position) {
      case 'top':
        return 'top-4 left-1/2 transform -translate-x-1/2';
      case 'bottom':
        return 'bottom-4 left-1/2 transform -translate-x-1/2';
      case 'left':
        return 'left-4 top-1/2 transform -translate-y-1/2';
      case 'right':
        return 'right-4 top-1/2 transform -translate-y-1/2';
      case 'center':
      default:
        return 'top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2';
    }
  };

  if (!isVisible) return null;

  return (
    <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm">
      {/* Background mockup */}
      <div className="absolute inset-0">
        <DemoMockup 
          step={step}
          showHighlight={showHighlight}
          onInteraction={() => {
            if (step.completionCriteria === 'interaction') {
              handleNext();
            }
          }}
        />
      </div>

      {/* Demo step card */}
      <div className={`absolute z-10 max-w-md ${getPositionClasses(step.position || 'center')}`}>
        <Card className="shadow-xl border-primary/20 bg-background/95 backdrop-blur">
          <CardHeader className="pb-4">
            <div className="flex items-center justify-between mb-2">
              <Badge variant="secondary" className="text-xs">
                Step {progress.currentStep + 1} of {progress.totalSteps}
              </Badge>
              <Button variant="ghost" size="sm" onClick={onClose}>
                <X className="w-4 h-4" />
              </Button>
            </div>
            <CardTitle className="text-lg">{step.title}</CardTitle>
            <p className="text-sm text-muted-foreground">{step.description}</p>
          </CardHeader>

          <CardContent className="pt-0">
            <div className="space-y-4">
              {/* Step content */}
              <div className="text-sm leading-relaxed">
                {step.content}
              </div>

              {/* Progress bar */}
              <div>
                <Progress value={progressPercentage} className="mb-2" />
                <div className="flex justify-between text-xs text-muted-foreground">
                  <span>{flow.name}</span>
                  <span>{Math.round(progressPercentage)}% complete</span>
                </div>
              </div>

              {/* Interactive hints */}
              {step.action && step.completionCriteria === 'interaction' && (
                <div className="flex items-start gap-2 p-3 bg-blue-50 border border-blue-200 rounded-lg">
                  <Lightbulb className="w-4 h-4 text-blue-600 flex-shrink-0 mt-0.5" />
                  <div className="text-xs text-blue-800">
                    {step.action === 'click' && 'Click the highlighted element to continue'}
                    {step.action === 'hover' && 'Hover over the highlighted element to continue'}
                    {step.action === 'type' && 'Type in the highlighted field to continue'}
                    {step.action === 'scroll' && 'Scroll to see more content'}
                  </div>
                </div>
              )}

              <Separator />

              {/* Navigation buttons */}
              <div className="flex items-center justify-between">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={onPrevious}
                  disabled={isFirstStep}
                >
                  <ArrowLeft className="w-4 h-4 mr-1" />
                  Previous
                </Button>

                <div className="flex items-center gap-2">
                  {step.skippable !== false && !isLastStep && (
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={handleNext}
                    >
                      <SkipForward className="w-4 h-4 mr-1" />
                      Skip
                    </Button>
                  )}
                  
                  {step.completionCriteria === 'manual' && (
                    <Button
                      size="sm"
                      onClick={handleNext}
                    >
                      {isLastStep ? (
                        <>
                          <CheckCircle className="w-4 h-4 mr-1" />
                          Complete
                        </>
                      ) : (
                        <>
                          Next
                          <ArrowRight className="w-4 h-4 ml-1" />
                        </>
                      )}
                    </Button>
                  )}
                </div>
              </div>

              {/* Auto-advance indicator */}
              {step.completionCriteria === 'auto' && step.duration && (
                <div className="text-center">
                  <div className="text-xs text-muted-foreground mb-2">
                    Auto-advancing in {Math.ceil((step.duration || 0) / 1000)} seconds...
                  </div>
                  <Progress 
                    value={100} 
                    className="h-1"
                    style={{
                      animation: `shrink ${step.duration}ms linear forwards`
                    }}
                  />
                </div>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Pointer arrow for non-center positions */}
        {step.position && step.position !== 'center' && (
          <div className={`absolute ${getArrowClasses(step.position)} w-4 h-4 bg-background border border-border transform rotate-45 ${getArrowPosition(step.position)}`} />
        )}
      </div>

      {/* Skip entire demo button */}
      <div className="absolute top-4 right-4 z-20">
        <Button variant="outline" size="sm" onClick={onClose}>
          Skip Demo
        </Button>
      </div>

      {/* Progress indicator */}
      <div className="absolute bottom-4 left-4 z-20">
        <div className="flex items-center gap-1">
          {flow.steps.map((_, index) => (
            <div
              key={index}
              className={`w-2 h-2 rounded-full transition-colors ${
                index <= progress.currentStep ? 'bg-primary' : 'bg-white/30'
              }`}
            />
          ))}
        </div>
      </div>
    </div>
  );
};

// Helper functions for arrow positioning
const getArrowClasses = (position: string) => {
  switch (position) {
    case 'top':
      return 'top-full left-1/2 transform -translate-x-1/2 -translate-y-1/2';
    case 'bottom':
      return 'bottom-full left-1/2 transform -translate-x-1/2 translate-y-1/2';
    case 'left':
      return 'left-full top-1/2 transform -translate-x-1/2 -translate-y-1/2';
    case 'right':
      return 'right-full top-1/2 transform translate-x-1/2 -translate-y-1/2';
    default:
      return '';
  }
};

const getArrowPosition = (position: string) => {
  switch (position) {
    case 'top':
    case 'bottom':
      return 'border-l-transparent border-r-transparent';
    case 'left':
    case 'right':
      return 'border-t-transparent border-b-transparent';
    default:
      return '';
  }
};

// Add CSS animation for auto-advance progress
const style = document.createElement('style');
style.textContent = `
  @keyframes shrink {
    from { transform: scaleX(1); }
    to { transform: scaleX(0); }
  }
`;
if (!document.head.querySelector('style[data-demo-animations]')) {
  style.setAttribute('data-demo-animations', 'true');
  document.head.appendChild(style);
}
