import DDBEnricherData from "../data/DDBEnricherData";
import { instantDuration } from "../data/ActivityShapes";

/**
 * Murgaxor's Orb (Strixhaven: A Curriculum of Chaos), a sentient artifact: any Humanoid you touch
 * while holding it saves (DC 10 Wisdom) or is cursed until the curse is removed or used. The orb's
 * own suggestion and its Unconsciousness and Visions of Terror actions are the orb's (the DM's) and
 * stay in the description. The parse gave the curse a one-turn duration.
 */
export default class MurgaxorsOrb extends DDBEnricherData {

  // the sentient orb casts its suggestion of its own accord, at you or another
  override get noDescriptionSpells(): boolean {
    return true;
  }

  override get clearAutoEffects(): boolean {
    return true;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Cursing Touch",
      activationType: "special",
      activationCondition: "When you touch a Humanoid while holding the orb",
      noConsumeTargets: true,
      targetType: "creature",
      targetCount: 1,
      noTemplate: true,
      data: {
        range: { value: null, units: "touch", special: "", override: true },
        duration: instantDuration(),
        damage: { onSave: "none", parts: [] },
      },
    };
  }

  override get effects(): IDDBEffectHint[] {
    return [{
      name: "Murgaxor's Curse",
      activityMatch: "Cursing Touch",
      statuses: ["Cursed"],
      options: {
        transfer: false,
        durationSeconds: null,
        expiry: null,
        description: "Cursed by Murgaxor's orb: persistent headaches, and the orb can use its actions on you. Remove curse, the orb's destruction or the end of one of its effects ends it.",
      },
    }];
  }

}
