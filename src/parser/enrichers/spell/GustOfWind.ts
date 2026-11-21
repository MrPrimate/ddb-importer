import DDBEnricherData from "../data/DDBEnricherData";

/**
 * Gust of Wind. With Greater Mark of Storm on the character, the copy Mark of Storm grants gets the
 * official module's "free modified use": a duplicate Cast with its own once per Long Rest use and
 * no spell slot, carrying Improved Storm's 60 ft Fly Speed. Applied to yourself from that card, the
 * effect depends on the spell's concentration and ends with it. Mark of Storm's own Cast activity
 * casts a cached compendium copy that an enricher cannot add an effect to, and a cast with a slot
 * gives no Fly Speed, so the plain Cast carries none.
 */
export default class GustOfWind extends DDBEnricherData {

  static IMPROVED_STORM = "Cast (Improved Storm)";

  get hasImprovedStorm(): boolean {
    // a munched (generic) spell has no character of its own, so the mule's feats must not shape it
    const generic = Boolean(this.ddbParser) && "isGeneric" in this.ddbParser && this.ddbParser.isGeneric;
    if (generic || this.ddbParser?.lookupName !== "Mark of Storm") return false;
    const feats = this.ddbParser.ddbData?.character?.feats ?? [];
    return feats.some((feat) => feat.definition?.name === "Greater Mark of Storm");
  }

  override get effects(): IDDBEffectHint[] {
    if (!this.hasImprovedStorm) return [];
    return [
      {
        name: "Improved Storm: Fly Speed",
        activityMatch: GustOfWind.IMPROVED_STORM,
        options: {
          description: "Greater Mark of Storm: apply to yourself for a Fly Speed of 60 feet while the spell lasts.",
        },
        changes: [
          DDBEnricherData.ChangeHelper.upgradeChange("60", 20, "system.attributes.movement.speeds.fly"),
        ],
      },
    ];
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Cast",
      data: {
        behaviors: [
          DDBEnricherData.BehaviorHelper.activity({
            events: [this.is2014 ? "tokenTurnStart" : "tokenTurnEnd"],
            activityId: "ddbGustWiZoneSa1",
          }),
        ],
        target: {
          override: true,
          template: {
            count: "",
            contiguous: false,
            type: "line",
            size: "60",
            width: "10",
            height: "",
            units: "ft",
          },
          affects: {
            count: "",
            type: "creature",
            choice: false,
            special: "",
          },
        },
      },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    const improvedStorm: IDDBAdditionalActivity[] = this.hasImprovedStorm
      ? [{
        duplicate: true,
        overrides: {
          name: GustOfWind.IMPROVED_STORM,
          removeSpellSlotConsume: true,
          addActivityConsume: true,
          data: {
            uses: { spent: 0, max: "1", recovery: [{ period: "lr", type: "recoverAll", formula: "" }] },
          },
        },
      }]
      : [];
    return [
      ...improvedStorm,
      {
        duplicate: true,
        id: "ddbGustWiZoneSa1",
        overrides: {
          name: "Ongoing Save",
          activationType: "special",
          activationCondition: "Starts (2014) or ends (2024) its turn in the line",
          removeSpellSlotConsume: true,
          noConsumeTargets: true,
          noTemplate: true,
          data: {
            duration: { override: true, units: "inst", concentration: false },
            range: {
              override: true,
              units: "spec",
            },
            target: {
              override: true,
            },
            behaviors: [],
          },
        },
      },
    ];
  }

}
