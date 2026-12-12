import DDBEnricherData from "../data/DDBEnricherData";
import { activityTransform, specialDuration, transformProfile, transformSettings } from "../data/ActivityShapes";

/**
 * A worn item that turns you into one beast as an action (Book of Ebon Tides: the bearskin and
 * wolfskin cloaks, serpent hide): a transform activity whose form is the 2014 beast, named by its
 * DDB id so the factory's profile resolver finds it by id (whatever the legacy postfix setting calls
 * it) or imports it when the compendium lacks it. `keep` lists what of yourself you retain; features
 * you keep keep their effects too, as dnd5e's Wild Shape preset does.
 */
export default abstract class BeastFormItem extends DDBEnricherData {

  /** The monster's name in the compendium. */
  abstract get beast(): string;

  /** The 2014 monster's DDB id, for the "Name#id" profile the resolver pins. */
  abstract get beastId(): number;

  /** dnd5e transformation `keep` settings: what of your own you retain. */
  abstract get keep(): string[];

  /** The activity's name ("Assume Bear Form"). */
  abstract get formName(): string;

  get formCondition(): string {
    return "";
  }

  /** dnd5e transformation `effects` settings: the effects of what you keep stay with them. */
  get keptEffects(): string[] {
    const effects = ["origin", "otherOrigin", "spell"];
    if (this.keep.includes("class")) effects.push("class");
    if (this.keep.includes("feats")) effects.push("feat", "background");
    return effects;
  }

  override get type(): IDDBActivityType {
    return DDBEnricherData.ACTIVITY_TYPES.TRANSFORM;
  }

  override get activity(): IDDBActivityData {
    return {
      name: this.formName,
      activationType: "action",
      activationCondition: this.formCondition,
      overrideActivation: true,
      targetSelf: true,
      rangeSelf: true,
      noTemplate: true,
      data: {
        duration: specialDuration("Until you return to your normal form"),
        transform: activityTransform({ customize: true, mode: "" }),
        settings: transformSettings({ effects: this.keptEffects, keep: this.keep, preset: "", transformTokens: true }),
        profiles: [transformProfile({
          cr: "",
          minLevel: null,
          maxLevel: null,
          movement: [],
          name: `${this.beast}#${this.beastId}`,
          sizes: [],
          types: [],
          uuid: "",
        })],
      },
    };
  }

}
