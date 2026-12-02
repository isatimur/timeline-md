#!/usr/bin/env node
// Entry point for `npx timeline-md`. A thin wrapper: the engine lives inside the
// skill folder, so a skill installed on its own carries the same CLI.
import { main } from '../skills/timeline-md/scripts/timeline-md.mjs';

main();
