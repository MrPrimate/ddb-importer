import DDBEnricherData from "../data/DDBEnricherData";
import { itemActivity, itemCast, itemUses, setItemCastCharges, setItemCastDetails, shippedItemSpellNames } from "./_ItemActivities";

/**
 * Dragonstaff of Ahghairon (Waterdeep: Dragon Heist): 10 charges (1d10 back at dawn, which DDB's
 * record lacks); while holding it, 1 charge casts command as an action, a dragon target having
 * Disadvantage on its save (by hand). A dragon touched with the staff ignores Ahghairon's dragonward
 * until touched again or a time you proclaim. The Advantage on saves against dragons' spells and
 * breath weapons is an AC5e opt-in on a save against a dragon (spell or breath weapon by the
 * player's choice); without AC5e it is text.
 */
export default class DragonstaffOfAhghairon extends DDBEnricherData {

  static SPELL = "Command";

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      ...(shippedItemSpellNames(this).includes(DragonstaffOfAhghairon.SPELL) ? [] : [itemCast(DragonstaffOfAhghairon.SPELL, { charges: 1 })]),
      itemActivity("Dragonward Passage", DDBEnricherData.ACTIVITY_TYPES.UTILITY, {
        activationCondition: "Touch a dragon with the staff: it moves through Waterdeep ignoring Ahghairon's dragonward until touched again or a time you proclaim",
        targetType: "creature",
        targetCount: 1,
        data: { range: { value: "", units: "touch", special: "", override: true } },
      }),
    ];
  }

  override get effects(): IDDBEffectHint[] {
    const name = "Dragonstaff of Ahghairon";
    return [{
      name,
      ac5eOnly: true,
      options: {
        transfer: true,
        durationSeconds: null,
        expiry: null,
        description: "While holding the staff, Advantage on saving throws against the spells and breath weapons of dragons and other creatures of the dragon type.",
      },
      ac5eChanges: [
        DDBEnricherData.ChangeHelper.ac5eChange(
          `optin; opponentActor.creatureType.includes('dragon'); name=${name}; description=Against a dragon's spell or breath weapon`,
          20,
          "flags.automated-conditions-5e.save.advantage",
        ),
      ],
    }];
  }

  override get override(): IDDBOverrideData {
    return itemUses(this, "10", [{ period: "dawn", type: "formula", formula: "1d10" }]);
  }

  override async cleanup(): Promise<void> {
    const data = this.data as { system?: { activities?: Record<string, I5eActivity> } };
    setItemCastCharges(data, [{ spell: DragonstaffOfAhghairon.SPELL, charges: 1 }]);
    setItemCastDetails(data, {
      [DragonstaffOfAhghairon.SPELL]: {
        activation: { type: "action", value: 1, condition: "While holding the staff; a dragon target has Disadvantage on the save" },
      },
    });
  }

}
