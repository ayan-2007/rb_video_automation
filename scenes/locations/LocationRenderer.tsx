import React from 'react';
import type { LocationId, TimeOfDay } from '../../config/config';
import {
  HouseInteriorLocation,
  MainStreetLocation,
  SchoolHallLocation,
  TownSquareLocation,
} from './TownLocationsA';
import {
  ControlRoomLocation,
  ParkLocation,
  SpookyAlleyLocation,
  TownEntranceLocation,
} from './TownLocationsB';
import {
  BramblebrookJailLocation,
  LanternBridgeLocation,
  SunflowerCafeLocation,
  TreehouseMeadowLocation,
} from './TownLocationsC';

export interface LocationRendererProps {
  locationId: LocationId;
  timeOfDay: TimeOfDay;
  timeSec: number;
  rimOverride?: string;
  sceneProgress?: number;
  hudValue?: string;
}

export const LocationRenderer: React.FC<LocationRendererProps> = ({
  locationId,
  timeOfDay,
  timeSec,
  rimOverride,
  sceneProgress = 0,
  hudValue,
}) => {
  switch (locationId) {
    case 'town_square':
      return <TownSquareLocation timeOfDay={timeOfDay} timeSec={timeSec} rimOverride={rimOverride} />;
    case 'main_street':
      return <MainStreetLocation timeOfDay={timeOfDay} timeSec={timeSec} rimOverride={rimOverride} />;
    case 'house':
      return <HouseInteriorLocation timeOfDay={timeOfDay} timeSec={timeSec} rimOverride={rimOverride} />;
    case 'school_hall':
      return <SchoolHallLocation timeOfDay={timeOfDay} timeSec={timeSec} rimOverride={rimOverride} />;
    case 'park':
      return <ParkLocation timeOfDay={timeOfDay} timeSec={timeSec} rimOverride={rimOverride} />;
    case 'spooky_alley':
      return <SpookyAlleyLocation timeOfDay={timeOfDay} timeSec={timeSec} rimOverride={rimOverride} />;
    case 'town_entrance':
      return <TownEntranceLocation timeOfDay={timeOfDay} timeSec={timeSec} rimOverride={rimOverride} />;
    case 'control_room':
      return <ControlRoomLocation timeOfDay={timeOfDay} timeSec={timeSec} rimOverride={rimOverride} />;
    case 'lantern_bridge':
      return (
        <LanternBridgeLocation
          timeOfDay={timeOfDay}
          timeSec={timeSec}
          rimOverride={rimOverride}
          sceneProgress={sceneProgress}
          hudValue={hudValue}
        />
      );
    case 'treehouse_meadow':
      return (
        <TreehouseMeadowLocation
          timeOfDay={timeOfDay}
          timeSec={timeSec}
          rimOverride={rimOverride}
          sceneProgress={sceneProgress}
          hudValue={hudValue}
        />
      );
    case 'bramblebrook_jail':
      return (
        <BramblebrookJailLocation
          timeOfDay={timeOfDay}
          timeSec={timeSec}
          rimOverride={rimOverride}
          sceneProgress={sceneProgress}
          hudValue={hudValue}
        />
      );
    case 'sunflower_cafe':
      return (
        <SunflowerCafeLocation
          timeOfDay={timeOfDay}
          timeSec={timeSec}
          rimOverride={rimOverride}
          sceneProgress={sceneProgress}
          hudValue={hudValue}
        />
      );
  }
};
