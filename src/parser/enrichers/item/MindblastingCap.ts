import DDBEnricherData from "../data/DDBEnricherData";
import { itemUses } from "./_ItemActivities";
import { damagePatch } from "../data/ActivityShapes";

/**
 * Mindblasting Cap (Phandelver and Below: The Shattered Obelisk): DDB's parse is kept (a DC 15
 * Intelligence save in a 60-foot cone, 5d8 psychic, a bonus action on the dawn use, kept spent
 * across a re-import). The parsed save is hidden until the cap is attuned, which the default gate
 * only does for enricher-built activities, and takes half damage on a success, stated rather than
 * left to the field's default. The parse's Stunned status effect is rebuilt with the repeated save
 * at the end of each of the target's turns (a midi OverTime save).
 */
export default class MindblastingCap extends DDBEnricherData {

  override get clearAutoStatusEffect(): boolean {
    return true;
  }

  override get activity(): IDDBActivityData {
    return {
      requireMagic: true,
      data: {
        damage: damagePatch({ onSave: "half" }),
      },
    };
  }

  override get effects(): IDDBEffectHint[] {
    return [{
      name: "Mindblasting Cap: Stunned",
      statuses: ["Stunned"],
      options: {
        transfer: false,
        durationSeconds: 60,
        description: "Stunned for 1 minute. Repeat the DC 15 Intelligence save at the end of each of your turns, ending the effect on a success.",
      },
      midiChanges: [
        DDBEnricherData.ChangeHelper.overTimeSaveChange({ document: this.data, turn: "end", saveAbility: "int", dc: 15 }),
      ],
    }];
  }

  override get override(): IDDBOverrideData {
    return itemUses(this, "1", [{ period: "dawn", type: "recoverAll", formula: "" }]);
  }

}
