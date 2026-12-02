import React from 'react';
import { StepBars } from '@/components/pickup/StepBars';

export type DropOffStage = 'accepted' | 'on_my_way' | 'at_yard' | 'paid';

interface Props {
  currentStage: DropOffStage;
}

const STAGES: { key: DropOffStage; label: string }[] = [
  { key: 'accepted', label: 'Accepted' },
  { key: 'on_my_way', label: 'On my way' },
  { key: 'at_yard', label: 'At the yard' },
  { key: 'paid', label: 'Paid' },
];

export const DropOffStepper: React.FC<Props> = ({ currentStage }) => (
  <StepBars
    labels={STAGES.map((s) => s.label)}
    currentIndex={Math.max(0, STAGES.findIndex((s) => s.key === currentStage))}
  />
);

export default DropOffStepper;
