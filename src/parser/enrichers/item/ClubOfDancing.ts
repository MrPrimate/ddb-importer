import DDBEnricherData from "../data/DDBEnricherData";
import WeaponProperties from "./_WeaponProperties";
import { itemProperty, itemUses, setItemCastUses, weaponRange } from "./_ItemActivities";

/**
 * Club of Dancing (The Griffon's Saddlebag: Book Two): casts dancing lights with an action, at will
 * (a cantrip; DDB's parse spent a charge). 3 charges regaining 1d3 at dusk: on a hit, a charge adds
 * 1d6 thunder, and a creature makes a DC 13 Wisdom save or its speed is 0 until the start of your
 * next turn and it spends its next action dancing in place.
 */
export default class ClubOfDancing extends WeaponProperties {

  static DANCE = "Dancing Strike";

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemProperty(ClubOfDancing.DANCE, DDBEnricherData.ACTIVITY_TYPES.SAVE, {
        save: { ability: ["wis"], formula: "13" },
        damageParts: [DDBEnricherData.basicDamagePart({ number: 1, denomination: 6, types: ["thunder"] })],
        // the thunder is dealt on the hit; only the dancing depends on the save
        onSave: "full",
        condition: "When you hit with an attack using this weapon: the extra thunder damage, and a creature target saves against dancing",
        range: weaponRange(this),
        charges: "1",
      }),
    ];
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Club of Dancing: Dancing",
        activityMatch: ClubOfDancing.DANCE,
        changes: DDBEnricherData.ChangeHelper.speedCapChanges(0),
        options: {
          transfer: false,
          durationSeconds: 6,
          expiry: "sourceStart",
          description: "Speed 0 until the start of the club wielder's next turn, and it spends its action on its next turn dancing in place.",
        },
      },
    ];
  }

  override async cleanup(): Promise<void> {
    setItemCastUses(this.data, { unlimited: ["Dancing Lights"] });
  }

  override get override(): IDDBOverrideData {
    return itemUses(this, "3", [{ period: "dusk", type: "formula", formula: "1d3" }]);
  }

}
