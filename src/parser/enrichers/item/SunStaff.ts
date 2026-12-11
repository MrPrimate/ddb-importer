import DDBEnricherData from "../data/DDBEnricherData";
import { itemFeature } from "./_ItemActivities";
import { permanentDuration } from "../data/ActivityShapes";

/**
 * Sun Staff (The Book of Many Things): +1 and 1d8 fire on a hit, a spellcasting focus (DDB's). Solar
 * Focus, for the staff's use per dawn: when you cast a fire or radiant spell with a slot, reroll up to
 * your proficiency bonus in damage dice. Sunny Glow, a bonus action: bright light 15 feet and dim 15
 * more until extinguished (a light effect).
 */
export default class SunStaff extends DDBEnricherData {

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemFeature("Solar Focus", {
        condition: "When you cast a spell with a spell slot that deals fire or radiant damage: reroll up to your proficiency bonus in damage dice, using the new rolls",
        charges: "1",
      }),
      itemFeature("Sunny Glow", {
        activationType: "bonus",
        condition: "While holding the staff: another bonus action extinguishes it",
        duration: permanentDuration(),
        effects: true,
      }),
    ];
  }

  override get effects(): IDDBEffectHint[] {
    const helper = DDBEnricherData.ChangeHelper;
    return [{
      name: "Sunny Glow",
      activityMatch: "Sunny Glow",
      options: { transfer: false, durationSeconds: null, expiry: null, description: "The staff sheds bright light in a 15-foot radius and dim light for an additional 15 feet." },
      tokenChanges: [
        helper.upgradeChange(15, 20, "token.light.bright"),
        helper.upgradeChange(30, 20, "token.light.dim"),
      ],
    }];
  }

}
