import { CAR_VARIANTS } from '../../data/cars';
import { buildM4Car, type BuiltM4Car } from './buildM4Model';

export function buildM4CompetitionXDrive(): BuiltM4Car {
  return buildM4Car(CAR_VARIANTS[1]);
}
