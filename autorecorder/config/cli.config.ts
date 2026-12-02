/**
 * CLI recordings: none for this harness (the React Native quickstart scaffolds with the React Native
 * CLI, which is not filmed). The exports stay because core/doctor.ts and core/cli/* import them.
 */
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { type DistributionConfig } from '../core/cli/distribute';
import { defineCliFlows, defineCliVideos } from '../core/cli/flow';

export const CLI_DISTRIBUTION: DistributionConfig = {
  source: join(tmpdir(), 'rn-cli-unused'),
  targets: [],
  exclude: ['node_modules', '.git'],
  envFiles: [],
};

export const CLI_FLOWS = defineCliFlows([]);

export const REMEDIATED_FLOWS = new Set<string>([]);

export const PROVES_BROKEN = new Set<string>([]);

export const CLI_VIDEOS = defineCliVideos([]);
