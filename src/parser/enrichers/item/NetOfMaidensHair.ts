import DDBEnricherData from "../data/DDBEnricherData";
import { itemCheck, optinCheckAdvantage } from "./_ItemActivities";

/**
 * Net of Maiden's Hair (Grim Hollow Campaign Guide): Advantage on Charisma (Persuasion) checks while
 * worn on your head, and you can take a Bonus Action to make an ability check to end the Grappled
 * condition (Athletics or Acrobatics against the grappler's escape DC), with Advantage on such
 * checks: an AC5e opt-in on Strength and Dexterity checks, or without AC5e a disabled effect to
 * enable for the check.
 */
export default class NetOfMaidensHair extends DDBEnricherData {

  static ESCAPE = "Escape Grapple";

  override get stopDefaultActivity(): boolean {
    return true;
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemCheck(NetOfMaidensHair.ESCAPE, {
        ability: "",
        skill: "ath",
        dc: "",
        activationType: "bonus",
        condition: "Make an ability check to end the Grappled condition, with Advantage, against the grappler's escape DC",
        self: true,
      }),
    ];
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Net of Maiden's Hair: Persuasion",
        changes: [DDBEnricherData.ChangeHelper.advantageSkillChange("per")],
        options: { transfer: true, description: "Advantage on Charisma (Persuasion) checks while wearing the net on your head." },
      },
      ...optinCheckAdvantage(
        "Net of Maiden's Hair: Slip Free",
        ["str", "dex"],
        "An ability check to end the Grappled condition",
        "Advantage on ability checks to end the Grappled condition.",
      ),
    ];
  }

  override async cleanup(): Promise<void> {
    for (const activity of Object.values(this.data.system.activities ?? {}) as I5eActivity[]) {
      if (activity.type === "check" && activity.name === NetOfMaidensHair.ESCAPE) {
        foundry.utils.setProperty(activity, "check.associated", ["ath", "acr"]);
      }
    }
  }

}
