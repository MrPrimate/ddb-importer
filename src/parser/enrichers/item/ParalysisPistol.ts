import DDBEnricherData from "../data/DDBEnricherData";
import { itemUses } from "./_ItemActivities";
import { rangePatch } from "../data/ActivityShapes";

/**
 * Paralysis Pistol (Quests from the Infinite Staircase): a full energy cell gives 6 charges, kept spent
 * across a re-import. 1 charge as an action fires a ray at a creature you can see within 60 feet: a DC
 * 15 Constitution save or Paralyzed for 1 minute, repeating the save at the end of each of its turns
 * (a midi OverTime save).
 */
export default class ParalysisPistol extends DDBEnricherData {

  override get clearAutoStatusEffect(): boolean {
    return true;
  }

  override get effects(): IDDBEffectHint[] {
    return [{
      name: "Paralysis Pistol: Paralyzed",
      statuses: ["Paralyzed"],
      options: { transfer: false, durationSeconds: 60, description: "Paralyzed for 1 minute. Repeat the DC 15 Constitution save at the end of each of your turns, ending the effect on a success." },
      midiChanges: [
        DDBEnricherData.ChangeHelper.overTimeSaveChange({ document: this.data, turn: "end", saveAbility: "con", dc: 15 }),
      ],
    }];
  }

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.SAVE;
  }

  override get activity(): IDDBActivityData {
    return {
      type: DDBEnricherData.ACTIVITY_TYPES.SAVE,
      addItemConsume: true,
      targetType: "creature",
      data: {
        range: rangePatch({ units: "ft", value: "60" }),
        target: {
          "affects": {
            "count": "1",
            "type": "creature",
          },
          "template": {
            "contiguous": false,
            "type": "",
            "size": "",
            "units": "ft",
          },
        },
      },
    };
  }

  override get documentStub(): IDDBDocumentStub {
    return {
      documentType: "consumable",
      parsingType: "wondrous",
      systemType: {
        value: "wondrous",
      },
    };
  }

  override get override(): IDDBOverrideData {
    // DDB's spent count on a first import, Foundry's after
    return itemUses(this, "6");
  }

}
