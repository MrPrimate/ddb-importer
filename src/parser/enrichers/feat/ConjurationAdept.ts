import DDBEnricherData from "../data/DDBEnricherData";
import { chosenAbility, variantAbility } from "./_ChosenAbility";

const ABILITIES = [
  { key: "int", label: /intelligence/i, name: "Intelligence" },
  { key: "wis", label: /wisdom/i, name: "Wisdom" },
  { key: "cha", label: /charisma/i, name: "Charisma" },
];

/**
 * Arcana Unleashed general feat. Persistent Conjuration adds the modifier of the score the feat
 * raised to Constitution saves made to keep concentrating on a Conjuration spell. The score is the
 * recorded pick, else the ability DDB's variant names ("Conjuration Adept (Wisdom)"); with neither
 * there is one effect per ability, all off, as the official feat ships them. The concentration
 * check has no roll-time filter for the spell's school in dnd5e 6, so the effect applies to every
 * concentration save. The DDB reminder utility is kept.
 */
export default class ConjurationAdept extends DDBEnricherData {

  override get useDefaultAdditionalActivities(): boolean {
    return true;
  }

  override get effects(): IDDBEffectHint[] {
    const chosen = chosenAbility(this, ABILITIES) ?? variantAbility(this, ABILITIES);
    return (chosen ? [chosen] : ABILITIES).map((ability) => ({
      name: chosen ? "Persistent Conjuration" : `Persistent Conjuration (${ability.name})`,
      options: {
        transfer: true,
        disabled: !chosen,
        description: `Adds your ${ability.name} modifier to Constitution saves to maintain concentration; only Conjuration spells qualify.`,
      },
      changes: [
        DDBEnricherData.ChangeHelper.unsignedAddChange(`@abilities.${ability.key}.mod`, 20, "system.attributes.concentration.roll.bonus"),
      ],
    }));
  }

}
