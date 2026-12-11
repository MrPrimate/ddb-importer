import DDBEnricherData from "../data/DDBEnricherData";
import { itemFeature } from "./_ItemActivities";
import { activityDuration } from "../data/ActivityShapes";

/**
 * Mageplate Ring (The Griffon's Saddlebag: Book Two): 3 charges, all back at dawn (DDB's). A bonus
 * action and 1 or more charges summon illusory armor for 1 minute that sheds bright light 20 feet
 * and dim 20 more: base AC 16 for 1 charge, +1 for each further charge. dnd5e cannot read the
 * charges spent in an effect, so each charge count is its own activity and effect (AC 16 to 18), an
 * AC formula (no Dexterity) that a shield still adds to.
 */
export default class MageplateRing extends DDBEnricherData {

  static armorName(charges: number): string {
    return `Illusory Armor (AC ${15 + charges})`;
  }

  override get stopDefaultActivity(): boolean {
    return true;
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [1, 2, 3].map((charges) => itemFeature(MageplateRing.armorName(charges), {
      activationType: "bonus",
      condition: `Expend ${charges} charge${charges > 1 ? "s" : ""}: your base AC becomes ${15 + charges} (your Dexterity modifier doesn't affect it)`,
      charges: `${charges}`,
      duration: activityDuration({ units: "minute", value: "1" }),
      effects: true,
    }));
  }

  override get effects(): IDDBEffectHint[] {
    const helper = DDBEnricherData.ChangeHelper;
    return [1, 2, 3].map((charges) => ({
      name: `Mageplate Ring: ${MageplateRing.armorName(charges)}`,
      activityMatch: MageplateRing.armorName(charges),
      changes: [helper.acFormulaAddChange(`${15 + charges}`)],
      tokenChanges: [
        helper.upgradeChange(20, 20, "token.light.bright"),
        helper.upgradeChange(40, 20, "token.light.dim"),
      ],
      options: {
        transfer: false,
        durationSeconds: 60,
        description: `Illusory spectral armor: your base AC is ${15 + charges} (your Dexterity modifier doesn't affect it). It sheds bright light in a 20-foot radius and dim light for an additional 20 feet.`,
      },
    }));
  }

}
