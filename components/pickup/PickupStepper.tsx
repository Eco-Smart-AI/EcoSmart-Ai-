import React from 'react';
import { StepBars } from '@/components/pickup/StepBars';

export type PickupStage = 'accepted' | 'on_the_way' | 'arrived' | 'agreed' | 'paid';

interface Props {
  currentStage: PickupStage;
}

const STAGES: { key: PickupStage; label: string }[] = [
  { key: 'accepted', label: 'Accepted' },
  { key: 'on_the_way', label: 'On the way' },
  { key: 'arrived', label: 'Arrived' },
  { key: 'agreed', label: 'Agreed' },
  { key: 'paid', label: 'Paid' },
];

export const PickupStepper: React.FC<Props> = ({ currentStage }) => (
  <StepBars
    labels={STAGES.map((s) => s.label)}
    currentIndex={Math.max(0, STAGES.findIndex((s) => s.key === currentStage))}
  />
);

export default PickupStepper;
