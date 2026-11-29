import React from "react";
import { Composition } from "remotion";
import { Film } from "./Film";
import { DURATION } from "./data";

export const Root: React.FC = () => (
  <Composition id="Film" component={Film} durationInFrames={DURATION} fps={30} width={1920} height={1080} />
);
