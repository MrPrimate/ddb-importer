import DDBEnricherData from "../data/DDBEnricherData";
import { instantDuration } from "../data/ActivityShapes";

/**
 * The trigger every Tasha's Cauldron of Everything planar shard shares: its property fires when
 * the holder uses a Metamagic option on a spell, so its activity is special with this condition.
 */
export const METAMAGIC_CONDITION = "When you use a Metamagic option on a spell while holding or wearing the shard";

/** An instantaneous activity duration, so the activity does not take the item's parsed one. */
export const INSTANT_DURATION: I5eActivityDuration = instantDuration();

/** Until the start of your next turn. */
export const ROUND_DURATION: I5eActivityDuration = { value: "1", units: "round", special: "", override: true };

/**
 * The family root of the Elemental and Outer Essence Shards: a d4 decides which essence the shard
 * holds, so the root's activity is that roll; each essence's property is its own record.
 */
export function essenceRollActivity(): IDDBActivityData {
  return {
    type: DDBEnricherData.ACTIVITY_TYPES.UTILITY,
    name: "Determine Essence",
    activationType: "special",
    activationCondition: "Roll on the shard's table to determine its essence and property",
    noConsumeTargets: true,
    targetSelf: true,
    rangeSelf: true,
    noTemplate: true,
    data: {
      target: {
        override: true,
        affects: { type: "self", count: "", choice: false, special: "" },
        template: { count: "", contiguous: false, type: "", size: "", width: "", height: "", units: "" },
      },
      duration: INSTANT_DURATION,
      roll: { prompt: false, visible: true, formula: "1d4", name: "Essence" },
    },
  };
}
