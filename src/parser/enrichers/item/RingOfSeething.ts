import DDBEnricherData from "../data/DDBEnricherData";
import { optinSaveAdvantage } from "./_ItemActivities";

/**
 * Ring of Seething (The Griffon's Saddlebag: Book One): attuning picks a creature type (aberration,
 * celestial, dragon, elemental, fey, fiend or undead). The ring glows within 60 feet of one (DDB's
 * utility), and you have Advantage on saves to avoid or end Charmed and Frightened from that type (an
 * AC5e opt-in, or a disabled toggle). Curse: Disadvantage on Insight and Charisma checks involving that
 * type (Curse: Wary, an AC5e opt-in or a disabled toggle), and on attacks against other types while one is
 * within 60 feet (Curse: Seething, a disabled toggle).
 */
export default class RingOfSeething extends DDBEnricherData {

  override get effects(): IDDBEffectHint[] {
    const helper = DDBEnricherData.ChangeHelper;
    const wary = "Ring of Seething: Curse: Wary";
    const waryWhen = "a Wisdom (Insight) or Charisma check involving a creature of the chosen type";
    const waryDescription = "While cursed, Disadvantage on Wisdom (Insight) and Charisma checks involving a creature of the type chosen on attunement.";
    return [
      ...optinSaveAdvantage(
        "Ring of Seething: Steeled",
        "a save to avoid or end Charmed or Frightened from a creature of the chosen type",
        "Advantage on saving throws to avoid or end the Charmed and Frightened conditions caused by creatures of the type chosen on attunement.",
      ),
      {
        name: "Ring of Seething: Curse: Seething",
        changes: [helper.attackRollModeChange(helper.DISADVANTAGE)],
        options: {
          transfer: true,
          disabled: true,
          durationSeconds: null,
          expiry: null,
          description: "While cursed and within 60 feet of a creature of the chosen type, Disadvantage on attack rolls against creatures of other types. Enable this effect only for an attack against a creature not of the chosen type while one is near.",
        },
      },
      {
        name: wary,
        ac5eOnly: true,
        ac5eChanges: [
          // AC5e runs skill rolls through its check hook, so one change covers Insight and Charisma skills
          helper.ac5eChange(`optin; skill.ins || ability.cha; name=${wary}; description=${waryWhen}`, 20, "flags.automated-conditions-5e.check.disadvantage"),
        ],
        options: { transfer: true, durationSeconds: null, expiry: null, description: waryDescription },
      },
      {
        name: wary,
        ac5eNever: true,
        changes: [
          helper.abilityCheckRollModeChange("cha", helper.DISADVANTAGE),
          helper.skillRollModeChange("ins", helper.DISADVANTAGE),
        ],
        options: {
          transfer: true,
          disabled: true,
          durationSeconds: null,
          expiry: null,
          description: `${waryDescription} Enable this effect for such a check.`,
        },
      },
    ];
  }

}
