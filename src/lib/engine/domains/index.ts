import type { DomainDefinition, MicroworldId } from "../types";
import { bayesDomain } from "./bayes";
import { circuitsDomain } from "./circuits";
import { kinematicsDomain } from "./kinematics";
import { linearDomain } from "./linear";
import { scalingDomain } from "./scaling";

export const DOMAINS: Record<MicroworldId, DomainDefinition> = {
  scaling: scalingDomain,
  linear: linearDomain,
  kinematics: kinematicsDomain,
  circuits: circuitsDomain,
  bayes: bayesDomain,
};

export const DOMAIN_LIST: DomainDefinition[] = [
  scalingDomain,
  bayesDomain,
  kinematicsDomain,
  circuitsDomain,
  linearDomain,
];

export function getDomain(id: MicroworldId): DomainDefinition {
  return DOMAINS[id];
}
