import DDBEnricherData from "../../data/DDBEnricherData";
import type DDBMonsterFeature from "../../../monster/features/DDBMonsterFeature";

/**
 * The 2014 dullahan's Headless Wail, a mythic option it uses while its Headless Summoning trait is
 * active. The 2024 dullahan has no such trait, and its wail is a plain action left as parsed.
 */
export default class HeadlessWail extends DDBEnricherData {

  get headlessSummoning(): boolean {
    const source = (this.ddbParser as DDBMonsterFeature | null)?.ddbMonster?.source;
    return (source?.specialTraitsDescription ?? "").includes("Headless Summoning");
  }

  override get activity(): IDDBActivityData | null {
    if (!this.headlessSummoning) return null;
    return {
      activationType: "legendary",
      activationCondition: "If the Headless Summoning trait is active",
    };
  }

  override get override(): IDDBOverrideData | null {
    if (!this.headlessSummoning) return null;
    const value = `
<p>If the dullahan’s Headless Summoning trait is active, it can use the following as a legendary action.</p>
${this.ddbParser.data?.system?.description?.value ?? ""}
`;
    return {
      data: {
        system: {
          description: {
            value,
          },
        },
      },
    };
  }

  override async cleanup(): Promise<void> {
    // the temporary hit points follow the wail: as a legendary activity of their own they would
    // spend a second set of legendary actions
    if (!this.headlessSummoning) return;
    const text = (this.ddbParser.strippedHtml ?? "").replace(/[’‘]/g, "'");
    const grant = text.split(/(?<=[.!?])\s+/).find((sentence) => (/\btemporary hit points\b/i).test(sentence));
    const activities = this.document.system.activities as Record<string, IActivityData>;
    for (const activity of Object.values(activities)) {
      if (activity.type !== "heal") continue;
      activity.activation = { type: "special", value: null, condition: grant?.trim() ?? "" } as IActivityData["activation"];
    }
  }

}
