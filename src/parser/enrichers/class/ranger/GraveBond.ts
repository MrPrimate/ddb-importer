import DDBEnricherData from "../../data/DDBEnricherData";
import { instantDuration } from "../../data/ActivityShapes";

/**
 * Grave Bond (Grim Harbinger, level 11). Grave Fortitude's Necrotic Resistance is DDB's own modifier
 * and stays on the ranger. Ghastly Hound is the grim's, so the Grim summon applies it to the grim
 * from level 11. Inescapable Fate is the ranger's Reaction forcing a reroll of a doomed target's
 * successful save; once it turns a save into a failure it is spent until that Omen of Doom ends,
 * which no use count tracks.
 */
export default class GraveBond extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.UTILITY;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Inescapable Fate",
      activationType: "reaction",
      activationCondition: "The target of your Omen of Doom succeeds on a saving throw: it rerolls with Disadvantage",
      targetType: "creature",
      targetCount: 1,
      noTemplate: true,
      noConsumeTargets: true,
      data: {
        range: { value: null, units: "spec", special: "The target of your Omen of Doom", override: true },
        duration: instantDuration(),
      },
    };
  }

  override get override(): IDDBOverrideData {
    return {
      descriptionSuffix: `
<section class="secret ddbSecret" id="secret-ddbGraveBond">
<p><strong>Implementation Details</strong></p>
<p>Ghastly Hound's Resistances are applied to your grim by the summon activity on the Grim feature.</p>
</section>`,
    };
  }

}
