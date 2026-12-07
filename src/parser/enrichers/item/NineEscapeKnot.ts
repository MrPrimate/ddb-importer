import DDBEnricherData from "../data/DDBEnricherData";
import { optinCheckAdvantage, setItemCastManualUse } from "./_ItemActivities";

/**
 * Nine-Escape Knot (Northlands Worldbook). Advantage on checks and saves to avoid or end the
 * Grappled or Restrained condition (AC5e: automatic on a save whose rider statuses include either,
 * opt-ins on a save to end one and on Strength and Dexterity checks; without AC5e disabled
 * effects). Unraveling: each of the nine spells is cast once, with Charisma, and never restored; the
 * rope loses its magic when the last knot is unraveled.
 */
export default class NineEscapeKnot extends DDBEnricherData {

  static SPELLS = [
    "Calm Emotions",
    "Charm Person",
    "Confusion",
    "Disguise Self",
    "Enthrall",
    "Feign Death",
    "Greater Invisibility",
    "Mirror Image",
    "Misty Step",
  ];

  override get clearAutoEffects(): boolean {
    return true;
  }

  override get effects(): IDDBEffectHint[] {
    const helper = DDBEnricherData.ChangeHelper;
    const when = "A roll to avoid or end the Grappled or Restrained condition";
    const description = "Advantage on checks and saving throws made to avoid or end the Grappled or Restrained conditions.";
    return [
      {
        name: "Nine-Escape Knot (Saves)",
        ac5eOnly: true,
        ac5eChanges: [
          helper.ac5eChange("riderStatuses.grappled || riderStatuses.restrained", 20, "flags.automated-conditions-5e.save.advantage"),
          helper.ac5eChange(
            "optin; name=Nine-Escape Knot; description=A saving throw to end the Grappled or Restrained condition; (rollingActor.statuses.grappled || rollingActor.statuses.restrained) && !riderStatuses.grappled && !riderStatuses.restrained",
            20,
            "flags.automated-conditions-5e.save.advantage",
          ),
        ],
        options: { transfer: true, durationSeconds: null, expiry: null, description },
      },
      {
        name: "Nine-Escape Knot (Saves)",
        ac5eNever: true,
        changes: ["str", "dex"].map((ability) => helper.abilitySaveRollModeChange(ability, helper.ADVANTAGE)),
        options: { transfer: true, disabled: true, durationSeconds: null, expiry: null, description: `${description} Enable this effect for such a save.` },
      },
      ...optinCheckAdvantage("Nine-Escape Knot (Checks)", ["str", "dex"], when, description),
    ];
  }

  // each knot's cast keeps its spent use across re-imports
  override get override(): IDDBOverrideData {
    return { retainActivityUseSpent: true };
  }

  override async cleanup(): Promise<void> {
    setItemCastManualUse(this.data, NineEscapeKnot.SPELLS);
    for (const activity of Object.values(this.data.system.activities ?? {}) as I5eActivity[]) {
      if (activity.type === "cast") foundry.utils.setProperty(activity, "spell.ability", "cha");
    }
  }

}
