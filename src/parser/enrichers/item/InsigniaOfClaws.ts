import DDBEnricherData from "../data/DDBEnricherData";

/**
 * Insignia of Claws: while worn, +1 to attack and damage rolls with unarmed strikes and natural
 * weapons. DDB's "natural-attacks" bonus becomes worn roll rules gated on unarmed and natural
 * attacks, and on natural weapon items, whose attacks dnd5e classifies as weapon attacks; that the
 * attacks count as magical stays text.
 */
export default class InsigniaOfClaws extends DDBEnricherData {

  static get FILTER(): IEffectChangeFilter {
    return {
      o: "OR",
      v: [
        DDBEnricherData.ChangeHelper.UNARMED_FILTER,
        { o: "AND", v: [DDBEnricherData.ChangeHelper.WEAPON_ATTACK_FILTER, { k: "item.type.value", o: "exact", v: "natural" }] },
      ],
    };
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Insignia of Claws",
        options: {
          transfer: true,
          durationSeconds: null,
          expiry: null,
          description: "+1 to attack and damage rolls with unarmed strikes and natural weapons, which count as magical.",
        },
        changes: [
          DDBEnricherData.ChangeHelper.ruleBonusChange("attack", "1", { conditions: InsigniaOfClaws.FILTER }),
          DDBEnricherData.ChangeHelper.ruleBonusChange("damage", "1", { conditions: InsigniaOfClaws.FILTER }),
        ],
      },
    ];
  }

}
