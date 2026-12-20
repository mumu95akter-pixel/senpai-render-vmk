import React from 'react';
import { Composition } from 'remotion';
import { ViolentMediaKids } from './VMK.jsx';
import props from '../../public/data/vmk_props.json';

// Separate entry point: renders only this video. All frames come from vmk_props.json
// (built by tools/vm_build.py from timeline.json + vo_words.json; never hand-typed).
export const VmkRoot = () => (
  <Composition id="ViolentMediaKids" component={ViolentMediaKids} durationInFrames={props.totalF} fps={30}
    width={1920} height={1080} defaultProps={props}
    calculateMetadata={({ props: p }) => ({ durationInFrames: p.totalF })} />
);
