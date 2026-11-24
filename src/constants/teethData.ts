import type { ToothDefinition, ToothPosition } from '../types';

const RAW_TEETH: [ToothPosition, string, 'upper' | 'lower', 'left' | 'right', number, number][] = [
  ['upper_central_left', 'Upper Central Incisor (L)', 'upper', 'left', 8, 12],
  ['upper_central_right', 'Upper Central Incisor (R)', 'upper', 'right', 8, 12],
  ['upper_lateral_left', 'Upper Lateral Incisor (L)', 'upper', 'left', 9, 13],
  ['upper_lateral_right', 'Upper Lateral Incisor (R)', 'upper', 'right', 9, 13],
  ['upper_canine_left', 'Upper Canine (L)', 'upper', 'left', 16, 22],
  ['upper_canine_right', 'Upper Canine (R)', 'upper', 'right', 16, 22],
  ['upper_first_molar_left', 'Upper First Molar (L)', 'upper', 'left', 13, 19],
  ['upper_first_molar_right', 'Upper First Molar (R)', 'upper', 'right', 13, 19],
  ['upper_second_molar_left', 'Upper Second Molar (L)', 'upper', 'left', 25, 33],
  ['upper_second_molar_right', 'Upper Second Molar (R)', 'upper', 'right', 25, 33],
  ['lower_central_left', 'Lower Central Incisor (L)', 'lower', 'left', 6, 10],
  ['lower_central_right', 'Lower Central Incisor (R)', 'lower', 'right', 6, 10],
  ['lower_lateral_left', 'Lower Lateral Incisor (L)', 'lower', 'left', 10, 16],
  ['lower_lateral_right', 'Lower Lateral Incisor (R)', 'lower', 'right', 10, 16],
  ['lower_canine_left', 'Lower Canine (L)', 'lower', 'left', 17, 23],
  ['lower_canine_right', 'Lower Canine (R)', 'lower', 'right', 17, 23],
  ['lower_first_molar_left', 'Lower First Molar (L)', 'lower', 'left', 14, 18],
  ['lower_first_molar_right', 'Lower First Molar (R)', 'lower', 'right', 14, 18],
  ['lower_second_molar_left', 'Lower Second Molar (L)', 'lower', 'left', 23, 31],
  ['lower_second_molar_right', 'Lower Second Molar (R)', 'lower', 'right', 23, 31],
];

export const PRIMARY_TEETH: ToothDefinition[] = RAW_TEETH.map(
  ([id, name, jaw, side, min, max]) => ({
    id,
    name,
    jaw,
    side,
    typicalEruptionMonthRange: [min, max],
  }),
);
