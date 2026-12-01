import DDBEnricherData from "../data/DDBEnricherData";
import { artifactStage, itemCast, optinSkillAdvantage, setItemCastUses, shippedItemSpellNames } from "./_ItemActivities";

/**
 * Danoth's Visor, a Vestige of Divergence (Explorer's Guide to Wildemount; Dormant, Awakened,
 * Exalted, the unsuffixed record carrying the exalted text). Dormant: sight in magical and normal
 * darkness to 60 feet, and Advantage on Investigation and Perception checks that rely on sight.
 * Awakened: see invisible creatures and into the Ethereal Plane within 60 feet, a bonus-action
 * x-ray vision for 1 minute once per dawn (its own use: the exalted record's shipped spell clears
 * the item's uses), and a spyglass mode (by hand). Exalted:
 * illusions are seen through (by hand) and antimagic field once per dawn. DDB's own effect gave the
 * checks unconditional Advantage on the unsuffixed record only, so the effects are rebuilt per stage.
 */
export default class DanothsVisor extends DDBEnricherData {

  static XRAY = "X-Ray Vision";

  get stage(): number {
    return artifactStage(this.ddbParser?.originalName ?? this.name);
  }

  override get clearAutoEffects(): boolean {
    return true;
  }

  override get activity(): IDDBActivityData {
    if (this.stage < 1) return {};
    return {
      name: DanothsVisor.XRAY,
      activationCondition: "Speak the command word: solid objects within 60 feet appear transparent; the vision penetrates 1 foot of stone, 1 inch of common metal, or 3 feet of wood or dirt, and is blocked by lead",
      noTemplate: true,
      targetSelf: true,
      rangeSelf: true,
      noConsumeTargets: true,
      addActivityConsume: true,
      data: {
        uses: { spent: 0, max: "1", recovery: [{ period: "dawn", type: "recoverAll", formula: "" }] },
      },
    };
  }

  override get override(): IDDBOverrideData {
    return { retainActivityUseSpent: true, uses: { spent: 0, max: "", recovery: [] } };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    if (this.stage < 2 || shippedItemSpellNames(this).includes("Antimagic Field")) return [];
    return [itemCast("Antimagic Field", { perPeriod: "dawn" })];
  }

  override async cleanup(): Promise<void> {
    if (this.stage < 2) return;
    setItemCastUses(this.data as { system?: { activities?: Record<string, I5eActivity> } }, { limited: ["Antimagic Field"], period: "dawn" });
  }

  override get effects(): IDDBEffectHint[] {
    const helper = DDBEnricherData.ChangeHelper;
    const sight = [
      "You can see normally in darkness, both magical and nonmagical, to a distance of 60 feet.",
      ...(this.stage >= 1 ? ["You see invisible creatures and objects within 60 feet as if they were visible, and you can see into the Ethereal Plane."] : []),
      ...(this.stage >= 2 ? ["You automatically detect illusions you can see and automatically succeed on saving throws against them, and you see a bright aura around any creature that isn't in its true form."] : []),
    ];
    return [
      {
        name: "Danoth's Visor",
        changes: [
          helper.upgradeChange(60, 20, "system.attributes.senses.ranges.darkvision"),
        ],
        tokenChanges: this.stage >= 1 ? helper.detectionModeChanges("seeInvisibility", 60) : [],
        options: {
          transfer: true,
          // passive: without these it takes X-Ray Vision's minute from the item text
          durationSeconds: null,
          expiry: null,
          description: sight.join(" "),
        },
      },
      ...optinSkillAdvantage(
        "Danoth's Visor: Investigation",
        "inv",
        "Investigation check that relies on sight",
        "You have Advantage on Intelligence (Investigation) checks that rely on sight.",
      ),
      ...optinSkillAdvantage(
        "Danoth's Visor: Perception",
        "prc",
        "Perception check that relies on sight",
        "You have Advantage on Wisdom (Perception) checks that rely on sight.",
      ),
    ];
  }

}
