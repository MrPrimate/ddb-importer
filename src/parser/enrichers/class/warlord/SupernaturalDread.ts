import _Warlord from "./_Warlord";
import { limitedUses } from "../../data/ActivityShapes";

/**
 * Dreadlord's Presence level 7. Leadership Dice (up to the per-turn limit) cast Frighten at a level
 * equal to the dice spent; once per Long Rest, 3 Leadership Dice (even over the limit) cast Fear
 * without a slot or material component. Charisma is the spellcasting ability. DDB's slot-less
 * copies of the spells are dropped by FEATURE_SPELLS_IGNORE in favour of these casts.
 */
export default class SupernaturalDread extends _Warlord {

  override get type(): IDDBActivityType | null {
    return _Warlord.ACTIVITY_TYPES.NONE;
  }

  override get useDefaultAdditionalActivities(): boolean {
    return false;
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    const fear = _Warlord.castHint("Fear", { ability: "cha", level: 3, dice: 3, noMaterial: true, overLimit: true });
    return [
      ..._Warlord.diceCastActivities("Frighten", { ability: "cha" }),
      {
        init: {
          name: "Fear",
          type: _Warlord.ACTIVITY_TYPES.CAST,
          id: _Warlord.castId("Fear", 3),
        },
        build: {
          generateSpell: true,
          generateConsumption: false,
        },
        overrides: {
          ...fear,
          addActivityConsume: true,
          data: {
            ...fear.data,
            uses: limitedUses({
              max: "1",
              period: "lr",
            }),
          },
        },
      },
    ];
  }

}
